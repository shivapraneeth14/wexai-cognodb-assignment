import { runQuery, recordsToPlain } from '../db.js'

/**
 * Q3 — DASHBOARD STATS
 * Label counts plus recall totals, used by the dashboard stat cards.
 * Plain aggregate query; the interesting ones are Q1 and Q2.
 */
export function getDatasetStats() {
  return Promise.all([
    runQuery('MATCH (n) RETURN labels(n)[0] AS label, count(*) AS total ORDER BY label').then(recordsToPlain),
    runQuery('MATCH (s:Supplier { defective: true }) RETURN count(s) AS recalled').then(recordsToPlain),
    runQuery('MATCH ()-[u:USED_IN { recalled: true }]->() RETURN count(u) AS recalledEdges').then(recordsToPlain),
  ]).then(([byLabel, recalledRows, edgeRows]) => ({
    byLabel,
    recalls: recalledRows[0]?.recalled ?? 0,
    recalledEdges: edgeRows[0]?.recalledEdges ?? 0,
  }))
}