import { useCallback, useEffect, useRef, useState } from 'react'

export type ApiPhase = 'loading' | 'error' | 'ready'

export interface ApiState<T> {
  phase: ApiPhase
  data: T | null
  message: string
  retry: () => void
}

/**
 * One hook, every view: turns a fetch into the app's four standard states.
 *   loading → skeleton UI
 *   error   → degraded banner with Retry
 *   ready   → content (or a friendly empty state — the views decide)
 *
 * The caller passes a stable fetcher (useCallback) and its deps; the hook
 * re-fetches whenever the deps change (e.g. a different :id route param).
 */
export function useApi<T>(fetcher: () => Promise<T>, deps: unknown[], skip = false): ApiState<T> {
  const [phase, setPhase] = useState<ApiPhase>('loading')
  const [data, setData] = useState<T | null>(null)
  const [message, setMessage] = useState('')
  const token = useRef(0)

  const load = useCallback(() => {
    const myToken = ++token.current
    setPhase('loading')
    setMessage('')
    fetcher()
      .then((value) => {
        if (token.current === myToken) {
          setData(value)
          setPhase('ready')
        }
      })
      .catch((err) => {
        if (token.current === myToken) {
          setData(null)
          setMessage(err instanceof Error ? err.message : 'Something went wrong')
          setPhase('error')
        }
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => {
    if (skip) return
    load()
    return () => {
      token.current += 1
    }
  }, [load, skip])

  return { phase, data, message, retry: load }
}