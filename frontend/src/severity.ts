/** Tailwind classes for a severity pill: mild=gray, moderate=amber, severe=red. */
export function severityClasses(severity: string | null | undefined): string {
  switch ((severity ?? '').toUpperCase()) {
    case 'MILD':
      return 'bg-slate-100 text-slate-700 ring-1 ring-slate-200'
    case 'MODERATE':
      return 'bg-amber-100 text-amber-800 ring-1 ring-amber-300'
    case 'SEVERE':
      return 'bg-red-100 text-red-800 ring-1 ring-red-300'
    default:
      return 'bg-slate-100 text-slate-500 ring-1 ring-slate-200'
  }
}
