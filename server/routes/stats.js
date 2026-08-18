import { Router } from 'express'
import { getDatasetStats } from '../queries/stats.js'
import { wrap } from './util.js'

/**
 * GET /api/stats — dashboard card numbers (Q3).
 */
const router = Router()

router.get(
  '/',
  wrap(async (_req, res) => {
    const { byLabel, recalls, recalledEdges } = await getDatasetStats()
    const counts = Object.fromEntries(byLabel.map((row) => [row.label, row.total]))
    res.json({
      status: 'ok',
      manufacturers: counts.Manufacturer ?? 0,
      models: counts.CarModel ?? 0,
      parts: counts.Part ?? 0,
      suppliers: counts.Supplier ?? 0,
      owners: counts.Owner ?? 0,
      recalls,
      recalledEdges,
    })
  }),
)

export default router