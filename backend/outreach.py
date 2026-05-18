"""
Outreach generation — AI-powered via OpenRouter, with template fallback.

OpenRouter is OpenAI-compatible. Set OPENROUTER_API_KEY in .env to enable AI.
Model defaults to openai/gpt-4o-mini — change OPENROUTER_MODEL to use any
model from https://openrouter.ai/models (e.g. anthropic/claude-3.5-sonnet).
"""

import asyncio
import os
import re
import json
import requests
from dotenv import load_dotenv

load_dotenv()

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY", "")
OPENROUTER_MODEL = os.getenv("OPENROUTER_MODEL", "openai/gpt-4o-mini")
OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1"


def ai_enabled():
    return bool(OPENROUTER_API_KEY)


def generate_outreach_template(company: dict) -> dict:
    """Intelligent template-based fallback when no API key is set."""
    name = company.get("name", "your team")
    category = (company.get("category") or "SaaS").strip()
    stage = (company.get("stage") or "").strip()
    url = company.get("url", "")

    category_lower = category.lower()

    if any(k in category_lower for k in ["sales", "crm", "revenue"]):
        pain = "leads dropping off before they ever talk to your sales team"
        hook = "interactive demos shorten sales cycles by letting prospects self-qualify"
    elif any(k in category_lower for k in ["market", "martech", "growth"]):
        pain = "visitors bouncing before they understand what you actually do"
        hook = "interactive demos convert top-of-funnel traffic into engaged leads"
    elif any(k in category_lower for k in ["dev", "engineer", "infra", "platform"]):
        pain = "technical buyers who want to try before committing to a call"
        hook = "developers self-explore your product without waiting for a demo call"
    elif any(k in category_lower for k in ["hr", "people", "talent"]):
        pain = "procurement committees who need to see value before buying"
        hook = "interactive demos give every stakeholder a hands-on experience"
    elif any(k in category_lower for k in ["fin", "payment", "billing"]):
        pain = "prospects who don't trust what they can't touch"
        hook = "interactive demos build confidence before the first conversation"
    else:
        pain = "visitors who leave before experiencing your product's value"
        hook = "interactive demos make your product the sales pitch"

    stage_line = ""
    if stage:
        stage_line = f" At the {stage} stage, every inbound conversion counts."

    email_subject = f"One thing missing from {name}'s site"
    email_body = f"""Hi,

I was on {url or name + ".com"} and noticed you don't have an interactive product demo — just {pain}.{stage_line}

At Storylane, we help {category} teams build self-serve demos in under 30 minutes. No engineering. Visitors {hook}.

5,000+ SaaS companies use us. Happy to show you a live example from your space — worth 15 mins?

Best,
[Your name]"""

    linkedin_msg = f"""Hey — checked out {name}, really interesting product.

One thing I noticed: no interactive demo on your site. For {category} tools, that's usually leaving conversions on the table — {pain}.

I work at Storylane (demo automation, 5K+ customers). Built one for a similar company in your space last week. Mind if I share it?"""

    return {
        "email_subject": email_subject,
        "email_body": email_body.strip(),
        "linkedin_message": linkedin_msg.strip(),
        "generated_by": "template",
    }


async def generate_outreach_for_company(
    company: dict,
    api_key: str = None,
    model: str = None,
) -> dict:
    """
    Generate personalized outreach via OpenRouter.
    api_key / model passed from the request take priority over env vars.
    Falls back to smart template if no key is available anywhere.
    """
    effective_key = api_key or OPENROUTER_API_KEY
    effective_model = model or OPENROUTER_MODEL

    if not effective_key:
        return generate_outreach_template(company)

    name = company.get("name", "Unknown")
    category = (company.get("category") or "SaaS").strip()
    stage = (company.get("stage") or "unknown").strip()
    employees = (company.get("employees") or "unknown")
    url = company.get("url", "")

    prompt = f"""You are a growth marketer at Storylane — an interactive demo platform used by 5,000+ B2B SaaS companies, $10M+ ARR.

Target company:
- Name: {name}
- Website: {url}
- Category: {category}
- Funding stage: {stage}
- Employees: {employees}

This company has NO interactive product demo on their site. That's the gap you're calling out.

Write personalized outreach. Return ONLY valid JSON with these exact keys:
{{
  "email_subject": "(specific, curiosity-driving, 6-10 words)",
  "email_body": "(100-130 words. Mention the specific gap. Reference their category. Specific pain. End with a soft CTA. No filler openers.)",
  "linkedin_message": "(60-80 words. Casual but sharp. Reference something specific about their company or category.)"
}}

Rules:
- Never use: hope this finds you, I came across, just wanted to
- Be specific to their {category} use case and {stage} stage
- Sound like a human, not a bot
- The outreach is from a Storylane employee to a prospect"""

    def _call_openrouter():
        resp = requests.post(
            f"{OPENROUTER_BASE_URL}/chat/completions",
            headers={
                "Authorization": f"Bearer {effective_key}",
                "HTTP-Referer": "https://github.com/demo-gap-finder",
                "X-Title": "Demo Gap Finder",
                "Content-Type": "application/json",
            },
            json={
                "model": effective_model,
                "messages": [{"role": "user", "content": prompt}],
                "temperature": 0.75,
            },
            timeout=30,
        )
        resp.raise_for_status()
        return resp.json()

    try:
        loop = asyncio.get_event_loop()
        data = await loop.run_in_executor(None, _call_openrouter)

        raw = data["choices"][0]["message"]["content"]

        # Extract JSON — some models wrap it in ```json ... ``` fences
        json_match = re.search(r'\{[\s\S]*\}', raw, re.DOTALL)
        if not json_match:
            raise ValueError(f"Model returned no JSON. Raw: {raw[:300]}")

        result = json.loads(json_match.group())
        result["generated_by"] = "ai"
        result["model"] = effective_model
        return result

    except Exception as e:
        fallback = generate_outreach_template(company)
        fallback["error"] = str(e)
        return fallback
