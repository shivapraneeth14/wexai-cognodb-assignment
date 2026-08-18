import { Router } from 'express'
import { listModels, getModelDetail } from '../queries/models.js'
import { wrap } from './util.js'

/**
 * GET /api/models          — flat list for browsing
 * GET /api/models/:id      — full detail: manufacturer, parts, suppliers, owner count (Q5)
 */
const router = Router()

router.get(
  '/',
  wrap(async (_req, res) => {
    const models = await listModels()
    res.json({ status: 'ok', models })
  }),
)

router.get(
  '/:id',
  wrap(async (req, res) => {
    const detail = await getModelDetail(req.params.id)
    if (!detail) {
      res.status(404).json({ status: 'error', message: `No car model with id "${req.params.id}"` })
      return
    }
    res.json({ status: 'ok', ...detail })
  }),
)

export default router