import { Router } from 'express'
import { getRecalledSuppliers, getRecallSummary, getRecallBlast } from '../queries/recalls.js'
import { wrap } from './util.js'

/**
 * GET /api/recalls                  — every defective supplier with blast radius (Q1 family)
 * GET /api/recalls/:supplierId      — blast summary + bounded list of affected owners
 */
const router = Router()

const BLAST_LIMIT = 100

router.get(
  '/',
  wrap(async (_req, res) => {
    const suppliers = await getRecalledSuppliers()
    res.json({ status: 'ok', suppliers })
  }),
)

router.get(
  '/:supplierId',
  wrap(async (req, res) => {
    const summary = await getRecallSummary(req.params.supplierId)
    if (!summary || (summary.parts === 0 && summary.models === 0)) {
      res
        .status(404)
        .json({ status: 'error', message: `No recall data for supplier "${req.params.supplierId}"` })
      return
    }
    const blast = await getRecallBlast(req.params.supplierId, { limit: BLAST_LIMIT })
    res.json({ status: 'ok', summary, blast, limit: BLAST_LIMIT })
  }),
)

export default router