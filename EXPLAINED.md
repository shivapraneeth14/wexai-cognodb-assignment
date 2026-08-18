# EXPLAINED.md — RecallPulse, explained in plain language

> This file is your **interview study guide**. It walks through every decision in
> the project in plain language, the way you would explain it in a follow-up
> interview. Read it top to bottom before the call — it follows the order of a
> natural walkthrough: *what → why graph → data model → queries → architecture →
> seed → deployment → the interesting bugs we hit*.

---

## 1. What is this app?

RecallPulse is a web app that explores the **automotive supply chain as a graph**.

Real-world anchor: the **Takata airbag recall** — one tier-2 sub-supplier shipped
a defective part, and that defect spread through the supply chain into 19 car
brands and roughly 100 million vehicles over more than a decade. The interesting
question in that story is not "how many airbags did Takata sell?" — it's
**"which cars, and which owners, are downstream of a defective supplier?"**
That's a question about *paths and connections*, and paths and connections are
exactly what a graph database stores natively.

> **Seed data is fictional**, inspired by real-world recall dynamics like the
> Takata airbag case. All manufacturer, supplier, model and person names are
> invented — the app makes no claims about real companies.

## 2. Why a graph database, and not a relational one?

Compare the app's headline query in both worlds.

**Question:** "Supplier X shipped a bad part. Which owners' cars are affected?"

In a relational schema you would have five tables (`suppliers`, `parts`,
`car_models`, `owners`, plus two join tables). That query is a 5-table join with
a hardcoded depth: you must know in advance that "supplier → part → model →
owner" is four levels. Now add the twist that makes this genuinely graph-native:
a **tier-2 supplier** doesn't ship parts directly at all — it feeds parts
*through* its tier-1 prime contractor. The depth is now *variable*: 3 hops for
tier-1 suppliers, 4 for tier-2. In SQL you would write a recursive CTE (or worse,
manually expand joins you know can't be expanded in advance), and every depth
change is a schema- and query-level change.

In Cypher this is **one pattern**:

```
MATCH path = (s:Supplier)-[:SUB_CONTRACTED_BY|SUPPLIES*1..2]->(p:Part)-[:USED_IN]->(m:CarModel)<-[:PURCHASED]-(o:Owner)
```

The `*1..2` is a *variable-length hop*: the engine walks one or two supply-chain
edges automatically. No depth is hardcoded. That is the crux of the "Why a graph
database?" pitch.

Two more graph-native queries in the app that SQL can't do cleanly:

- **`shortestPath()`** (Q2) — "do these two cars secretly share a supplier?"
  SQL has no notion of a *path* at all; you would have to pull the edges into
  application code and write BFS yourself. Neo4j/CognoDB does it in one clause.
- **"Frequently paired parts"** (Q6's 2-hop insight) — for a part, which other
  parts sit in the same cars? One two-hop traversal counts all co-occurrences.

## 3. The data model

Five node types (labels), five relationship types:

| Node | Meaning | Key properties |
|---|---|---|
| `Manufacturer` | A car brand | id, name, country, founded |
| `CarModel` | A specific car model | id, name, year |
| `Part` | A component type | id, name, category (airbag, brake, engine…) |
| `Supplier` | A company making parts | id, name, country, tier (1 or 2) |
| `Owner` | A person who bought a car | id, name, city |

| Relationship | Direction | Meaning |
|---|---|---|
| `SUPPLIES` | Supplier → Part | "this supplier makes this part" |
| `SUB_CONTRACTED_BY` | Supplier → Supplier | "this supplier is sub-contracted by that one" |
| `USED_IN` | Part → CarModel | "this part goes into this model" — **recall state lives on this edge** |
| `MANUFACTURED_BY` | CarModel → Manufacturer | "this model is made by this brand" |
| `PURCHASED` | Owner → CarModel | "this owner bought this model" |

**The two modeling decisions worth talking about:**

1. **Recall state lives on the `USED_IN` edge, not the part node.** A part isn't
   "recalled" in the abstract — it's recalled *in a particular car model*
   (the manufacturer chooses the recall scope). Properties on the edge
   (`recalled: true`, `recalled_since: date`) capture exactly that scoping.
   That's a good example of modeling reality, not just rows.

2. **`SUB_CONTRACTED_BY` direction.** We defined it as:
   `(tier-2 supplier) -[:SUB_CONTRACTED_BY]-> (tier-1 supplier)` — read as
   "**is sub-contracted by**". So the arrow points *from* the subcontractor *to*
   the prime contractor. This direction is consistent everywhere: the diagram,
   the seed script, Q1's `*1..2` traversal, and the supplier page's "prime
   contractors" list. Pick a direction, document it, and never flip it — that's
   the discipline a graph model needs.

Mermaid diagram (also in the README):

```mermaid
graph LR
    S1[Supplier tier-1] -->|SUPPLIES| P[Part]
    S2[Supplier tier-2] -->|SUB_CONTRACTED_BY| S1
    P -->|"USED_IN {recalled}"| M[CarModel]
    M -->|MANUFACTURED_BY| F[Manufacturer]
    O[Owner] -->|PURCHASED| M
```

**Scale:** ~1,334 nodes / ~1,679 relationships — comfortably inside the free c0
instance (0.5 vCPU, 256 MB RAM, 1 GB disk, 200 connections).

## 4. The queries — one by one

All queries are parameterized (`$param`) via the official `neo4j-driver` and go
through a single `runQuery()` entry point. No string concatenation, ever.

| # | File | What it does | Why it matters |
|---|---|---|---|
| **Q1** | `server/queries/recalls.js` | **Recall blast radius** — defective supplier → parts → models → owners, with the `*1..2` variable hop | ⭐ **The required multi-hop traversal (2+ hops)** — 3–4 hops end to end. This is the heart of the app and of the "why graph" pitch |
| **Q2** | `server/queries/models.js` | `shortestPath()` between two car models through shared parts/suppliers | ⭐ **The query awkward in SQL** — SQL can't express path search; you'd write BFS in app code |
| Q3 | `server/queries/stats.js` | Label counts + recall totals | Dashboard numbers |
| Q4 | `server/queries/search.js` | `CONTAINS` search across all five labels | Type-ahead; one query, five node types |
| Q5 | `server/queries/models.js` | Model detail: manufacturer (1 hop) + parts + parts' suppliers (2 hops) | Bounded 2-hop ego network |
| Q6 | `server/queries/parts.js` | Part detail: models using it, suppliers, **frequently paired parts** (2-hop) | The "you might also need" insight |
| Q7 | `server/queries/suppliers.js` | Supplier ego network + **variable-depth supply tree** (`SUB_CONTRACTED_BY*1..3`) | Deepest bounded traversal after Q1 |
| Q8 | `server/queries/graph.js` | One node's 1-hop neighborhood (outgoing + incoming) | Powers the interactive Graph Explorer |

**Boundedness discipline:** no query ever returns the whole dataset. Q1 is
`LIMIT`-capped, Q5/Q6/Q7 cap at 100 per section, Q7's tree is depth-capped and
`LIMIT 60`, Q8 caps at 80 links per direction and the UI enforces a 150-node
session cap. The free instance stays far from its limits no matter how much a
demo session clicks around.

## 5. Architecture — how the pieces talk

```
Browser (React SPA)
   │  fetch("/api/...")  — same origin in prod; Vite proxy in dev
   ▼
Vercel
   ├── static files (the built React app)
   └── serverless function: api/index.js  (re-exports the Express app)
          ▼
server/routes/*.js      — HTTP only: parse request, call query, shape JSON
          ▼
server/queries/*.js     — Cypher text + parameters, nothing else
          ▼
server/db.js            — THE ONLY FILE touching the driver:
                          env config, pooling (max 5), timeouts,
                          recordsToPlain() conversion
          ▼
Neo4j driver ──Bolt──▶  CognoDB (free c0 instance)
```

**Why this layering?** Each layer has one job and one job only. If a route
handler contained Cypher, you couldn't test queries without HTTP. If every file
created its own driver, you'd explode the connection pool. The single
`runQuery()` chokepoint is also where timeouts and parameterization are enforced
for every query in the app.

**The degraded-state contract.** If CognoDB is down, the API answers
`503 { status: "degraded" }` — never a crash, never a stack trace. The frontend
polls `/api/health` (dashboard chip) and every data view has the same four
states: skeleton → content → friendly empty → error banner with Retry. A
non-technical person opening the app during an outage sees "Can't reach the
live database" with a Retry button, not a blank screen.

**Why pooling is capped at 5.** The free tier allows 200 connections; the app is
demo traffic, so 5 is plenty. Capping it small also protects the instance from
connection churn if a serverless function spins up repeatedly — and it's a
concrete, defensible number to mention in an interview.

**Timeouts:** 10s connection timeout, 10s per-query timeout, 5s for health. A
dead database fails fast instead of hanging the UI.

## 6. The seed script — why it's safe to run 100 times

`scripts/seed.js` loads all data. It is **idempotent**:

- Every node is `MERGE`d on a unique `id` — re-running can't create duplicates.
- Constraints and indexes use `CREATE ... IF NOT EXISTS`.
- A fixed random seed (mulberry32, `SEED = 20260214`) means every run produces
  the *identical* dataset — the demo and the screenshots are reproducible, and
  the numbers in the README stay true.
- It logs every phase (manufacturers → models → parts → suppliers → owners →
  relationships → recalls) with counts, then prints a full dataset summary.

**The interesting bug we hit (great interview story):** the seed's phase 7
reported "180 recalled edges" while the dashboard counted 159. We investigated
instead of shrugging it off. Result: the *data* was always correct — per-supplier
counts (56 + 8 + 69 + 47) summed to 180, but **21 edges are reachable from two
defective suppliers at once** (shared parts), so the distinct total is 159.
The seed's single `count(DISTINCT u)` over the combined multi-supplier pattern
miscounted on this CognoDB fork, so we now log per-supplier counts plus the same
recalled-scan query the dashboard uses — the two always agree. A reporting bug,
caught by cross-checking two queries against each other.

**Second compatibility finding:** this CognoDB fork rejects the multi-label
pattern syntax `(n:CarModel|Part|...)` at parse time. We used the equivalent
`WHERE (n:CarModel OR n:Part ...)` form. Small, real-world reminder that "Cypher
is Cypher" has edges — and the lesson: always test against the actual engine.

## 7. Deployment — why the repo looks like it does

The repo is a **single project**: the React app lives at the root (`src/`),
with `api/index.js` (Express) in Vercel's auto-detected functions directory and
`vercel.json` adding the SPA fallback rewrite. This is Vercel's officially
supported "Vite + Express" shape — zero framework/root-directory configuration,
so a "just deploy it" click works. The layered backend still lives under
`server/` with clean separation; the only surprise is *where* the frontend
source lives.

**Env vars (never committed):** `NEO4J_URI`, `NEO4J_USER` (always `cognodb`),
`NEO4J_PASSWORD`. Local dev reads `.env.local` (git-ignored, template in
`.env.example`); production reads Vercel's Environment Variables.

## 8. Interview cheat sheet — likely questions, short answers

**"Why this use case?"** — Recall propagation is a *path* problem (the Takata
story). The interesting queries are reachability and paths, which is what graph
databases are for, and I wanted a case I could argue — not a tutorial demo.

**"Why a graph database for it?"** — Variable-depth traversal (`*1..2`) for the
tier-1/tier-2 supply chain; `shortestPath()` which SQL cannot express; and
2-hop similarity queries that are joins-plus-dedup in SQL but one pattern here.

**"How did you model recalls?"** — On the `USED_IN` edge, because a recall is
scoped to a model, not abstract on a part. Relationship properties are a
graph-modeling idea you can point at.

**"What's `SUB_CONTRACTED_BY`?"** — The tier hierarchy, self-referential on
`Supplier`. Direction: sub-contractor → prime; "is sub-contracted by". Q1
walks it at `*1..2`.

**"What's the multi-hop query?"** — Q1: `(s)-[:SUB_CONTRACTED_BY|SUPPLIES*1..2]->(:Part)-[:USED_IN]->(:CarModel)<-[:PURCHASED]-(:Owner)` — 3–4 hops total.

**"What query is awkward in SQL?"** — Q2 `shortestPath()`: SQL has no path
concept; you'd write BFS yourself. Q1's variable depth is the second example.

**"Why the layering?"** — routes = HTTP only, queries = Cypher only, db.js =
the sole driver owner. One file to audit for security, pooling, timeouts.

**"How do you handle the DB being down?"** — `/api/health` probe; all routes
wrap errors into `503 { status: "degraded" }`; every view has a degraded banner
with Retry; nothing can render blank.

**"Idempotent seed?"** — MERGE on unique id, `CREATE ... IF NOT EXISTS`,
deterministic PRNG, per-phase logging, summary output. Re-ran it twice in front
of you with identical totals.

**"Free-tier constraints?"** — ~1.4k nodes, 1.7k edges vs. 1 GB disk/256 MB RAM;
pool capped at 5 vs. 200 allowed; every query bounded by LIMIT; explorer capped
at 150 nodes/session.

**"Any bugs you hit?"** — (1) the 180-vs-159 count anomaly (see §6), (2) the
`(n:A|B)` parse rejection, (3) a `const` mutation crash in the seed (`count++`
on a destructured Map entry) — each caught, fixed, and understood.

## 9. One-paragraph summary you can memorize

> RecallPulse explores an automotive supply chain stored as a graph in CognoDB.
> The pitch is the Takata story: a defective tier-2 supplier's part propagates
> through the graph to car models and their owners. I modeled five node types
> and five relationship types — with recall state on the USED_IN edges and a
> self-referential tier hierarchy on Supplier — and built a layered Express API
> on the official Neo4j driver with parameterized, bounded Cypher, an idempotent
> deterministic seed script, and a React UI with a live graph explorer and a
> recall ripple visualization. The headline query is a 3–4 hop traversal; the
> counter-query is a shortestPath no SQL can express. Everything degrades
> gracefully when the database is unreachable.
