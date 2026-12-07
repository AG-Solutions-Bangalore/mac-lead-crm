import { apiClient } from '@/lib/api-client'
import type {
  ActiveSource,
  CreateLeadPayload,
  LeadDashboardData,
  LeadRecord,
  LeadReportPayload,
  LeadStatus,
  UpdateLeadPayload,
} from '@/types/lead'

export interface LeadsQueryParams {
  page?: number
  per_page?: number
  search?: string
  source_id?: string
  status?: string
}

export interface PaginatedLeadsResponse {
  items: LeadRecord[]
  currentPage: number
  lastPage: number
  perPage: number
  total: number
  from: number
  to: number
}

function extractArray<T>(payload: unknown, keys: string[] = ['data']): T[] {
  if (Array.isArray(payload)) return payload as T[]
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>
    for (const key of keys) {
      const val = obj[key]
      if (Array.isArray(val)) return val as T[]
      if (val && typeof val === 'object') {
        const nested = val as Record<string, unknown>
        if (Array.isArray(nested.data)) return nested.data as T[]
      }
    }
    for (const val of Object.values(obj)) {
      if (Array.isArray(val)) return val as T[]
    }
  }
  return []
}

function extractPaginatedLeads(payload: unknown): PaginatedLeadsResponse {
  const root =
    payload && typeof payload === 'object'
      ? (payload as Record<string, unknown>)
      : {}
  const paginator =
    root.data && typeof root.data === 'object' && !Array.isArray(root.data)
      ? (root.data as Record<string, unknown>)
      : root

  const items = extractArray<LeadRecord>(payload, ['data', 'lead_data', 'leads'])
  const total = Number(paginator.total ?? items.length)
  const currentPage = Number(paginator.current_page ?? 1)
  const lastPage = Number(paginator.last_page ?? 1)
  const perPage = Number(paginator.per_page ?? (items.length || 10))
  const from = Number(paginator.from ?? (items.length > 0 ? 1 : 0))
  const to = Number(paginator.to ?? items.length)

  return {
    items,
    currentPage,
    lastPage,
    perPage,
    total,
    from,
    to,
  }
}

function extractItem<T>(payload: unknown): T | null {
  if (!payload || typeof payload !== 'object') return null
  const obj = payload as Record<string, unknown>
  if (obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)) {
    return obj.data as T
  }
  return payload as T
}

export const leadApi = {
  getDashboard: async (): Promise<LeadDashboardData> => {
    const res = await apiClient.get('/lead-data-dashboard')
    const data = extractItem<LeadDashboardData>(res.data)
    return (
      data ?? {
        all_count: 0,
        pending_count: 0,
        ongoing_count: 0,
        approved_count: 0,
        completed_count: 0,
        cancel_count: 0,
        graph1: [],
      }
    )
  },

  getReport: async (payload: LeadReportPayload): Promise<LeadRecord[]> => {
    const body: Record<string, string> = {
      from_date: payload.from_date,
      to_date: payload.to_date,
    }
    if (payload.status) {
      body.status = payload.status
    }
    const res = await apiClient.post('/lead-data-report', body)
    return extractArray<LeadRecord>(res.data, ['data', 'lead_data', 'leads'])
  },

  getActiveSources: async (): Promise<ActiveSource[]> => {
    const res = await apiClient.get('/activeSources')
    return extractArray<ActiveSource>(res.data, ['data', 'sources', 'activeSources'])
  },

  getLeads: async (
    params: LeadsQueryParams = {},
  ): Promise<PaginatedLeadsResponse> => {
    const query: Record<string, string | number> = {
      page: params.page ?? 1,
    }
    if (params.per_page) {
      query.per_page = params.per_page
    }
    if (params.search?.trim()) {
      query.search = params.search.trim()
    }
    if (params.source_id && params.source_id !== 'all') {
      query.source_id = params.source_id
    }
    if (params.status && params.status !== 'all') {
      query.status = params.status
    }
    const res = await apiClient.get('/lead-data', { params: query })
    return extractPaginatedLeads(res.data)
  },

  getLeadById: async (id: string | number): Promise<LeadRecord | null> => {
    const res = await apiClient.get(`/lead-data/${id}`)
    return extractItem<LeadRecord>(res.data)
  },

  createLead: async (payload: CreateLeadPayload) => {
    const res = await apiClient.post('/lead-data', payload)
    return res.data
  },

  updateLead: async (id: string | number, payload: UpdateLeadPayload) => {
    const res = await apiClient.put(`/lead-data/${id}`, payload)
    return res.data
  },

  deleteLead: async (id: string | number) => {
    const res = await apiClient.delete(`/lead-data/${id}`)
    return res.data
  },

  updateLeadStatus: async (id: string | number, status: LeadStatus) => {
    const res = await apiClient.patch(`/lead-datas/${id}/status`, { status })
    return res.data
  },

  importCustomLeadExcel: async (sourceId: string | number, file: File) => {
    const formData = new FormData()
    formData.append('source_id', String(sourceId))
    formData.append('file', file)
    const res = await apiClient.post('/createCustomLeadExcel', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return res.data
  },

  importAutoLeadExcel: async (sourceId: string | number, file: File) => {
    const formData = new FormData()
    formData.append('source_id', String(sourceId))
    formData.append('file', file)
    const res = await apiClient.post('/createAutoLeadExcel', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return res.data
  },
}
