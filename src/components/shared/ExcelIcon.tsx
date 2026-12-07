import { cn } from '@/lib/utils'

/** Crisp multi-tone Excel workbook SVG icon matching the Mac Lead CRM theme. */
export function ExcelIcon({ className = 'size-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      {/* Workbook sheet */}
      <rect x="8" y="4" width="20" height="24" rx="2.5" fill="#185C37" />
      <path d="M18 4h7.5A2.5 2.5 0 0 1 28 6.5V10H18V4Z" fill="#33C481" />
      <rect x="18" y="10" width="10" height="6" fill="#21A366" />
      <rect x="18" y="16" width="10" height="6" fill="#107C41" />
      <path d="M8 10h10v18h-7.5A2.5 2.5 0 0 1 8 25.5V10Z" fill="#107C41" />
      <path d="M8 22h10v6h-7.5A2.5 2.5 0 0 1 8 25.5V22Z" fill="#185C37" />
      {/* Front X badge */}
      <rect x="3" y="8" width="16" height="16" rx="2.5" fill="#107C41" />
      <rect
        x="3.35"
        y="8.35"
        width="15.3"
        height="15.3"
        rx="2.15"
        stroke="#FFFFFF"
        strokeOpacity="0.18"
        strokeWidth="0.7"
      />
      <path
        d="M7.6 11.7h2.15l1.3 2.5 1.32-2.5h2.03l-2.18 4.1 2.3 4.5h-2.15l-1.44-2.75-1.45 2.75H7.45l2.3-4.5-2.15-4.1Z"
        fill="#FFFFFF"
      />
    </svg>
  )
}
