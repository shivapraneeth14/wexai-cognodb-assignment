import app from '../server/app.js'

/**
 * Vercel serverless entry point.
 * Vercel routes every /api/* request here (see vercel.json). When run
 * locally with `npm run dev`, the same file boots a normal long-running
 * server on port 3001.
 */
const PORT = process.env.PORT || 3001

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`RecallPulse API listening on http://localhost:${PORT}`)
  })
}

export default app