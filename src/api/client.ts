export class ApiError extends Error {
  readonly status: number
  readonly body: unknown

  constructor(message: string, status: number, body: unknown = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }
}

/**
 * Small typed wrapper around fetch.
 * - All calls go to /api/... (same origin in production; proxied by Vite in dev)
 * - A hard timeout aborts slow requests so a dead backend never hangs the UI
 * - Non-2xx responses become ApiError with the server's JSON body attached
 */
export async function getJSON<T>(path: string, timeoutMs = 15_000): Promise<T> {
  const res = await fetch(path, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
  })
  const body = await res.json().catch(() => null)
  if (!res.ok) {
    const serverMessage = (body as { message?: string } | null)?.message
    const message =
      serverMessage ??
      (res.status >= 500
        ? "Can't reach the API server — is it running?"
        : `Request failed (${res.status})`)
    throw new ApiError(message, res.status, body)
  }
  return body as T
}