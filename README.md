# Clinical Narrative Generator

An AI tool that drafts clinical safety narratives — the kind a safety
reviewer writes by hand for each adverse event — from structured clinical
trial data, using a single carefully-designed Claude API call per narrative.

**Live app:** https://clinical-narrative-generator.vercel.app
**API:** https://clinical-narrative-generator.onrender.com
(hosted on Render's free tier — the first request after ~15 minutes of
inactivity takes 20-30 seconds to wake up; this is a known free-tier
tradeoff, not a bug)

## What it does

Loads 1,191 adverse event records (with matched patient demographics) from
a real, public clinical trial dataset, and lets you browse, search, and
filter them. Selecting any event generates a structured, regulatory-style
safety narrative on demand via the Claude API — grounded strictly in the
underlying data, with an explicit instruction set designed to prevent the
model from filling gaps with plausible-sounding but fabricated detail.

## Tech stack

- **Frontend:** React + Vite + TypeScript + Tailwind CSS, deployed on Vercel
- **Backend:** FastAPI (Python), deployed on Render
- **AI:** Claude API, one call per narrative — no agent loop, the design
  challenge here was prompt structure, not orchestration
- **Data:** static CSV, loaded at startup — no database (see "Deliberate
  scope decisions" below)

## Data source

[CDISC SDTM/ADaM Pilot Project](https://github.com/cdisc-org/sdtm-adam-pilot-project)
(public) — Adverse Events (AE) and Demographics (DM) domains from a
synthetic Alzheimer's trial. This is standardized, publicly published
synthetic data, not real patient information.

## How narrative generation actually works

Two design decisions worth calling out, both aimed at the same goal —
making the output trustworthy, not just plausible:

**Seriousness is computed, never asked of the model.** The dataset's own
"serious event" summary flag (AESER) turned out to be unreliable — only 3
of 1,191 events are flagged AESER=Y, while the individual regulatory
criteria (hospitalization, life-threatening, death, disability, etc.) are
met by dozens of events the summary flag misses entirely, including all 3
deaths in the dataset. The backend derives seriousness directly from those
underlying criteria columns and hands the *result* to the model as ground
truth — the model is never shown the unreliable flag and never asked to
reconcile the discrepancy itself.

**Missing data is stated, not filled in.** Several fields (e.g., action
taken in response to an event) are empty for every record in this dataset.
The prompt explicitly instructs the model to say a data point wasn't
captured in the source rather than infer or omit it silently — the
narrative should never read as more complete than the underlying data
actually is.

Generated narratives are cached per event to avoid re-paying for an
identical API call on every page view; a "Regenerate" button forces a
fresh call when wanted.

## Deliberate scope decisions

- **No database.** Data is static and small enough that a CSV loaded at
  startup is simpler and equally correct — a real design choice, not a
  shortcut (Project 2 in this portfolio series uses Postgres deliberately,
  once the data actually calls for it).
- **No user data upload.** Considered this explicitly — the code is
  currently coupled to CDISC SDTM's standard AE/DM column names, so even
  "upload another SDTM-conformant file" would need real validation (missing
  columns, missing demographic data, partial schema coverage), and a
  general "upload any clinical data" version opens real PHI/compliance
  questions that are disproportionate to what this demo needs to prove.
  Scoped out deliberately rather than left unconsidered.

## Known limitations

- Render's free tier spins down after ~15 minutes idle (cold start on
  first request)
- The narrative cache is in-memory and resets on every backend restart —
  fine for a demo, would need persistence (disk or Redis) for real use
- The `/narrative/{event_id}` endpoint has no auth or rate limiting —
  acceptable for a portfolio demo on an unlisted URL, not for production

## What I'd improve next

- Add basic rate limiting on the narrative endpoint
- Persist the narrative cache across restarts
- Support uploading additional SDTM-conformant AE/DM datasets, with real
  schema validation and clear error messages on malformed input
- Add automated tests around the seriousness-derivation logic specifically,
  since it's the part most load-bearing for narrative accuracy

## Running locally

Backend:
```
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
# add ANTHROPIC_API_KEY to a .env file (see .env.example)
python -m uvicorn main:app --reload --port 8000
```

Frontend:
```
cd frontend
npm install
# add VITE_API_BASE_URL=http://localhost:8000 to a .env file (see .env.example)
npm run dev
```
