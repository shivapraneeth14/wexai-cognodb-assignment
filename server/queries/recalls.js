import { runQuery, recordsToPlain } from '../db.js'

/**
 * Q1 — RECALL BLAST RADIUS (the required multi-hop traversal, 2+ hops)
 * ---------------------------------------------------------------------
 * "If supplier X ships a defective component, which car models contain it
 *  and which owners are affected?"
 *
 * Path: (Supplier) -[:SUB_CONTRACTED_BY|SUPPLIES*1..2]-> (Part)
 *       -[:USED_IN {recalled}]-> (CarModel) <-[:PURCHASED]- (Owner)
 *
 * From a tier-1 supplier:  1 hop to the part  → 3–4 hops total to the owner
 * From a tier-2 supplier:  2 hops to the part (via its prime contractor)
 *
 * A relational model would need a chain of joins (supplier→part→model→owner)
 * whose depth you must hardcode; here the variable-length pattern does it
 * in one clause.
 */

// Bounded: LIMIT is enforced by the caller (routes clamp it to <= 250).
export function getRecallBlast(supplierId, { limit = 100 } = {}) {
  return runQuery(
    `MATCH path = (s:Supplier { id: $supplierId })-[:SUB_CONTRACTED_BY|SUPPLIES*1..2]->(p:Part)-[u:USED_IN { recalled: true }]->(m:CarModel)
     MATCH (o:Owner)-[:PURCHASED]->(m)
     RETURN DISTINCT
       o.name AS owner,
       o.city AS city,
       m.id AS modelId,
       m.name AS model,
       m.year AS year,
       p.name AS part,
       p.category AS category,
       length(path) AS hops
     ORDER BY o.name
     LIMIT $limit`,
    { supplierId, limit },
  ).then(recordsToPlain)
}

// Aggregated view of the same blast radius — no rows, just distinct counts.
export function getRecallSummary(supplierId) {
  return runQuery(
    `MATCH (s:Supplier { id: $supplierId })-[:SUB_CONTRACTED_BY|SUPPLIES*1..2]->(p:Part)-[:USED_IN { recalled: true }]->(m:CarModel)<-[:PURCHASED]-(o:Owner)
     RETURN count(DISTINCT p) AS parts, count(DISTINCT m) AS models, count(DISTINCT o) AS owners`,
    { supplierId },
  ).then((records) => recordsToPlain(records)[0])
}

// Every defective supplier, with its blast radius size. Bounded by LIMIT 50.
export function getRecalledSuppliers() {
  return runQuery(
    `MATCH (s:Supplier { defective: true })-[:SUB_CONTRACTED_BY|SUPPLIES*1..2]->(p:Part)-[:USED_IN { recalled: true }]->(m:CarModel)
     RETURN
       s.id AS id,
       s.name AS name,
       s.country AS country,
       s.tier AS tier,
       s.recalled_since AS recalledSince,
       count(DISTINCT p) AS parts,
       count(DISTINCT m) AS models
     ORDER BY s.recalled_since
     LIMIT 50`,
  ).then(recordsToPlain)
}