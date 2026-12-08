import { useState } from 'react'
import { ChevronDown, Download, FileText, Loader2 } from 'lucide-react'
import { ExcelIcon } from '@/components/shared/ExcelIcon'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

interface ExportLeadsMenuProps {
  disabled?: boolean
  onExportExcel: () => Promise<void> | void
  onExportCsv: () => Promise<void> | void
  label?: string
  countHint?: string
  size?: 'sm' | 'default'
  className?: string
}

/** Shared Export dropdown CTA offering styled multi-sheet Excel (.xlsx) and structured CSV (.csv). */
export function ExportLeadsMenu({
  disabled = false,
  onExportExcel,
  onExportCsv,
  label = 'Export',
  countHint,
  size = 'default',
  className,
}: ExportLeadsMenuProps) {
  const [busyMode, setBusyMode] = useState<'excel' | 'csv' | null>(null)

  const handleRun = async (
    mode: 'excel' | 'csv',
    handler: () => Promise<void> | void,
  ) => {
    if (busyMode) return
    setBusyMode(mode)
    try {
      await handler()
    } finally {
      setBusyMode(null)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size={size}
            disabled={disabled || busyMode !== null}
            className={cn('gap-2 bg-card font-semibold', className)}
          />
        }
      >
        {busyMode !== null ? (
          <Loader2 className="size-4 animate-spin text-primary" />
        ) : (
          <Download className="size-4 text-primary" />
        )}
        <span>{busyMode === 'excel' ? 'Exporting Excel...' : label}</span>
        <ChevronDown className="size-3.5 text-muted-foreground" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center justify-between text-xs">
            <span>Export Format</span>
            {countHint ? (
              <span className="font-normal text-muted-foreground">
                {countHint}
              </span>
            ) : null}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />

          <DropdownMenuItem
            onClick={() => void handleRun('excel', onExportExcel)}
            className="cursor-pointer py-2"
          >
            <ExcelIcon className="mr-2.5 size-5" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground">
                Export Excel (.xlsx)
              </p>
              <p className="text-[11px] text-muted-foreground">
                Colorful 3-sheet formatted workbook
              </p>
            </div>
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={() => void handleRun('csv', onExportCsv)}
            className="cursor-pointer py-2"
          >
            <FileText className="mr-2.5 size-5 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground">
                Export CSV (.csv)
              </p>
              <p className="text-[11px] text-muted-foreground">
                Clean aligned RFC-4180 table (PapaParse)
              </p>
            </div>
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
