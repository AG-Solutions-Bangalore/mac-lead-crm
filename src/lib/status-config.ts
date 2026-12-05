import type { LeadPriority, LeadSource, LeadStatus } from '@/types/lead'

export const LEAD_STATUS_STYLES: Record<
  LeadStatus,
  { badge: string; card: string; text: string; dot: string }
> = {
  Pending: {
    badge: 'bg-status-pending-bg text-status-pending',
    card: 'bg-status-pending-card',
    text: 'text-status-pending',
    dot: 'bg-status-pending',
  },
  Ongoing: {
    badge: 'bg-status-ongoing-bg text-status-ongoing',
    card: 'bg-status-ongoing-card',
    text: 'text-status-ongoing',
    dot: 'bg-status-ongoing',
  },
  Approved: {
    badge: 'bg-status-approved-bg text-status-approved',
    card: 'bg-status-approved-card',
    text: 'text-status-approved',
    dot: 'bg-status-approved',
  },
  Completed: {
    badge: 'bg-status-completed-bg text-status-completed',
    card: 'bg-status-completed-card',
    text: 'text-status-completed',
    dot: 'bg-status-completed',
  },
  Canceled: {
    badge: 'bg-status-canceled-bg text-status-canceled',
    card: 'bg-status-canceled-card',
    text: 'text-status-canceled',
    dot: 'bg-status-canceled',
  },
}

export const LEAD_PRIORITY_STYLES: Record<LeadPriority, string> = {
  High: 'bg-priority-high-bg text-priority-high',
  Medium: 'bg-priority-medium-bg text-priority-medium',
  Low: 'bg-priority-low-bg text-priority-low',
}

export const LEAD_SOURCE_STYLES: Record<LeadSource, string> = {
  Website: 'bg-source-website-bg text-source-website',
  Referral: 'bg-source-referral-bg text-source-referral',
  Campaign: 'bg-source-campaign-bg text-source-campaign',
  'Social Media': 'bg-source-social-bg text-source-social',
}
