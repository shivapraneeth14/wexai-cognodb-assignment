/**
 * scripts/seed.js — idempotent seed loader for RecallPulse.
 *
 * Run with:  npm run seed     (reads .env.local for the CognoDB connection)
 *
 * Why it is safe to re-run any number of times:
 *   - Every node is MERGEd on a unique `id` property, so re-running never
 *     creates duplicates.
 *   - Constraints and indexes use CREATE ... IF NOT EXISTS.
 *   - A fixed random seed (SEED) means the dataset is identical on every run —
 *     reproducible for the demo and for the interview.
 *
 * All data is fictional. Names of manufacturers, suppliers, models and people
 * are invented; only the *patterns* echo real events such as the Takata
 * airbag recall.
 */
import { getDriver, closeDriver } from '../server/db.js'

const SEED = 20260214

/* ------------------------------------------------------------------ */
/* Deterministic pseudo-random number generator (mulberry32).          */
/* Same seed → same "random" numbers → same dataset on every run.      */
/* ------------------------------------------------------------------ */
function mulberry32(a) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rnd = mulberry32(SEED)
const pick = (arr) => arr[Math.floor(rnd() * arr.length)]
const randInt = (min, max) => min + Math.floor(rnd() * (max - min + 1))

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/* ------------------------------------------------------------------ */
/* Fictional data pools                                               */
/* ------------------------------------------------------------------ */

const MANUFACTURERS = [
  'Aurora Motors', 'Veyra Automobiles', 'Norsha', 'Caelum Auto', 'Dromen',
  'Vertex Drive', 'Halcyon', 'Zephyr Auto', 'Kova', 'Ondine', 'Tarsis', 'Borealis Motors',
]

const MODEL_NAMES = [
  'Aria', 'Scout', 'Prima', 'Vector', 'Nova', 'Sable', 'Marche', 'Volt', 'Tempo',
  'Ridge', 'Drift', 'Pulse', 'Crest', 'Solace', 'Harrier', 'Ember', 'Talon',
  'Brio', 'Metro', 'Granit',
]
const MODEL_TRIMS = ['SE', 'GT', 'LS', 'R', 'EX']

const PART_TEMPLATES = [
  ['airbag', 'SRS Airbag Inflator'], ['airbag', 'Side Curtain Airbag'], ['airbag', 'Knee Airbag Module'],
  ['airbag', 'Airbag Control Unit'], ['airbag', 'Occupant Classification Sensor'],
  ['brake', 'ABS Modulator'], ['brake', 'Brake Caliper'], ['brake', 'Brake Master Cylinder'],
  ['brake', 'Electronic Parking Brake'], ['brake', 'Brake Booster'],
  ['engine', 'Turbocharger'], ['engine', 'High-Pressure Fuel Pump'], ['engine', 'Fuel Injector Set'],
  ['engine', 'Timing Chain Kit'], ['engine', 'Coolant Pump'], ['engine', 'Oil Pressure Sensor'],
  ['engine', 'Exhaust Gas Recirculation Valve'], ['engine', 'Mass Airflow Sensor'],
  ['seat', 'Seatbelt Pretensioner'], ['seat', 'Seat Track Motor'], ['seat', 'Heated Seat Element'],
  ['seat', 'Headrest Adjustment Guide'], ['seat', 'Seat Frame Rail'],
  ['sensor', 'Forward Radar Unit'], ['sensor', 'Lidar Module'], ['sensor', 'Camera Module Set'],
  ['sensor', 'Ultrasonic Parking Sensor'], ['sensor', 'Steering Angle Sensor'], ['sensor', 'Wheel Speed Sensor'],
  ['electrical', 'Battery Management Unit'], ['electrical', 'DC-DC Converter'], ['electrical', 'Charging Port Assembly'],
  ['electrical', 'Main Wiring Harness'], ['electrical', 'High-Voltage Fuse Box'],
  ['steering', 'Steering Rack Assembly'], ['steering', 'Power Steering Pump'], ['steering', 'Steering Column Kit'],
  ['suspension', 'Shock Absorber'], ['suspension', 'Control Arm Set'], ['suspension', 'Air Spring Module'],
]

const TIER1_SUPPLIERS = [
  ['Globex Components', 'Germany'], ['Kestrel Forgeworks', 'Italy'], ['Torrent Powertrain', 'South Korea'],
  ['Osprey Systems', 'USA'], ['Meridian Plastics', 'Mexico'], ['Ironbark Castings', 'Brazil'],
  ['Lumina Electronics', 'Taiwan'], ['Birchline Wireworks', 'Poland'], ['Cobalt Dynamics', 'USA'],
  ['Farnham Precision', 'United Kingdom'], ['Silverpine Manufacturing', 'Canada'], ['Radix Alloys', 'India'],
  ['Vantage Moldworks', 'Slovakia'], ['Northgate Bearings', 'Japan'], ['Ashford Seating', 'Turkey'],
  ['Bluestone Hydraulics', 'Czech Republic'], ['Parkview Sensors', 'Japan'], ['Ellsworth Electric', 'Spain'],
]

const TIER2_SUPPLIERS = [
  ['Granite Fastener Co.', 'China'], ['Holloway Rubber', 'USA'], ['Redpine Gaskets', 'India'],
  ['Clover Control Systems', 'South Korea'], ['Dunmore Forge', 'United Kingdom'], ['Altair Circuits', 'Taiwan'],
  ['Brindale Chemicals', 'Germany'], ['Oakhurst Springs', 'Mexico'], ['Fairmont Stampings', 'Canada'],
  ['Ironwing Millworks', 'Italy'], ['Longford Coils', 'Poland'], ['Sedgewick Sealants', 'Romania'],
]

const FIRST_NAMES = [
  'Lena', 'Marcus', 'Priya', 'Diego', 'Amara', 'Jonas', 'Mei', 'Omar', 'Sofia', 'Elias',
  'Nadia', 'Tobias', 'Hana', 'Ravi', 'Ingrid', 'Theo', 'Aisha', 'Mateo', 'Freya', 'Kofi',
  'Elena', 'Anders', 'Yara', 'Bruno', 'Clara', 'Dmitri', 'Zara', 'Felix', 'Isla', 'Noor',
  'Hugo', 'Livia', 'Soren', 'Maya', 'Ivan', 'Renata', 'Caleb', 'Sana', 'Emil', 'Tessa',
]

const LAST_NAMES = [
  'Hart', 'Voss', 'Iyer', 'Ramirez', 'Okonkwo', 'Berg', 'Chen', 'Haddad', 'Silva', 'Keller',
  'Novak', 'Reyes', 'Tanaka', 'Patel', 'Lund', 'Weber', 'Diallo', 'Moretti', 'Hansen', 'Mensah',
  'Fischer', 'Lindqvist', 'Khan', 'Barbosa', 'Rossi', 'Volkov', 'Almeida', 'Wagner', 'MacDonald', 'Sato',
  'Costa', 'Petrov', 'Duarte', 'Nguyen', 'Kowalski', 'Fontaine', 'Svensson', 'Rahman', 'Lindholm', 'Okafor',
]

const CITIES = [
  'Seattle, WA', 'Portland, OR', 'Austin, TX', 'Columbus, OH', 'Raleigh, NC', 'Madison, WI',
  'Boise, ID', 'Tucson, AZ', 'Ann Arbor, MI', 'Nashville, TN', 'Burlington, VT', 'Boulder, CO',
  'Savannah, GA', 'Kansas City, MO', 'Salt Lake City, UT', 'Charleston, SC', 'Des Moines, IA',
  'Greenville, SC', 'Huntsville, AL', 'Fort Collins, CO',
]

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

const log = (message) => console.log(`[seed] ${message}`)

/** Runs a statement, returns records converted to plain objects. */
async function run(cypher, params = {}) {
  return getDriver().executeQuery(cypher, params, { timeout: 30_000 })
}

/** Wraps UNWIND-style row-to-node batches. */
async function mergeNodesFromRows(label, rows, params) {
  const result = await run(
    `UNWIND $rows AS row
     MERGE (n:${label} { id: row.id })
     SET n += row.props
     RETURN count(n) AS created`,
    { rows, ...params },
  )
  return result.records[0].get('created').toNumber()
}

async function mergeRelationships(cypher, rows) {
  const result = await run(cypher, { rows })
  return result.records[0].get('count').toNumber()
}

/* ------------------------------------------------------------------ */
/* Node builders (each returns an array of { id, props })             */
/* ------------------------------------------------------------------ */

function buildManufacturers() {
  return MANUFACTURERS.map((name, i) => ({
    id: `mfr-${slugify(name)}`,
    props: { name, country: pick(['Japan', 'Germany', 'USA', 'South Korea', 'France', 'Italy', 'Sweden']), founded: randInt(1952, 2010) },
  }))
}

function buildModels() {
  const models = []
  let i = 0
  for (const mfr of MANUFACTURERS) {
    const count = randInt(3, 5)
    for (let j = 0; j < count; j++) {
      const name = `${pick(MODEL_NAMES)} ${pick(MODEL_TRIMS)}`
      models.push({
        id: `model-${slugify(mfr)}-${slugify(name)}-${String(i).padStart(2, '0')}`,
        props: { name, year: randInt(2019, 2025), manufacturerId: `mfr-${slugify(mfr)}` },
      })
      i++
    }
  }
  return models
}

function buildParts() {
  return PART_TEMPLATES.map(([category, name], i) => ({
    id: `part-${String(i + 1).padStart(3, '0')}`,
    props: { name, category },
  }))
}

function buildSuppliers() {
  return [
    ...TIER1_SUPPLIERS.map(([name, country], i) => ({
      id: `sup-${slugify(name)}`,
      props: { name, country, tier: 1 },
    })),
    ...TIER2_SUPPLIERS.map(([name, country], i) => ({
      id: `sup-${slugify(name)}`,
      props: { name, country, tier: 2 },
    })),
  ]
}

function buildOwners() {
  const owners = []
  for (let i = 1; i <= 1200; i++) {
    owners.push({
      id: `owner-${i}`,
      props: { name: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`, city: pick(CITIES) },
    })
  }
  return owners
}

/* ------------------------------------------------------------------ */
/* Relationship builders                                              */
/* ------------------------------------------------------------------ */

/** SUPPLIES: each part is supplied by 1–2 tier-1 suppliers, and every tier-1 supplier supplies at least one part. */
function buildSuppliesRows(parts, suppliers) {
  const tier1 = suppliers.filter((s) => s.props.tier === 1).map((s) => s.id)
  const rows = []
  const counts = new Map(tier1.map((id) => [id, 0]))
  for (const part of parts) {
    const chosen = new Set([pick(tier1), pick(tier1)])
    if (chosen.size === 1 && tier1.length > 1) chosen.add(pick(tier1)) // nudge toward 2 suppliers sometimes
    for (const sid of chosen) {
      rows.push({ pid: part.id, sid })
      counts.set(sid, counts.get(sid) + 1)
    }
  }
  // Guarantee every tier-1 has supply work even if random left one empty.
  for (const [sid, count] of counts) {
    if (count === 0) rows.push({ pid: parts[randInt(0, parts.length - 1)].id, sid })
  }
  return rows
}

/** SUB_CONTRACTED_BY: tier-2 suppliers are sub-contracted by tier-1 suppliers. Direction: (tier-2) -[:SUB_CONTRACTED_BY]-> (tier-1). */
function buildSubContractRows(suppliers) {
  const tier1 = suppliers.filter((s) => s.props.tier === 1).map((s) => s.id)
  const tier2 = suppliers.filter((s) => s.props.tier === 2).map((s) => s.id)
  const rows = []
  const hasPrime = new Set()
  for (const sub of tier2) {
    const primes = new Set([pick(tier1), pick(tier1)])
    for (const prime of primes) {
      rows.push({ sub, prime })
      hasPrime.add(prime)
    }
  }
  for (const prime of tier1) if (!hasPrime.has(prime)) rows.push({ sub: pick(tier2), prime })
  return rows
}

/** USED_IN: each part goes into 2–9 models; every model ends up with at least 6 parts. */
function buildUsedInRows(parts, models) {
  const rows = []
  const perModel = new Map(models.map((m) => [m.id, 0]))
  for (const part of parts) {
    const n = randInt(2, 9)
    const chosen = new Set()
    while (chosen.size < n) chosen.add(pick(models).id)
    for (const mid of chosen) {
      rows.push({ pid: part.id, mid })
      perModel.set(mid, perModel.get(mid) + 1)
    }
  }
  for (const [mid, initialCount] of perModel) {
    let count = initialCount
    while (count < 6) {
      rows.push({ pid: parts[randInt(0, parts.length - 1)].id, mid })
      count++
    }
  }
  return rows
}

/** PURCHASED: distribute 1,200 owners across models by random weight. */
function buildPurchasedRows(owners, models) {
  const weight = models.map(() => randInt(10, 40))
  const total = weight.reduce((a, b) => a + b, 0)
  const rows = []
  let ownerIndex = 0
  for (let i = 0; i < models.length; i++) {
    const n = Math.round((weight[i] / total) * owners.length)
    for (let j = 0; j < n && ownerIndex < owners.length; j++) {
      rows.push({ oid: owners[ownerIndex].id, mid: models[i].id })
      ownerIndex++
    }
  }
  return rows
}

/* ------------------------------------------------------------------ */
/* Main                                                               */
/* ------------------------------------------------------------------ */

async function main() {
  console.log('==================================================')
  console.log('  RecallPulse — idempotent seed                     ')
  console.log('  Fictional data, deterministic random seed         ')
  console.log('==================================================')

  const manufacturers = buildManufacturers()
  const models = buildModels()
  const parts = buildParts()
  const suppliers = buildSuppliers()
  const owners = buildOwners()

  // Phase 0 — constraints & indexes (IF NOT EXISTS → idempotent)
  log('phase 0/7 — constraints & indexes')
  for (const label of ['Manufacturer', 'CarModel', 'Part', 'Supplier', 'Owner']) {
    await run(
      `CREATE CONSTRAINT ${label.toLowerCase()}_id IF NOT EXISTS
       FOR (n:${label}) REQUIRE n.id IS UNIQUE`,
    )
  }
  await run('CREATE INDEX part_name IF NOT EXISTS FOR (n:Part) ON (n.name)')
  await run('CREATE INDEX carmodel_name IF NOT EXISTS FOR (n:CarModel) ON (n.name)')
  await run('CREATE INDEX supplier_name IF NOT EXISTS FOR (n:Supplier) ON (n.name)')
  await run('CREATE INDEX owner_name IF NOT EXISTS FOR (n:Owner) ON (n.name)')
  log('constraints + indexes ensured')

  // Phase 1 — manufacturers
  log(`phase 1/7 — manufacturers: ${manufacturers.length}`)
  const n1 = await mergeNodesFromRows('Manufacturer', manufacturers)
  log(`  merged ${n1} manufacturer nodes`)

  // Phase 2 — car models
  log(`phase 2/7 — car models: ${models.length}`)
  const n2 = await mergeNodesFromRows('CarModel', models)
  log(`  merged ${n2} car model nodes`)

  // Phase 3 — parts
  log(`phase 3/7 — parts: ${parts.length}`)
  const n3 = await mergeNodesFromRows('Part', parts)
  log(`  merged ${n3} part nodes`)

  // Phase 4 — suppliers
  log(`phase 4/7 — suppliers: ${suppliers.length}`)
  const n4 = await mergeNodesFromRows('Supplier', suppliers)
  log(`  merged ${n4} supplier nodes`)

  // Phase 5 — owners
  log(`phase 5/7 — owners: ${owners.length}`)
  const n5 = await mergeNodesFromRows('Owner', owners)
  log(`  merged ${n5} owner nodes`)

  // Phase 6 — relationships
  log('phase 6/7 — relationships')

  const supplies = buildSuppliesRows(parts, suppliers)
  const n6a = await mergeRelationships(
    `UNWIND $rows AS row
     MATCH (s:Supplier { id: row.sid }), (p:Part { id: row.pid })
     MERGE (s)-[r:SUPPLIES]->(p)
     RETURN count(r) AS count`,
    supplies,
  )
  log(`  ${n6a} SUPPLIES edges`)

  const subContract = buildSubContractRows(suppliers)
  const n6b = await mergeRelationships(
    `UNWIND $rows AS row
     MATCH (sub:Supplier { id: row.sub }), (prime:Supplier { id: row.prime })
     MERGE (sub)-[r:SUB_CONTRACTED_BY]->(prime)
     RETURN count(r) AS count`,
    subContract,
  )
  log(`  ${n6b} SUB_CONTRACTED_BY edges`)

  const usedIn = buildUsedInRows(parts, models)
  const n6c = await mergeRelationships(
    `UNWIND $rows AS row
     MATCH (p:Part { id: row.pid }), (m:CarModel { id: row.mid })
     MERGE (p)-[u:USED_IN]->(m)
     ON CREATE SET u.recalled = false
     RETURN count(u) AS count`,
    usedIn,
  )
  log(`  ${n6c} USED_IN edges`)

  const purchased = buildPurchasedRows(owners, models)
  const n6d = await mergeRelationships(
    `UNWIND $rows AS row
     MATCH (o:Owner { id: row.oid }), (m:CarModel { id: row.mid })
     MERGE (o)-[r:PURCHASED]->(m)
     RETURN count(r) AS count`,
    purchased,
  )
  log(`  ${n6d} PURCHASED edges`)

  const manufacturedBy = models.map((m) => ({ mid: m.id, mfr: m.props.manufacturerId }))
  const n6e = await mergeRelationships(
    `UNWIND $rows AS row
     MATCH (m:CarModel { id: row.mid }), (f:Manufacturer { id: row.mfr })
     MERGE (m)-[r:MANUFACTURED_BY]->(f)
     RETURN count(r) AS count`,
    manufacturedBy,
  )
  log(`  ${n6e} MANUFACTURED_BY edges`)

  // Phase 7 — mark a few suppliers as defective and propagate recall state
  // across their USED_IN edges (this is the data Q1 / the Recall Explorer rely on).
  log('phase 7/7 — recalls')
  const defective = [
    ['sup-globex-components', '2022-11-08'],          // tier-1
    ['sup-birchline-wireworks', '2023-03-14'],        // tier-1
    ['sup-granite-fastener-co', '2023-09-02'],        // tier-2
    ['sup-sedgewick-sealants', '2024-01-27'],         // tier-2
  ]
  await run(
    `UNWIND $rows AS row
     MATCH (s:Supplier { id: row.id })
     SET s.defective = true, s.recalled_since = row.since`,
    { rows: defective.map(([id, since]) => ({ id, since })) },
  )
  log('  4 suppliers flagged defective')

  // Propagation: for every defective supplier, any part reachable through the
  // supply chain (0–1 SUB_CONTRACTED_BY hop), mark its USED_IN edges as recalled.
  // Per-supplier counts are deterministic; a shared part can make some edges
  // reachable from more than one defective supplier, so we log per-supplier
  // numbers (their sum) plus the final recalled-edge scan that the dashboard
  // uses — the two always agree.
  let totalMarked = 0
  for (const [id] of defective) {
    const p = await run(
      `MATCH (s:Supplier { id: $id })-[:SUB_CONTRACTED_BY*0..1]->(sup)-[:SUPPLIES]->(p:Part)-[u:USED_IN]->(m:CarModel)
       SET u.recalled = true, u.recalled_since = $since
       RETURN count(DISTINCT u) AS marked, count(DISTINCT p) AS parts, count(DISTINCT m) AS models`,
      { id, since: defective.find(([s]) => s === id)[1] },
    )
    const row = p.records[0].toObject()
    const marked = row.marked.toNumber()
    totalMarked += marked
    log(
      `  ${row.parts.toNumber()} parts / ${row.models.toNumber()} models / ${marked} USED_IN edges ← ${id}`,
    )
  }
  const scan = await run(
    `MATCH ()-[u:USED_IN { recalled: true }]->()
     RETURN count(u) AS recalledEdges, count(distinct u) AS distinctEdges`,
  )
  const scanRow = scan.records[0].toObject()
  log(
    `  recalled edges after propagation: ${scanRow.recalledEdges.toNumber()} total (≈${totalMarked} per-supplier sum; shared parts reduce the distinct total)`,
  )

  // Final summary — read back the totals so the log doubles as a sanity check.
  console.log('==================================================')
  console.log('  Dataset summary')
  console.log('==================================================')
  const nodes = await run('MATCH (n) RETURN labels(n)[0] AS label, count(*) AS total ORDER BY label')
  for (const rec of nodes.records) {
    const { label, total } = rec.toObject()
    log(`  nodes: ${total} × ${label}`)
  }
  const rels = await run('MATCH ()-[r]->() RETURN type(r) AS type, count(*) AS total ORDER BY type')
  for (const rec of rels.records) {
    const { type, total } = rec.toObject()
    log(`  rels:  ${total} × ${type}`)
  }
  console.log('[seed] ✅ done — dataset is ready.')
}

main()
  .catch((err) => {
    console.error('[seed] ❌ failed:', err.message)
    process.exitCode = 1
  })
  .finally(() => closeDriver())