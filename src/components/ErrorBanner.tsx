interface ErrorBannerProps {
  message?: string
  onRetry?: () => void
}

/**
 * The degraded-state view, used by every page when the database is
 * unreachable. Friendly, actionable, and never a blank screen.
 */
export default function ErrorBanner({ message, onRetry }: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-center dark:border-amber-900 dark:bg-amber-500/10"
    >
      <p className="text-3xl" aria-hidden>
        📡
      </p>
      <h2 className="mt-2 font-display text-lg font-semibold text-amber-900 dark:text-amber-200">
        Can't reach the live database
      </h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-amber-800 dark:text-amber-300">
        This page needs the CognoDB graph to answer. The rest of the app is
        still fine — this view just can't load right now.
        {message ? (
          <span className="mt-2 block break-words font-mono text-xs text-amber-700 dark:text-amber-400">
            {message}
          </span>
        ) : null}
      </p>
      {onRetry ? (
        <button
          onClick={onRetry}
          className="mt-4 rounded-full bg-amber-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-amber-700"
        >
          Retry
        </button>
      ) : null}
    </div>
  )
}