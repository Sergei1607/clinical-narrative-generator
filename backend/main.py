import os

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.data import EventNotFoundError, get_event, list_events
from app.narrative import generate_narrative

load_dotenv()

# Comma-separated list of origins allowed to call this API (e.g. the deployed
# frontend URL on Render). Defaults to the local Vite dev server.
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.environ.get("ALLOWED_ORIGINS", "http://localhost:5173").split(",")
    if origin.strip()
]

# event_id -> generated narrative text. Populated on first request for an event
# and reused until an explicit ?regenerate=true. Fine as a plain dict: the data
# is static and the process is single-instance on Render's free tier.
_narrative_cache: dict[str, str] = {}

app = FastAPI(title="Clinical Narrative Generator API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/events")
def events() -> list[dict]:
    """Compact summary of every adverse-event record, for the list view."""
    return list_events()


@app.get("/narrative/{event_id}")
def narrative(event_id: str, regenerate: bool = False) -> dict:
    """Draft a safety narrative for one adverse event, keyed by {USUBJID}_{AESEQ}.

    The narrative is cached per event_id after the first call. Pass
    ?regenerate=true to force a fresh Anthropic call and overwrite the cache.
    """
    try:
        facts = get_event(event_id)
    except EventNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    served_from_cache = not regenerate and event_id in _narrative_cache
    if served_from_cache:
        text = _narrative_cache[event_id]
    else:
        text = generate_narrative(facts)
        _narrative_cache[event_id] = text

    return {
        "event_id": event_id,
        "narrative": text,
        "facts": facts,
        "cached": served_from_cache,
    }
