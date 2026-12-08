import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type {
  CreateLeadPayload,
  LeadReportPayload,
  UpdateLeadPayload,
} from '@/types/lead'
import { leadApi, type LeadsQueryParams } from '../api/leadApi'

export const LEAD_QUERY_KEYS = {
  all: ['leads'] as const,
  dashboard: ['leads', 'dashboard'] as const,
  list: (params: LeadsQueryParams) => ['leads', 'list', params] as const,
  detail: (id: string | number) => ['leads', String(id)] as const,
  sources: ['activeSources'] as const,
  statuses: ['activeStatus'] as const,
  subStatuses: (statusId: string | number) =>
    ['activeSubStatus', String(statusId)] as const,
}

export function useDashboardQuery() {
  return useQuery({
    queryKey: LEAD_QUERY_KEYS.dashboard,
    queryFn: leadApi.getDashboard,
  })
}

export function useLeadReportMutation() {
  return useMutation({
    mutationFn: (payload: LeadReportPayload) => leadApi.getReport(payload),
  })
}

export function useActiveSourcesQuery() {
  return useQuery({
    queryKey: LEAD_QUERY_KEYS.sources,
    queryFn: leadApi.getActiveSources,
    staleTime: 1000 * 60 * 5,
  })
}

export function useActiveStatusesQuery() {
  return useQuery({
    queryKey: LEAD_QUERY_KEYS.statuses,
    queryFn: leadApi.getActiveStatuses,
    staleTime: 1000 * 60 * 5,
  })
}

export function useActiveSubStatusesQuery(statusId: string | number | null) {
  return useQuery({
    queryKey: LEAD_QUERY_KEYS.subStatuses(statusId ?? ''),
    queryFn: () => leadApi.getActiveSubStatuses(statusId!),
    enabled: statusId !== null && statusId !== '',
    staleTime: 1000 * 60 * 5,
  })
}

export function useLeadsQuery(params: LeadsQueryParams = {}) {
  const normalized: LeadsQueryParams = {
    page: params.page ?? 1,
    per_page: params.per_page,
    search: params.search?.trim() || undefined,
    source_id:
      params.source_id && params.source_id !== 'all'
        ? params.source_id
        : undefined,
    status:
      params.status && params.status !== 'all' ? params.status : undefined,
    status_id:
      params.status_id !== undefined && String(params.status_id) !== 'all'
        ? params.status_id
        : undefined,
  }
  return useQuery({
    queryKey: LEAD_QUERY_KEYS.list(normalized),
    queryFn: () => leadApi.getLeads(normalized),
    placeholderData: keepPreviousData,
  })
}

export function useLeadDetailQuery(id: string | number | null) {
  return useQuery({
    queryKey: LEAD_QUERY_KEYS.detail(id ?? ''),
    queryFn: () => leadApi.getLeadById(id!),
    enabled: Boolean(id),
  })
}

export function useCreateLeadMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateLeadPayload) => leadApi.createLead(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: LEAD_QUERY_KEYS.all })
    },
  })
}

export function useUpdateLeadMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string | number
      payload: UpdateLeadPayload
    }) => leadApi.updateLead(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: LEAD_QUERY_KEYS.all })
      queryClient.invalidateQueries({ queryKey: LEAD_QUERY_KEYS.detail(id) })
    },
  })
}

export function useUpdateLeadStatusMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string | number
      status: string | number
    }) => leadApi.updateLeadStatus(id, status),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: LEAD_QUERY_KEYS.all })
      queryClient.invalidateQueries({ queryKey: LEAD_QUERY_KEYS.detail(id) })
    },
  })
}

export function useDeleteLeadMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string | number) => leadApi.deleteLead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: LEAD_QUERY_KEYS.all })
    },
  })
}

export function useImportCustomExcelMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ sourceId, file }: { sourceId: string | number; file: File }) =>
      leadApi.importCustomLeadExcel(sourceId, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: LEAD_QUERY_KEYS.all })
    },
  })
}

export function useImportAutoExcelMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ sourceId, file }: { sourceId: string | number; file: File }) =>
      leadApi.importAutoLeadExcel(sourceId, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: LEAD_QUERY_KEYS.all })
    },
  })
}
