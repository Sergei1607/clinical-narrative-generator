// Shapes returned by the FastAPI backend.

/** One row from GET /events. */
export interface EventSummary {
  event_id: string
  usubjid: string
  aeseq: number
  term: string
  body_system: string
  severity: string
  is_serious: boolean
  outcome: string
  onset_date: string | null
}

/** The `facts` object inside GET /narrative/{event_id}. */
export interface EventFacts {
  age: number | null
  sex: string | null
  race: string | null
  ethnic: string | null
  arm: string | null
  AEDECOD: string | null
  AEBODSYS: string | null
  AESEV: string | null
  AESTDTC: string | null
  AESTDY: number | null
  AEREL: string | null
  AEOUT: string | null
  AEENDTC: string | null
  is_serious: boolean
  serious_criteria: string[]
  action_taken: string | null
}

/** Full response from GET /narrative/{event_id}. */
export interface NarrativeResponse {
  event_id: string
  narrative: string
  facts: EventFacts
  cached: boolean
}
