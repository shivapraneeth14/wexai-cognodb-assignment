import { Router } from 'express'
import { searchAll } from '../queries/search.js'
import { wrap } from './util.js'

/**
 * GET /api/search?q= — global type-ahead search (Q4).
 */
const router = Router()

router.get(
  '/',
  wrap(async (req, res) => {
    const q = (req.query.q ?? '').toString().trim()
    if (!q) {
      res.status(400).json({ status: 'error', message: 'Missing query parameter "q"' })
      return
    }
    const results = await searchAll(q)
    res.json({ status: 'ok', results })
  }),
)

export default router