# Demo Gap Finder

> Find SaaS companies without interactive demos — and generate personalized outreach for each one.

Built as a prospect intelligence tool for [Storylane](https://storylane.io). Scans company websites for interactive demo tools (Storylane, Navattic, Arcade, Reprise, Walnut, and 7 more), scores prospects by fit, and generates AI-personalized cold email + LinkedIn outreach per prospect.

---

## What it does

1. **Upload a CSV** of companies (name + URL, optional: category, stage, employees)
2. **Live scan** — each company is checked in real-time for demo tool fingerprints
3. **Results dashboard** — prospects ranked by priority, demo tool market share chart, priority distribution
4. **AI outreach** — click any prospect to get a personalized cold email + LinkedIn DM (GPT-4o-mini, or smart template fallback)
5. **Export CSV** — download the sorted results with all signals

---

## Quick Start

### 1. Backend

```bash
cd backend
pip install -r requirements.txt

# Optional: add your OpenAI key to enable AI outreach
cp .env.example .env
# edit .env and set OPENAI_API_KEY=sk-...

uvicorn main:app --reload --port 8000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## CSV Format

| Column | Required | Notes |
|--------|----------|-------|
| `name` | ✅ | Company name |
| `url` | ✅ | Homepage URL |
| `category` | Optional | Used for priority scoring + AI outreach personalization |
| `stage` | Optional | Seed / Series A / Series B / etc. |
| `employees` | Optional | Number (50–500 is sweet spot for Storylane) |

A `sample_companies.csv` with 20 SaaS companies is included.

---

## Demo tools detected

Storylane, Navattic, Arcade, Demoboost, Reprise, Walnut, Consensus, Demostack, Saleo, Tourial, Testbox, Supademo

Detection methods: iframe src, script tags, data attributes, CTA text signals.

---

## Priority Scoring (for prospects)

| Signal | Points |
|--------|--------|
| Category match (sales, CRM, martech, HR, fintech, devtools) | +2 |
| Series A/B/C stage | +2 |
| Seed stage | +1 |
| 50–500 employees | +1 |
| **Max score** | **5** |

---

## Tech Stack

- **Backend**: FastAPI + BeautifulSoup + OpenAI Python SDK
- **Frontend**: React + Vite + TailwindCSS + Recharts + Lucide
- **Real-time**: Server-Sent Events (SSE) for live scan progress
