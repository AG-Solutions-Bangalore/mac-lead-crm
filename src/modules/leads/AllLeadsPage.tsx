import { useEffect, useMemo, useState } from 'react'
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  Flag,
  Hourglass,
  Loader2,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Upload,
  Users,
  XCircle,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { PageHeader } from '@/components/shared/PageHeader'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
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
import { LEAD_STATUSES, type LeadRecord } from '@/types/lead'
import { LeadActionsMenu } from './components/LeadActionsMenu'
import { PlatformBadge } from './components/LeadBadges'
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
  const {
    data: leadsData,
    isLoading,
    isFetching,
  } = useLeadsQuery({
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

  const summaryCards = [
    {
      label: 'All Leads',
      count: counts.All,
      status: 'all',
      icon: Users,
      cardBg: 'bg-status-all-card border-border',
      iconBg: 'bg-status-all-bg text-status-all',
    },
    {
      label: 'Pending',
      count: counts.Pending,
      status: 'Pending',
      icon: Hourglass,
      cardBg: 'bg-status-pending-card border-border',
      iconBg: 'bg-status-pending-bg text-status-pending',
    },
    {
      label: 'Ongoing',
      count: counts.Ongoing,
      status: 'Ongoing',
      icon: RefreshCw,
      cardBg: 'bg-status-ongoing-card border-border',
      iconBg: 'bg-status-ongoing-bg text-status-ongoing',
    },
    {
      label: 'Approved',
      count: counts.Approved,
      status: 'Approved',
      icon: CheckCircle2,
      cardBg: 'bg-status-approved-card border-border',
      iconBg: 'bg-status-approved-bg text-status-approved',
    },
    {
      label: 'Completed',
      count: counts.Completed,
      status: 'Completed',
      icon: Flag,
      cardBg: 'bg-status-completed-card border-border',
      iconBg: 'bg-status-completed-bg text-status-completed',
    },
    {
      label: 'Cancel',
      count: counts.Cancel,
      status: 'Cancel',
      icon: XCircle,
      cardBg: 'bg-status-canceled-card border-border',
      iconBg: 'bg-status-canceled-bg text-status-canceled',
    },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title="All Leads"
        subtitle="Manage, filter and take action on all your leads."
        actions={
          <>
            <Link
              to="/add-leads?tab=bulk"
              className={cn(
                buttonVariants({ variant: 'outline' }),
                'gap-2 border-brand-border bg-card text-primary hover:bg-brand-soft',
              )}
            >
              <Upload className="size-4" />
              Upload Bulk Lead
            </Link>
            <Link
              to="/add-leads"
              className={cn(
                buttonVariants(),
                'bg-brand-gradient gap-2 text-white shadow-sm hover:opacity-95',
              )}
            >
              <Plus className="size-4" />
              Add Manual Lead
            </Link>
          </>
        }
      />

      {/* 6 Soft-Tinted Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {summaryCards.map((item) => {
          const Icon = item.icon
          const active = statusFilter === item.status
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setStatusFilter(item.status)
                setPage(1)
              }}
              className={cn(
                'flex items-center gap-3 rounded-xl border p-3.5 text-left shadow-xs transition-all hover:shadow-sm',
                item.cardBg,
                active && 'ring-2 ring-primary/40',
              )}
            >
              <div
                className={cn(
                  'flex size-9 shrink-0 items-center justify-center rounded-lg',
                  item.iconBg,
                )}
              >
                <Icon className="size-4" />
              </div>
              <div className="min-w-0">
                <p className="text-lg font-bold leading-tight text-foreground">
                  {item.count}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {item.label}
                </p>
              </div>
            </button>
          )
        })}
      </div>

      {/* Filters Bar */}
      <Card className="min-w-0 gap-0 py-0 shadow-xs">
        <CardContent className="flex flex-col gap-3 p-3.5 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="flex h-9 items-center gap-1.5 px-1 text-sm font-bold text-foreground">
            <Filter className="size-4 text-primary" />
            <span>Filters</span>
          </div>

          <div className="w-full space-y-1 sm:w-44">
            <p className="text-[11px] font-medium text-muted-foreground">
              Source
            </p>
            <Select
              value={sourceFilter}
              onValueChange={(val) => {
                setSourceFilter(val ?? 'all')
                setPage(1)
              }}
            >
              <SelectTrigger className="h-9! w-full bg-card">
                <SelectValue placeholder="All Sources" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sources</SelectItem>
                {sources.map((s) => (
                  <SelectItem key={String(s.id)} value={String(s.id)}>
                    {s.source_name ?? s.name ?? s.title ?? `Source ${s.id}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="w-full space-y-1 sm:w-40">
            <p className="text-[11px] font-medium text-muted-foreground">
              Status
            </p>
            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val ?? 'all')
                setPage(1)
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

          <div className="w-full space-y-1 sm:w-64">
            <p className="text-[11px] font-medium text-muted-foreground">
              Search
            </p>
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search name, phone, email or city..."
              className="h-9 w-full bg-card"
            />
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={handleResetFilters}
            className="h-9 w-full gap-1.5 border-brand-border text-primary hover:bg-brand-soft sm:ml-auto sm:w-auto"
          >
            <RotateCcw className="size-3.5" />
            Clear
          </Button>
        </CardContent>
      </Card>

      {/* Leads List Card */}
      <Card className="min-w-0 gap-0 overflow-hidden py-0 shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between border-b border-border px-4 py-3.5">
          <CardTitle className="text-base font-bold">
            Leads List ({totalLeads})
          </CardTitle>
          <div className="flex items-center gap-2">
            {isFetching && !isLoading ? (
              <Loader2 className="size-4 animate-spin text-primary" />
            ) : null}
            <Link
              to="/reports"
              className={cn(
                buttonVariants({ variant: 'outline', size: 'sm' }),
                'gap-1.5 bg-card',
              )}
            >
              <Download className="size-3.5" />
              Export
            </Link>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-14">
              <Loader2 className="size-6 animate-spin text-primary" />
            </div>
          ) : leads.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No leads found matching your filters.
            </div>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="divide-y divide-border md:hidden">
                {leads.map((lead, idx) => {
                  const slNo = (leadsData?.from ?? 1) + idx
                  const sourceLabel = resolveSourceName(lead, sources)
                  return (
                    <div key={String(lead.id)} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Avatar className="size-8 shrink-0">
                            <AvatarFallback
                              className={cn(
                                'text-xs font-semibold',
                                getAvatarToneClass(lead.full_name),
                              )}
                            >
                              {(lead.full_name || 'L').charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">
                              {slNo}. {lead.full_name}
                            </p>
                            <div className="mt-0.5 space-y-0.5 text-xs text-muted-foreground">
                              <p className="flex items-center gap-1.5">
                                <Phone className="size-3 shrink-0" />
                                <span>{lead.phone_number || '—'}</span>
                              </p>
                              {lead.email ? (
                                <p className="flex items-center gap-1.5 truncate">
                                  <Mail className="size-3 shrink-0" />
                                  <span className="truncate">{lead.email}</span>
                                </p>
                              ) : null}
                            </div>
                          </div>
                        </div>
                        <LeadStatusSelect
                          leadId={lead.id}
                          status={lead.status}
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        {lead.city ? (
                          <Badge
                            variant="secondary"
                            className="bg-source-website-bg text-source-website"
                          >
                            {lead.city}
                          </Badge>
                        ) : null}
                        <PlatformBadge platform={lead.platform} />
                        <Badge variant="outline">{sourceLabel}</Badge>
                        {lead.start_your_project ? (
                          <span className="text-muted-foreground">
                            • {formatProjectTimeline(lead.start_your_project)}
                          </span>
                        ) : null}
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs text-muted-foreground">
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
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/70">
                      <TableHead>Sl. No</TableHead>
                      <TableHead>Full Name</TableHead>
                      <TableHead>Phone Number</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>City</TableHead>
                      <TableHead>Platform</TableHead>
                      <TableHead>Start Your Project</TableHead>
                      <TableHead>Source</TableHead>
                      <TableHead>Lead Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {leads.map((lead, idx) => {
                      const slNo = (leadsData?.from ?? 1) + idx
                      return (
                        <TableRow key={String(lead.id)}>
                          <TableCell className="font-medium text-muted-foreground">
                            {slNo}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2.5">
                              <Avatar className="size-8 shrink-0">
                                <AvatarFallback
                                  className={cn(
                                    'text-xs font-semibold',
                                    getAvatarToneClass(lead.full_name),
                                  )}
                                >
                                  {(lead.full_name || 'L')
                                    .charAt(0)
                                    .toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <span className="font-medium whitespace-nowrap">
                                {lead.full_name}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-xs whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5">
                              <Phone className="size-3 text-muted-foreground" />
                              {lead.phone_number || '—'}
                            </span>
                          </TableCell>
                          <TableCell className="max-w-[180px] truncate text-xs text-muted-foreground">
                            {lead.email ? (
                              <span className="inline-flex items-center gap-1.5">
                                <Mail className="size-3 shrink-0" />
                                <span className="truncate">{lead.email}</span>
                              </span>
                            ) : (
                              '—'
                            )}
                          </TableCell>
                          <TableCell>
                            {lead.city ? (
                              <Badge
                                variant="secondary"
                                className="bg-source-website-bg text-source-website max-w-[130px] truncate whitespace-nowrap"
                              >
                                {lead.city}
                              </Badge>
                            ) : (
                              '—'
                            )}
                          </TableCell>
                          <TableCell>
                            <PlatformBadge platform={lead.platform} />
                          </TableCell>
                          <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                            {formatProjectTimeline(lead.start_your_project)}
                          </TableCell>
                          <TableCell className="text-xs font-medium whitespace-nowrap">
                            {resolveSourceName(lead, sources)}
                          </TableCell>
                          <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                            <span className="inline-flex items-center gap-1.5">
                              <Calendar className="size-3.5 text-muted-foreground" />
                              {lead.lead_date || '—'}
                            </span>
                          </TableCell>
                          <TableCell>
                            <LeadStatusSelect
                              leadId={lead.id}
                              status={lead.status}
                            />
                          </TableCell>
                          <TableCell className="text-right">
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
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            </>
          )}

          {/* Pagination Footer */}
          {totalLeads > 0 ? (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-muted-foreground sm:flex-row">
              <span>
                Showing {leadsData?.from ?? 1} –{' '}
                {leadsData?.to ?? leads.length} of {totalLeads} leads
              </span>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  className="size-8"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                >
                  <ChevronLeft className="size-4" />
                </Button>
                {Array.from({ length: lastPage }, (_, i) => i + 1)
                  .filter(
                    (p) =>
                      p === 1 ||
                      p === lastPage ||
                      Math.abs(p - page) <= 1,
                  )
                  .map((p, i, arr) => {
                    const prev = arr[i - 1]
                    const showEllipsis = prev !== undefined && p - prev > 1
                    return (
                      <span key={p} className="inline-flex items-center gap-1">
                        {showEllipsis ? (
                          <span className="px-1.5 text-muted-foreground">
                            ...
                          </span>
                        ) : null}
                        <Button
                          variant={p === page ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setPage(p)}
                          className={cn(
                            'size-8 px-0 text-xs',
                            p === page && 'bg-brand-gradient text-white',
                          )}
                        >
                          {p}
                        </Button>
                      </span>
                    )
                  })}
                <Button
                  variant="outline"
                  size="icon"
                  className="size-8"
                  disabled={page >= lastPage}
                  onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
                  aria-label="Next page"
                >
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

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
