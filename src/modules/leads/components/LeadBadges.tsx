import {
  Check,
  Flag,
  Globe,
  Hourglass,
  Megaphone,
  RefreshCw,
  Share2,
  Users,
  X,
} from 'lucide-react'
import { getPlatformBadgeClass, getStatusStyle } from '@/lib/status-config'
import { cn } from '@/lib/utils'

export function StatusIcon({
  status,
  className = 'size-3 shrink-0',
}: {
  status?: string
  className?: string
}) {
  switch (status) {
    case 'Ongoing':
      return <RefreshCw className={className} />
    case 'Approved':
    case 'Converted':
      return <Check className={className} />
    case 'Completed':
      return <Flag className={className} />
    case 'Cancel':
    case 'Canceled':
      return <X className={className} />
    default:
      return <Hourglass className={className} />
  }
}

export function StatusBadge({
  status,
  subStatus,
  className = '',
}: {
  status?: string
  subStatus?: string | null
  className?: string
}) {
  const label = status || 'Pending'
  const style = getStatusStyle(label)
  return (
    <span
      className={cn(
        'inline-flex max-w-full items-center gap-1 overflow-hidden rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap',
        style.badge,
        className,
      )}
      title={subStatus ? `${label} · ${subStatus}` : label}
    >
      <StatusIcon status={label} className="size-3 shrink-0" />
      <span className="min-w-0 truncate">{label}</span>
      {subStatus ? (
        <span className="min-w-0 truncate font-normal opacity-75">
          · {subStatus}
        </span>
      ) : null}
    </span>
  )
}

export function PlatformBadge({
  platform,
  className = '',
}: {
  platform?: string
  className?: string
}) {
  if (!platform) return <span className="text-muted-foreground">—</span>
  const key = platform.toLowerCase()
  const Icon = key.includes('referral')
    ? Users
    : key.includes('campaign') || key.includes('ad')
      ? Megaphone
      : key.includes('social') || key === 'ig' || key === 'fb'
        ? Share2
        : Globe

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap',
        getPlatformBadgeClass(platform),
        className,
      )}
    >
      <Icon className="size-3 shrink-0" />
      <span>{platform}</span>
    </span>
  )
}
