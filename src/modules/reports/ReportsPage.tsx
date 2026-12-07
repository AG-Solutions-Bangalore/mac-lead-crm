import { useEffect, useState, type FormEvent } from 'react'
import {
  Calendar,
  CheckCircle2,
  Download,
  FileBarChart2,
  FileSpreadsheet,
  Flag,
  Hourglass,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  Search,
  Users,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { ExcelIcon } from '@/components/shared/ExcelIcon'
import { PageHeader } from '@/components/shared/PageHeader'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  formatProjectTimeline,
  getAvatarToneClass,
} from '@/lib/status-config'
import { cn } from '@/lib/utils'
import {
  PlatformBadge,
  StatusBadge,
} from '@/modules/leads/components/LeadBadges'
import {
  useActiveSourcesQuery,
  useLeadReportMutation,
} from '@/modules/leads/hooks/useLeads'
import {
  exportLeadsCsv,
  exportLeadsExcel,
  formatExportDate,
} from '@/modules/leads/lib/lead-export'
import {
  buildStatusItemsMap,
  resolveSourceName,
  summarizeLeadStatuses,
} from '@/modules/leads/lib/lead-summary'
import { LEAD_STATUSES, type LeadRecord, type LeadStatus } from '@/types/lead'

function getDefaultFromDate(): string {
  const d = new Date()
  d.setDate(d.getDate() - 30)
  return d.toISOString().slice(0, 10)
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

export function ReportsPage() {
  const [fromDate, setFromDate] = useState(getDefaultFromDate)
  const [toDate, setToDate] = useState(getTodayIso)
  const [status, setStatus] = useState<LeadStatus | 'all'>('all')
  const [reportRows, setReportRows] = useState<LeadRecord[]>([])
  const [isExportingExcel, setIsExportingExcel] = useState(false)

  const { data: sources = [] } = useActiveSourcesQuery()
  const reportMutation = useLeadReportMutation()

  const runReport = async (
    from: string,
    to: string,
    selectedStatus: LeadStatus | 'all',
  ) => {
    if (!from || !to) {
      toast.error('From Date and To Date are required.')
      return
    }
    if (from > to) {
      toast.error('From Date cannot be after To Date.')
      return
    }
    try {
      const rows = await reportMutation.mutateAsync({
        from_date: from,
        to_date: to,
        status: selectedStatus === 'all' ? '' : selectedStatus,
      })
      setReportRows(rows)
    } catch {
      toast.error('Failed to generate lead report.')
    }
  }

  useEffect(() => {
    void runReport(fromDate, toDate, status)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    void runReport(fromDate, toDate, status)
  }

  const handleExportCsv = () => {
    if (reportRows.length === 0) return
    exportLeadsCsv({
      rows: reportRows,
      sources,
      filename: `lead-report-${fromDate}-to-${toDate}.csv`,
      title: 'Mac Lead CRM — Lead Report',
      fromDate,
      toDate,
      statusFilter: status === 'all' ? 'All Statuses' : status,
    })
    toast.success('Structured CSV report downloaded.')
  }

  const handleExportExcel = async () => {
    if (reportRows.length === 0 || isExportingExcel) return
    setIsExportingExcel(true)
    try {
      await exportLeadsExcel({
        rows: reportRows,
        sources,
        filename: `lead-report-${fromDate}-to-${toDate}.xlsx`,
        title: 'Mac Lead CRM — Lead Report',
        fromDate,
        toDate,
        statusFilter: status === 'all' ? 'All Statuses' : status,
      })
      toast.success('Formatted Excel report (.xlsx) downloaded.')
    } catch {
      toast.error('Failed to generate Excel workbook.')
    } finally {
      setIsExportingExcel(false)
    }
  }

  const summary = summarizeLeadStatuses(reportRows)
  const shareLabel = (count: number) =>
    reportRows.length > 0
      ? `${Math.round((count / reportRows.length) * 1000) / 10}%`
      : '0%'

  const kpiCards = [
    {
      label: 'Total Leads',
      value: summary.All,
      share: '100%',
      icon: Users,
      cardBg: 'bg-card border-border',
      iconBg: 'bg-brand-soft text-primary',
      valueColor: 'text-foreground',
    },
    {
      label: 'Pending',
      value: summary.Pending,
      share: shareLabel(summary.Pending),
      icon: Hourglass,
      cardBg: 'bg-status-pending-card border-border',
      iconBg: 'bg-status-pending-bg text-status-pending',
      valueColor: 'text-status-pending',
    },
    {
      label: 'Ongoing',
      value: summary.Ongoing,
      share: shareLabel(summary.Ongoing),
      icon: RefreshCw,
      cardBg: 'bg-status-ongoing-card border-border',
      iconBg: 'bg-status-ongoing-bg text-status-ongoing',
      valueColor: 'text-status-ongoing',
    },
    {
      label: 'Approved',
      value: summary.Approved,
      share: shareLabel(summary.Approved),
      icon: CheckCircle2,
      cardBg: 'bg-status-approved-card border-border',
      iconBg: 'bg-status-approved-bg text-status-approved',
      valueColor: 'text-status-approved',
    },
    {
      label: 'Completed',
      value: summary.Completed,
      share: shareLabel(summary.Completed),
      icon: Flag,
      cardBg: 'bg-status-completed-card border-border',
      iconBg: 'bg-status-completed-bg text-status-completed',
      valueColor: 'text-status-completed',
    },
    {
      label: 'Cancel',
      value: summary.Cancel,
      share: shareLabel(summary.Cancel),
      icon: XCircle,
      cardBg: 'bg-status-canceled-card border-border',
      iconBg: 'bg-status-canceled-bg text-status-canceled',
      valueColor: 'text-status-canceled',
    },
  ]

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports"
        subtitle="Filter and export formatted Excel & CSV lead reports with status breakdown."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={reportRows.length === 0}
              onClick={handleExportCsv}
              className="gap-2 bg-card"
            >
              <Download className="size-4 text-primary" />
              Export CSV
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={reportRows.length === 0 || isExportingExcel}
              onClick={() => void handleExportExcel()}
              className="gap-2 border-status-approved/30 bg-status-approved-bg/50 font-semibold text-status-approved hover:bg-status-approved-bg"
            >
              {isExportingExcel ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ExcelIcon className="size-4" />
              )}
              Export Excel
            </Button>
          </div>
        }
      />

      {/* Colored Status Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon
          return (
            <div
              key={kpi.label}
              className={cn(
                'flex items-center gap-3 rounded-xl border px-3.5 py-3 shadow-2xs',
                kpi.cardBg,
              )}
            >
              <div
                className={cn(
                  'flex size-10 shrink-0 items-center justify-center rounded-xl',
                  kpi.iconBg,
                )}
              >
                <Icon className="size-4.5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-baseline gap-1.5">
                  <p className={cn('text-lg font-bold tabular-nums', kpi.valueColor)}>
                    {kpi.value.toLocaleString()}
                  </p>
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {kpi.share}
                  </span>
                </div>
                <p className="truncate text-[11px] font-medium text-muted-foreground">
                  {kpi.label}
                </p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Report Filter Form */}
      <Card className="min-w-0 gap-0 py-0 shadow-xs">
        <CardContent className="p-4">
          <form
            onSubmit={handleSubmit}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end"
          >
            <div className="space-y-1.5">
              <Label htmlFor="report-from" className="text-xs font-semibold">
                From Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="report-from"
                type="date"
                required
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-9 bg-card"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="report-to" className="text-xs font-semibold">
                To Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="report-to"
                type="date"
                required
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-9 bg-card"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Status</Label>
              <Select
                items={buildStatusItemsMap('all')}
                value={status}
                onValueChange={(val) => {
                  const nextStatus = (val as LeadStatus | 'all') ?? 'all'
                  setStatus(nextStatus)
                  if (fromDate && toDate && fromDate <= toDate) {
                    void runReport(fromDate, toDate, nextStatus)
                  }
                }}
              >
                <SelectTrigger className="h-9! w-full bg-card">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {LEAD_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button
              type="submit"
              disabled={reportMutation.isPending}
              className="bg-brand-gradient h-9 w-full gap-2 text-white shadow-sm hover:opacity-95"
            >
              {reportMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Search className="size-4" />
                  Generate Report
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Report Results Table */}
      <Card className="min-w-0 gap-0 overflow-hidden py-0 shadow-xs">
        <CardHeader className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3.5">
          <CardTitle className="flex items-center gap-2 text-base font-bold">
            <FileBarChart2 className="size-4 text-primary" />
            <span>Report Results ({reportRows.length})</span>
          </CardTitle>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 font-medium text-primary">
              <Calendar className="size-3.5" />
              {formatExportDate(fromDate)} — {formatExportDate(toDate)}
            </span>
            {status !== 'all' ? <StatusBadge status={status} /> : null}
            <span className="hidden items-center gap-1 text-muted-foreground sm:inline-flex">
              <FileSpreadsheet className="size-3.5 text-status-approved" />
              3 colorful sheets in Excel export
            </span>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {reportMutation.isPending ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="size-6 animate-spin text-primary" />
            </div>
          ) : reportRows.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No leads found for the selected date range and status.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/70">
                    <TableHead className="w-12 text-center">#</TableHead>
                    <TableHead>Full Name</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>City</TableHead>
                    <TableHead>Platform</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Start Project</TableHead>
                    <TableHead>Lead Date</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reportRows.map((lead, idx) => (
                    <TableRow
                      key={String(lead.id)}
                      className={cn(idx % 2 === 1 && 'bg-muted/25')}
                    >
                      <TableCell className="text-center text-xs font-medium text-muted-foreground">
                        {idx + 1}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <Avatar size="sm" className="size-7 shrink-0">
                            <AvatarFallback
                              className={cn(
                                'text-[11px] font-bold',
                                getAvatarToneClass(lead.full_name),
                              )}
                            >
                              {(lead.full_name || 'L')
                                .trim()
                                .charAt(0)
                                .toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-foreground">
                              {lead.full_name || '—'}
                            </p>
                            {lead.remarks ? (
                              <p
                                title={lead.remarks}
                                className="max-w-[180px] truncate text-[11px] text-muted-foreground"
                              >
                                {lead.remarks}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-foreground/90">
                          <Phone className="size-3 text-muted-foreground" />
                          {lead.phone_number || '—'}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        <span className="inline-flex max-w-[175px] items-center gap-1.5 truncate">
                          <Mail className="size-3 shrink-0 text-muted-foreground" />
                          <span className="truncate">{lead.email || '—'}</span>
                        </span>
                      </TableCell>
                      <TableCell>
                        {lead.city ? (
                          <span className="inline-block rounded-md bg-status-ongoing-bg px-2 py-0.5 text-[11px] font-medium text-status-ongoing">
                            {lead.city}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <PlatformBadge platform={lead.platform} />
                      </TableCell>
                      <TableCell className="text-xs font-medium text-foreground/90">
                        {resolveSourceName(lead, sources)}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                        {formatProjectTimeline(lead.start_your_project)}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="size-3.5 text-muted-foreground" />
                          {formatExportDate(lead.lead_date)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={lead.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
