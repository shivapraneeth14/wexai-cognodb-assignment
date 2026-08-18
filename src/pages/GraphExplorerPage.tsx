import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ForceGraph2D from 'react-force-graph-2d'
import Skeleton from '../components/Skeleton'
import ErrorBanner from '../components/ErrorBanner'
import { useApi } from '../hooks/useApi'
import { getJSON } from '../api/client'
import type { GraphNeighborhoodResponse, GraphSeedResponse } from '../types'

const NODE_COLORS: Record<string, string> = {
  Manufacturer: '#6b7284',
  CarModel: '#fd7d14',
  Part: '#3b82f6',
  Supplier: '#8b5cf6',
  Owner: '#10b981',
}

interface GraphNode {
  id: string
  appId: string
  label: string
  name: string
}

interface GraphLink {
  source: string
  target: string
  relType: string
}

const MAX_NODES = 150

/** Re-measures the container so the force graph stays responsive. */
function useContainerWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => setWidth(el.clientWidth)
    update()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null
    ro?.observe(el)
    window.addEventListener('resize', update)
    return () => {
      ro?.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [])
  return { ref, width }
}

/**
 * Graph Explorer (Q8) — an interactive force-directed view of the supply
 * chain. The app never fetches the whole graph: it walks it one hop at a
 * time. Click any node to expand its neighborhood; the panel shows detail
 * links for the focused node's neighbors.
 */
export default function GraphExplorerPage() {
  const { ref, width } = useContainerWidth<HTMLDivElement>()
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const [nodes, setNodes] = useState<Map<string, GraphNode>>(new Map())
  const [links, setLinks] = useState<GraphLink[]>([])
  const [notices, setNotices] = useState<string[]>([])

  const seed = useApi(() => getJSON<GraphSeedResponse>('/api/graph/seed'), [])
  const neighborhood = useApi(
    () => getJSON<GraphNeighborhoodResponse>(`/api/graph/${encodeURIComponent(focusedId ?? '')}`),
    [focusedId],
    focusedId === null,
  )

  // When the seed arrives, start the walk there.
  useEffect(() => {
    if (seed.phase === 'ready' && seed.data && !focusedId) {
      const node = seed.data.node
      setFocusedId(node.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed.phase])

  // Merge each fetched neighborhood into the graph state (dedupe by id).
  // Nodes are keyed by their stable appId (part-…, model-…, sup-…) — never by
  // the Neo4j elementId, which changes between calls and can't be queried.
  useEffect(() => {
    const nb = neighborhood.data?.node
    if (!nb) return
    const key = (n: { id: string; appId?: string }) => n.appId ?? n.id
    setNodes((prev) => {
      const next = new Map(prev)
      next.set(key(nb), { id: key(nb), appId: key(nb), label: nb.label, name: nb.name })
      for (const l of [...nb.outgoing, ...nb.incoming]) {
        if (!next.has(key(l))) {
          next.set(key(l), { id: key(l), appId: l.appId ?? l.id, label: l.label, name: l.name })
        }
      }
      return next
    })
    setLinks((prev) => {
      const seen = new Set(prev.map((l) => `${l.source}|${l.target}|${l.relType}`))
      const added: GraphLink[] = []
      for (const l of nb.outgoing) {
        const k = `${key(nb)}|${key(l)}|${l.relType}`
        if (!seen.has(k)) {
          seen.add(k)
          added.push({ source: key(nb), target: key(l), relType: l.relType })
        }
      }
      for (const l of nb.incoming) {
        const k = `${key(l)}|${key(nb)}|${l.relType}`
        if (!seen.has(k)) {
          seen.add(k)
          added.push({ source: key(l), target: key(nb), relType: l.relType })
        }
      }
      return [...prev, ...added]
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [neighborhood.data])

  // Node-cap notice — separate effect so it always sees the merged size.
  useEffect(() => {
    if (nodes.size >= MAX_NODES) {
      setNotices((prev) =>
        prev.includes('You reached the 150-node cap for this session. Click "Reset" to start over.')
          ? prev
          : [...prev, 'You reached the 150-node cap for this session. Click "Reset" to start over.'],
      )
    }
  }, [nodes])

  const handleNodeClick = useCallback((node: { id: string; appId?: string }) => {
    setFocusedId(node.appId ?? node.id)
  }, [])

  const reset = useCallback(() => {
    setNodes(new Map())
    setLinks([])
    setNotices([])
    if (seed.data) setFocusedId(seed.data.node.id)
  }, [seed.data])

  const graphData = useMemo(
    () => ({
      nodes: [...nodes.values()].map((n) => ({ ...n })),
      links: links.map((l) => ({ ...l })),
    }),
    [nodes, links],
  )

  const focusedNode = nodes.get(focusedId ?? '')
  const nb = neighborhood.data?.node

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-steel-900 dark:text-white">
            Graph Explorer
          </h1>
          <p className="mt-1 max-w-2xl text-steel-500 dark:text-steel-300">
            The supply chain, as a living graph. Drag to move nodes, scroll to zoom,
            <span className="font-semibold text-brand-600 dark:text-brand-400"> click a node to expand its neighborhood</span>.
            Colour = node type (see legend).
          </p>
        </div>
        <button
          onClick={reset}
          className="rounded-full border border-steel-200 bg-white px-4 py-2 text-sm font-semibold text-steel-600 transition-colors hover:border-brand-300 hover:text-brand-700 dark:border-night-800 dark:bg-night-800 dark:text-steel-200 dark:hover:text-brand-300"
        >
          ↺ Reset
        </button>
      </header>

      {notices.map((n) => (
        <p key={n} className="mb-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
          {n}
        </p>
      ))}

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <div className="relative h-[560px] overflow-hidden rounded-2xl border border-steel-200 bg-white shadow-sm dark:border-night-800 dark:bg-night-800">
          {/* The measured container must always be mounted, or the force graph never gets a width. */}
          <div ref={ref} className="h-full w-full">
            {seed.phase === 'loading' || (focusedId && neighborhood.phase === 'loading' && nodes.size === 0) ? (
              <div className="p-6">
                <Skeleton className="h-full w-full" />
              </div>
            ) : neighborhood.phase === 'error' ? (
              <div className="p-6">
                <ErrorBanner message={neighborhood.message} onRetry={neighborhood.retry} />
              </div>
            ) : nodes.size === 0 ? (
              <div className="flex h-full items-center justify-center p-6 text-center text-sm text-steel-400 dark:text-steel-300">
                No graph loaded yet — pick a node to start walking.
              </div>
            ) : width > 0 ? (
              <ForceGraph2D
                width={width}
                height={560}
                graphData={graphData}
                nodeColor={(n: { label: string }) => NODE_COLORS[n.label] ?? '#8790a1'}
                nodeLabel={(n: { label: string; name: string }) => `${n.label}: ${n.name}`}
                nodeVal={(n: { label: string }) => (n.label === 'CarModel' ? 4 : n.label === 'Part' ? 2 : 1)}
                linkLabel={(l: { relType: string }) => l.relType}
                linkDirectionalArrowLength={4}
                linkDirectionalArrowRelPos={1}
                linkColor={() => '#b1b8c4'}
                backgroundColor="transparent"
                onNodeClick={handleNodeClick as never}
                cooldownTicks={80}
              />
            ) : null}
          </div>
        </div>

        {/* Focus panel */}
        <aside className="rounded-2xl border border-steel-200 bg-white p-5 shadow-sm dark:border-night-800 dark:bg-night-800">
          {!focusedNode ? (
            <p className="text-sm text-steel-400 dark:text-steel-300">Click a node to inspect it.</p>
          ) : (
            <>
              <p className="text-xs font-semibold uppercase tracking-widest text-steel-400 dark:text-steel-300">
                Focused node
              </p>
              <div className="mt-1 flex items-center gap-2">
                <span className="h-3 w-3 rounded-full" style={{ background: NODE_COLORS[focusedNode.label] ?? '#8790a1' }} />
                <p className="font-display font-semibold text-steel-900 dark:text-white">{focusedNode.name}</p>
              </div>
              <p className="mt-1 text-xs text-steel-400 dark:text-steel-300">
                {focusedNode.label} · {nb ? `${nb.outgoing.length} out · ${nb.incoming.length} in` : ''}
              </p>

              {nb ? (
                <div className="mt-4 space-y-4 text-sm">
                  {nb.outgoing.length > 0 ? (
                    <div>
                      <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-steel-400">Goes to</p>
                      <ul className="space-y-1">
                        {nb.outgoing.slice(0, 12).map((l) => (
                          <NeighborRow key={l.id} label={l.label} name={l.name} relType={l.relType} appId={l.appId} />
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {nb.incoming.length > 0 ? (
                    <div>
                      <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-steel-400">Comes from</p>
                      <ul className="space-y-1">
                        {nb.incoming.slice(0, 12).map((l) => (
                          <NeighborRow key={l.id} label={l.label} name={l.name} relType={l.relType} appId={l.appId} />
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  <div className="border-t border-steel-100 pt-3 dark:border-night-800">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-steel-400">Legend</p>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(NODE_COLORS).map(([label, color]) => (
                        <span key={label} className="flex items-center gap-1.5 text-xs text-steel-500 dark:text-steel-300">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
                          {label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </aside>
      </div>
    </div>
  )
}

function NeighborRow({ label, name, relType, appId }: { label: string; name: string; relType: string; appId: string }) {
  const href =
    label === 'CarModel' ? `/models/${appId}` : label === 'Part' ? `/parts/${appId}` : label === 'Supplier' ? `/suppliers/${appId}` : null
  const body = (
    <span className="flex items-center justify-between gap-2">
      <span className="truncate">{name}</span>
      <span className="shrink-0 rounded-full bg-steel-100 px-2 py-0.5 text-[10px] font-semibold text-steel-500 dark:bg-night-900 dark:text-steel-300">
        {relType}
      </span>
    </span>
  )
  return (
    <li className="rounded-lg px-2 py-1 transition-colors hover:bg-steel-50 dark:hover:bg-night-900">
      {href ? (
        <Link to={href} className="block text-steel-700 hover:text-brand-600 dark:text-steel-200 dark:hover:text-brand-400">
          {body}
        </Link>
      ) : (
        <span className="block text-steel-700 dark:text-steel-200">{body}</span>
      )}
    </li>
  )
}