import type { EventSummary, NarrativeResponse } from './types'

const BASE_URL = import.meta.env.VITE_API_BASE_URL

export async function fetchEvents(): Promise<EventSummary[]> {
  const res = await fetch(`${BASE_URL}/events`)
  if (!res.ok) {
    throw new Error(`Could not load events (HTTP ${res.status})`)
  }
  return res.json()
}

export async function fetchNarrative(
  eventId: string,
  regenerate = false,
): Promise<NarrativeResponse> {
  const query = regenerate ? '?regenerate=true' : ''
  const res = await fetch(`${BASE_URL}/narrative/${eventId}${query}`)
  if (!res.ok) {
    throw new Error(`Could not generate narrative (HTTP ${res.status})`)
  }
  return res.json()
}
