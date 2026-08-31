from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.data import EventNotFoundError, get_event
from app.narrative import generate_narrative

app = FastAPI(title="Clinical Narrative Generator API")

# Allow the Vite dev server to call this API during local development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/narrative/{event_id}")
def narrative(event_id: str) -> dict:
    """Draft a safety narrative for one adverse event, keyed by {USUBJID}_{AESEQ}."""
    try:
        facts = get_event(event_id)
    except EventNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    return {
        "event_id": event_id,
        "narrative": generate_narrative(facts),
        "facts": facts,
    }
