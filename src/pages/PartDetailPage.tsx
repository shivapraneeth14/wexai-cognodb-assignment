import { Link, useParams } from 'react-router-dom'
import Skeleton from '../components/Skeleton'
import ErrorBanner from '../components/ErrorBanner'
import EmptyState from '../components/EmptyState'
import { useApi } from '../hooks/useApi'
import { getJSON } from '../api/client'
import type { PartDetail } from '../types'

/**
 * Part detail (Q6) — one part's ego network: the models that use it,
 * the suppliers that make it, and the parts it is frequently paired with.
 */
export default function PartDetailPage() {
  const { id = '' } = useParams()
  const { phase, data, message, retry } = useApi(
    () => getJSON<PartDetail>(`/api/parts/${encodeURIComponent(id)}`),
    [id],
  )

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <Link to="/" className="text-sm font-medium text-brand-600 hover:underline dark:text-brand-400">
        ← Back to dashboard
      </Link>
      {phase === 'loading' ? (
        <div className="mt-4 space-y-4">
          <Skeleton className="h-32" />
          <Skeleton className="h-64" />
        </div>
      ) : phase === 'error' ? (
        <div className="mt-4">
          <ErrorBanner message={message} onRetry={retry} />
        </div>
      ) : (
        <PartDetailView part={data as PartDetail} />
      )}
    </div>
  )
}

function PartDetailView({ part }: { part: PartDetail }) {
  return (
    <div className="mt-4 space-y-6">
      <header className="rounded-2xl border border-steel-200 bg-white p-6 shadow-sm dark:border-night-800 dark:bg-night-800">
        <p className="font-display text-3xl font-bold tracking-tight text-steel-900 dark:text-white">
          {part.name}
        </p>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          <span className="rounded-full bg-brand-50 px-3 py-1 font-semibold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
            {part.category}
          </span>
          <span className="rounded-full bg-steel-100 px-3 py-1 font-medium text-steel-700 dark:bg-night-900 dark:text-steel-200">
            🚗 {part.models.length} models
          </span>
          <span className="rounded-full bg-steel-100 px-3 py-1 font-medium text-steel-700 dark:bg-night-900 dark:text-steel-200">
            🏭 {part.suppliers.length} suppliers
          </span>
        </div>
      </header>

      <section>
        <h2 className="mb-3 font-display text-xl font-semibold text-steel-900 dark:text-white">
          Car models using this part
        </h2>
        {part.models.length === 0 ? (
          <EmptyState icon="🚗" title="No models use this part" />
        ) : (
          <div className="flex flex-wrap gap-2">
            {part.models.map((m) => (
              <Link
                key={m.id}
                to={`/models/${m.id}`}
                className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                  m.recalled
                    ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-500/10 dark:text-red-300'
                    : 'border-steel-200 bg-white text-steel-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 dark:border-night-800 dark:bg-night-800 dark:text-steel-200'
                }`}
              >
                {m.name} · {m.year}
                {m.recalled ? ' ⚠' : ''}
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-display text-xl font-semibold text-steel-900 dark:text-white">
          Suppliers making it
        </h2>
        {part.suppliers.length === 0 ? (
          <EmptyState icon="🏭" title="No suppliers recorded" />
        ) : (
          <div className="flex flex-wrap gap-2">
            {part.suppliers.map((s) => (
              <Link
                key={s.id}
                to={`/suppliers/${s.id}`}
                className="rounded-full border border-steel-200 bg-white px-4 py-2 text-sm font-medium text-steel-700 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 dark:border-night-800 dark:bg-night-800 dark:text-steel-200 dark:hover:border-brand-800 dark:hover:bg-brand-500/10 dark:hover:text-brand-300"
              >
                {s.name} <span className="text-xs text-steel-400">· tier {s.tier} · {s.country}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-display text-xl font-semibold text-steel-900 dark:text-white">
          Frequently paired parts <span className="text-sm font-normal text-steel-400">(2 hops)</span>
        </h2>
        {part.paired.length === 0 ? (
          <EmptyState icon="🔗" title="No frequently paired parts" />
        ) : (
          <div className="flex flex-wrap gap-2">
            {part.paired.map((q) => (
              <Link
                key={q.id}
                to={`/parts/${q.id}`}
                className="rounded-full border border-dashed border-steel-300 bg-white px-4 py-2 text-sm font-medium text-steel-600 transition-colors hover:border-brand-400 hover:text-brand-700 dark:border-night-800 dark:bg-night-800 dark:text-steel-300 dark:hover:text-brand-300"
              >
                {q.name} <span className="text-xs text-steel-400">· paired {q.paired}×</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}