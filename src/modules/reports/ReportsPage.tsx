import { useEffect, useState, type FormEvent } from 'react'
import { Download, FileBarChart2, Search } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/PageHeader'
import {
  formatProjectTimeline,
  getPlatformBadgeClass,
  getStatusStyle,
} from '@/lib/status-config'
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
    'ID',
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
    ...rows.map((r) =>
      [
        r.id,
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
  const [status, setStatus] = useState<LeadStatus | ''>('')
  const [reportRows, setReportRows] = useState<LeadRecord[]>([])

  const { data: sources = [] } = useActiveSourcesQuery()
  const reportMutation = useLeadReportMutation()

  const runReport = async (
    from: string,
    to: string,
    selectedStatus: LeadStatus | '',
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
        status: selectedStatus,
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
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        subtitle="Filter and export lead reports by date range and status."
        actions={
          <button
            type="button"
            disabled={reportRows.length === 0}
            onClick={() => downloadCsv(reportRows, sources, fromDate, toDate)}
            className="btn btn-outline btn-sm"
          >
            <Download className="size-4" />
            Export CSV
          </button>
        }
      />

      {/* Report Filter Form */}
      <form
        onSubmit={handleSubmit}
        className="card min-w-0 border border-base-300 bg-base-200 shadow-sm"
      >
        <div className="card-body grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
          <label className="form-control w-full">
            <div className="label">
              <span className="label-text font-medium">
                From Date <span className="text-error">*</span>
              </span>
            </div>
            <input
              type="date"
              required
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="input input-bordered input-sm w-full bg-base-100"
            />
          </label>

          <label className="form-control w-full">
            <div className="label">
              <span className="label-text font-medium">
                To Date <span className="text-error">*</span>
              </span>
            </div>
            <input
              type="date"
              required
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="input input-bordered input-sm w-full bg-base-100"
            />
          </label>

          <label className="form-control w-full">
            <div className="label">
              <span className="label-text font-medium">Status</span>
            </div>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as LeadStatus | '')}
              className="select select-bordered select-sm w-full bg-base-100"
            >
              <option value="">All Statuses</option>
              {LEAD_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <button
            type="submit"
            disabled={reportMutation.isPending}
            className="btn btn-primary btn-sm w-full"
          >
            {reportMutation.isPending ? (
              <>
                <span className="loading loading-spinner loading-xs" />
                Generating...
              </>
            ) : (
              <>
                <Search className="size-4" />
                Generate Report
              </>
            )}
          </button>
        </div>
      </form>

      {/* Report Results Table */}
      <div className="card min-w-0 overflow-hidden border border-base-300 bg-base-200 shadow-sm">
        <div className="flex items-center justify-between border-b border-base-300 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <FileBarChart2 className="size-4 text-primary" />
            <h2 className="text-base font-bold">
              Report Results ({reportRows.length})
            </h2>
          </div>
          <span className="text-xs opacity-60">
            {fromDate} to {toDate}
          </span>
        </div>

        <div className="overflow-x-auto">
          {reportMutation.isPending ? (
            <div className="flex items-center justify-center py-12">
              <span className="loading loading-spinner loading-md text-primary" />
            </div>
          ) : reportRows.length === 0 ? (
            <div className="py-12 text-center text-sm opacity-60">
              No leads found for the selected date range and status.
            </div>
          ) : (
            <table className="table table-zebra table-sm">
              <thead>
                <tr>
                  <th>Sl. No</th>
                  <th>Full Name</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th>City</th>
                  <th>Platform</th>
                  <th>Source</th>
                  <th>Start Project</th>
                  <th>Lead Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {reportRows.map((lead, idx) => (
                  <tr key={String(lead.id)}>
                    <td className="font-medium opacity-70">{idx + 1}</td>
                    <td className="font-medium">{lead.full_name}</td>
                    <td className="text-xs">{lead.phone_number || '—'}</td>
                    <td className="text-xs opacity-80">{lead.email || '—'}</td>
                    <td className="text-xs">{lead.city || '—'}</td>
                    <td>
                      {lead.platform ? (
                        <span
                          className={`badge badge-sm ${getPlatformBadgeClass(lead.platform)}`}
                        >
                          {lead.platform}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="text-xs">
                      {resolveSourceName(lead, sources)}
                    </td>
                    <td className="text-xs opacity-75">
                      {formatProjectTimeline(lead.start_your_project)}
                    </td>
                    <td className="text-xs opacity-70">
                      {lead.lead_date || '—'}
                    </td>
                    <td>
                      <span
                        className={`badge badge-sm ${getStatusStyle(lead.status).badge}`}
                      >
                        {lead.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
