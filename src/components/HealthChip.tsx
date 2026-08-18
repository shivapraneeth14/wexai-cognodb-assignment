import { useCallback, useEffect, useState } from 'react'
import { getJSON } from '../api/client'
import type { HealthResponse } from '../types'

type Status = 'checking' | 'ok' | 'degraded'

/**
 * Polls /api/health once on mount and renders one of the three states:
 * checking → connected / degraded (with a Retry button).
 * This is the app's first line of defense when CognoDB is unreachable —
 * the whole UI degrades gracefully instead of throwing errors everywhere.
 */
export default function HealthChip() {
  const [status, setStatus] = useState<Status>('checking')
  const [message, setMessage] = useState<string>('')

  const check = useCallback(async () => {
    setStatus('checking')
    setMessage('')
    try {
      const res = await getJSON<HealthResponse>('/api/health', 10_000)
      if (res.status === 'ok') {
        setStatus('ok')
        setMessage(res.database ?? 'connected')
      } else {
        setStatus('degraded')
        setMessage(res.message ?? 'Database unreachable')
      }
    } catch (err) {
      setStatus('degraded')
      setMessage(err instanceof Error ? err.message : 'Database unreachable')
    }
  }, [])

  useEffect(() => {
    void check()
  }, [check])

  return (
    <div
      role="status"
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${
        status === 'ok'
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-300'
          : status === 'checking'
            ? 'border-steel-200 bg-white text-steel-400 dark:border-night-800 dark:bg-night-800'
            : 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-500/10 dark:text-amber-300'
      }`}
    >
      {status === 'checking' ? (
        <>
          <span className="h-2 w-2 animate-pulse rounded-full bg-current" />
          Checking database…
        </>
      ) : status === 'ok' ? (
        <>
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Database connected
        </>
      ) : (
        <>
          <span className="h-2 w-2 rounded-full bg-amber-500" />
          {message}
          <button
            onClick={() => void check()}
            className="ml-1 rounded-full bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-800 transition-colors hover:bg-amber-500/25 dark:text-amber-200"
          >
            Retry
          </button>
        </>
      )}
    </div>
  )
}