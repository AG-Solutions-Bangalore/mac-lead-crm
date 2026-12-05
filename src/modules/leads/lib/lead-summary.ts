import type { ActiveSource, LeadRecord } from '@/types/lead'

export function resolveSourceName(
  lead: Pick<LeadRecord, 'source_id' | 'source_name'>,
  sources: ActiveSource[] = [],
): string {
  if (lead.source_name) return lead.source_name
  const match = sources.find((s) => String(s.id) === String(lead.source_id))
  return match?.source_name ?? match?.name ?? match?.title ?? '—'
}

export interface LeadStatusCounts {
  All: number
  Pending: number
  Ongoing: number
  Approved: number
  Completed: number
  Cancel: number
}

export function summarizeLeadStatuses(leads: LeadRecord[]): LeadStatusCounts {
  const summary: LeadStatusCounts = {
    All: leads.length,
    Pending: 0,
    Ongoing: 0,
    Approved: 0,
    Completed: 0,
    Cancel: 0,
  }

  for (const lead of leads) {
    if (lead.status === 'Pending') summary.Pending += 1
    else if (lead.status === 'Ongoing') summary.Ongoing += 1
    else if (lead.status === 'Approved') summary.Approved += 1
    else if (lead.status === 'Completed') summary.Completed += 1
    else if (lead.status === 'Cancel' || lead.status === 'Canceled') {
      summary.Cancel += 1
    }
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
