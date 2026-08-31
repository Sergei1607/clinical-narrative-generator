import { useEffect, useMemo, useState } from 'react'
import { fetchEvents } from '../api'
import { severityClasses } from '../severity'
import type { EventSummary } from '../types'

interface EventListProps {
  onSelectEvent: (eventId: string) => void
}

const SEVERITY_OPTIONS = ['All', 'Mild', 'Moderate', 'Severe'] as const
type SeverityOption = (typeof SEVERITY_OPTIONS)[number]

export function EventList({ onSelectEvent }: EventListProps) {
  const [events, setEvents] = useState<EventSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Client-side filter controls.
  const [search, setSearch] = useState('')
  const [severity, setSeverity] = useState<SeverityOption>('All')
  const [seriousOnly, setSeriousOnly] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    fetchEvents()
      .then((data) => {
        if (!cancelled) setEvents(data)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return events.filter((e) => {
      if (seriousOnly && !e.is_serious) return false
      if (severity !== 'All' && e.severity.toUpperCase() !== severity.toUpperCase()) {
        return false
      }
      if (q) {
        const haystack = `${e.term} ${e.body_system} ${e.usubjid}`.toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })
  }, [events, search, severity, seriousOnly])

  if (loading) {
    return <p className="p-8 text-slate-500">Loading events…</p>
  }

  if (error) {
    return (
      <div className="m-8 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
        <p className="font-semibold">Could not load events</p>
        <p className="text-sm">{error}</p>
        <p className="mt-2 text-sm text-red-600">
          Is the backend running at <code>{import.meta.env.VITE_API_BASE_URL}</code>?
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl p-6">
      <h1 className="text-2xl font-bold text-slate-900">Adverse Events</h1>
      <p className="mt-1 text-sm text-slate-500">
        {filtered.length} of {events.length} events
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search term, body system, subject…"
          className="w-72 rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none"
        />
        <select
          value={severity}
          onChange={(e) => setSeverity(e.target.value as SeverityOption)}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none"
        >
          {SEVERITY_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt === 'All' ? 'All severities' : opt}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={seriousOnly}
            onChange={(e) => setSeriousOnly(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300"
          />
          Serious only
        </label>
      </div>

      <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Subject</th>
              <th className="px-4 py-3">Term</th>
              <th className="px-4 py-3">Body system</th>
              <th className="px-4 py-3">Severity</th>
              <th className="px-4 py-3">Outcome</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((e) => (
              <tr
                key={e.event_id}
                onClick={() => onSelectEvent(e.event_id)}
                className="cursor-pointer hover:bg-slate-50"
              >
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">
                  {e.usubjid}
                </td>
                <td className="px-4 py-3 font-medium text-slate-900">
                  <span className="flex items-center gap-2">
                    {e.term}
                    {e.is_serious && (
                      <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                        Serious
                      </span>
                    )}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600">{e.body_system}</td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${severityClasses(
                      e.severity,
                    )}`}
                  >
                    {e.severity}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600">{e.outcome}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                  No events match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
