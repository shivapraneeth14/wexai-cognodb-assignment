import { driver as neo4jDriver, auth as neo4jAuth, isInt } from 'neo4j-driver'

/**
 * db.js — the only file that talks to the Neo4j driver directly.
 *
 * Every other layer imports { runQuery } from here. Routes never touch the
 * driver, which keeps connection concerns (env config, pooling, timeouts)
 * in exactly one place.
 *
 * Configuration comes from environment variables only:
 *   NEO4J_URI      — the bolt+s://... connection URI from the CognoDB console
 *   NEO4J_USER     — CognoDB instances use the fixed user "cognodb"
 *   NEO4J_PASSWORD — the generated instance password (NEVER committed)
 */

const config = {
  uri: process.env.NEO4J_URI,
  user: process.env.NEO4J_USER || 'cognodb',
  password: process.env.NEO4J_PASSWORD,
}

/** The driver is created lazily and reused (cached) for the lifetime of the process. */
let driver = null

function requireConfig() {
  if (!config.uri) {
    throw new Error('Missing NEO4J_URI — copy .env.example to .env.local and fill it in.')
  }
  if (!config.password) {
    throw new Error('Missing NEO4J_PASSWORD — add your CognoDB instance password to .env.local.')
  }
}

/**
 * Returns the shared driver instance, creating it on first use.
 * The connection pool is capped at 5 — far below the free tier's
 * 200-connection limit — and connection attempts fail fast (10s timeout)
 * so a dead database never hangs the app.
 */
export function getDriver() {
  requireConfig()
  if (!driver) {
    driver = neo4jDriver(config.uri, neo4jAuth.basic(config.user, config.password), {
      maxConnectionPoolSize: 5,
      connectionTimeout: 10_000,
      fetchSize: 250,
    })
  }
  return driver
}

/**
 * The single entry point for executing Cypher.
 * Every query in the app goes through here — which means every query is
 * parameterized ($param syntax) and every query has a fail-fast timeout.
 *
 * @param {string} cypher  the Cypher text (with $params, never concatenated)
 * @param {object} params  parameters referenced by the Cypher
 * @param {number} timeout milliseconds, default 10s
 * @returns {Promise<Record[]>} raw driver records
 */
export async function runQuery(cypher, params = {}, timeout = 10_000) {
  const result = await getDriver().executeQuery(cypher, params, { timeout })
  return result.records
}

/**
 * Converts driver records into plain JSON-safe objects, recursively mapping
 * Neo4j Integer values to plain numbers (otherwise they serialize as objects).
 */
export function recordsToPlain(records) {
  return records.map((record) => mapValue(record.toObject()))
}

function mapValue(value) {
  if (isInt(value)) return value.toNumber()
  if (Array.isArray(value)) return value.map(mapValue)
  if (value && typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) out[k] = mapValue(v)
    return out
  }
  return value
}

/**
 * Lightweight reachability probe used by /api/health.
 * Never throws — returns a judgement instead, so the UI can decide how to
 * degrade. Errors are translated into human words the user can act on.
 */
export async function checkDatabase() {
  try {
    await runQuery('RETURN 1 AS ok', {}, 5_000)
    return { ok: true, message: 'connected' }
  } catch (err) {
    return { ok: false, message: describeError(err) }
  }
}

function describeError(err) {
  if (!config.uri || !config.password) return err.message // the "missing env" errors above
  switch (err.code) {
    case 'SERVICE_UNAVAILABLE':
    case 'NEO4J_ERROR.Connection': // never reached with a real code here, kept for clarity
      return 'Database is unreachable. Is your CognoDB instance running?'
    case 'NEO.ClientError.Security.Unauthorized':
      return 'Authentication failed — check NEO4J_PASSWORD in .env.local.'
    case 'NEO.ClientError.Security.AuthenticationRateLimit':
      return 'Too many failed login attempts — wait a minute and retry.'
    default:
      return err.message
  }
}

/** Used by the seed script and the test suite to release connections. */
export async function closeDriver() {
  if (driver) {
    await driver.close()
    driver = null
  }
}