import { useState } from 'react'
import { EventList } from './components/EventList'
import { NarrativeDetail } from './components/NarrativeDetail'

export default function App() {
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)

  return (
    <div className="min-h-screen bg-slate-50">
      {selectedEventId === null ? (
        <EventList onSelectEvent={setSelectedEventId} />
      ) : (
        <NarrativeDetail
          eventId={selectedEventId}
          onBack={() => setSelectedEventId(null)}
        />
      )}
    </div>
  )
}
