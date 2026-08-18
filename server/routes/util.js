/**
 * Wraps an async route handler so that a down/unreachable database always
 * answers with clean JSON — never a crash, never a raw stack trace.
 * (The final error handler in app.js is the backstop for everything else.)
 */
export function wrap(handler) {
  return async (req, res) => {
    try {
      await handler(req, res)
    } catch (err) {
      console.error(`[api] ${req.method} ${req.originalUrl} — ${err.message}`)
      res.status(503).json({ status: 'degraded', message: 'Database unreachable', detail: err.message })
    }
  }
}