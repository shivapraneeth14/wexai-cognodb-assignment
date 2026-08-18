interface EmptyStateProps {
  icon?: string
  title: string
  description?: string
}

/** Friendly empty state — shown when a query legitimately returns nothing. */
export default function EmptyState({ icon = '🔍', title, description }: EmptyStateProps) {
  return (
    <div className="rounded-2xl border border-dashed border-steel-300 bg-white/60 p-8 text-center dark:border-night-800 dark:bg-night-800/40">
      <p className="text-3xl" aria-hidden>
        {icon}
      </p>
      <h3 className="mt-2 font-display text-base font-semibold text-steel-700 dark:text-steel-200">
        {title}
      </h3>
      {description ? (
        <p className="mx-auto mt-1 max-w-sm text-sm text-steel-500 dark:text-steel-300">
          {description}
        </p>
      ) : null}
    </div>
  )
}