import { apiClient } from '@/lib/api-client'
import type {
  ActiveStatus,
  ActiveSubStatus,
  ActiveSource,
  CreateLeadPayload,
  LeadDashboardData,
  LeadRecord,
  LeadReportPayload,
  UpdateLeadPayload,
} from '@/types/lead'
import { orderActiveStatuses } from '../lib/lead-summary'

export interface LeadsQueryParams {
  page?: number
  per_page?: number
  search?: string
  source_id?: string
  status?: string
  status_id?: string | number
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

function normalizeLeadRecord(value: unknown): LeadRecord {
  const lead = (value && typeof value === 'object'
    ? value
    : {}) as LeadRecord
  const statusName = lead.status_name ?? lead.status ?? 'Pending'
  return {
    ...lead,
    status: statusName,
    status_name: statusName,
  }
}

export const leadApi = {
  getDashboard: async (): Promise<LeadDashboardData> => {
    const res = await apiClient.get('/lead-data-dashboard')
    const data = extractItem<LeadDashboardData>(res.data)
    return (
      data ?? {
        all_count: 0,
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
      body.status = String(payload.status)
    }
    const res = await apiClient.post('/lead-data-report', body)
    return extractArray<LeadRecord>(res.data, ['data', 'lead_data', 'leads']).map(
      normalizeLeadRecord,
    )
  },

  getActiveSources: async (): Promise<ActiveSource[]> => {
    const res = await apiClient.get('/activeSources')
    return extractArray<ActiveSource>(res.data, ['data', 'sources', 'activeSources'])
  },

  getActiveStatuses: async (): Promise<ActiveStatus[]> => {
    const res = await apiClient.get('/activeStatus')
    return orderActiveStatuses(
      extractArray<ActiveStatus>(res.data, ['data', 'statuses', 'activeStatus']),
    )
  },

  getActiveSubStatuses: async (
    statusId: string | number,
  ): Promise<ActiveSubStatus[]> => {
    const res = await apiClient.get(`/activeSubStatus/${statusId}`)
    return extractArray<ActiveSubStatus>(res.data, [
      'data',
      'subStatuses',
      'activeSubStatus',
    ])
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
    if (params.status_id !== undefined && String(params.status_id) !== 'all') {
      query.status_id = params.status_id
    }
    const res = await apiClient.get('/lead-data', { params: query })
    const result = extractPaginatedLeads(res.data)
    return { ...result, items: result.items.map(normalizeLeadRecord) }
  },

  getLeadById: async (id: string | number): Promise<LeadRecord | null> => {
    const res = await apiClient.get(`/lead-data/${id}`)
    const lead = extractItem<LeadRecord>(res.data)
    return lead ? normalizeLeadRecord(lead) : null
  },

  createLead: async (payload: CreateLeadPayload) => {
    const res = await apiClient.post('/lead-data', payload)
    return res.data
  },

  updateLead: async (id: string | number, payload: UpdateLeadPayload) => {
    const res = await apiClient.put(`/lead-data/${id}`, payload)
    return res.data
  },

  /** Compatibility helper for the legacy inline status selector. */
  updateLeadStatus: async (id: string | number, statusId: string | number) => {
    const res = await apiClient.put(`/lead-data/${id}`, {
      status_id: statusId,
      status_sub_id: null,
      followup: '',
    })
    return res.data
  },

  deleteLead: async (id: string | number) => {
    const res = await apiClient.delete(`/lead-data/${id}`)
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
