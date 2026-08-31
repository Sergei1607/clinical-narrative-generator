"""Load the converted SDTM AE/DM CSVs and assemble the context for one event.

The CSVs are read once at import time into module-level DataFrames. An "event"
is one adverse-event record, keyed by ``{USUBJID}_{AESEQ}`` (subject id +
the AE sequence number within that subject), e.g. ``01-701-1015_3``.
"""

from pathlib import Path

import numpy as np
import pandas as pd

DATA_DIR = Path(__file__).resolve().parents[1] / "data"

# Which SDTM seriousness-criteria flags map to which plain-English reason.
# An event is "serious" if any of these flags is "Y" (or the outcome is fatal).
SERIOUS_CRITERIA = {
    "AESDTH": "results in death",
    "AESLIFE": "life-threatening",
    "AESHOSP": "requires or prolongs hospitalization",
    "AESDISAB": "persistent or significant disability/incapacity",
    "AESCONG": "congenital anomaly/birth defect",
    "AESCAN": "cancer",
}


class EventNotFoundError(Exception):
    """Raised when an event_id has no matching AE row (or no matching subject)."""


ae_df = pd.read_csv(DATA_DIR / "ae.csv", dtype=str)
dm_df = pd.read_csv(DATA_DIR / "dm.csv", dtype=str)


def _clean(value):
    """Normalise pandas/numpy missing values to None; leave everything else as-is."""
    if value is None or (isinstance(value, float) and np.isnan(value)):
        return None
    if pd.isna(value):
        return None
    return value


def _parse_seq(raw: str) -> str:
    """AESEQ is stored like '3.0' in the CSV; accept '3' or '3.0' from the caller."""
    try:
        return str(int(float(raw)))
    except (TypeError, ValueError):
        return raw


def get_event(event_id: str) -> dict:
    """Return a flat dict of the facts needed to draft a narrative for one event.

    Raises EventNotFoundError (which the API layer turns into a 404) if the
    event_id is malformed, the AE record is missing, or the subject has no DM row.
    """
    if "_" not in event_id:
        raise EventNotFoundError(
            f"event_id '{event_id}' must look like '{{USUBJID}}_{{AESEQ}}', e.g. '01-701-1015_3'"
        )

    usubjid, raw_seq = event_id.rsplit("_", 1)
    seq = _parse_seq(raw_seq)

    ae_matches = ae_df[
        (ae_df["USUBJID"] == usubjid)
        & (ae_df["AESEQ"].map(_parse_seq) == seq)
    ]
    if ae_matches.empty:
        raise EventNotFoundError(f"No adverse-event record for event_id '{event_id}'")
    ae = ae_matches.iloc[0]

    dm_matches = dm_df[dm_df["USUBJID"] == usubjid]
    if dm_matches.empty:
        raise EventNotFoundError(f"No demographics record for subject '{usubjid}'")
    dm = dm_matches.iloc[0]

    outcome = _clean(ae["AEOUT"])
    matched = [
        reason
        for flag, reason in SERIOUS_CRITERIA.items()
        if _clean(ae.get(flag)) == "Y"
    ]
    if outcome == "FATAL" and "results in death" not in matched:
        matched.append("results in death")

    age = _clean(dm["AGE"])
    study_day = _clean(ae["AESTDY"])
    return {
        # Demographics (DM)
        "age": int(float(age)) if age is not None else None,
        "sex": _clean(dm["SEX"]),
        "race": _clean(dm["RACE"]),
        "ethnic": _clean(dm["ETHNIC"]),
        "arm": _clean(dm["ARM"]),
        # Event (AE)
        "AEDECOD": _clean(ae["AEDECOD"]),
        "AEBODSYS": _clean(ae["AEBODSYS"]),
        "AESEV": _clean(ae["AESEV"]),
        "AESTDTC": _clean(ae["AESTDTC"]),
        "AESTDY": int(float(study_day)) if study_day is not None else None,
        "AEREL": _clean(ae["AEREL"]),
        "AEOUT": outcome,
        "AEENDTC": _clean(ae["AEENDTC"]),
        # Computed
        "is_serious": bool(matched),
        "serious_criteria": matched,
        # AEACN is entirely empty in this dataset - do not read it.
        "action_taken": None,
    }
