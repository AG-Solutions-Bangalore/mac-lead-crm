import { apiClient } from '@/lib/api-client'
import type {
  ActiveSource,
  CreateLeadPayload,
  LeadRecord,
  LeadStatus,
  UpdateLeadPayload,
} from '@/types/lead'

function extractArray<T>(payload: unknown, keys: string[] = ['data']): T[] {
  if (Array.isArray(payload)) return payload as T[]
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>
    for (const key of keys) {
      if (Array.isArray(obj[key])) return obj[key] as T[]
    }
    for (const val of Object.values(obj)) {
      if (Array.isArray(val)) return val as T[]
    }
  }
  return []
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
  getActiveSources: async (): Promise<ActiveSource[]> => {
    const res = await apiClient.get('/activeSources')
    return extractArray<ActiveSource>(res.data, ['data', 'sources', 'activeSources'])
  },

  getLeads: async (): Promise<LeadRecord[]> => {
    const res = await apiClient.get('/lead-data')
    return extractArray<LeadRecord>(res.data, ['data', 'lead_data', 'leads'])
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
