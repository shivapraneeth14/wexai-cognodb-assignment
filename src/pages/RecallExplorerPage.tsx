import { Fragment, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import Skeleton from '../components/Skeleton'
import ErrorBanner from '../components/ErrorBanner'
import EmptyState from '../components/EmptyState'
import { useApi } from '../hooks/useApi'
import { getJSON } from '../api/client'
import type { RecalledSupplier, RecallDetailResponse } from '../types'

/**
 * Recall Explorer — the app's core interaction (Q1).
 * Left: every defective supplier. Right: its blast radius —
 * parts → models → owners, with the supplier→part hop count per row.
 */
export default function RecallExplorerPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const selected = searchParams.get('supplier')

  const list = useApi(() => getJSON<{ suppliers: RecalledSupplier[] }>('/api/recalls'), [])
  const detail = useApi(
    () =>
      getJSON<RecallDetailResponse>(`/api/recalls/${encodeURIComponent(selected ?? '')}`),
    [selected],
    selected === null,
  )

  const select = (id: string) => setSearchParams({ supplier: id })

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <header className="mb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-steel-900 dark:text-white">
          Recall Explorer
        </h1>
        <p className="mt-1 max-w-2xl text-steel-500 dark:text-steel-300">
          Pick a supplier on the left. The panel shows the defect's blast radius:
          the parts it feeds, the car models those parts are used in, and the
          owners of those cars.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Supplier list */}
        <section aria-label="Defective suppliers">
          {list.phase === 'loading' ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-24" />
              ))}
            </div>
          ) : list.phase === 'error' ? (
            <ErrorBanner message={list.message} onRetry={list.retry} />
          ) : (list.data as { suppliers: RecalledSupplier[] }).suppliers.length === 0 ? (
            <EmptyState icon="🎉" title="No active recalls" />
          ) : (
            <div className="space-y-3">
              {(list.data as { suppliers: RecalledSupplier[] }).suppliers.map((sup) => {
                const isActive = sup.id === selected
                return (
                  <button
                    key={sup.id}
                    onClick={() => select(sup.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition-all ${
                      isActive
                        ? 'border-brand-400 bg-brand-50 shadow-md dark:border-brand-700 dark:bg-brand-500/10'
                        : 'border-steel-200 bg-white hover:border-brand-300 hover:bg-brand-50/50 dark:border-night-800 dark:bg-night-800 dark:hover:border-brand-800 dark:hover:bg-brand-500/5'
                    }`}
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
                      <span className="text-xs text-steel-400 dark:text-steel-300">
                        since {sup.recalledSince}
                      </span>
                    </div>
                    <p className="mt-2 font-display font-semibold text-steel-900 dark:text-white">
                      {sup.name}
                    </p>
                    <p className="text-xs text-steel-400 dark:text-steel-300">
                      {sup.parts} parts → {sup.models} models · {sup.country}
                    </p>
                  </button>
                )
              })}
            </div>
          )}
        </section>

        {/* Blast radius panel */}
        <section aria-label="Blast radius">
          {!selected ? (
            <EmptyState
              icon="👈"
              title="Pick a supplier"
              description="Choose one of the defective suppliers on the left to see its blast radius unfold."
            />
          ) : detail.phase === 'loading' ? (
            <div className="space-y-4">
              <Skeleton className="h-24" />
              <Skeleton className="h-64" />
            </div>
          ) : detail.phase === 'error' ? (
            <ErrorBanner message={detail.message} onRetry={detail.retry} />
          ) : (
            <BlastPanel
              detail={detail.data as RecallDetailResponse}
              supplier={
                (list.data as { suppliers: RecalledSupplier[] }).suppliers.find(
                  (s) => s.id === selected,
                )
              }
              onRetry={detail.retry}
              errorMessage={detail.message}
              phase={detail.phase}
            />
          )}
        </section>
      </div>
    </div>
  )
}

interface BlastPanelProps {
  detail: RecallDetailResponse
  supplier: RecalledSupplier | undefined
  onRetry: () => void
  errorMessage: string
  phase: 'loading' | 'error' | 'ready'
}

/**
 * The "alive" moment: the defect visibly propagates through the graph —
 * supplier → parts → models → owners — with a staggered spring animation
 * that mirrors the actual hop structure of Q1. Remounts (via playKey) on
 * replay; supplier switches re-trigger it naturally.
 */
function RippleStrip({
  supplier,
  summary,
  playKey,
  onReplay,
}: {
  supplier: RecalledSupplier | undefined
  summary: RecallDetailResponse['summary']
  playKey: number
  onReplay: () => void
}) {
  const steps = [
    { icon: '🏭', label: supplier?.name ?? 'Supplier', sub: supplier ? `tier ${supplier.tier}` : '' },
    { icon: '⚙️', label: `${summary.parts}`, sub: summary.parts === 1 ? 'affected part' : 'affected parts' },
    { icon: '🚗', label: `${summary.models}`, sub: summary.models === 1 ? 'car model' : 'car models' },
    { icon: '🧑', label: summary.owners.toLocaleString(), sub: summary.owners === 1 ? 'owner at risk' : 'owners at risk' },
  ]
  return (
    <div className="rounded-2xl border border-steel-200 bg-white p-4 shadow-sm dark:border-night-800 dark:bg-night-800">
      <div className="flex flex-wrap items-center gap-2">
        {steps.map((step, i) => (
          <Fragment key={`${playKey}-${i}`}>
            {i > 0 ? (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 0.4, 1] }}
                transition={{ delay: i * 0.45 + 0.25, duration: 0.9 }}
                className="text-xl text-brand-500"
                aria-hidden
              >
                →
              </motion.span>
            ) : null}
            <motion.div
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.45, type: 'spring', stiffness: 220, damping: 16 }}
              className={`flex items-center gap-2 rounded-2xl border px-4 py-2.5 ${
                i === 0
                  ? 'border-brand-300 bg-brand-50 dark:border-brand-800 dark:bg-brand-500/10'
                  : 'border-steel-200 bg-steel-50 dark:border-night-800 dark:bg-night-900'
              }`}
            >
              <span className="text-lg" aria-hidden>
                {step.icon}
              </span>
              <span>
                <span className={`block font-display font-bold leading-tight ${i === 0 ? 'text-brand-700 dark:text-brand-300' : 'text-steel-800 dark:text-steel-100'}`}>
                  {step.label}
                </span>
                <span className="block text-[11px] text-steel-400 dark:text-steel-300">{step.sub}</span>
              </span>
            </motion.div>
          </Fragment>
        ))}
        <button
          onClick={onReplay}
          className="ml-auto rounded-full border border-steel-200 px-3 py-1.5 text-xs font-semibold text-steel-500 transition-colors hover:border-brand-300 hover:text-brand-600 dark:border-night-800 dark:text-steel-300 dark:hover:text-brand-300"
        >
          ▶ Replay
        </button>
      </div>
      <p className="mt-2 text-[11px] text-steel-400 dark:text-steel-300">
        The ripple follows Q1's path through the graph: supplier → part → car model → owner
        {supplier?.tier === 2 ? ' (the tier-2 hop crosses SUB_CONTRACTED_BY first)' : ''}.
      </p>
    </div>
  )
}

function BlastPanel({ detail, supplier, onRetry, errorMessage, phase }: BlastPanelProps) {
  const [playKey, setPlayKey] = useState(0)
  if (phase === 'loading') {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24" />
        <Skeleton className="h-64" />
      </div>
    )
  }
  if (phase === 'error') return <ErrorBanner message={errorMessage} onRetry={onRetry} />

  const { summary, blast, limit } = detail
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-brand-200 bg-white p-5 shadow-sm dark:border-brand-900 dark:bg-night-800">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-600 dark:text-brand-400">
          <span className="h-2 w-2 animate-pulse rounded-full bg-brand-500" />
          Active recall — blast radius
        </div>
        {supplier ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display text-xl font-bold text-steel-900 dark:text-white">
              {supplier.name}
              <span className="ml-2 text-sm font-medium text-steel-400">
                tier {supplier.tier} · {supplier.country} · since {supplier.recalledSince}
              </span>
            </p>
            <Link
              to={`/suppliers/${supplier.id}`}
              className="text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              View supplier page →
            </Link>
          </div>
        ) : null}
        <div className="mt-4 grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-brand-50 p-3 text-center dark:bg-brand-500/10">
            <p className="font-display text-2xl font-bold text-brand-700 dark:text-brand-300">
              {summary.parts}
            </p>
            <p className="text-xs text-steel-500 dark:text-steel-300">affected parts</p>
          </div>
          <div className="rounded-xl bg-brand-50 p-3 text-center dark:bg-brand-500/10">
            <p className="font-display text-2xl font-bold text-brand-700 dark:text-brand-300">
              {summary.models}
            </p>
            <p className="text-xs text-steel-500 dark:text-steel-300">car models</p>
          </div>
          <div className="rounded-xl bg-brand-50 p-3 text-center dark:bg-brand-500/10">
            <p className="font-display text-2xl font-bold text-brand-700 dark:text-brand-300">
              {summary.owners.toLocaleString()}
            </p>
            <p className="text-xs text-steel-500 dark:text-steel-300">owners at risk</p>
          </div>
        </div>
      </div>

      <RippleStrip supplier={supplier} summary={summary} playKey={playKey} onReplay={() => setPlayKey((k) => k + 1)} />

      <div className="overflow-hidden rounded-2xl border border-steel-200 bg-white shadow-sm dark:border-night-800 dark:bg-night-800">
        <div className="flex items-center justify-between border-b border-steel-100 px-5 py-3 dark:border-night-800">
          <h2 className="font-display font-semibold text-steel-900 dark:text-white">
            Affected owners
          </h2>
          <span className="text-xs text-steel-400 dark:text-steel-300">
            {blast.length >= limit ? `showing first ${blast.length} of ${summary.owners.toLocaleString()}` : `${blast.length} shown`}
          </span>
        </div>
        {blast.length === 0 ? (
          <div className="p-5">
            <EmptyState icon="🎉" title="No affected owners found" />
          </div>
        ) : (
          <div className="max-h-[540px] overflow-y-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-steel-50 text-xs uppercase tracking-wider text-steel-400 dark:bg-night-900 dark:text-steel-300">
                <tr>
                  <th className="px-5 py-3 font-semibold">Owner</th>
                  <th className="px-5 py-3 font-semibold">Car</th>
                  <th className="hidden px-5 py-3 font-semibold md:table-cell">Affected via</th>
                  <th className="px-5 py-3 text-right font-semibold">Path</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-steel-100 dark:divide-night-800">
                {blast.map((row, i) => (
                  <tr key={i} className="transition-colors hover:bg-brand-50/40 dark:hover:bg-brand-500/5">
                    <td className="px-5 py-3">
                      <p className="font-medium text-steel-800 dark:text-steel-100">{row.owner}</p>
                      <p className="text-xs text-steel-400 dark:text-steel-300">{row.city}</p>
                    </td>
                    <td className="px-5 py-3">
                      <Link
                        to={`/models/${row.modelId}`}
                        className="font-medium text-brand-600 hover:underline dark:text-brand-400"
                      >
                        {row.model} · {row.year}
                      </Link>
                    </td>
                    <td className="hidden px-5 py-3 md:table-cell">
                      <p className="text-steel-700 dark:text-steel-200">{row.part}</p>
                      <p className="text-xs text-steel-400 dark:text-steel-300">{row.category}</p>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className="inline-block rounded-full bg-steel-100 px-2.5 py-1 text-xs font-semibold text-steel-600 dark:bg-night-900 dark:text-steel-200">
                        {row.hops} hop{row.hops > 1 ? 's' : ''} → part
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}