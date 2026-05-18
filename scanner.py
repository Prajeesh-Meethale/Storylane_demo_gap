"""
Demo Gap Finder
Checks SaaS company websites for interactive product demos.
Usage: python scanner.py companies.csv
Input CSV columns: name, url (minimum)
Output: results.csv
"""

import csv
import sys
import time
import random
import requests
from bs4 import BeautifulSoup
from urllib.parse import urljoin, urlparse

# ── Demo tool fingerprints ─────────────────────────────────────────────────────

IFRAME_SIGNALS = [
    "storylane.io",
    "navattic.com",
    "arcade.software",
    "demoboost.com",
    "reprise.com",
    "walnut.io",
    "consensus.com",
    "demostack.com",
    "saleo.io",
    "tourial.com",
    "testbox.com",
    "supademo.com",
]

SCRIPT_SIGNALS = [
    "storylane",
    "navattic",
    "arcade.software",
    "demoboost",
    "reprise",
    "walnut",
]

# Buttons/links that strongly signal an interactive demo (not video, not request form)
CTA_SIGNALS = [
    "interactive demo",
    "product tour",
    "take a tour",
    "explore the product",
    "try it yourself",
    "live product",
    "see it live",
    "self-guided demo",
]

# These look like demos but aren't interactive — flag as false positive
FALSE_POSITIVES = [
    "request a demo",
    "book a demo",
    "schedule a demo",
    "watch a demo",
    "watch demo",
    "demo video",
    "video demo",
]

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/120.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.5",
}


def fetch(url, timeout=10):
    try:
        if not url.startswith("http"):
            url = "https://" + url
        r = requests.get(url, headers=HEADERS, timeout=timeout, allow_redirects=True)
        return r.text, r.url
    except Exception as e:
        return None, str(e)


def detect_demo(html, final_url):
    """
    Returns: (has_demo: bool, tool: str, confidence: str, signal: str)
    """
    soup = BeautifulSoup(html, "html.parser")
    full_text = html.lower()

    # 1. Check iframes for known demo tools
    for iframe in soup.find_all("iframe"):
        src = iframe.get("src", "").lower()
        for signal in IFRAME_SIGNALS:
            if signal in src:
                tool = signal.split(".")[0].capitalize()
                return True, tool, "high", f"iframe src: {src[:80]}"

    # 2. Check script tags
    for script in soup.find_all("script"):
        src = script.get("src", "").lower()
        content = script.string or ""
        combined = (src + content).lower()
        for signal in SCRIPT_SIGNALS:
            if signal in combined:
                tool = signal.capitalize()
                return True, tool, "medium", f"script tag: {signal}"

    # 3. Check for CTA text signals (interactive, not video/form)
    page_text = soup.get_text(" ", strip=True).lower()
    for fp in FALSE_POSITIVES:
        pass  # we'll use these to downweight below

    for cta in CTA_SIGNALS:
        if cta in page_text:
            # Make sure it's not just a false positive context
            fp_found = any(fp in page_text for fp in FALSE_POSITIVES)
            confidence = "low" if fp_found else "medium"
            return True, "unknown", confidence, f"CTA text: '{cta}'"

    # 4. Check for data attributes / embedded player divs
    for tag in soup.find_all(attrs={"data-storylane": True}):
        return True, "Storylane", "high", "data-storylane attribute"

    return False, "", "", ""


def score_priority(row):
    """
    Priority 1-5 for companies WITHOUT a demo.
    Higher = better fit for Storylane outreach.
    """
    score = 0
    category = row.get("category", "").lower()
    stage = row.get("stage", "").lower()
    size = str(row.get("employees", "")).lower()

    # Category fit
    high_fit = ["sales", "marketing", "crm", "devtool", "hr", "fintech", "martech", "revenue"]
    if any(h in category for h in high_fit):
        score += 2

    # Stage fit (Series A/B = sweet spot, not too early, not too late)
    if any(s in stage for s in ["series a", "series b", "series c"]):
        score += 2
    elif "seed" in stage:
        score += 1

    # Team size (50-500 is the sweet spot)
    try:
        emp = int("".join(filter(str.isdigit, size.split("-")[0])))
        if 50 <= emp <= 500:
            score += 1
    except Exception:
        pass

    return min(score, 5)


def scan(input_file, output_file="results.csv"):
    with open(input_file, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        companies = list(reader)

    fieldnames = [
        "name", "url", "final_url",
        "has_demo", "demo_tool", "confidence", "signal_found",
        "priority", "category", "stage", "employees", "notes"
    ]

    results = []
    total = len(companies)

    print(f"\nScanning {total} companies...\n")

    for i, row in enumerate(companies, 1):
        name = row.get("name", "").strip()
        url = row.get("url", "").strip()

        if not url:
            print(f"[{i}/{total}] SKIP {name} — no URL")
            continue

        print(f"[{i}/{total}] Checking {name} ({url})")

        html, final_url = fetch(url)
        if not html:
            result = {
                "name": name, "url": url, "final_url": final_url,
                "has_demo": "error", "demo_tool": "", "confidence": "",
                "signal_found": f"fetch error: {final_url}",
                "priority": "", "category": row.get("category", ""),
                "stage": row.get("stage", ""), "employees": row.get("employees", ""),
                "notes": ""
            }
        else:
            has_demo, tool, confidence, signal = detect_demo(html, final_url)
            priority = "" if has_demo else score_priority(row)

            result = {
                "name": name, "url": url, "final_url": final_url,
                "has_demo": "yes" if has_demo else "no",
                "demo_tool": tool, "confidence": confidence,
                "signal_found": signal,
                "priority": priority,
                "category": row.get("category", ""),
                "stage": row.get("stage", ""),
                "employees": row.get("employees", ""),
                "notes": ""
            }

            status = f"✓ HAS DEMO ({tool})" if has_demo else f"✗ NO DEMO  [priority: {priority}]"
            print(f"          {status}")

        results.append(result)

        # Polite delay — don't hammer servers
        time.sleep(random.uniform(1.5, 3.0))

    # Write output
    no_demo = [r for r in results if r["has_demo"] == "no"]
    no_demo.sort(key=lambda x: int(x["priority"]) if str(x["priority"]).isdigit() else 0, reverse=True)
    has_demo = [r for r in results if r["has_demo"] == "yes"]
    errors = [r for r in results if r["has_demo"] == "error"]

    ordered = no_demo + has_demo + errors

    with open(output_file, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(ordered)

    print(f"\n── Results ──────────────────────────────")
    print(f"  No demo (prospects):  {len(no_demo)}")
    print(f"  Has demo:             {len(has_demo)}")
    print(f"  Errors:               {len(errors)}")
    print(f"  Output saved to:      {output_file}")
    print(f"────────────────────────────────────────\n")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python scanner.py companies.csv [output.csv]")
        print("\nRequired CSV columns: name, url")
        print("Optional columns:    category, stage, employees")
        sys.exit(1)

    input_file = sys.argv[1]
    output_file = sys.argv[2] if len(sys.argv) > 2 else "results.csv"
    scan(input_file, output_file)
