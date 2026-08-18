import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Skeleton from '../components/Skeleton'
import ErrorBanner from '../components/ErrorBanner'
import EmptyState from '../components/EmptyState'
import { useApi } from '../hooks/useApi'
import { getJSON } from '../api/client'
import type { SearchResponse, SearchResult } from '../types'

const GROUP_LABELS: Record<string, string> = {
  CarModel: 'Car models',
  Part: 'Parts',
  Supplier: 'Suppliers',
  Owner: 'Owners',
  Manufacturer: 'Manufacturers',
}

const GROUP_ICONS: Record<string, string> = {
  CarModel: '🚗',
  Part: '⚙️',
  Supplier: '🏭',
  Owner: '🧑',
  Manufacturer: '🏢',
}

/** Page for a search hit — models, parts and suppliers have pages; owners/manufacturers don't yet. */
function resultHref(r: SearchResult): string | null {
  if (r.label === 'CarModel') return `/models/${r.id}`
  if (r.label === 'Part') return `/parts/${r.id}`
  if (r.label === 'Supplier') return `/suppliers/${r.id}`
  return null
}

/**
 * Global type-ahead search (Q4). Debounced input, grouped results,
 * and the usual four states. No submit button — results appear as you type.
 */
export default function SearchPage() {
  const [term, setTerm] = useState('')
  const [debounced, setDebounced] = useState('')

  useEffect(() => {
    const t = setTimeout(() => setDebounced(term.trim()), 250)
    return () => clearTimeout(t)
  }, [term])

  const { phase, data, message, retry } = useApi(
    () => getJSON<SearchResponse>(`/api/search?q=${encodeURIComponent(debounced)}`),
    [debounced],
  )

  const grouped: Record<string, SearchResult[]> = {}
  for (const r of (data as SearchResponse | null)?.results ?? []) {
    ;(grouped[r.label] ??= []).push(r)
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="font-display text-3xl font-bold tracking-tight text-steel-900 dark:text-white">
        Search the graph
      </h1>
      <p className="mt-1 text-steel-500 dark:text-steel-300">
        One query, five node types — models, parts, suppliers, owners and manufacturers.
      </p>

      <div className="relative mt-6">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-steel-400" aria-hidden>
          🔍
        </span>
        <input
          autoFocus
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Try “airbag”, “Brio”, “Globex”…"
          aria-label="Search the graph"
          className="w-full rounded-2xl border border-steel-200 bg-white py-3.5 pl-12 pr-4 font-body text-steel-800 shadow-sm outline-none transition-shadow placeholder:text-steel-300 focus:border-brand-400 focus:ring-4 focus:ring-brand-500/10 dark:border-night-800 dark:bg-night-800 dark:text-steel-100 dark:placeholder:text-steel-500"
        />
      </div>

      <div className="mt-8">
        {!debounced ? (
          <EmptyState
            icon="⌨️"
            title="Type to search"
            description="Results appear as you type — across every node type in the graph."
          />
        ) : phase === 'loading' ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : phase === 'error' ? (
          <ErrorBanner message={message} onRetry={retry} />
        ) : Object.keys(grouped).length === 0 ? (
          <EmptyState
            icon="🤷"
            title={`Nothing matches “${debounced}”`}
            description="Try a part name, a car model, a supplier — or even an owner's first name."
          />
        ) : (
          <div className="space-y-6">
            {Object.entries(grouped).map(([label, rows]) => (
              <section key={label}>
                <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-steel-400 dark:text-steel-300">
                  {GROUP_ICONS[label]} {GROUP_LABELS[label]} · {rows.length}
                </h2>
                <div className="overflow-hidden rounded-2xl border border-steel-200 bg-white shadow-sm dark:border-night-800 dark:bg-night-800">
                  {rows.map((r, i) => {
                    const href = resultHref(r)
                    const inner = (
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-medium text-steel-800 dark:text-steel-100">
                          {r.name}
                          {r.label === 'CarModel' && r.year ? (
                            <span className="ml-2 text-xs font-normal text-steel-400">model year {r.year}</span>
                          ) : null}
                        </p>
                        <span className="rounded-full bg-steel-100 px-2.5 py-0.5 text-[11px] font-medium text-steel-500 dark:bg-night-900 dark:text-steel-300">
                          {GROUP_LABELS[r.label]}
                        </span>
                      </div>
                    )
                    return href ? (
                      <Link
                        key={r.id}
                        to={href}
                        className={`block px-5 py-3 transition-colors hover:bg-brand-50/60 dark:hover:bg-brand-500/5 ${
                          i > 0 ? 'border-t border-steel-100 dark:border-night-800' : ''
                        }`}
                      >
                        {inner}
                      </Link>
                    ) : (
                      <div
                        key={r.id}
                        className={`px-5 py-3 ${i > 0 ? 'border-t border-steel-100 dark:border-night-800' : ''}`}
                      >
                        {inner}
                      </div>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}