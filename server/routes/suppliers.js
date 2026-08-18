import { Router } from 'express'
import { getSupplierDetail, getSupplyTree, assembleSupplyTree } from '../queries/suppliers.js'
import { wrap } from './util.js'

/**
 * GET /api/suppliers/:id — supplier ego network: parts, reachable models,
 * primes and sub-contractors (Q7).
 * GET /api/suppliers/:id/tree — nested supply-chain tree (variable depth ≤ 3).
 */
const router = Router()

router.get(
  '/:id',
  wrap(async (req, res) => {
    const detail = await getSupplierDetail(req.params.id)
    if (!detail) {
      res.status(404).json({ status: 'error', message: `No supplier with id "${req.params.id}"` })
      return
    }
    res.json({ status: 'ok', ...detail })
  }),
)

router.get(
  '/:id/tree',
  wrap(async (req, res) => {
    const rows = await getSupplyTree(req.params.id)
    const tree = assembleSupplyTree(rows, req.params.id)
    res.json({ status: 'ok', tree })
  }),
)

export default router