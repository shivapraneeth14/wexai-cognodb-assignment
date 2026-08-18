# RecallPulse 🚗

**See how one bad part ripples through the whole car world.**

RecallPulse is a graph-powered web app that explores the automotive supply chain.
Pick a supplier and watch a defective component propagate through car models to
the owners who bought them — the way the Takata airbag recall spread from one
tier-2 sub-supplier to 19 car brands and ~100 million vehicles.

Built on **CognoDB** (openCypher over Bolt), an **Express** API using the official
Neo4j driver, and a **React** frontend with an interactive graph explorer.

> **Seed data is fictional, inspired by real-world recall dynamics like the
> Takata airbag case.** All manufacturer, supplier, model and person names are
> invented; the app makes no claims about real companies.

---

## Why a graph database?

The headline question — *"this supplier shipped a bad part: which owners' cars
are affected?"* — is a **path** question, not a **row** question.

In a relational schema you'd need five tables and a 4-deep join whose depth you
must hardcode in advance. The moment a **tier-2 supplier** enters the picture
(a supplier that doesn't ship parts directly but feeds parts *through* a tier-1
prime contractor), the depth becomes *variable* — and SQL has no clean way to say
"walk one **or two** supply-chain hops". A graph database expresses that in a
single pattern:

```cypher
MATCH path = (s:Supplier)-[:SUB_CONTRACTED_BY|SUPPLIES*1..2]->(p:Part)-[:USED_IN]->(m:CarModel)<-[:PURCHASED]-(o:Owner)
```

Add to that a query SQL **cannot express at all** — the shortest supply-chain
path between two car models (`shortestPath()`, Q2 below) — and 2-hop
"frequently paired parts" similarity, and the case writes itself: **the
interesting questions here are about connections and paths, and that is
precisely what a graph stores natively.**

## Data model

| Node label | Properties |
|---|---|
| `Manufacturer` | id, name, country, founded |
| `CarModel` | id, name, year |
| `Part` | id, name, category |
| `Supplier` | id, name, country, tier (1 or 2) |
| `Owner` | id, name, city |

| Relationship | Direction | Meaning |
|---|---|---|
| `SUPPLIES` | Supplier → Part | supplier makes the part |
| `SUB_CONTRACTED_BY` | Supplier → Supplier | *"is sub-contracted by"* — tier-2 → tier-1 |
| `USED_IN` | Part → CarModel | part goes into the model; **recall state on the edge** |
| `MANUFACTURED_BY` | CarModel → Manufacturer | model is made by the brand |
| `PURCHASED` | Owner → CarModel | owner bought the model |

```mermaid
graph LR
    S1[Supplier tier-1] -->|SUPPLIES| P[Part]
    S2[Supplier tier-2] -->|SUB_CONTRACTED_BY| S1
    P -->|"USED_IN {recalled}"| M[CarModel]
    M -->|MANUFACTURED_BY| F[Manufacturer]
    O[Owner] -->|PURCHASED| M
```

**Recall modeling note:** a part isn't recalled "in the abstract" — it's
recalled *in specific car models*. That's why recall state lives as properties
on the `USED_IN` edge (`recalled: true`, `recalled_since`), not on the part.

**Scale:** ~1,334 nodes / ~1,679 relationships — well within the CognoDB free c0
limits (0.5 vCPU, 256 MB RAM, 1 GB disk, 200 connections).

## The queries

All queries are **parameterized** (`$param`) through the official `neo4j-driver`.
Zero string concatenation. Source: `server/queries/`.

| # | Query | Marked |
|---|---|---|
| Q1 | **Recall blast radius** — `(s:Supplier)-[:SUB_CONTRACTED_BY\|SUPPLIES*1..2]->(:Part)-[:USED_IN]->(:CarModel)<-[:PURCHASED]-(:Owner)`, 3–4 hops end to end | ⭐ **required multi-hop (2+)** |
| Q2 | **`shortestPath()`** between two car models through shared parts/suppliers | ⭐ **awkward in SQL** — SQL has no path concept; you'd write BFS yourself |
| Q3 | Dashboard stats: label counts + recall totals | |
| Q4 | Global type-ahead search (`CONTAINS` across all five labels) | |
| Q5 | Model detail: manufacturer + parts + parts' suppliers (2-hop ego) | |
| Q6 | Part detail: models, suppliers, frequently-paired parts (2-hop) | |
| Q7 | Supplier detail + **variable-depth supply tree** (`SUB_CONTRACTED_BY*1..3`) | |
| Q8 | One node's 1-hop neighborhood — powers the Graph Explorer | |

Every graph query is bounded (`LIMIT` / depth caps / ego-network scoping) — the
app never pulls the whole dataset into one response.

## Tech stack

- **Frontend:** Vite + React (TypeScript) + Tailwind CSS v4 + Framer Motion + react-force-graph-2d
- **Backend:** Node + Express + official `neo4j-driver` (pool capped at 5, fail-fast timeouts)
- **Database:** CognoDB Cloud (free c0 instance), openCypher over Bolt 5.x
- **Hosting:** Vercel (static SPA + serverless Express function)
- **Monorepo:** one project, one deploy

```
├── api/                  # Vercel serverless entry (re-exports the Express app)
├── server/
│   ├── app.js            # Express assembly
│   ├── db.js             # THE driver owner: env config, pooling, timeouts
│   ├── routes/           # HTTP only (health, stats, models, parts, suppliers, recalls, search, graph)
│   └── queries/          # one Cypher concern per file (Q1–Q8)
├── scripts/
│   ├── seed.js           # idempotent, deterministic seed loader
│   └── verify.js         # proves Q1 + Q2 against the live instance
├── src/                  # React frontend
│   ├── pages/            # Dashboard, Recall Explorer, Graph Explorer, Search, detail pages
│   ├── components/       # Skeleton, ErrorBanner, EmptyState, StatCard, …
│   ├── hooks/useApi.ts   # the 4-state data hook
│   └── api/client.ts     # typed fetch wrapper with timeouts
├── .env.example          # env template (never commit real secrets)
├── vercel.json           # /api → function, everything else → SPA
├── EXPLAINED.md          # plain-language interview walkthrough
└── README.md
```

**API surface**

| Endpoint | Returns |
|---|---|
| `GET /api/health` | DB reachability (`ok` / `degraded`) |
| `GET /api/stats` | Q3 dashboard numbers |
| `GET /api/search?q=` | Q4 grouped type-ahead results |
| `GET /api/models` · `GET /api/models/:id` | model list · Q5 detail |
| `GET /api/parts/:id` | Q6 part detail |
| `GET /api/suppliers/:id` · `/:id/tree` | Q7 supplier detail · supply tree |
| `GET /api/recalls` · `/api/recalls/:supplierId` | defective suppliers · Q1 blast radius |
| `GET /api/graph/seed` · `/api/graph/:id` | explorer seed · Q8 neighborhood |

A down database always answers `503 { status: "degraded" }` — the UI shows a
friendly banner with Retry, never a crash.

## Setup & run

### 1. Create your CognoDB instance (3 minutes)

1. Go to https://console.cognodb.com/signup and create an account (free tier, no credit card).
2. Create a free (**c0**) instance, pick a region. It provisions in under a minute.
3. In the console, copy the connection URI — `bolt+s://<instance-id>.databases.cognodb.com` — **and the generated password**. The password is shown exactly once; save it somewhere safe (your password manager).

### 2. Local development

```bash
npm install
cp .env.example .env.local        # then open .env.local and paste your URI + password
npm run seed                       # loads the fictional dataset (idempotent — safe to re-run)
npm run verify                     # prints Q1 + Q2 results from your live instance
npm run dev                        # frontend on :5173, API on :3001 (proxied)
```

Environment variables (never committed — `.env.local` is git-ignored):

| Variable | Value |
|---|---|
| `NEO4J_URI` | `bolt+s://<instance-id>.databases.cognodb.com` |
| `NEO4J_USER` | `cognodb` |
| `NEO4J_PASSWORD` | your generated instance password |

### 3. Deploy to Vercel

1. Push the repo to GitHub, then import it at https://vercel.com/new.
2. Vercel auto-detects Vite (build: `npm run build`) and the `api/` function — no configuration needed.
3. Add the three environment variables above under **Project → Settings → Environment Variables**.
4. Deploy. SPA deep links and `/api/*` work out of the box via `vercel.json`.

## Screenshots

*(Replace with your captured screenshots — see the capture checklist below.)*

![Dashboard](docs/screenshots/dashboard.png)

*Dashboard — live stat cards, active recalls, browse models.*

![Recall Explorer](docs/screenshots/recall-explorer.png)

*Recall Explorer — the blast radius ripple: supplier → parts → models → owners.*

![Graph Explorer](docs/screenshots/graph-explorer.png)

*Graph Explorer — the interactive force-directed supply-chain graph.*

![Search](docs/screenshots/search.png)

*Search — type-ahead across models, parts, suppliers, owners and manufacturers.*

![Model detail](docs/screenshots/model-detail.png)

*Model detail — parts (with recall status) and 2-hop supplier network.*

![Night Drive theme](docs/screenshots/night-drive.png)

*The "Night Drive" dark theme.*

## Submission checklist (your live accounts)

- [ ] Create the CognoDB instance and store the URI + password ✅ *(already done)*
- [ ] Set the 3 env vars in Vercel and deploy
- [ ] Verify the hosted demo works (health chip says "Database connected")
- [ ] Record a short screen capture (Dashboard → Recall Explorer ripple → Graph Explorer walk → Search)
- [ ] Capture the 6 screenshots above into `docs/screenshots/`
- [ ] Push to GitHub (`git init` if needed, `git add .`, commit, `git push -u origin main`)
- [ ] Email `hr@wexa.ai` with subject **"CognoDB Assignment 2 – K. Shiva Praneeth Reddy"** + repo URL + demo link
- [ ] Keep the instance running until you hear back

## Study before the interview

Read **`EXPLAINED.md`** — it walks through every decision in plain language:
the graph-native pitch, the data model, each query, the architecture, the
idempotent seed, and the two interesting compatibility bugs we hit on the
CognoDB fork.
