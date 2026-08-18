import { Router } from 'express'
import { getPartDetail } from '../queries/parts.js'
import { wrap } from './util.js'

/**
 * GET /api/parts/:id — one part's ego network: models using it,
 * suppliers making it, frequently paired parts (Q6).
 */
const router = Router()

router.get(
  '/:id',
  wrap(async (req, res) => {
    const detail = await getPartDetail(req.params.id)
    if (!detail) {
      res.status(404).json({ status: 'error', message: `No part with id "${req.params.id}"` })
      return
    }
    res.json({ status: 'ok', ...detail })
  }),
)

export default router