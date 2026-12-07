export const LEAD_STATUS_STYLES: Record<
  string,
  { badge: string; card: string; text: string; dot: string; hex: string }
> = {
  Pending: {
    badge: 'bg-status-pending-bg text-status-pending',
    card: 'bg-status-pending-card',
    text: 'text-status-pending',
    dot: 'bg-status-pending',
    hex: '#F59E0B',
  },
  Ongoing: {
    badge: 'bg-status-ongoing-bg text-status-ongoing',
    card: 'bg-status-ongoing-card',
    text: 'text-status-ongoing',
    dot: 'bg-status-ongoing',
    hex: '#2563EB',
  },
  Approved: {
    badge: 'bg-status-approved-bg text-status-approved',
    card: 'bg-status-approved-card',
    text: 'text-status-approved',
    dot: 'bg-status-approved',
    hex: '#16A34A',
  },
  Completed: {
    badge: 'bg-status-completed-bg text-status-completed',
    card: 'bg-status-completed-card',
    text: 'text-status-completed',
    dot: 'bg-status-completed',
    hex: '#7C3AED',
  },
  Cancel: {
    badge: 'bg-status-canceled-bg text-status-canceled',
    card: 'bg-status-canceled-card',
    text: 'text-status-canceled',
    dot: 'bg-status-canceled',
    hex: '#EF4444',
  },
  Canceled: {
    badge: 'bg-status-canceled-bg text-status-canceled',
    card: 'bg-status-canceled-card',
    text: 'text-status-canceled',
    dot: 'bg-status-canceled',
    hex: '#EF4444',
  },
}

export function getStatusStyle(status?: string) {
  return LEAD_STATUS_STYLES[status ?? 'Pending'] ?? LEAD_STATUS_STYLES.Pending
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
  if (
    key.includes('social') ||
    key.includes('insta') ||
    key === 'ig' ||
    key === 'fb' ||
    key.includes('facebook')
  ) {
    return key === 'fb' || key.includes('facebook')
      ? 'bg-source-website-bg text-source-website'
      : 'bg-source-social-bg text-source-social'
  }
  return 'bg-brand-soft text-primary'
}

const AVATAR_TONES = [
  'bg-status-completed-bg text-status-completed',
  'bg-status-canceled-bg text-status-canceled',
  'bg-status-ongoing-bg text-status-ongoing',
  'bg-status-approved-bg text-status-approved',
  'bg-status-pending-bg text-status-pending',
]

export function getAvatarToneClass(name?: string): string {
  const ch = (name ?? 'L').trim().charCodeAt(0) || 0
  return AVATAR_TONES[ch % AVATAR_TONES.length]
}

export function formatProjectTimeline(value?: string): string {
  if (!value) return '—'
  return value
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}
