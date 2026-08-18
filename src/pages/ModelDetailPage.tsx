import { Link, useParams } from 'react-router-dom'
import Skeleton from '../components/Skeleton'
import ErrorBanner from '../components/ErrorBanner'
import EmptyState from '../components/EmptyState'
import { useApi } from '../hooks/useApi'
import { getJSON } from '../api/client'
import type { ModelDetail } from '../types'

const CATEGORY_STYLES: Record<string, string> = {
  airbag: 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300',
  brake: 'bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-300',
  engine: 'bg-steel-100 text-steel-700 dark:bg-night-900 dark:text-steel-200',
  seat: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
  sensor: 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300',
  electrical: 'bg-purple-50 text-purple-700 dark:bg-purple-500/10 dark:text-purple-300',
  steering: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
  suspension: 'bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-300',
}

/**
 * Model detail (Q5) — one car model's 2-hop ego network:
 * manufacturer (1 hop) + parts + those parts' suppliers (2 hops).
 */
export default function ModelDetailPage() {
  const { id = '' } = useParams()
  const { phase, data, message, retry } = useApi(
    () => getJSON<ModelDetail>(`/api/models/${encodeURIComponent(id)}`),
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
        <ModelDetailView model={data as ModelDetail} />
      )}
    </div>
  )
}

function ModelDetailView({ model }: { model: ModelDetail }) {
  const recalledParts = model.parts.filter((p) => p.recalled)
  return (
    <div className="mt-4 space-y-6">
      <header className="rounded-2xl border border-steel-200 bg-white p-6 shadow-sm dark:border-night-800 dark:bg-night-800">
        <p className="font-display text-3xl font-bold tracking-tight text-steel-900 dark:text-white">
          {model.name}
          <span className="ml-2 align-middle text-lg font-medium text-steel-400">model year {model.year}</span>
        </p>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          {model.manufacturer ? (
            <span className="rounded-full bg-steel-100 px-3 py-1 font-medium text-steel-700 dark:bg-night-900 dark:text-steel-200">
              🏢 {model.manufacturer.name} — {model.manufacturer.country}
            </span>
          ) : null}
          <span className="rounded-full bg-steel-100 px-3 py-1 font-medium text-steel-700 dark:bg-night-900 dark:text-steel-200">
            🧑 {model.ownerCount.toLocaleString()} owners
          </span>
          {recalledParts.length > 0 ? (
            <span className="rounded-full bg-red-100 px-3 py-1 font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-300">
              ⚠ {recalledParts.length} recalled part{recalledParts.length > 1 ? 's' : ''}
            </span>
          ) : (
            <span className="rounded-full bg-emerald-100 px-3 py-1 font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
              ✓ no recalled parts
            </span>
          )}
        </div>
      </header>

      <section>
        <h2 className="mb-3 font-display text-xl font-semibold text-steel-900 dark:text-white">
          Parts in this model
        </h2>
        {model.parts.length === 0 ? (
          <EmptyState icon="⚙️" title="No parts recorded" description="This model has no part data in the graph." />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-steel-200 bg-white shadow-sm dark:border-night-800 dark:bg-night-800">
            <div className="max-h-[400px] overflow-y-auto">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-steel-50 text-xs uppercase tracking-wider text-steel-400 dark:bg-night-900 dark:text-steel-300">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Part</th>
                    <th className="px-5 py-3 font-semibold">Category</th>
                    <th className="px-5 py-3 font-semibold">Recall status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-steel-100 dark:divide-night-800">
                  {model.parts.map((part) => (
                    <tr key={part.id} className="transition-colors hover:bg-brand-50/40 dark:hover:bg-brand-500/5">
                      <td className="px-5 py-3">
                        <Link
                          to={`/parts/${part.id}`}
                          className="font-medium text-steel-800 hover:text-brand-600 hover:underline dark:text-steel-100 dark:hover:text-brand-400"
                        >
                          {part.name}
                        </Link>
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            CATEGORY_STYLES[part.category] ??
                            'bg-steel-100 text-steel-600 dark:bg-night-900 dark:text-steel-300'
                          }`}
                        >
                          {part.category}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        {part.recalled ? (
                          <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-300">
                            Recalled{part.recalledSince ? ` since ${part.recalledSince}` : ''}
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                            Clear
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-display text-xl font-semibold text-steel-900 dark:text-white">
          Parts suppliers <span className="text-sm font-normal text-steel-400">(2 hops away)</span>
        </h2>
        {model.suppliers.length === 0 ? (
          <EmptyState icon="🏭" title="No suppliers found" />
        ) : (
          <div className="flex flex-wrap gap-2">
            {model.suppliers.map((s) => (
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
    </div>
  )
}