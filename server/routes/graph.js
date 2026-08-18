import { Router } from 'express'
import { getNeighborhood, getExplorerSeed } from '../queries/graph.js'
import { wrap } from './util.js'

/**
 * GET /api/graph/seed      — starting node for the explorer
 * GET /api/graph/:id       — one node's 1-hop neighborhood (Q8)
 */
const router = Router()

router.get(
  '/seed',
  wrap(async (_req, res) => {
    const seed = await getExplorerSeed()
    if (!seed) {
      res.status(404).json({ status: 'error', message: 'No car models in the graph yet' })
      return
    }
    res.json({ status: 'ok', node: seed })
  }),
)

router.get(
  '/:id',
  wrap(async (req, res) => {
    const [node] = await getNeighborhood(req.params.id)
    if (!node) {
      res.status(404).json({ status: 'error', message: `No node with id "${req.params.id}"` })
      return
    }
    res.json({ status: 'ok', node })
  }),
)

export default router