import type {
  ActiveSource,
  ActiveStatus,
  ActiveSubStatus,
  LeadDashboardData,
  LeadRecord,
} from '@/types/lead'
import { formatDateDDMMYYYY } from '@/lib/date-format'

const STATUS_DISPLAY_ORDER: Record<string, number> = {
  pending: 0,
  converted: 1,
  cancel: 2,
  canceled: 2,
}

/** Keeps the status order consistent across dashboard cards, filters, lists, and dialogs. */
export function orderActiveStatuses(statuses: ActiveStatus[]): ActiveStatus[] {
  return statuses
    .map((status, index) => ({ status, index }))
    .sort((a, b) => {
      const aRank = STATUS_DISPLAY_ORDER[a.status.status_name.trim().toLowerCase()] ?? 99
      const bRank = STATUS_DISPLAY_ORDER[b.status.status_name.trim().toLowerCase()] ?? 99
      return aRank - bRank || a.index - b.index
    })
    .map(({ status }) => status)
}

export function getLeadStatusName(lead: Pick<LeadRecord, 'status' | 'status_name'>): string {
  return lead.status_name ?? lead.status ?? 'Pending'
}

export function getStatusCount(
  dashboard: LeadDashboardData | undefined,
  status: ActiveStatus,
): number {
  if (!dashboard) return 0
  const key = `${status.status_name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_')}_count`
  const candidates = [key]
  if (status.status_name.toLowerCase() === 'converted') {
    candidates.push('converted_count')
  }
  for (const candidate of candidates) {
    const value = dashboard[candidate]
    if (typeof value === 'number' || typeof value === 'string') {
      const count = Number(value)
      if (Number.isFinite(count)) return count
    }
  }
  return 0
}

export interface LeadFollowUpEntry {
  id: string
  dateTime: string
  dateFormatted: string
  timeFormatted: string
  userName: string
  followup: string
  status: string
  subStatus: string
  sortKey: string
}

function formatFollowUpTime(rawTime?: unknown): string {
  if (typeof rawTime !== 'string' || !rawTime.trim()) return ''
  const parts = rawTime.trim().split(':')
  if (parts.length < 2) return rawTime.trim()
  const hours = Number(parts[0])
  const minutes = parts[1]
  if (Number.isNaN(hours)) return rawTime.trim()
  const period = hours >= 12 ? 'PM' : 'AM'
  const hour12 = hours % 12 || 12
  return `${String(hour12).padStart(2, '0')}:${minutes} ${period}`
}

/** Normalizes follow-up history (sorted newest first) for the lead timeline panel. */
export function getFollowUpEntries(
  value: unknown,
  statuses: ActiveStatus[] = [],
  subStatuses: ActiveSubStatus[] = [],
): LeadFollowUpEntry[] {
  if (typeof value === 'string' && value.trim()) {
    return [
      {
        id: 'legacy-note',
        dateTime: '—',
        dateFormatted: '—',
        timeFormatted: '',
        userName: '—',
        followup: value.trim(),
        status: 'Pending',
        subStatus: '',
        sortKey: '',
      },
    ]
  }
  if (!Array.isArray(value)) return []

  const entries = value.flatMap((item, index): LeadFollowUpEntry[] => {
    if (!item || typeof item !== 'object') return []
    const record = item as Record<string, unknown>
    const rawDate = typeof (record.followup_date ?? record.date) === 'string'
      ? String(record.followup_date ?? record.date).trim()
      : ''
    const rawTime = typeof (record.followup_time ?? record.time) === 'string'
      ? String(record.followup_time ?? record.time).trim()
      : ''
    const statusId = record.followup_status_id
    const subStatusId = record.followup_status_sub_id
    const statusName =
      (typeof record.followup_status_name === 'string' &&
        record.followup_status_name.trim()) ||
      statuses.find((status) => String(status.id) === String(statusId))?.status_name ||
      (statusId !== null && statusId !== undefined ? `Status #${statusId}` : 'Pending')
    const subStatusName =
      (typeof record.followup_status_sub_name === 'string' &&
        record.followup_status_sub_name.trim()) ||
      subStatuses.find((subStatus) => String(subStatus.id) === String(subStatusId))
        ?.status_sub_name ||
      (subStatusId !== null &&
      subStatusId !== undefined &&
      String(subStatusId) !== '0'
        ? `Sub-status #${subStatusId}`
        : '')
    const dateFormatted = rawDate ? formatDateDDMMYYYY(rawDate) : '—'
    const timeFormatted = formatFollowUpTime(rawTime)
    const dateTime = [dateFormatted !== '—' ? dateFormatted : '', timeFormatted]
      .filter(Boolean)
      .join(' • ') || '—'
    const followup =
      (typeof record.followup === 'string' && record.followup.trim()) ||
      (typeof record.note === 'string' && record.note.trim()) ||
      (typeof record.remarks === 'string' && record.remarks.trim()) ||
      'Status updated'
    const userName =
      (typeof record.user_name === 'string' && record.user_name.trim()) ||
      (typeof record.userName === 'string' && record.userName.trim()) ||
      '—'

    return [
      {
        id: String(record.id ?? index),
        dateTime,
        dateFormatted,
        timeFormatted,
        userName,
        followup,
        status: statusName,
        subStatus: subStatusName,
        sortKey: `${rawDate} ${rawTime}`.trim(),
      },
    ]
  })

  return entries.sort((a, b) => b.sortKey.localeCompare(a.sortKey))
}

export function resolveSourceName(
  lead: Pick<LeadRecord, 'source_id' | 'source_name'>,
  sources: ActiveSource[] = [],
): string {
  if (lead.source_name) return lead.source_name
  const match = sources.find((s) => String(s.id) === String(lead.source_id))
  return match?.source_name ?? match?.name ?? match?.title ?? '—'
}

/** Resolves a source name fallback for server-side `search` when `source_id` filter is active without a text query. */
export function resolveSourceSearchQuery(
  sourceId: string,
  search: string,
  sources: ActiveSource[] = [],
): string {
  const trimmed = search.trim()
  if (trimmed) return trimmed
  if (!sourceId || sourceId === 'all') return ''
  const resolved = resolveSourceName({ source_id: sourceId }, sources)
  return resolved === '—' ? '' : resolved
}

/** Maps active source IDs to readable source names for Base UI `<Select items={...}>`. */
export function buildSourceItemsMap(
  sources: ActiveSource[] = [],
  allLabel?: string,
): Record<string, string> {
  const map: Record<string, string> = {}
  if (allLabel) map.all = allLabel
  for (const s of sources) {
    map[String(s.id)] = s.source_name ?? s.name ?? s.title ?? `Source ${s.id}`
  }
  return map
}

/** Maps API status IDs to human-readable labels for filter selects. */
export function buildStatusItemsMap(
  statuses: ActiveStatus[],
  allKey: 'all' | 'All' = 'all',
): Record<string, string> {
  return {
    [allKey]: 'All Statuses',
    ...Object.fromEntries(
      statuses.map((status) => [String(status.id), status.status_name]),
    ),
  }
}

export interface LeadStatusCounts {
  All: number
  [statusName: string]: number
}

export function summarizeLeadStatuses(leads: LeadRecord[]): LeadStatusCounts {
  const summary: LeadStatusCounts = { All: leads.length }

  for (const lead of leads) {
    const status = getLeadStatusName(lead)
    summary[status] = (summary[status] ?? 0) + 1
  }

  return summary
}

export function getTopPlatforms(
  leads: LeadRecord[],
  limit = 5,
): Array<[string, number]> {
  const groups = new Map<string, number>()
  for (const lead of leads) {
    const key = lead.platform || 'Other'
    groups.set(key, (groups.get(key) ?? 0) + 1)
  }
  return Array.from(groups.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
}
