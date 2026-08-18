import { runQuery, recordsToPlain } from '../db.js'

/**
 * Q6 — PART DETAIL (2-hop ego network, bounded)
 * One part page: which models use it (1 hop), which suppliers make it (1 hop),
 * and which other parts are frequently paired with it across models (2 hops —
 * a graph-native "people also bought" for car parts).
 */
export function getPartDetail(partId) {
  return Promise.all([
    runQuery(
      `MATCH (p:Part { id: $partId })
       RETURN p.id AS id, p.name AS name, p.category AS category`,
      { partId },
    ).then(recordsToPlain),
    runQuery(
      `MATCH (p:Part { id: $partId })-[u:USED_IN]->(m:CarModel)
       RETURN m.id AS id, m.name AS name, m.year AS year,
              u.recalled AS recalled, u.recalled_since AS recalledSince
       ORDER BY m.year DESC, m.name
       LIMIT 100`,
      { partId },
    ).then(recordsToPlain),
    runQuery(
      `MATCH (p:Part { id: $partId })<-[:SUPPLIES]-(s:Supplier)
       RETURN DISTINCT s.id AS id, s.name AS name, s.country AS country, s.tier AS tier
       ORDER BY s.name
       LIMIT 100`,
      { partId },
    ).then(recordsToPlain),
    runQuery(
      `MATCH (p:Part { id: $partId })-[:USED_IN]->(m:CarModel)<-[:USED_IN]-(q:Part)
       WHERE q.id <> p.id
       WITH q, count(DISTINCT m) AS paired
       RETURN q.id AS id, q.name AS name, q.category AS category, paired
       ORDER BY paired DESC
       LIMIT 10`,
      { partId },
    ).then(recordsToPlain),
  ]).then(([basic, models, suppliers, paired]) => {
    if (basic.length === 0) return null
    return { ...basic[0], models, suppliers, paired }
  })
}