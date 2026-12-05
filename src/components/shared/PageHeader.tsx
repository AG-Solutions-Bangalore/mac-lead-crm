import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  subtitle?: string
  actions?: ReactNode
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
    
        <div>
          <h1 className="text-lg font-bold tracking-tight text-base-content sm:text-xl">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-0.5 text-sm text-base-content/70">{subtitle}</p>
          ) : null}
        </div>
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {actions}
        </div>
      ) : null}
    </div>
  )
}
