interface StatCardProps {
  icon: string
  label: string
  value: number | string
  hint?: string
  accent?: string
}

/** Dashboard stat card (part of the Q3 numbers grid). */
export default function StatCard({ icon, label, value, hint, accent }: StatCardProps) {
  return (
    <div className="rounded-2xl border border-steel-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md dark:border-night-800 dark:bg-night-800">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-widest text-steel-400 dark:text-steel-300">
          {label}
        </p>
        <span className="text-xl" aria-hidden>
          {icon}
        </span>
      </div>
      <p className={`mt-2 font-display text-3xl font-bold ${accent ?? 'text-steel-900 dark:text-white'}`}>
        {typeof value === 'number' ? value.toLocaleString() : value}
      </p>
      {hint ? <p className="mt-1 text-xs text-steel-400 dark:text-steel-300">{hint}</p> : null}
    </div>
  )
}