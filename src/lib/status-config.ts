export const LEAD_STATUS_STYLES: Record<
  string,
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
  Cancel: {
    badge: 'bg-status-canceled-bg text-status-canceled',
    card: 'bg-status-canceled-card',
    text: 'text-status-canceled',
    dot: 'bg-status-canceled',
  },
  Canceled: {
    badge: 'bg-status-canceled-bg text-status-canceled',
    card: 'bg-status-canceled-card',
    text: 'text-status-canceled',
    dot: 'bg-status-canceled',
  },
}

export function getStatusStyle(status?: string) {
  return (
    LEAD_STATUS_STYLES[status ?? 'Pending'] ?? LEAD_STATUS_STYLES.Pending
  )
}

export function getPlatformBadgeClass(platform?: string): string {
  const key = (platform ?? '').toLowerCase()
  if (key.includes('website') || key.includes('web')) {
    return 'bg-source-website-bg text-source-website'
  }
  if (key.includes('referral')) {
    return 'bg-source-referral-bg text-source-referral'
  }
  if (key.includes('campaign') || key.includes('ad')) {
    return 'bg-source-campaign-bg text-source-campaign'
  }
  if (key.includes('social') || key.includes('insta') || key.includes('fb')) {
    return 'bg-source-social-bg text-source-social'
  }
  return 'bg-brand-soft text-primary'
}
