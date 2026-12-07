import { useEffect, useMemo, useState } from 'react'
import {
  Calendar,
  CheckCircle2,
  Filter,
  Flag,
  Hourglass,
  Kanban,
  Loader2,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Table2,
  Users,
  XCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { PageHeader } from '@/components/shared/PageHeader'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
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
import { getAvatarToneClass } from '@/lib/status-config'
import { cn } from '@/lib/utils'
import { ExportLeadsMenu } from '@/modules/leads/components/ExportLeadsMenu'
import { LeadActionsMenu } from '@/modules/leads/components/LeadActionsMenu'
import { PlatformBadge } from '@/modules/leads/components/LeadBadges'
import { LeadDetailDialog } from '@/modules/leads/components/LeadDetailDialog'
import { LeadStatusSelect } from '@/modules/leads/components/LeadStatusSelect'
import {
  useActiveSourcesQuery,
  useDashboardQuery,
  useDeleteLeadMutation,
  useLeadsQuery,
} from '@/modules/leads/hooks/useLeads'
import { exportServerLeads } from '@/modules/leads/lib/lead-export'
import {
  buildSourceItemsMap,
  buildStatusItemsMap,
  resolveSourceName,
  resolveSourceSearchQuery,
} from '@/modules/leads/lib/lead-summary'
import { LEAD_STATUSES, type LeadRecord } from '@/types/lead'
import {
  LeadConversionFunnelCard,
  LeadPerformanceAreaCard,
  LeadsStatusDonutCard,
} from './components/DashboardCharts'
import { LeadKanbanBoard } from './components/LeadKanbanBoard'

const EMPTY_LEADS: LeadRecord[] = []

export function DashboardPage() {
  const [activeStatus, setActiveStatus] = useState('All')
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table')

  // Filter bar state (applied to server query)
  const [draftSource, setDraftSource] = useState('all')
  const [draftStatus, setDraftStatus] = useState('All')
  const [draftSearch, setDraftSearch] = useState('')
  const [appliedSource, setAppliedSource] = useState('all')
  const [appliedSearch, setAppliedSearch] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = draftSearch.trim()
      if (next !== appliedSearch) {
        setAppliedSearch(next)
      }
    }, 350)
    return () => clearTimeout(timer)
  }, [draftSearch, appliedSearch])

  const { data: dashboard } = useDashboardQuery()
  const { data: sources = [] } = useActiveSourcesQuery()
  const deleteMutation = useDeleteLeadMutation()
  const {
    data: leadsData,
    isLoading,
    isFetching,
  } = useLeadsQuery({
    page: 1,
    per_page: viewMode === 'kanban' ? 50 : 10,
    status: activeStatus === 'All' ? undefined : activeStatus,
    source_id: appliedSource,
    search: resolveSourceSearchQuery(appliedSource, appliedSearch, sources),
  })
  const leads = leadsData?.items ?? EMPTY_LEADS

  const [dialogState, setDialogState] = useState<{
    id: string | number | null
    mode: 'view' | 'edit'
  }>({ id: null, mode: 'view' })
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string | number
    name: string
  } | null>(null)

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

  const visibleLeads = useMemo(() => leads.slice(0, 8), [leads])
  const graphRows = dashboard?.graph1 ?? []

  const handleApplyFilters = () => {
    setActiveStatus(draftStatus)
    setAppliedSource(draftSource)
    setAppliedSearch(draftSearch.trim())
  }

  const handleClearFilters = () => {
    setDraftStatus('All')
    setDraftSource('all')
    setDraftSearch('')
    setActiveStatus('All')
    setAppliedSource('all')
    setAppliedSearch('')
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

  const kpiCards = [
    {
      label: 'All Leads',
      value: counts.All,
      icon: Users,
      cardBg: 'bg-status-all-card border-border',
      iconBg: 'bg-status-all-bg text-status-all',
    },
    {
      label: 'Pending',
      value: counts.Pending,
      icon: Hourglass,
      cardBg: 'bg-status-pending-card border-border',
      iconBg: 'bg-status-pending-bg text-status-pending',
    },
    {
      label: 'Ongoing',
      value: counts.Ongoing,
      icon: RefreshCw,
      cardBg: 'bg-status-ongoing-card border-border',
      iconBg: 'bg-status-ongoing-bg text-status-ongoing',
    },
    {
      label: 'Approved',
      value: counts.Approved,
      icon: CheckCircle2,
      cardBg: 'bg-status-approved-card border-border',
      iconBg: 'bg-status-approved-bg text-status-approved',
    },
    {
      label: 'Completed',
      value: counts.Completed,
      icon: Flag,
      cardBg: 'bg-status-completed-card border-border',
      iconBg: 'bg-status-completed-bg text-status-completed',
    },
    {
      label: 'Cancel',
      value: counts.Cancel,
      icon: XCircle,
      cardBg: 'bg-status-canceled-card border-border',
      iconBg: 'bg-status-canceled-bg text-status-canceled',
    },
  ]

  const handleDashboardExport = async (format: 'excel' | 'csv') => {
    const count = await exportServerLeads({
      format,
      sources,
      filename: `dashboard-leads-${new Date().toISOString().slice(0, 10)}.${format === 'excel' ? 'xlsx' : 'csv'}`,
      title: 'Mac Lead CRM — Dashboard Lead Export',
      scopeLabel:
        appliedSource !== 'all'
          ? `Source: ${resolveSourceName({ source_id: appliedSource }, sources)}`
          : 'Dashboard Filtered Leads',
      statusFilter: activeStatus === 'All' ? 'All Statuses' : activeStatus,
      query: {
        status: activeStatus === 'All' ? undefined : activeStatus,
        source_id: appliedSource,
        search: resolveSourceSearchQuery(appliedSource, appliedSearch, sources),
      },
    })
    if (count === 0) {
      toast.info('No leads match the current filters to export.')
      return
    }
    toast.success(
      `Exported ${count} leads to ${format === 'excel' ? 'Excel (.xlsx)' : 'CSV (.csv)'}.`,
    )
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Lead Management Dashboard"
        subtitle="Track, manage and convert your leads into customers"
        actions={
          <>
            <ExportLeadsMenu
              disabled={counts.All === 0}
              countHint={`${leadsData?.total ?? counts.All} matching`}
              onExportExcel={() => handleDashboardExport('excel')}
              onExportCsv={() => handleDashboardExport('csv')}
            />
            <Link
              to="/add-leads"
              className={cn(
                buttonVariants(),
                'bg-brand-gradient gap-2 text-white shadow-sm hover:opacity-95',
              )}
            >
              <Plus className="size-4" />
              Add New Lead
            </Link>
          </>
        }
      />

      {/* 6 Soft-Tinted KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {kpiCards.map((item) => {
          const Icon = item.icon
          return (
            <Card
              key={item.label}
              className={cn('min-w-0 gap-0 border py-0 shadow-xs', item.cardBg)}
            >
              <CardContent className="flex items-center gap-3 p-3.5">
                <div
                  className={cn(
                    'flex size-10 shrink-0 items-center justify-center rounded-xl',
                    item.iconBg,
                  )}
                >
                  <Icon className="size-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-muted-foreground">
                    {item.label}
                  </p>
                  <p className="text-xl font-bold text-foreground">
                    {item.value}
                  </p>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Filters Bar */}
      <Card className="min-w-0 gap-0 py-0 shadow-xs">
        <CardContent className="p-3.5">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleApplyFilters()
            }}
            className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end"
          >
            <div className="flex h-9 items-center gap-1.5 px-1 text-sm font-bold text-foreground">
              <Filter className="size-4 text-primary" />
              <span>Filters</span>
            </div>

            <div className="w-full space-y-1 sm:w-40">
              <p className="text-[11px] font-medium text-muted-foreground">
                Lead Status
              </p>
              <Select
                items={buildStatusItemsMap('All')}
                value={draftStatus}
                onValueChange={(val) => {
                  const next = val ?? 'All'
                  setDraftStatus(next)
                  setActiveStatus(next)
                }}
              >
                <SelectTrigger className="h-9! w-full bg-card">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Statuses</SelectItem>
                  {LEAD_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="w-full space-y-1 sm:w-40">
              <p className="text-[11px] font-medium text-muted-foreground">
                Lead Source
              </p>
              <Select
                items={buildSourceItemsMap(sources, 'All Sources')}
                value={draftSource}
                onValueChange={(val) => {
                  const next = val ?? 'all'
                  setDraftSource(next)
                  setAppliedSource(next)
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

            <div className="w-full space-y-1 sm:w-64">
              <p className="text-[11px] font-medium text-muted-foreground">
                Search
              </p>
              <Input
                type="search"
                value={draftSearch}
                onChange={(e) => setDraftSearch(e.target.value)}
                placeholder="Search name, phone, email, city or platform..."
                className="h-9 w-full bg-card"
              />
            </div>

            <div className="flex items-center gap-2 sm:ml-auto">
              <Button
                type="button"
                variant="outline"
                onClick={handleClearFilters}
                className="h-9 gap-1.5 border-brand-border text-primary hover:bg-brand-soft"
              >
                <RotateCcw className="size-3.5" />
                Clear
              </Button>
              <Button
                type="submit"
                className="bg-brand-gradient h-9 gap-1.5 text-white shadow-xs hover:opacity-95"
              >
                <Filter className="size-3.5" />
                Apply Filters
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* 3 Analytics Charts Row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <LeadsStatusDonutCard counts={counts} />
        <LeadPerformanceAreaCard leads={leads} graphRows={graphRows} />
        <LeadConversionFunnelCard counts={counts} />
      </div>

      {/* Recent Leads Table / Kanban Card */}
      <Card className="min-w-0 gap-0 overflow-hidden py-0 shadow-xs">
        <CardHeader className="flex flex-col gap-3 border-b border-border px-4 pt-2 pb-0! sm:flex-row sm:items-center sm:justify-between">
          <div className="flex w-full items-center gap-1 overflow-x-auto sm:w-auto">
            {[
              { key: 'All', label: `All Leads (${counts.All})` },
              ...LEAD_STATUSES.map((s) => ({
                key: s,
                label: `${s} (${counts[s]})`,
              })),
            ].map((tab) => {
              const active = activeStatus === tab.key
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setActiveStatus(tab.key)
                    setDraftStatus(tab.key)
                  }}
                  className={cn(
                    'border-b-2 px-3 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors',
                    active
                      ? 'border-primary text-primary'
                      : 'border-transparent text-muted-foreground hover:text-foreground',
                  )}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2 pb-2.5">
            {isFetching && !isLoading ? (
              <Loader2 className="size-4 animate-spin text-primary" />
            ) : null}
            <div className="inline-flex items-center rounded-lg border border-border bg-muted p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-all',
                  viewMode === 'table'
                    ? 'bg-brand-gradient text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Table2 className="size-3.5" />
                Table
              </button>
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-all',
                  viewMode === 'kanban'
                    ? 'bg-brand-gradient text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Kanban className="size-3.5" />
                Kanban
              </button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="size-6 animate-spin text-primary" />
            </div>
          ) : visibleLeads.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No leads found in this status.
            </div>
          ) : viewMode === 'kanban' ? (
            <LeadKanbanBoard
              leads={leads}
              sources={sources}
              activeStatus={activeStatus}
              onView={(id) => setDialogState({ id, mode: 'view' })}
              onEdit={(id) => setDialogState({ id, mode: 'edit' })}
              onDelete={(id, name) => setDeleteTarget({ id, name })}
            />
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="divide-y divide-border md:hidden">
                {visibleLeads.map((lead, idx) => (
                  <div key={String(lead.id)} className="space-y-2.5 p-4">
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
                            {idx + 1}. {lead.full_name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {lead.phone_number}
                          </p>
                        </div>
                      </div>
                      <LeadStatusSelect
                        leadId={lead.id}
                        status={lead.status}
                      />
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-center gap-2">
                        <PlatformBadge platform={lead.platform} />
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <Calendar className="size-3" />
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
                        onDelete={() =>
                          setDeleteTarget({
                            id: lead.id,
                            name: lead.full_name,
                          })
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden overflow-x-auto md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/70">
                      <TableHead>Sl. No</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Source</TableHead>
                      <TableHead>Platform</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created On</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visibleLeads.map((lead, idx) => (
                      <TableRow key={String(lead.id)}>
                        <TableCell className="font-medium text-muted-foreground">
                          {idx + 1}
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
                            <div>
                              <p className="text-sm font-medium">
                                {lead.full_name}
                              </p>
                              {lead.city ? (
                                <p className="text-xs text-muted-foreground">
                                  {lead.city}
                                </p>
                              ) : null}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-0.5 text-xs">
                            <div className="flex items-center gap-1.5">
                              <Phone className="size-3 text-muted-foreground" />
                              <span>{lead.phone_number}</span>
                            </div>
                            {lead.email ? (
                              <div className="flex items-center gap-1.5 text-muted-foreground">
                                <Mail className="size-3" />
                                <span className="max-w-[160px] truncate">
                                  {lead.email}
                                </span>
                              </div>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs font-medium">
                          {resolveSourceName(lead, sources)}
                        </TableCell>
                        <TableCell>
                          <PlatformBadge platform={lead.platform} />
                        </TableCell>
                        <TableCell>
                          <LeadStatusSelect
                            leadId={lead.id}
                            status={lead.status}
                          />
                        </TableCell>
                        <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="size-3.5 text-muted-foreground" />
                            {lead.lead_date || '—'}
                          </span>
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
                              setDeleteTarget({
                                id: lead.id,
                                name: lead.full_name,
                              })
                            }
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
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
