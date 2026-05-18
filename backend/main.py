"""
Demo Gap Finder — FastAPI backend
Run: uvicorn main:app --reload --port 8000
"""

import asyncio
import csv
import io
import json
import queue
import threading
import uuid
from typing import Optional

from fastapi import FastAPI, File, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from outreach import ai_enabled, generate_outreach_for_company, OPENROUTER_MODEL
from scanner_module import scan_company

app = FastAPI(title="Demo Gap Finder API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory job store  {job_id: {status, results, events_q, total}}
jobs: dict = {}


# ── Background scan thread ─────────────────────────────────────────────────────

def _run_scan(job_id: str, companies: list):
    job = jobs[job_id]
    event_q: queue.Queue = job["events"]
    results = []
    total = len(companies)

    for i, row in enumerate(companies):
        name = row.get("name", "").strip()
        url = row.get("url", "").strip()

        if not url:
            event_q.put({"type": "skip", "index": i, "total": total, "name": name})
            continue

        event_q.put({
            "type": "scanning",
            "index": i,
            "total": total,
            "name": name,
            "url": url,
        })

        result = scan_company(row, delay=True)

        if result:
            results.append(result)
            event_q.put({
                "type": "result",
                "index": i,
                "total": total,
                "result": result,
            })

    job["results"] = results
    job["status"] = "done"
    event_q.put({"type": "done", "total": total, "scanned": len(results)})


# ── Routes ─────────────────────────────────────────────────────────────────────

@app.get("/api/config")
def get_config():
    return {
        "server_ai_enabled": ai_enabled(),
        "default_model": OPENROUTER_MODEL,
    }


@app.post("/api/scan")
async def start_scan(file: UploadFile = File(...)):
    content = await file.read()
    try:
        text = content.decode("utf-8-sig")
        reader = csv.DictReader(io.StringIO(text))
        companies = list(reader)
    except Exception as e:
        raise HTTPException(400, f"Failed to parse CSV: {e}")

    if not companies:
        raise HTTPException(400, "CSV is empty or has no rows")

    required = {"name", "url"}
    headers = set(companies[0].keys())
    if not required.issubset(headers):
        raise HTTPException(400, f"CSV must have columns: name, url. Found: {list(headers)}")

    job_id = str(uuid.uuid4())
    jobs[job_id] = {
        "status": "running",
        "results": [],
        "events": queue.Queue(),
        "total": len(companies),
    }

    thread = threading.Thread(target=_run_scan, args=(job_id, companies), daemon=True)
    thread.start()

    return {"job_id": job_id, "total": len(companies)}


@app.get("/api/scan/{job_id}/stream")
async def stream_scan(job_id: str):
    if job_id not in jobs:
        raise HTTPException(404, "Job not found")

    async def event_generator():
        job = jobs[job_id]
        event_q: queue.Queue = job["events"]

        while True:
            try:
                event = event_q.get_nowait()
                yield f"data: {json.dumps(event)}\n\n"
                if event["type"] == "done":
                    break
            except queue.Empty:
                if job["status"] == "done" and event_q.empty():
                    break
                await asyncio.sleep(0.15)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive",
        },
    )


@app.get("/api/scan/{job_id}/results")
def get_results(job_id: str):
    if job_id not in jobs:
        raise HTTPException(404, "Job not found")
    job = jobs[job_id]
    return {"status": job["status"], "results": job["results"], "total": job["total"]}


@app.post("/api/outreach")
async def generate_outreach(
    company: dict,
    x_openrouter_key: Optional[str] = Header(None),
    x_openrouter_model: Optional[str] = Header(None),
):
    if not company:
        raise HTTPException(400, "Company data required")
    result = await generate_outreach_for_company(
        company,
        api_key=x_openrouter_key or None,
        model=x_openrouter_model or None,
    )
    return result


@app.get("/api/export/{job_id}")
def export_csv(job_id: str):
    if job_id not in jobs:
        raise HTTPException(404, "Job not found")

    job = jobs[job_id]
    results = job["results"]

    fieldnames = [
        "name", "url", "has_demo", "demo_tool", "confidence",
        "signal_found", "priority", "category", "stage", "employees",
    ]

    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=fieldnames, extrasaction="ignore")
    writer.writeheader()

    no_demo = sorted(
        [r for r in results if r["has_demo"] == "no"],
        key=lambda x: int(x["priority"]) if str(x.get("priority", "")).isdigit() else 0,
        reverse=True,
    )
    has_demo = [r for r in results if r["has_demo"] == "yes"]
    errors = [r for r in results if r["has_demo"] == "error"]

    writer.writerows(no_demo + has_demo + errors)

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=demo-gap-results.csv"},
    )
