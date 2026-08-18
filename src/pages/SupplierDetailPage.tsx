import { Link, useParams } from 'react-router-dom'
import Skeleton from '../components/Skeleton'
import ErrorBanner from '../components/ErrorBanner'
import EmptyState from '../components/EmptyState'
import { useApi } from '../hooks/useApi'
import { getJSON } from '../api/client'
import type { SupplierDetail, SupplyTreeNode } from '../types'

/**
 * Supplier detail (Q7) — one supplier's ego network plus its variable-depth
 * supply chain: who it is sub-contracted by (primes), who it sub-contracts
 * (the tree), and the parts it supplies.
 */
export default function SupplierDetailPage() {
  const { id = '' } = useParams()
  const { phase, data, message, retry } = useApi(
    () => getJSON<SupplierDetail>(`/api/suppliers/${encodeURIComponent(id)}`),
    [id],
  )
  const tree = useApi(
    () =>
      getJSON<{ tree: SupplyTreeNode }>(`/api/suppliers/${encodeURIComponent(id)}/tree`),
    [id],
  )

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <Link to="/" className="text-sm font-medium text-brand-600 hover:underline dark:text-brand-400">
        ← Back to dashboard
      </Link>
      {phase === 'loading' ? (
        <div className="mt-4 space-y-4">
          <Skeleton className="h-36" />
          <Skeleton className="h-64" />
        </div>
      ) : phase === 'error' ? (
        <div className="mt-4">
          <ErrorBanner message={message} onRetry={retry} />
        </div>
      ) : (
        <SupplierDetailView
          supplier={data as SupplierDetail}
          treeState={tree}
        />
      )}
    </div>
  )
}

function SupplierDetailView({
  supplier,
  treeState,
}: {
  supplier: SupplierDetail
  treeState: ReturnType<typeof useApi<{ tree: SupplyTreeNode }>>
}) {
  return (
    <div className="mt-4 space-y-6">
      <header className="rounded-2xl border border-steel-200 bg-white p-6 shadow-sm dark:border-night-800 dark:bg-night-800">
        <p className="font-display text-3xl font-bold tracking-tight text-steel-900 dark:text-white">
          {supplier.name}
        </p>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          <span
            className={`rounded-full px-3 py-1 font-semibold ${
              supplier.tier === 1
                ? 'bg-steel-100 text-steel-700 dark:bg-night-900 dark:text-steel-200'
                : 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
            }`}
          >
            tier {supplier.tier}
          </span>
          <span className="rounded-full bg-steel-100 px-3 py-1 font-medium text-steel-700 dark:bg-night-900 dark:text-steel-200">
            🌍 {supplier.country}
          </span>
          {supplier.defective ? (
            <span className="rounded-full bg-red-100 px-3 py-1 font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-300">
              ⚠ Active recall{supplier.recalledSince ? ` since ${supplier.recalledSince}` : ''}
            </span>
          ) : (
            <span className="rounded-full bg-emerald-100 px-3 py-1 font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
              ✓ no open recall
            </span>
          )}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-steel-50 p-3 text-center dark:bg-night-900">
            <p className="font-display text-2xl font-bold text-steel-900 dark:text-white">
              {supplier.parts.length}
            </p>
            <p className="text-xs text-steel-500 dark:text-steel-300">parts supplied</p>
          </div>
          <div className="rounded-xl bg-steel-50 p-3 text-center dark:bg-night-900">
            <p className="font-display text-2xl font-bold text-steel-900 dark:text-white">
              {supplier.models}
            </p>
            <p className="text-xs text-steel-500 dark:text-steel-300">models reached</p>
          </div>
          <div className="rounded-xl bg-steel-50 p-3 text-center dark:bg-night-900">
            <p className="font-display text-2xl font-bold text-steel-900 dark:text-white">
              {supplier.primes.length}
            </p>
            <p className="text-xs text-steel-500 dark:text-steel-300">prime contractor{supplier.primes.length === 1 ? '' : 's'}</p>
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 font-display text-xl font-semibold text-steel-900 dark:text-white">
            Supply chain below
          </h2>
          {treeState.phase === 'loading' ? (
            <Skeleton className="h-40" />
          ) : treeState.phase === 'error' ? (
            <ErrorBanner message={treeState.message} onRetry={treeState.retry} />
          ) : (treeState.data as { tree: SupplyTreeNode }).tree.children.length === 0 ? (
            <EmptyState
              icon="🌳"
              title="No sub-contractors below"
              description={supplier.tier === 2 ? 'Tier-2 suppliers sit at the bottom of the chain — nothing below them.' : 'This supplier works directly, with no sub-contractors in the graph.'}
            />
          ) : (
            <div className="rounded-2xl border border-steel-200 bg-white p-5 shadow-sm dark:border-night-800 dark:bg-night-800">
              <TreeNode node={(treeState.data as { tree: SupplyTreeNode }).tree} depth={0} />
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 font-display text-xl font-semibold text-steel-900 dark:text-white">
            Prime contractors <span className="text-sm font-normal text-steel-400">(who it reports to)</span>
          </h2>
          {supplier.primes.length === 0 ? (
            <EmptyState
              icon="🏗️"
              title="No primes above"
              description="This supplier works directly with the automakers."
            />
          ) : (
            <div className="flex flex-wrap gap-2">
              {supplier.primes.map((p) => (
                <Link
                  key={p.id}
                  to={`/suppliers/${p.id}`}
                  className="rounded-full border border-steel-200 bg-white px-4 py-2 text-sm font-medium text-steel-700 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 dark:border-night-800 dark:bg-night-800 dark:text-steel-200 dark:hover:border-brand-800 dark:hover:bg-brand-500/10 dark:hover:text-brand-300"
                >
                  {p.name} <span className="text-xs text-steel-400">· {p.country}</span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      <section>
        <h2 className="mb-3 font-display text-xl font-semibold text-steel-900 dark:text-white">
          Parts supplied
        </h2>
        {supplier.parts.length === 0 ? (
          <EmptyState
            icon="⚙️"
            title="No direct parts"
            description="This supplier feeds the chain through its prime contractors instead of supplying parts directly."
          />
        ) : (
          <div className="flex flex-wrap gap-2">
            {supplier.parts.map((p) => (
              <Link
                key={p.id}
                to={`/parts/${p.id}`}
                className="rounded-full border border-steel-200 bg-white px-4 py-2 text-sm font-medium text-steel-700 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 dark:border-night-800 dark:bg-night-800 dark:text-steel-200 dark:hover:border-brand-800 dark:hover:bg-brand-500/10 dark:hover:text-brand-300"
              >
                {p.name} <span className="text-xs text-steel-400">· {p.category}</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function TreeNode({ node, depth }: { node: SupplyTreeNode; depth: number }) {
  return (
    <ul className={depth === 0 ? 'space-y-1' : 'ml-5 mt-1 space-y-1 border-l border-steel-200 pl-4 dark:border-night-800'}>
      <li className="flex items-center gap-2">
        <span
          className={`inline-block h-2 w-2 rounded-full ${
            depth === 0 ? 'bg-brand-500' : 'bg-steel-300 dark:bg-steel-600'
          }`}
        />
        <Link
          to={`/suppliers/${node.id}`}
          className={`text-sm font-medium text-steel-800 hover:text-brand-600 dark:text-steel-100 dark:hover:text-brand-400 ${
            depth === 0 ? 'font-semibold' : ''
          }`}
        >
          {node.name}
        </Link>
        {node.country ? (
          <span className="text-xs text-steel-400 dark:text-steel-300">{node.country}</span>
        ) : null}
      </li>
      {node.children.length > 0 ? (
        <li>
          {node.children.map((child) => (
            <TreeNode key={child.id} node={child} depth={depth + 1} />
          ))}
        </li>
      ) : null}
    </ul>
  )
}