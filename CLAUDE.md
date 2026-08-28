# CLAUDE.md — Clinical Narrative Generator (Project 1)

## What this is
Portfolio project 1 of 3 (clinical-study-team-tools theme). Takes structured
clinical trial data (CDISC SDTM AE + DM domains, synthetic pilot data) and
uses a single Claude API call to draft a safety-narrative write-up for a
selected adverse event — the kind a safety reviewer writes by hand.


## Stack
- Frontend: React + Vite + TypeScript + Tailwind CSS. Deployed on Vercel (free).
- Backend: FastAPI (Python). Deployed on Render (free tier — 15-min spin-down,
  cold starts on first request after idle).
- No database — SDTM data loaded from static CSV files at startup.
- AI: Claude API, one call per narrative (no agent loop needed for this project).
- Dev environment: native Windows (no WSL2). Node v24, Python 3.14, npm 11, git 2.53.

## Data
- Source: CDISC SDTM/ADaM Pilot Project (public), AE and DM domains.
  https://github.com/cdisc-org/sdtm-adam-pilot-project
- Original files are .xpt (SAS Transport format) — converted once to CSV
  via a Python script (pandas + pyreadstat) and committed to /backend/data/.
- Synthetic data — safe to use, no PHI/real patient data involved.

## Repo structure
/frontend  — Vite + React + TS + Tailwind app
/backend   — FastAPI app, /backend/data/ holds converted CSVs
/README.md — top-level, written at end of project

## Conventions
- Keep the Claude API call for narrative generation isolated in one clearly
  named module/function — this is the part interviewers will ask about, so
  it should be easy to point to and explain.
- No secrets committed — .env for API keys, .env.example checked in instead.
- Zero budget beyond Claude API tokens — flag anything that would need a
  paid tier or service before adding it.

## Status
Scaffolding — see project owner for current step.
