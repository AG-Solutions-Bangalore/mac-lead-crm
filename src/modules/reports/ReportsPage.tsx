import { useEffect, useState, type FormEvent } from 'react'
import {
  Calendar,
  Download,
  FileBarChart2,
  Loader2,
  Search,
} from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/PageHeader'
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
import { formatProjectTimeline } from '@/lib/status-config'
import {
  PlatformBadge,
  StatusBadge,
} from '@/modules/leads/components/LeadBadges'
import {
  useActiveSourcesQuery,
  useLeadReportMutation,
} from '@/modules/leads/hooks/useLeads'
import { resolveSourceName } from '@/modules/leads/lib/lead-summary'
import {
  LEAD_STATUSES,
  type ActiveSource,
  type LeadRecord,
  type LeadStatus,
} from '@/types/lead'

function getDefaultFromDate(): string {
  const d = new Date()
  d.setDate(d.getDate() - 30)
  return d.toISOString().slice(0, 10)
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

function downloadCsv(
  rows: LeadRecord[],
  sources: ActiveSource[],
  fromDate: string,
  toDate: string,
) {
  const headers = [
    'Sl. No',
    'Full Name',
    'Phone Number',
    'Email',
    'City',
    'Platform',
    'Source',
    'Start Project',
    'Lead Date',
    'Status',
    'Remarks',
  ]
  const escape = (val: unknown) => {
    const str = String(val ?? '').replace(/"/g, '""')
    return `"${str}"`
  }
  const lines = [
    headers.map(escape).join(','),
    ...rows.map((r, idx) =>
      [
        idx + 1,
        r.full_name,
        r.phone_number,
        r.email ?? '',
        r.city ?? '',
        r.platform ?? '',
        resolveSourceName(r, sources),
        r.start_your_project ?? '',
        r.lead_date,
        r.status,
        r.remarks ?? '',
      ]
        .map(escape)
        .join(','),
    ),
  ]

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `lead-report-${fromDate}-to-${toDate}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

export function ReportsPage() {
  const [fromDate, setFromDate] = useState(getDefaultFromDate)
  const [toDate, setToDate] = useState(getTodayIso)
  const [status, setStatus] = useState<LeadStatus | 'all'>('all')
  const [reportRows, setReportRows] = useState<LeadRecord[]>([])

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

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports"
        subtitle="Filter and export lead reports by date range and status."
        actions={
          <Button
            type="button"
            variant="outline"
            disabled={reportRows.length === 0}
            onClick={() => downloadCsv(reportRows, sources, fromDate, toDate)}
            className="gap-2 bg-card"
          >
            <Download className="size-4" />
            Export CSV
          </Button>
        }
      />

      {/* Report Filter Form */}
      <Card className="min-w-0 gap-0 py-0 shadow-xs">
        <CardContent className="p-4">
          <form
            onSubmit={handleSubmit}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end"
          >
            <div className="space-y-1.5">
              <Label htmlFor="report-from">
                From Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="report-from"
                type="date"
                required
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="bg-muted"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="report-to">
                To Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="report-to"
                type="date"
                required
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="bg-muted"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={status}
                onValueChange={(val) =>
                  setStatus((val as LeadStatus | 'all') ?? 'all')
                }
              >
                <SelectTrigger className="w-full bg-muted">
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
              className="bg-brand-gradient w-full gap-2 text-white shadow-sm hover:opacity-95"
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
        <CardHeader className="flex flex-row items-center justify-between border-b border-border px-4 py-3.5">
          <CardTitle className="flex items-center gap-2 text-base font-bold">
            <FileBarChart2 className="size-4 text-primary" />
            Report Results ({reportRows.length})
          </CardTitle>
          <span className="text-xs text-muted-foreground">
            {fromDate} to {toDate}
          </span>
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
                    <TableHead>Sl. No</TableHead>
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
                    <TableRow key={String(lead.id)}>
                      <TableCell className="font-medium text-muted-foreground">
                        {idx + 1}
                      </TableCell>
                      <TableCell className="font-medium whitespace-nowrap">
                        {lead.full_name}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap">
                        {lead.phone_number || '—'}
                      </TableCell>
                      <TableCell className="max-w-[180px] truncate text-xs text-muted-foreground">
                        {lead.email || '—'}
                      </TableCell>
                      <TableCell className="text-xs">
                        {lead.city || '—'}
                      </TableCell>
                      <TableCell>
                        <PlatformBadge platform={lead.platform} />
                      </TableCell>
                      <TableCell className="text-xs font-medium">
                        {resolveSourceName(lead, sources)}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatProjectTimeline(lead.start_your_project)}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="size-3.5 text-muted-foreground" />
                          {lead.lead_date || '—'}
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
