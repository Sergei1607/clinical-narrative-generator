"""The one Claude API call in this project: draft a safety narrative for an event.

Kept deliberately small and self-contained so it's easy to point at and explain:
build a user message from the event-context dict, send it with a fixed system
prompt, return the model's text.
"""

import os

import anthropic
from dotenv import load_dotenv

load_dotenv()

MODEL = "claude-sonnet-5"

# Sent verbatim as the system prompt on every call.
SYSTEM_PROMPT = """\
You are drafting a clinical safety narrative for an adverse event, in the
style used in clinical study reports for regulatory submission. Given
structured data about one adverse event and the patient who experienced it,
write a narrative covering the following elements, combined into 2-4
flowing paragraphs of prose (no bullet points, no headers, no one paragraph
per element — group related elements together, e.g. patient context with
event description, causality with outcome):

1. Patient context: age, sex, race/ethnicity, and treatment arm.
2. The event: term, body system, severity, and onset (study day and date).
3. Clinical course after onset. If the action taken in response to the
   event is not present in the data, state plainly that this was not
   captured in the source data — do not guess or infer an action.
4. Whether the event met regulatory seriousness criteria, and which
   specific criteria applied (death, life-threatening, hospitalization,
   disability, congenital anomaly, cancer), based only on the seriousness
   criteria fields provided. Do not reference or rely on any general
   "serious event" summary flag.
5. The investigator's causality assessment in standard clinical phrasing
   (e.g., "assessed by the investigator as possibly related to study
   treatment").
6. The outcome, including resolution date if resolved, or that the event
   was ongoing/not resolved as of the data cutoff.
7. Close with one sentence summarizing the event overall.

Formatting rules:
- Begin directly with the patient descriptor (e.g., "A 63-year-old female
  enrolled in the placebo arm..."). Do not open with a meta-sentence such as
  "This narrative describes" or "This narrative concerns."
- State every date as "DD Month YYYY" (e.g., 12 October 2013), never as
  ISO format (YYYY-MM-DD), and keep this consistent throughout.

Ground every statement strictly in the data provided below. Do not invent,
infer, or assume any clinical history, prior conditions, or details not
present in the data. If a data point is genuinely missing, say so
explicitly rather than omitting it silently or guessing a plausible value.\
"""

# How each event_context key is labelled in the user message.
FIELD_LABELS = {
    "age": "Age",
    "sex": "Sex",
    "race": "Race",
    "ethnic": "Ethnicity",
    "arm": "Treatment arm",
    "AEDECOD": "Adverse event (preferred term)",
    "AEBODSYS": "Body system",
    "AESEV": "Severity",
    "AESTDTC": "Onset date",
    "AESTDY": "Onset study day",
    "AEREL": "Investigator causality assessment",
    "AEOUT": "Outcome",
    "AEENDTC": "Resolution date",
    "is_serious": "Serious (per criteria below)",
    "serious_criteria": "Seriousness criteria met",
    "action_taken": "Action taken with study treatment",
}


def format_event_context(event_context: dict) -> str:
    """Render the context dict as labelled 'Label: value' lines for the user message."""
    lines = []
    for key, label in FIELD_LABELS.items():
        if key not in event_context:
            continue
        value = event_context[key]
        if value is None:
            value = "not captured in source data"
        elif isinstance(value, list):
            value = ", ".join(value) if value else "none"
        elif isinstance(value, bool):
            value = "yes" if value else "no"
        lines.append(f"{label}: {value}")
    return "\n".join(lines)


def generate_narrative(event_context: dict) -> str:
    """Call Claude once and return the drafted narrative as plain text."""
    client = anthropic.Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

    user_message = (
        "Draft the safety narrative for the following adverse event.\n\n"
        + format_event_context(event_context)
    )

    response = client.messages.create(
        model=MODEL,
        max_tokens=1200,
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": user_message}],
    )

    return "".join(block.text for block in response.content if block.type == "text").strip()
