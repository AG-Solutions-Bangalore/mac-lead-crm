import { useEffect, useMemo, useState } from 'react'
import {
  Filter,
  Mail,
  Phone,
  Plus,
  RotateCcw,
  Upload,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { PageHeader } from '@/components/shared/PageHeader'
import {
  formatProjectTimeline,
  getPlatformBadgeClass,
  getStatusStyle,
} from '@/lib/status-config'
import { LEAD_STATUSES, type LeadRecord } from '@/types/lead'
import { LeadActionsMenu } from './components/LeadActionsMenu'
import { LeadDetailDialog } from './components/LeadDetailDialog'
import { LeadStatusSelect } from './components/LeadStatusSelect'
import {
  useActiveSourcesQuery,
  useDashboardQuery,
  useDeleteLeadMutation,
  useLeadsQuery,
} from './hooks/useLeads'
import { resolveSourceName } from './lib/lead-summary'

const EMPTY_LEADS: LeadRecord[] = []

export function AllLeadsPage() {
  const [searchParams] = useSearchParams()
  const initialQuery = searchParams.get('q') ?? ''
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState(initialQuery)
  const [debouncedSearch, setDebouncedSearch] = useState(initialQuery)
  const [sourceFilter, setSourceFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [dialogState, setDialogState] = useState<{
    id: string | number | null
    mode: 'view' | 'edit'
  }>({ id: null, mode: 'view' })
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string | number
    name: string
  } | null>(null)

  useEffect(() => {
    const q = searchParams.get('q') ?? ''
    setSearch(q)
    setDebouncedSearch(q)
    setPage(1)
  }, [searchParams])

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
    }, 350)
    return () => clearTimeout(timer)
  }, [search])

  const { data: dashboard } = useDashboardQuery()
  const { data: leadsData, isLoading, isFetching } = useLeadsQuery({
    page,
    search: debouncedSearch,
    source_id: sourceFilter,
    status: statusFilter,
  })
  const leads = leadsData?.items ?? EMPTY_LEADS
  const totalLeads = leadsData?.total ?? leads.length
  const lastPage = leadsData?.lastPage ?? 1
  const { data: sources = [] } = useActiveSourcesQuery()
  const deleteMutation = useDeleteLeadMutation()

  const counts = useMemo(
    () => ({
      All: dashboard?.all_count ?? totalLeads,
      Pending: dashboard?.pending_count ?? 0,
      Ongoing: dashboard?.ongoing_count ?? 0,
      Approved: dashboard?.approved_count ?? 0,
      Completed: dashboard?.completed_count ?? 0,
      Cancel: dashboard?.cancel_count ?? 0,
    }),
    [dashboard, totalLeads],
  )

  const paginatedLeads = leads

  const handleDelete = (id: string | number, name: string) => {
    setDeleteTarget({ id, name })
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteMutation.mutateAsync(deleteTarget.id)
      toast.success('Lead deleted.')
      setDeleteTarget(null)
    } catch {
      toast.error('Failed to delete lead.')
    }
  }

  const handleResetFilters = () => {
    setSearch('')
    setDebouncedSearch('')
    setSourceFilter('all')
    setStatusFilter('all')
    setPage(1)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="All Leads"
        subtitle="Manage, filter and take action on all your leads."
        actions={
          <>
            <Link to="/add-leads?tab=bulk" className="btn btn-outline btn-sm">
              <Upload className="size-4" />
              Upload Bulk Lead
            </Link>
            <Link to="/add-leads" className="btn btn-primary btn-sm">
              <Plus className="size-4" />
              Add Manual Lead
            </Link>
          </>
        }
      />

      {/* Status Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'All Leads', count: counts.All, status: 'all', text: 'text-primary' },
          { label: 'Pending', count: counts.Pending, status: 'Pending', text: getStatusStyle('Pending').text },
          { label: 'Ongoing', count: counts.Ongoing, status: 'Ongoing', text: getStatusStyle('Ongoing').text },
          { label: 'Approved', count: counts.Approved, status: 'Approved', text: getStatusStyle('Approved').text },
          { label: 'Completed', count: counts.Completed, status: 'Completed', text: getStatusStyle('Completed').text },
          { label: 'Cancel', count: counts.Cancel, status: 'Cancel', text: getStatusStyle('Cancel').text },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => {
              setStatusFilter(item.status)
              setPage(1)
            }}
            className={`card border bg-base-200 text-left transition-all hover:border-primary ${
              statusFilter === item.status
                ? 'border-primary ring-2 ring-primary/30'
                : 'border-base-300'
            } min-w-0`}
          >
            <div className="card-body p-3">
              <p className={`text-xs font-semibold truncate ${item.text}`}>
                {item.label}
              </p>
              <p className="mt-1 text-xl font-bold">{item.count}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Filters Bar */}
      <div className="card border border-base-300 bg-base-200">
        <div className="card-body flex flex-col sm:flex-row gap-3 p-4">
          <div className="flex items-center gap-1.5 text-sm font-semibold">
            <Filter className="size-4 text-primary" />
            <span>Filters</span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 w-full">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search name, phone, email or city..."
              className="input input-bordered input-sm w-full sm:max-w-xs bg-base-100 min-w-0"
            />

            <select
              value={sourceFilter}
              onChange={(e) => {
                setSourceFilter(e.target.value)
                setPage(1)
              }}
              className="select select-bordered select-sm w-full sm:w-44 bg-base-100 min-w-0"
            >
              <option value="all">All Sources</option>
              {sources.map((s) => (
                <option key={String(s.id)} value={String(s.id)}>
                  {s.source_name ?? s.name ?? s.title ?? `Source ${s.id}`}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}
              className="select select-bordered select-sm w-full sm:w-40 bg-base-100 min-w-0"
            >
              <option value="all">All Statuses</option>
              {LEAD_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleResetFilters}
            className="btn btn-outline btn-sm mt-3 sm:mt-0 sm:ml-auto"
          >
            <RotateCcw className="size-3.5" />
            Clear
          </button>
        </div>
      </div>

      {/* Leads Table */}
      <div className="card min-w-0 overflow-hidden border border-base-300 bg-base-200 shadow-sm">
        <div className="flex items-center justify-between border-b border-base-300 px-5 py-3.5">
          <h2 className="text-base font-bold">
            Leads List ({totalLeads})
          </h2>
          {isFetching && !isLoading ? (
            <span className="loading loading-spinner loading-xs text-primary" />
          ) : null}
        </div>

        <div className="min-w-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-14">
              <span className="loading loading-spinner loading-md text-primary" />
            </div>
          ) : paginatedLeads.length === 0 ? (
            <div className="py-12 text-center text-sm opacity-60">
              No leads found matching your filters.
            </div>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="divide-y divide-base-300 md:hidden">
                {paginatedLeads.map((lead, idx) => {
                  const slNo = (leadsData?.from ?? 1) + idx
                  const sourceLabel = resolveSourceName(lead, sources)
                  return (
                    <div key={String(lead.id)} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="badge badge-ghost badge-xs font-semibold">
                              #{slNo}
                            </span>
                            <p className="truncate font-semibold text-base-content">
                              {lead.full_name}
                            </p>
                          </div>
                          <div className="mt-1 space-y-0.5 text-xs opacity-80">
                            <p className="flex items-center gap-1.5">
                              <Phone className="size-3 shrink-0 opacity-60" />
                              <span>{lead.phone_number || '—'}</span>
                            </p>
                            {lead.email ? (
                              <p className="flex items-center gap-1.5 truncate">
                                <Mail className="size-3 shrink-0 opacity-60" />
                                <span className="truncate">{lead.email}</span>
                              </p>
                            ) : null}
                          </div>
                        </div>
                        <LeadStatusSelect
                          leadId={lead.id}
                          status={lead.status}
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        {lead.city ? (
                          <span className="badge badge-info badge-sm whitespace-nowrap">
                            {lead.city}
                          </span>
                        ) : null}
                        {lead.platform ? (
                          <span
                            className={`badge badge-sm whitespace-nowrap ${getPlatformBadgeClass(lead.platform)}`}
                          >
                            {lead.platform}
                          </span>
                        ) : null}
                        <span className="badge badge-outline badge-sm whitespace-nowrap">
                          {sourceLabel}
                        </span>
                        {lead.start_your_project ? (
                          <span className="opacity-75">
                            • {formatProjectTimeline(lead.start_your_project)}
                          </span>
                        ) : null}
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs opacity-60">
                          {lead.lead_date || '—'}
                        </span>
                        <LeadActionsMenu
                          onView={() =>
                            setDialogState({ id: lead.id, mode: 'view' })
                          }
                          onEdit={() =>
                            setDialogState({ id: lead.id, mode: 'edit' })
                          }
                          onDelete={() => handleDelete(lead.id, lead.full_name)}
                          isDeleting={deleteMutation.isPending}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Desktop Table View */}
              <div className="hidden overflow-x-auto md:block">
                <table className="table table-zebra table-sm [&_td]:px-2.5 [&_th]:px-2.5">
                  <thead>
                    <tr>
                      <th className="whitespace-nowrap">Sl. No</th>
                      <th>Full Name</th>
                      <th>Contact</th>
                      <th>City</th>
                      <th>Platform</th>
                      <th>Timeline</th>
                      <th>Source</th>
                      <th className="whitespace-nowrap">Lead Date</th>
                      <th>Status</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedLeads.map((lead, idx) => {
                      const slNo = (leadsData?.from ?? 1) + idx
                      return (
                        <tr key={String(lead.id)}>
                          <td className="font-medium whitespace-nowrap opacity-70">
                            {slNo}
                          </td>
                          <td className="font-medium whitespace-nowrap">
                            {lead.full_name}
                          </td>
                          <td>
                            <div className="space-y-0.5 text-xs">
                              <div className="flex items-center gap-1.5 whitespace-nowrap">
                                <Phone className="size-3 shrink-0 opacity-60" />
                                <span>{lead.phone_number || '—'}</span>
                              </div>
                              {lead.email ? (
                                <div className="flex items-center gap-1.5 opacity-70">
                                  <Mail className="size-3 shrink-0" />
                                  <span className="max-w-[160px] truncate">
                                    {lead.email}
                                  </span>
                                </div>
                              ) : null}
                            </div>
                          </td>
                          <td>
                            {lead.city ? (
                              <span className="badge badge-soft badge-info badge-sm max-w-[130px] truncate whitespace-nowrap">
                                {lead.city}
                              </span>
                            ) : (
                              '—'
                            )}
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
                          <td className="text-xs whitespace-nowrap opacity-75">
                            {formatProjectTimeline(lead.start_your_project)}
                          </td>
                          <td className="text-xs font-medium whitespace-nowrap">
                            {resolveSourceName(lead, sources)}
                          </td>
                          <td className="text-xs whitespace-nowrap opacity-70">
                            {lead.lead_date || '—'}
                          </td>
                          <td>
                            <LeadStatusSelect
                              leadId={lead.id}
                              status={lead.status}
                            />
                          </td>
                          <td className="text-right">
                            <LeadActionsMenu
                              onView={() =>
                                setDialogState({ id: lead.id, mode: 'view' })
                              }
                              onEdit={() =>
                                setDialogState({ id: lead.id, mode: 'edit' })
                              }
                              onDelete={() =>
                                handleDelete(lead.id, lead.full_name)
                              }
                              isDeleting={deleteMutation.isPending}
                            />
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Pagination */}
        {totalLeads > 0 ? (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-base-300 px-4 py-3 text-xs sm:flex-row">
            <span className="opacity-70">
              Showing {leadsData?.from ?? 1} –{' '}
              {leadsData?.to ?? paginatedLeads.length} of {totalLeads} leads
            </span>
            <div className="join">
              <button
                type="button"
                className="join-item btn btn-sm btn-outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span className="join-item btn btn-sm btn-ghost no-animation">
                Page {page} of {lastPage}
              </span>
              <button
                type="button"
                className="join-item btn btn-sm btn-outline"
                disabled={page >= lastPage}
                onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <LeadDetailDialog
        leadId={dialogState.id}
        initialMode={dialogState.mode}
        onClose={() => setDialogState({ id: null, mode: 'view' })}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Lead"
        description={`Are you sure you want to delete "${deleteTarget?.name ?? 'this lead'}"? This action cannot be undone.`}
        confirmLabel="Delete Lead"
        isLoading={deleteMutation.isPending}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
