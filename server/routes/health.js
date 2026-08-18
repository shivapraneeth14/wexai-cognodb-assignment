import { Router } from 'express'
import { checkDatabase } from '../db.js'

/**
 * GET /api/health
 * Reachability probe for the database. The UI polls this to decide between
 * the live view and the degraded-state view. Always answers — a down
 * database returns a 503 with a clean { status: "degraded" } body.
 */
const router = Router()

router.get('/', async (_req, res) => {
  const db = await checkDatabase()
  if (db.ok) {
    res.json({ status: 'ok', database: db.message })
  } else {
    res.status(503).json({ status: 'degraded', message: 'Database unreachable', detail: db.message })
  }
})

export default router