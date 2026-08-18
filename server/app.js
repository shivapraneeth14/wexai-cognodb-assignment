import express from 'express'
import cors from 'cors'
import healthRouter from './routes/health.js'
import statsRouter from './routes/stats.js'
import modelsRouter from './routes/models.js'
import recallsRouter from './routes/recalls.js'
import partsRouter from './routes/parts.js'
import suppliersRouter from './routes/suppliers.js'
import searchRouter from './routes/search.js'
import graphRouter from './routes/graph.js'

/**
 * Express application — assembled here and exported.
 * - On Vercel, api/index.js re-exports this app as the serverless function.
 * - Locally, the dev script boots the same file.
 * Exactly one code path in both environments.
 */
const app = express()

app.use(cors())
app.use(express.json())

// Feature routes. Each is added as its step lands.
app.use('/api/health', healthRouter)
app.use('/api/stats', statsRouter)
app.use('/api/models', modelsRouter)
app.use('/api/recalls', recallsRouter)
app.use('/api/parts', partsRouter)
app.use('/api/suppliers', suppliersRouter)
app.use('/api/search', searchRouter)
app.use('/api/graph', graphRouter)

// Anything else under /api is a client bug — answer with clean JSON, not HTML.
app.use('/api', (_req, res) => {
  res.status(404).json({ status: 'error', message: 'Unknown API route' })
})

// Last-resort error handler: never leak a stack trace to the browser.
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('[api] unhandled error:', err)
  res.status(500).json({ status: 'error', message: 'Unexpected server error' })
})

export default app