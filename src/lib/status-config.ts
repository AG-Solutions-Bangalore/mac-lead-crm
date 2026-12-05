export const LEAD_STATUS_STYLES: Record<
  string,
  { badge: string; text: string; progress: string }
> = {
  Pending: {
    badge: 'badge-warning',
    text: 'text-warning',
    progress: 'progress-warning',
  },
  Ongoing: {
    badge: 'badge-info',
    text: 'text-info',
    progress: 'progress-info',
  },
  Approved: {
    badge: 'badge-success',
    text: 'text-success',
    progress: 'progress-success',
  },
  Completed: {
    badge: 'badge-primary',
    text: 'text-primary',
    progress: 'progress-primary',
  },
  Cancel: {
    badge: 'badge-error',
    text: 'text-error',
    progress: 'progress-error',
  },
  Canceled: {
    badge: 'badge-error',
    text: 'text-error',
    progress: 'progress-error',
  },
}

export function getStatusStyle(status?: string) {
  return LEAD_STATUS_STYLES[status ?? 'Pending'] ?? LEAD_STATUS_STYLES.Pending
}

export function getPlatformBadgeClass(platform?: string): string {
  const key = (platform ?? '').toLowerCase()
  if (key.includes('website') || key.includes('web')) return 'badge-info'
  if (key.includes('referral')) return 'badge-primary'
  if (key.includes('campaign') || key.includes('ad')) return 'badge-secondary'
  if (
    key.includes('social') ||
    key.includes('insta') ||
    key === 'ig' ||
    key === 'fb' ||
    key.includes('facebook')
  ) {
    return key === 'fb' || key.includes('facebook')
      ? 'badge-info'
      : 'badge-accent'
  }
  return 'badge-neutral'
}

export function formatProjectTimeline(value?: string): string {
  if (!value) return '—'
  return value
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}
