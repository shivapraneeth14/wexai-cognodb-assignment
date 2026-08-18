import { runQuery, recordsToPlain } from '../db.js'

/**
 * Q7 — SUPPLIER DETAIL (2-hop ego network, bounded)
 * One supplier page: the parts it supplies (1 hop), the models those parts
 * reach (2 hops), who it is sub-contracted by (its primes — the SUB_CONTRACTED_BY
 * direction, "sub-contractor → prime"), and who it sub-contracts (its subs).
 */
export function getSupplierDetail(supplierId) {
  return Promise.all([
    runQuery(
      `MATCH (s:Supplier { id: $supplierId })
       RETURN s.id AS id, s.name AS name, s.country AS country, s.tier AS tier,
              s.defective AS defective, s.recalled_since AS recalledSince`,
      { supplierId },
    ).then(recordsToPlain),
    runQuery(
      `MATCH (s:Supplier { id: $supplierId })-[:SUPPLIES]->(p:Part)
       RETURN DISTINCT p.id AS id, p.name AS name, p.category AS category
       ORDER BY p.category, p.name
       LIMIT 100`,
      { supplierId },
    ).then(recordsToPlain),
    runQuery(
      `MATCH (s:Supplier { id: $supplierId })-[:SUPPLIES]->(p:Part)-[:USED_IN]->(m:CarModel)
       RETURN count(DISTINCT m) AS models, count(DISTINCT p) AS parts`,
      { supplierId },
    ).then((records) => recordsToPlain(records)[0]),
    runQuery(
      `MATCH (s:Supplier { id: $supplierId })-[:SUB_CONTRACTED_BY]->(prime:Supplier)
       RETURN DISTINCT prime.id AS id, prime.name AS name, prime.country AS country
       ORDER BY prime.name
       LIMIT 50`,
      { supplierId },
    ).then(recordsToPlain),
    runQuery(
      `MATCH (sub:Supplier)-[:SUB_CONTRACTED_BY]->(s:Supplier { id: $supplierId })
       RETURN DISTINCT sub.id AS id, sub.name AS name, sub.country AS country
       ORDER BY sub.name
       LIMIT 50`,
      { supplierId },
    ).then(recordsToPlain),
  ]).then(([basic, parts, counts, primes, subs]) => {
    if (basic.length === 0) return null
    return { ...basic[0], parts, models: counts?.models ?? 0, primes, subs }
  })
}

/**
 * Q7 — SUPPLY-CHAIN TREE (variable-depth traversal, bounded at 3 hops)
 * "Who feeds this supplier?" — every supplier reachable downstream via
 * SUB_CONTRACTED_BY edges, at depth 1..3. Each row carries its ancestor chain
 * so the route can assemble a nested tree without extra queries.
 */
export function getSupplyTree(supplierId) {
  return runQuery(
    `MATCH path = (root:Supplier { id: $supplierId })<-[:SUB_CONTRACTED_BY*1..3]-(sub:Supplier)
     RETURN DISTINCT
       sub.id AS id,
       sub.name AS name,
       sub.country AS country,
       [n IN nodes(path)[1..-1] | n.id] AS ancestors
     ORDER BY size(ancestors), sub.name
     LIMIT 60`,
    { supplierId },
  ).then(recordsToPlain)
}

/** Assembles the flat tree rows into a nested { id, name, country, children } structure. */
export function assembleSupplyTree(rows, rootId) {
  const byId = new Map()
  const root = { id: rootId, name: '(root)', country: '', children: [] }
  byId.set(rootId, root)
  for (const row of rows) {
    const node = { id: row.id, name: row.name, country: row.country, children: [] }
    byId.set(row.id, node)
  }
  for (const row of rows) {
    const parentId = row.ancestors.length > 0 ? row.ancestors[row.ancestors.length - 1] : rootId
    const parent = byId.get(parentId) ?? root
    const node = byId.get(row.id)
    if (!parent.children.some((c) => c.id === node.id)) parent.children.push(node)
  }
  return root
}