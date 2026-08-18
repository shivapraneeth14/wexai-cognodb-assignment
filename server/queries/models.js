import { runQuery, recordsToPlain } from '../db.js'

/**
 * Q2 — SHORTEST PATH BETWEEN TWO CAR MODELS
 * -----------------------------------------
 * "Are these two cars secretly connected through the supply chain?"
 *
 * Two models sharing a part (a:-[:USED_IN]-p-[:USED_IN]-b) have a 2-hop path;
 * two models whose parts come from the same supplier have a 3–4 hop path.
 *
 * Why this is awkward in a relational database:
 *   shortestPath() is a graph algorithm — SQL has no notion of a path at all.
 *   You would have to export the edges and run BFS yourself in application
 *   code. Neo4j executes it natively in one statement.
 *
 * Bounded: the variable-length pattern is capped at 4 hops and shortestPath
 * only ever returns ONE path.
 */

export function getShortestPathBetweenModels(fromId, toId) {
  return runQuery(
    `MATCH (a:CarModel { id: $fromId }), (b:CarModel { id: $toId })
     MATCH path = shortestPath((a)-[:USED_IN|SUPPLIES*1..4]-(b))
     RETURN
       a.name AS fromName,
       b.name AS toName,
       length(path) AS hops,
       [n IN nodes(path) | labels(n)[0]] AS nodeLabels,
       [n IN nodes(path) | coalesce(n.name, n.category)] AS nodeNames,
       [r IN relationships(path) | type(r)] AS relTypes`,
    { fromId, toId },
  ).then(recordsToPlain)
}

// Helper used by the verifier (and later by the "hidden connections" UI):
// find model pairs sharing at least two parts. Bounded by LIMIT.
export function getModelPairsSharingParts(limit = 5) {
  return runQuery(
    `MATCH (a:CarModel)-[:USED_IN]-(p:Part)-[:USED_IN]-(b:CarModel)
     WHERE a.id < b.id
     WITH a, b, count(DISTINCT p) AS shared
     WHERE shared >= 2
     RETURN a.id AS fromId, a.name AS fromName, b.id AS toId, b.name AS toName, shared
     ORDER BY shared DESC
     LIMIT $limit`,
    { limit },
  ).then(recordsToPlain)
}

/**
 * Q5 — MODEL DETAIL (2-hop ego network, bounded)
 * A model page shows its manufacturer (1 hop) and its parts' suppliers (2 hops),
 * never the whole graph. LIMIT 100 per section.
 */
export function getModelDetail(modelId) {
  return Promise.all([
    runQuery(
      `MATCH (m:CarModel { id: $modelId })-[:MANUFACTURED_BY]->(f:Manufacturer)
       RETURN m.id AS id, m.name AS name, m.year AS year,
              f.id AS manufacturerId, f.name AS manufacturerName, f.country AS manufacturerCountry`,
      { modelId },
    ).then(recordsToPlain),
    runQuery(
      `MATCH (p:Part)-[u:USED_IN]->(m:CarModel { id: $modelId })
       RETURN p.id AS id, p.name AS name, p.category AS category,
              u.recalled AS recalled, u.recalled_since AS recalledSince
       ORDER BY p.category, p.name
       LIMIT 100`,
      { modelId },
    ).then(recordsToPlain),
    runQuery(
      `MATCH (s:Supplier)-[:SUPPLIES]->(p:Part)-[:USED_IN]->(m:CarModel { id: $modelId })
       RETURN DISTINCT s.id AS id, s.name AS name, s.country AS country, s.tier AS tier
       ORDER BY s.name
       LIMIT 100`,
      { modelId },
    ).then(recordsToPlain),
    runQuery(
      `MATCH (o:Owner)-[:PURCHASED]->(m:CarModel { id: $modelId })
       RETURN count(o) AS ownerCount`,
      { modelId },
    ).then((records) => recordsToPlain(records)[0]),
  ]).then(([basic, parts, suppliers, ownerRow]) => {
    if (basic.length === 0) return null
    const b = basic[0]
    return {
      id: b.id,
      name: b.name,
      year: b.year,
      manufacturer: { id: b.manufacturerId, name: b.manufacturerName, country: b.manufacturerCountry },
      ownerCount: ownerRow?.ownerCount ?? 0,
      parts,
      suppliers,
    }
  })
}

/** Flat list used for browsing from the dashboard. Indexed by name → fast. */
export function listModels(limit = 100) {
  return runQuery(
    `MATCH (m:CarModel)
     RETURN m.id AS id, m.name AS name, m.year AS year
     ORDER BY m.year DESC, m.name
     LIMIT $limit`,
    { limit },
  ).then(recordsToPlain)
}