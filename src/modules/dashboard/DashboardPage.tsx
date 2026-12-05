import { useMemo, useState } from 'react'
import { Plus, Upload } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/shared/PageHeader'
import { getPlatformBadgeClass, getStatusStyle } from '@/lib/status-config'
import { LeadActionsMenu } from '@/modules/leads/components/LeadActionsMenu'
import { LeadDetailDialog } from '@/modules/leads/components/LeadDetailDialog'
import { LeadStatusSelect } from '@/modules/leads/components/LeadStatusSelect'
import {
  useDashboardQuery,
  useLeadsQuery,
} from '@/modules/leads/hooks/useLeads'
import { getTopPlatforms } from '@/modules/leads/lib/lead-summary'
import { LEAD_STATUSES, type LeadRecord } from '@/types/lead'

const EMPTY_LEADS: LeadRecord[] = []

export function DashboardPage() {
  const { data: dashboard } = useDashboardQuery()
  const { data: leadsData, isLoading } = useLeadsQuery(1)
  const leads = leadsData?.items ?? EMPTY_LEADS

  const [activeStatus, setActiveStatus] = useState('All')
  const [dialogState, setDialogState] = useState<{
    id: string | number | null
    mode: 'view' | 'edit'
  }>({ id: null, mode: 'view' })

  const counts = useMemo(
    () => ({
      All: dashboard?.all_count ?? leadsData?.total ?? leads.length,
      Pending: dashboard?.pending_count ?? 0,
      Ongoing: dashboard?.ongoing_count ?? 0,
      Approved: dashboard?.approved_count ?? 0,
      Completed: dashboard?.completed_count ?? 0,
      Cancel: dashboard?.cancel_count ?? 0,
    }),
    [dashboard, leadsData?.total, leads.length],
  )

  const platformBreakdown = useMemo(() => getTopPlatforms(leads, 5), [leads])

  const visibleLeads = useMemo(() => {
    const filtered =
      activeStatus === 'All'
        ? leads
        : leads.filter((l) => l.status === activeStatus)
    return filtered.slice(0, 8)
  }, [leads, activeStatus])

  const totalForPct = Math.max(1, counts.All)
  const graphRows = dashboard?.graph1 ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lead Management Dashboard"
        subtitle="Track, manage and convert your leads into customers"
        actions={
          <>
            <Link to="/add-leads?tab=bulk" className="btn btn-outline btn-sm">
              <Upload className="size-4" />
              Bulk Import
            </Link>
            <Link to="/add-leads" className="btn btn-primary btn-sm">
              <Plus className="size-4" />
              Add New Lead
            </Link>
          </>
        }
      />

      {/* KPI Summary Strip from GET /lead-data-dashboard */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'All Leads', value: counts.All, textClass: 'text-primary' },
          {
            label: 'Pending',
            value: counts.Pending,
            textClass: getStatusStyle('Pending').text,
          },
          {
            label: 'Ongoing',
            value: counts.Ongoing,
            textClass: getStatusStyle('Ongoing').text,
          },
          {
            label: 'Approved',
            value: counts.Approved,
            textClass: getStatusStyle('Approved').text,
          },
          {
            label: 'Completed',
            value: counts.Completed,
            textClass: getStatusStyle('Completed').text,
          },
          {
            label: 'Cancel',
            value: counts.Cancel,
            textClass: getStatusStyle('Cancel').text,
          },
        ].map((item) => (
          <div
            key={item.label}
            className="card min-w-0 border border-base-300 bg-base-200 shadow-sm"
          >
            <div className="card-body p-4">
              <span className={`text-xs font-semibold ${item.textClass}`}>
                {item.label}
              </span>
              <p className="mt-1 text-2xl font-bold text-base-content">
                {item.value}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Analytics Summary */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card min-w-0 border border-base-300 bg-base-200 shadow-sm">
          <div className="card-body">
            <h2 className="card-title text-base">Leads by Status</h2>
            <div className="mt-2 space-y-3">
              {LEAD_STATUSES.map((status) => {
                const count = counts[status]
                const pct = Math.round((count / totalForPct) * 100)
                const style = getStatusStyle(status)
                return (
                  <div key={status} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">{status}</span>
                      <span className="opacity-70">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <progress
                      className={`progress w-full ${style.progress}`}
                      value={pct}
                      max="100"
                    />
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="card min-w-0 border border-base-300 bg-base-200 shadow-sm">
          <div className="card-body">
            <h2 className="card-title text-base">Yearly Overview</h2>
            <div className="mt-2 overflow-x-auto">
              {graphRows.length === 0 ? (
                <p className="py-6 text-center text-sm opacity-60">
                  No yearly data available yet.
                </p>
              ) : (
                <table className="table table-xs">
                  <thead>
                    <tr>
                      <th>Year</th>
                      <th>Pending</th>
                      <th>Ongoing</th>
                      <th>Approved</th>
                      <th>Done</th>
                      <th>Cancel</th>
                    </tr>
                  </thead>
                  <tbody>
                    {graphRows.map((row) => (
                      <tr key={row.year}>
                        <td className="font-semibold">{row.year}</td>
                        <td className="text-warning">{row.pending_count}</td>
                        <td className="text-info">{row.ongoing_count}</td>
                        <td className="text-success">{row.approved_count}</td>
                        <td className="text-primary">{row.completed_count}</td>
                        <td className="text-error">{row.cancel_count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        <div className="card min-w-0 border border-base-300 bg-base-200 shadow-sm">
          <div className="card-body">
            <h2 className="card-title text-base">Top Platforms</h2>
            <div className="mt-2 space-y-2.5">
              {platformBreakdown.length === 0 ? (
                <p className="py-6 text-center text-sm opacity-60">
                  No platform data available yet.
                </p>
              ) : (
                platformBreakdown.map(([platform, count]) => (
                  <div
                    key={platform}
                    className="flex items-center justify-between rounded-box border border-base-300 bg-base-100 px-3.5 py-2.5"
                  >
                    <span className={`badge ${getPlatformBadgeClass(platform)}`}>
                      {platform}
                    </span>
                    <span className="text-sm font-semibold">
                      {count} leads
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Leads Table */}
      <div className="card min-w-0 overflow-hidden border border-base-300 bg-base-200 shadow-sm">
        <div className="flex flex-col gap-3 border-b border-base-300 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full overflow-x-auto sm:w-auto">
            <div
              role="tablist"
              className="tabs tabs-boxed flex-nowrap whitespace-nowrap bg-base-100"
            >
              <button
                type="button"
                role="tab"
                onClick={() => setActiveStatus('All')}
                className={`tab tab-sm ${activeStatus === 'All' ? 'tab-active' : ''}`}
              >
                All ({counts.All})
              </button>
              {LEAD_STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  role="tab"
                  onClick={() => setActiveStatus(s)}
                  className={`tab tab-sm ${activeStatus === s ? 'tab-active' : ''}`}
                >
                  {s} ({counts[s]})
                </button>
              ))}
            </div>
          </div>

          <Link
            to="/leads"
            className="btn btn-outline btn-sm shrink-0 self-start sm:self-auto"
          >
            View All Leads
          </Link>
        </div>

        <div className="min-w-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <span className="loading loading-spinner loading-md text-primary" />
            </div>
          ) : visibleLeads.length === 0 ? (
            <div className="py-10 text-center text-sm opacity-60">
              No leads found in this status.
            </div>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="divide-y divide-base-300 md:hidden">
                {visibleLeads.map((lead, idx) => (
                  <div key={String(lead.id)} className="space-y-2.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="badge badge-ghost badge-xs font-semibold">
                            #{idx + 1}
                          </span>
                          <p className="truncate font-semibold text-base-content">
                            {lead.full_name}
                          </p>
                        </div>
                        <p className="mt-1 text-xs opacity-75">
                          {lead.phone_number}
                          {lead.city ? ` • ${lead.city}` : ''}
                        </p>
                      </div>
                      <LeadStatusSelect
                        leadId={lead.id}
                        status={lead.status}
                      />
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-center gap-2">
                        {lead.platform ? (
                          <span
                            className={`badge badge-sm ${getPlatformBadgeClass(lead.platform)}`}
                          >
                            {lead.platform}
                          </span>
                        ) : null}
                        <span className="text-xs opacity-60">
                          {lead.lead_date || '—'}
                        </span>
                      </div>
                      <LeadActionsMenu
                        onView={() =>
                          setDialogState({ id: lead.id, mode: 'view' })
                        }
                        onEdit={() =>
                          setDialogState({ id: lead.id, mode: 'edit' })
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden overflow-x-auto md:block">
                <table className="table table-zebra table-sm">
                  <thead>
                    <tr>
                      <th>Sl. No</th>
                      <th>Customer</th>
                      <th>Phone</th>
                      <th>Platform</th>
                      <th>Status</th>
                      <th>Lead Date</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleLeads.map((lead, idx) => (
                      <tr key={String(lead.id)}>
                        <td className="font-medium opacity-70">{idx + 1}</td>
                        <td>
                          <div>
                            <p className="text-sm font-medium whitespace-nowrap">
                              {lead.full_name}
                            </p>
                            {lead.city ? (
                              <p className="text-xs opacity-60">{lead.city}</p>
                            ) : null}
                          </div>
                        </td>
                        <td className="text-xs whitespace-nowrap">
                          {lead.phone_number}
                        </td>
                        <td>
                          {lead.platform ? (
                            <span
                              className={`badge badge-sm whitespace-nowrap ${getPlatformBadgeClass(lead.platform)}`}
                            >
                              {lead.platform}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td>
                          <LeadStatusSelect
                            leadId={lead.id}
                            status={lead.status}
                          />
                        </td>
                        <td className="text-xs whitespace-nowrap opacity-70">
                          {lead.lead_date || '—'}
                        </td>
                        <td className="text-right">
                          <LeadActionsMenu
                            onView={() =>
                              setDialogState({ id: lead.id, mode: 'view' })
                            }
                            onEdit={() =>
                              setDialogState({ id: lead.id, mode: 'edit' })
                            }
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      <LeadDetailDialog
        leadId={dialogState.id}
        initialMode={dialogState.mode}
        onClose={() => setDialogState({ id: null, mode: 'view' })}
      />
    </div>
  )
}
