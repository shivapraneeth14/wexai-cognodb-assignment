import { runQuery, recordsToPlain } from '../db.js'

/**
 * Q8 — GRAPH EXPLORER NEIGHBORHOOD (1-hop ego network, bounded)
 * Returns one node's outgoing and incoming relationships, capped at 80 links
 * per direction. The explorer never requests the whole graph — it walks it
 * one click at a time, exactly like a user exploring.
 */
export function getNeighborhood(nodeId, limit = 80) {
  return runQuery(
    `MATCH (start)
     WHERE start.id = $nodeId OR elementId(start) = $nodeId
     WITH start, labels(start)[0] AS startLabel
     OPTIONAL MATCH (start)-[r]->(n)
     WHERE n:CarModel OR n:Part OR n:Supplier OR n:Manufacturer OR n:Owner
     WITH start, startLabel,
       collect(DISTINCT {
         id: elementId(n),
         appId: n.id,
         label: labels(n)[0],
         name: n.name,
         relType: type(r)
       })[..$limit] AS outgoing
     OPTIONAL MATCH (start)<-[r2]-(n2)
     WHERE n2:CarModel OR n2:Part OR n2:Supplier OR n2:Manufacturer OR n2:Owner
     WITH start, startLabel, outgoing,
       collect(DISTINCT {
         id: elementId(n2),
         appId: n2.id,
         label: labels(n2)[0],
         name: n2.name,
         relType: type(r2)
       })[..$limit] AS incoming
     RETURN start.id AS id, startLabel AS label, start.name AS name, outgoing, incoming`,
    { nodeId, limit },
  ).then(recordsToPlain)
}

/**
 * A sensible starting point for the explorer: the newest car model.
 * (One node in, then the user clicks their way through the graph.)
 */
export function getExplorerSeed() {
  return runQuery(
    `MATCH (m:CarModel)
     RETURN m.id AS id, labels(m)[0] AS label, m.name AS name
     ORDER BY m.year DESC, m.name
     LIMIT 1`,
  ).then((records) => recordsToPlain(records)[0])
}