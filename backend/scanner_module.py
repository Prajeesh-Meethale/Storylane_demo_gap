"""
Scanner module — core detection logic extracted for API use.
"""

import time
import random
import requests
from bs4 import BeautifulSoup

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

    for iframe in soup.find_all("iframe"):
        src = iframe.get("src", "").lower()
        for signal in IFRAME_SIGNALS:
            if signal in src:
                tool = signal.split(".")[0].capitalize()
                return True, tool, "high", f"iframe src: {src[:80]}"

    for script in soup.find_all("script"):
        src = script.get("src", "").lower()
        content = script.string or ""
        combined = (src + content).lower()
        for signal in SCRIPT_SIGNALS:
            if signal in combined:
                tool = signal.capitalize()
                return True, tool, "medium", f"script tag: {signal}"

    page_text = soup.get_text(" ", strip=True).lower()

    for cta in CTA_SIGNALS:
        if cta in page_text:
            fp_found = any(fp in page_text for fp in FALSE_POSITIVES)
            confidence = "low" if fp_found else "medium"
            return True, "unknown", confidence, f"CTA text: '{cta}'"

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

    high_fit = ["sales", "marketing", "crm", "devtool", "hr", "fintech", "martech", "revenue"]
    if any(h in category for h in high_fit):
        score += 2

    if any(s in stage for s in ["series a", "series b", "series c"]):
        score += 2
    elif "seed" in stage:
        score += 1

    try:
        emp = int("".join(filter(str.isdigit, size.split("-")[0])))
        if 50 <= emp <= 500:
            score += 1
    except Exception:
        pass

    return min(score, 5)


def scan_company(row, delay=True):
    """Scan a single company row and return a result dict."""
    name = row.get("name", "").strip()
    url = row.get("url", "").strip()

    if not url:
        return None

    html, final_url = fetch(url)

    if not html:
        result = {
            "name": name, "url": url, "final_url": str(final_url),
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
            "name": name, "url": url, "final_url": str(final_url),
            "has_demo": "yes" if has_demo else "no",
            "demo_tool": tool, "confidence": confidence,
            "signal_found": signal,
            "priority": priority,
            "category": row.get("category", ""),
            "stage": row.get("stage", ""),
            "employees": row.get("employees", ""),
            "notes": ""
        }

    if delay:
        time.sleep(random.uniform(0.8, 1.8))

    return result
