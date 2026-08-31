import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { fetchNarrative } from '../api'
import { severityClasses } from '../severity'
import type { NarrativeResponse } from '../types'

interface NarrativeDetailProps {
  eventId: string
  onBack: () => void
}

function FactRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex gap-2 py-1">
      <dt className="w-32 shrink-0 text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </dt>
      <dd className="text-sm text-slate-800">{value || '—'}</dd>
    </div>
  )
}

export function NarrativeDetail({ eventId, onBack }: NarrativeDetailProps) {
  const [data, setData] = useState<NarrativeResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [regenerating, setRegenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    setData(null)
    fetchNarrative(eventId)
      .then((res) => {
        if (!cancelled) setData(res)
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
  }, [eventId])

  async function handleRegenerate() {
    setRegenerating(true)
    setError(null)
    try {
      const res = await fetchNarrative(eventId, true)
      setData(res)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setRegenerating(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl p-6">
      <button
        type="button"
        onClick={onBack}
        className="text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        ← Back to list
      </button>

      <h1 className="mt-3 font-mono text-lg font-bold text-slate-900">{eventId}</h1>

      {loading && (
        <p className="mt-8 animate-pulse text-slate-500">Generating narrative… (this can take a few seconds)</p>
      )}

      {error && !loading && (
        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
          <p className="font-semibold">Something went wrong</p>
          <p className="text-sm">{error}</p>
        </div>
      )}

      {data && (
        <>
          <div className="mt-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-400">
              Structured facts
            </h2>
            <dl className="divide-y divide-slate-100">
              <FactRow
                label="Patient"
                value={[
                  data.facts.age != null ? `${data.facts.age} yrs` : null,
                  data.facts.sex,
                  data.facts.arm,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              />
              <FactRow label="Event" value={data.facts.AEDECOD} />
              <FactRow label="Body system" value={data.facts.AEBODSYS} />
              <FactRow
                label="Severity"
                value={
                  data.facts.AESEV ? (
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${severityClasses(
                        data.facts.AESEV,
                      )}`}
                    >
                      {data.facts.AESEV}
                    </span>
                  ) : null
                }
              />
              <FactRow
                label="Seriousness"
                value={
                  data.facts.is_serious ? (
                    <span className="text-red-700">
                      Serious — {data.facts.serious_criteria.join(', ')}
                    </span>
                  ) : (
                    'Not serious'
                  )
                }
              />
              <FactRow label="Causality" value={data.facts.AEREL} />
              <FactRow label="Outcome" value={data.facts.AEOUT} />
            </dl>
          </div>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400">
                Generated narrative
              </h2>
              <span className="text-xs text-slate-400">
                {data.cached ? 'cached' : 'freshly generated'}
              </span>
            </div>
            <div className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-5 leading-relaxed text-slate-800 shadow-sm">
              {data.narrative}
            </div>
          </div>

          <button
            type="button"
            onClick={handleRegenerate}
            disabled={regenerating}
            className="mt-4 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {regenerating ? 'Regenerating…' : 'Regenerate'}
          </button>
        </>
      )}
    </div>
  )
}
