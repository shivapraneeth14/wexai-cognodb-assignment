/**
 * scripts/verify.js — proves the two headline queries (Q1, Q2) work
 * against the live CognoDB instance.
 *
 * Run with:  npm run verify     (reads .env.local)
 *
 * Prints:
 *   Q1 — recall blast radius for each defective supplier (the multi-hop query)
 *   Q2 — the shortest supply-chain path between two "cousin" models
 */
import { closeDriver } from '../server/db.js'
import {
  getRecalledSuppliers,
  getRecallSummary,
  getRecallBlast,
} from '../server/queries/recalls.js'
import {
  getModelPairsSharingParts,
  getShortestPathBetweenModels,
} from '../server/queries/models.js'

function renderPath(nodeLabels, nodeNames, relTypes) {
  let out = nodeNames[0]
  for (let i = 0; i < relTypes.length; i++) {
    out += ` --[${relTypes[i]}]--> ${nodeNames[i + 1]}`
  }
  return out
}

async function verifyQ1() {
  console.log('\n=== Q1: RECALL BLAST RADIUS — the multi-hop traversal (2+ hops) ===')
  const suppliers = await getRecalledSuppliers()
  console.log(`defective suppliers flagged: ${suppliers.length}`)

  for (const s of suppliers) {
    const summary = await getRecallSummary(s.id)
    console.log(`\n● ${s.name} (tier ${s.tier}, ${s.country}) — recalled since ${s.recalledSince}`)
    console.log(`  blast radius: ${summary.parts} parts → ${summary.models} models → ${summary.owners} owners`)

    const blast = await getRecallBlast(s.id, { limit: 12 })
    if (blast.length === 0) {
      console.log('  ⚠ no affected owners — expected some for defective suppliers')
    } else {
      console.log('  sample affected owners (hops = length of supplier→part path):')
      for (const row of blast.slice(0, 6)) {
        console.log(
          `   · ${row.owner} (${row.city}) owns a ${row.year} ${row.model} — affected via ${row.part} (${row.category}), ${row.hops} hop supplier→part`,
        )
      }
    }
  }
}

async function verifyQ2() {
  console.log('\n=== Q2: SHORTEST PATH BETWEEN TWO MODELS — awkward in SQL ===')
  const pairs = await getModelPairsSharingParts(3)
  if (pairs.length === 0) {
    console.log('  ⚠ no model pairs share ≥2 parts.')
    return
  }
  for (const pair of pairs) {
    const [path] = await getShortestPathBetweenModels(pair.fromId, pair.toId)
    if (!path) {
      console.log(`  ⚠ no supply-chain path found between "${pair.fromName}" and "${pair.toName}"`)
      continue
    }
    console.log(`\n● "${pair.fromName}" ↔ "${pair.toName}" (${pair.shared} shared parts)`)
    console.log(`  shortest path · ${path.hops} hop(s):`)
    console.log(`  ${renderPath(path.nodeLabels, path.nodeNames, path.relTypes)}`)
  }
}

async function main() {
  console.log('==================================================')
  console.log('  RecallPulse — query verifier (Q1 + Q2)')
  console.log('==================================================')
  await verifyQ1()
  await verifyQ2()
  console.log('\n[verify] ✅ done')
}

main()
  .catch((err) => {
    console.error('[verify] ❌ failed:', err.message)
    process.exitCode = 1
  })
  .finally(() => closeDriver())