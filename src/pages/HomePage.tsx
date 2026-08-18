import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import HealthChip from '../components/HealthChip'
import Skeleton from '../components/Skeleton'
import ErrorBanner from '../components/ErrorBanner'
import EmptyState from '../components/EmptyState'
import StatCard from '../components/StatCard'
import { useApi } from '../hooks/useApi'
import { getJSON } from '../api/client'
import type { StatsResponse, RecalledSupplier, ModelSummary } from '../types'

const FEATURES = [
  {
    icon: '🕸️',
    title: 'Graph Explorer',
    text: 'Drag, zoom and explore the live supply-chain graph — every dot is a supplier, part, car model or owner.',
  },
  {
    icon: '📢',
    title: 'Recall blast radius',
    text: 'Pick a supplier and watch a defective part ripple through car models to the owners who bought them.',
  },
  {
    icon: '🔗',
    title: 'Hidden connections',
    text: 'Two cars that share a supplier are secretly cousins. RecallPulse finds those paths across the graph.',
  },
]

function StatsGrid() {
  const { phase, data, message, retry } = useApi(() => getJSON<StatsResponse>('/api/stats'), [])
  if (phase === 'loading') {
    return (
      <div className="grid grid-cols-2 gap-4 md:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
    )
  }
  if (phase === 'error') return <ErrorBanner message={message} onRetry={retry} />
  const s = data as StatsResponse
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-6">
      <StatCard icon="🚗" label="Car models" value={s.models} />
      <StatCard icon="⚙️" label="Parts" value={s.parts} />
      <StatCard icon="🏭" label="Suppliers" value={s.suppliers} />
      <StatCard icon="🧑" label="Owners" value={s.owners} />
      <StatCard icon="🏢" label="Manufacturers" value={s.manufacturers} />
      <StatCard
        icon="📢"
        label="Open recalls"
        value={s.recalls}
        hint={`${s.recalledEdges.toLocaleString()} affected model-part links`}
        accent="text-brand-600 dark:text-brand-400"
      />
    </div>
  )
}

function ActiveRecallsSection() {
  const { phase, data, message, retry } = useApi(
    () => getJSON<{ suppliers: RecalledSupplier[] }>('/api/recalls'),
    [],
  )
  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="font-display text-xl font-semibold text-steel-900 dark:text-white">
          Active recalls
        </h2>
        <Link to="/recalls" className="text-sm font-medium text-brand-600 hover:underline dark:text-brand-400">
          Open Recall Explorer →
        </Link>
      </div>
      {phase === 'loading' ? (
        <div className="grid gap-3 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : phase === 'error' ? (
        <ErrorBanner message={message} onRetry={retry} />
      ) : (data as { suppliers: RecalledSupplier[] }).suppliers.length === 0 ? (
        <EmptyState icon="🎉" title="No active recalls" description="Every supplier is clean — good news!" />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {(data as { suppliers: RecalledSupplier[] }).suppliers.map((sup) => (
            <Link
              key={sup.id}
              to={`/recalls?supplier=${sup.id}`}
              className="group rounded-2xl border border-steel-200 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md dark:border-night-800 dark:bg-night-800 dark:hover:border-brand-800"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    sup.tier === 1
                      ? 'bg-steel-100 text-steel-600 dark:bg-night-900 dark:text-steel-200'
                      : 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
                  }`}
                >
                  tier {sup.tier}
                </span>
                <span className="text-xs text-steel-400 dark:text-steel-300">since {sup.recalledSince}</span>
              </div>
              <p className="mt-2 font-display font-semibold text-steel-900 dark:text-white">{sup.name}</p>
              <p className="text-xs text-steel-400 dark:text-steel-300">
                {sup.parts} parts → {sup.models} models · {sup.country}
              </p>
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}

function BrowseModelsSection() {
  const { phase, data, message, retry } = useApi(
    () => getJSON<{ models: ModelSummary[] }>('/api/models'),
    [],
  )
  return (
    <section>
      <h2 className="mb-3 font-display text-xl font-semibold text-steel-900 dark:text-white">
        Browse car models
      </h2>
      {phase === 'loading' ? (
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 12 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-32" />
          ))}
        </div>
      ) : phase === 'error' ? (
        <ErrorBanner message={message} onRetry={retry} />
      ) : (data as { models: ModelSummary[] }).models.length === 0 ? (
        <EmptyState icon="🚗" title="No models in the graph yet" />
      ) : (
        <div className="flex flex-wrap gap-2">
          {(data as { models: ModelSummary[] }).models.map((m) => (
            <Link
              key={m.id}
              to={`/models/${m.id}`}
              className="rounded-full border border-steel-200 bg-white px-4 py-2 text-sm font-medium text-steel-700 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 dark:border-night-800 dark:bg-night-800 dark:text-steel-200 dark:hover:border-brand-800 dark:hover:bg-brand-500/10 dark:hover:text-brand-300"
            >
              {m.name} · {m.year}
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-10 md:py-14">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center"
      >
        <p className="mb-3 inline-block rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-brand-700 dark:border-brand-900 dark:bg-brand-500/10 dark:text-brand-300">
          Built on CognoDB — a graph database
        </p>
        <h1 className="font-display text-4xl font-bold tracking-tight text-steel-900 dark:text-white md:text-5xl">
          See how one bad part
          <br />
          ripples through the <span className="text-brand-500">whole car world</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-steel-500 dark:text-steel-300">
          RecallPulse maps the automotive supply chain as a living graph — suppliers
          feed parts, parts go into car models, and people buy those cars. A defect
          anywhere in that chain travels along the edges, and RecallPulse follows it.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <HealthChip />
        </div>
      </motion.section>

      <section className="mt-10">
        <StatsGrid />
      </section>

      <div className="mt-12 space-y-12">
        <ActiveRecallsSection />
        <BrowseModelsSection />
        <section>
          <h2 className="mb-3 font-display text-xl font-semibold text-steel-900 dark:text-white">
            Inside the app
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {FEATURES.map((f, i) => (
              <motion.article
                key={f.title}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1 + i * 0.1 }}
                className="rounded-2xl border border-steel-200 bg-white p-5 shadow-sm dark:border-night-800 dark:bg-night-800"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-xl dark:bg-brand-500/10">
                  <span aria-hidden>{f.icon}</span>
                </div>
                <h3 className="font-display text-lg font-semibold text-steel-900 dark:text-white">
                  {f.title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-steel-500 dark:text-steel-300">{f.text}</p>
              </motion.article>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}