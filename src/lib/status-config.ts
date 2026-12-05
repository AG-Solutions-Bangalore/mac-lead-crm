export const LEAD_STATUS_STYLES: Record<
  string,
  { badge: string; text: string; progress: string }
> = {
  Pending: {
    badge: 'badge-soft badge-warning',
    text: 'text-warning',
    progress: 'progress-warning',
  },
  Ongoing: {
    badge: 'badge-soft badge-info',
    text: 'text-info',
    progress: 'progress-info',
  },
  Approved: {
    badge: 'badge-soft badge-success',
    text: 'text-success',
    progress: 'progress-success',
  },
  Completed: {
    badge: 'badge-soft badge-primary',
    text: 'text-primary',
    progress: 'progress-primary',
  },
  Cancel: {
    badge: 'badge-soft badge-error',
    text: 'text-error',
    progress: 'progress-error',
  },
  Canceled: {
    badge: 'badge-soft badge-error',
    text: 'text-error',
    progress: 'progress-error',
  },
}

export function getStatusStyle(status?: string) {
  return LEAD_STATUS_STYLES[status ?? 'Pending'] ?? LEAD_STATUS_STYLES.Pending
}

export function getPlatformBadgeClass(platform?: string): string {
  const key = (platform ?? '').toLowerCase()
  if (key.includes('website') || key.includes('web')) return 'badge-soft badge-info'
  if (key.includes('referral')) return 'badge-soft badge-primary'
  if (key.includes('campaign') || key.includes('ad')) return 'badge-soft badge-secondary'
  if (
    key.includes('social') ||
    key.includes('insta') ||
    key === 'ig' ||
    key === 'fb' ||
    key.includes('facebook')
  ) {
    return key === 'fb' || key.includes('facebook')
      ? 'badge-soft badge-info'
      : 'badge-soft badge-accent'
  }
  return 'badge-soft badge-neutral'
}

export function formatProjectTimeline(value?: string): string {
  if (!value) return '—'
  return value
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}
