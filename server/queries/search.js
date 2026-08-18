import { runQuery, recordsToPlain } from '../db.js'

/**
 * Q4 — GLOBAL SEARCH (type-ahead)
 * One query, every node label: substring match on name. Bounded by LIMIT 40
 * so a 40-character query never drags the graph into the response.
 */
export function searchAll(term, limit = 40) {
  return runQuery(
    `MATCH (n)
     WHERE (n:CarModel OR n:Part OR n:Supplier OR n:Owner OR n:Manufacturer)
       AND toLower(n.name) CONTAINS toLower($term)
     RETURN labels(n)[0] AS label, n.id AS id, n.name AS name, n.year AS year
     ORDER BY label, n.name
     LIMIT $limit`,
    { term, limit },
  ).then(recordsToPlain)
}