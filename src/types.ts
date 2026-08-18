export interface HealthResponse {
  status: 'ok' | 'degraded'
  database?: string
  message?: string
  detail?: string
}

export interface StatsResponse {
  status: string
  manufacturers: number
  models: number
  parts: number
  suppliers: number
  owners: number
  recalls: number
  recalledEdges: number
}

export interface RecalledSupplier {
  id: string
  name: string
  country: string
  tier: number
  recalledSince: string
  parts: number
  models: number
}

export interface RecallRow {
  owner: string
  city: string
  modelId: string
  model: string
  year: number
  part: string
  category: string
  hops: number
}

export interface RecallDetailResponse {
  status: string
  summary: { parts: number; models: number; owners: number }
  blast: RecallRow[]
  limit: number
}

export interface ModelSummary {
  id: string
  name: string
  year: number
}

export interface ModelDetail {
  id: string
  name: string
  year: number
  manufacturer: { id: string; name: string; country: string } | null
  ownerCount: number
  parts: { id: string; name: string; category: string; recalled: boolean; recalledSince: string | null }[]
  suppliers: { id: string; name: string; country: string; tier: number }[]
}

export interface PartDetail {
  id: string
  name: string
  category: string
  models: { id: string; name: string; year: number; recalled: boolean; recalledSince: string | null }[]
  suppliers: { id: string; name: string; country: string; tier: number }[]
  paired: { id: string; name: string; category: string; paired: number }[]
}

export interface SupplierDetail {
  id: string
  name: string
  country: string
  tier: number
  defective: boolean
  recalledSince: string | null
  parts: { id: string; name: string; category: string }[]
  models: number
  primes: { id: string; name: string; country: string }[]
  subs: { id: string; name: string; country: string }[]
}

export interface SupplyTreeNode {
  id: string
  name: string
  country: string
  children: SupplyTreeNode[]
}

export interface SearchResult {
  label: string
  id: string
  name: string
  year?: number
}

export interface SearchResponse {
  status: string
  results: SearchResult[]
}

export interface GraphLink {
  id: string
  appId: string
  label: string
  name: string
  relType: string
}

export interface GraphNeighborhoodResponse {
  status: string
  node: {
    id: string
    label: string
    name: string
    outgoing: GraphLink[]
    incoming: GraphLink[]
  }
}

export interface GraphSeedResponse {
  status: string
  node: { id: string; label: string; name: string }
}