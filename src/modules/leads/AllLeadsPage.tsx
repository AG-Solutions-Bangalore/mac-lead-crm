import { useEffect, useMemo, useState } from 'react'
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Filter,
  Flag,
  Hourglass,
  List,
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
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
import { ExportLeadsMenu } from './components/ExportLeadsMenu'
import { LeadActionsMenu } from './components/LeadActionsMenu'
import { PlatformBadge, StatusBadge } from './components/LeadBadges'
import { LeadDetailDialog } from './components/LeadDetailDialog'
import {
  useActiveSourcesQuery,
  useDashboardQuery,
  useDeleteLeadMutation,
  useLeadsQuery,
} from './hooks/useLeads'
import { exportServerLeads } from './lib/lead-export'
import {
  buildSourceItemsMap,
  buildStatusItemsMap,
  resolveSourceName,
  resolveSourceSearchQuery,
} from './lib/lead-summary'

const EMPTY_LEADS: LeadRecord[] = []

type OptionalColumn =
  | 'email'
  | 'city'
  | 'platform'
  | 'timeline'
  | 'source'
  | 'leadDate'

const COLUMN_OPTIONS: Array<{ key: OptionalColumn; label: string }> = [
  { key: 'email', label: 'Email' },
  { key: 'city', label: 'City' },
  { key: 'platform', label: 'Platform' },
  { key: 'timeline', label: 'Start Your Project' },
  { key: 'source', label: 'Source' },
  { key: 'leadDate', label: 'Lead Date' },
]

export function AllLeadsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialQuery = searchParams.get('q') ?? ''
  const [page, setPage] = useState(1)

  // Draft & applied server-side filter states
  const [draftSearch, setDraftSearch] = useState(initialQuery)
  const [draftSource, setDraftSource] = useState('all')
  const [draftStatus, setDraftStatus] = useState('all')
  const [draftYear, setDraftYear] = useState('all')

  const [appliedSearch, setAppliedSearch] = useState(initialQuery)
  const [appliedSource, setAppliedSource] = useState('all')
  const [appliedStatus, setAppliedStatus] = useState('all')
  const [appliedYear, setAppliedYear] = useState('all')

  const [selectedIds, setSelectedIds] = useState<Array<string | number>>([])
  const [visibleCols, setVisibleCols] = useState<Record<OptionalColumn, boolean>>({
    email: true,
    city: true,
    platform: true,
    timeline: true,
    source: true,
    leadDate: true,
  })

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
    setDraftSearch(q)
    setAppliedSearch(q)
    setSelectedIds([])
    setPage(1)
  }, [searchParams])

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = draftSearch.trim()
      if (next !== appliedSearch) {
        setAppliedSearch(next)
        setSelectedIds([])
        setPage(1)
      }
    }, 350)
    return () => clearTimeout(timer)
  }, [draftSearch, appliedSearch])

  const { data: sources = [] } = useActiveSourcesQuery()
  const { data: dashboard } = useDashboardQuery()
  const yearOptions = useMemo(() => {
    const raw = (dashboard?.graph1 ?? [])
      .map((item) => String(item.year ?? '').trim())
      .filter(Boolean)
    return Array.from(new Set(raw))
  }, [dashboard?.graph1])

  const yearItems = useMemo(
    () => ({
      all: 'All Years',
      ...Object.fromEntries(yearOptions.map((y) => [y, y])),
    }),
    [yearOptions],
  )

  const yearSearchTerm =
    appliedYear !== 'all' ? appliedYear.slice(0, 4) : ''
  const effectiveSearch =
    appliedSearch.trim() ||
    yearSearchTerm ||
    resolveSourceSearchQuery(appliedSource, appliedSearch, sources)

  const {
    data: leadsData,
    isLoading,
    isFetching,
  } = useLeadsQuery({
    page,
    search: effectiveSearch,
    source_id: appliedSource,
    status: appliedStatus,
  })
  const leads = leadsData?.items ?? EMPTY_LEADS
  const totalLeads = leadsData?.total ?? leads.length
  const lastPage = leadsData?.lastPage ?? 1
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

  const allOnPageSelected =
    leads.length > 0 && leads.every((l) => selectedIds.includes(l.id))

  const toggleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(leads.map((l) => l.id))
    } else {
      setSelectedIds([])
    }
  }

  const toggleRow = (id: string | number, checked: boolean) => {
    setSelectedIds((prev) =>
      checked ? [...prev, id] : prev.filter((item) => item !== id),
    )
  }

  const handleListExport = async (format: 'excel' | 'csv') => {
    const selectedRows =
      selectedIds.length > 0
        ? leads.filter((l) => selectedIds.includes(l.id))
        : undefined
    const count = await exportServerLeads({
      format,
      sources,
      selectedRows,
      filename: `leads-export-${new Date().toISOString().slice(0, 10)}.${format === 'excel' ? 'xlsx' : 'csv'}`,
      title: 'Mac Lead CRM — Leads Directory',
      scopeLabel:
        selectedIds.length > 0
          ? `${selectedIds.length} Selected Leads`
          : 'Filtered Leads Directory',
      statusFilter: appliedStatus === 'all' ? 'All Statuses' : appliedStatus,
      query: {
        search: resolveSourceSearchQuery(appliedSource, appliedSearch, sources),
        source_id: appliedSource,
        status: appliedStatus,
      },
    })
    if (count > 0) {
      toast.success(
        `Exported ${count} leads to ${format === 'excel' ? 'Excel (.xlsx)' : 'CSV (.csv)'}.`,
      )
    }
  }

  const handleApplyFilters = () => {
    const nextSearch = draftSearch.trim()
    setAppliedSearch(nextSearch)
    setAppliedSource(draftSource)
    setAppliedStatus(draftStatus)
    setAppliedYear(draftYear)
    setSelectedIds([])
    setPage(1)
    if (nextSearch) {
      setSearchParams({ q: nextSearch }, { replace: true })
    } else if (searchParams.toString()) {
      setSearchParams({}, { replace: true })
    }
  }

  const handleResetFilters = () => {
    setDraftSearch('')
    setDraftSource('all')
    setDraftStatus('all')
    setDraftYear('all')
    setAppliedSearch('')
    setAppliedSource('all')
    setAppliedStatus('all')
    setAppliedYear('all')
    setSelectedIds([])
    setPage(1)
    if (searchParams.toString()) {
      setSearchParams({}, { replace: true })
    }
  }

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
    <div className="space-y-4">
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
          const active = appliedStatus === item.status
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setDraftStatus(item.status)
                setAppliedStatus(item.status)
                setSelectedIds([])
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
                  'flex size-10 shrink-0 items-center justify-center rounded-xl',
                  item.iconBg,
                )}
              >
                <Icon className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xl font-bold leading-tight text-foreground">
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

            <div className="w-full space-y-1 sm:w-44">
              <p className="text-[11px] font-medium text-muted-foreground">
                Source
              </p>
              <Select
                items={buildSourceItemsMap(sources, 'All Sources')}
                value={draftSource}
                onValueChange={(val) => {
                  const next = val ?? 'all'
                  setDraftSource(next)
                  setAppliedSource(next)
                  setSelectedIds([])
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
                items={buildStatusItemsMap('all')}
                value={draftStatus}
                onValueChange={(val) => {
                  const next = val ?? 'all'
                  setDraftStatus(next)
                  setAppliedStatus(next)
                  setSelectedIds([])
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

            <div className="w-full space-y-1 sm:w-32">
              <p className="text-[11px] font-medium text-muted-foreground">
                Year
              </p>
              <Select
                items={yearItems}
                value={draftYear}
                onValueChange={(val) => {
                  const next = val ?? 'all'
                  setDraftYear(next)
                  setAppliedYear(next)
                  setSelectedIds([])
                  setPage(1)
                }}
              >
                <SelectTrigger className="h-9! w-full bg-card">
                  <SelectValue placeholder="All Years" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Years</SelectItem>
                  {yearOptions.map((year) => (
                    <SelectItem key={year} value={year}>
                      {year}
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
                onChange={(e) => {
                  setDraftSearch(e.target.value)
                  setPage(1)
                }}
                placeholder="Search name, phone, email, city or platform..."
                className="h-9 w-full bg-card"
              />
            </div>

            <div className="flex items-center gap-2 sm:ml-auto">
              <Button
                type="button"
                variant="outline"
                onClick={handleResetFilters}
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

      {/* Leads List Card */}
      <Card className="min-w-0 gap-0 overflow-hidden py-0 shadow-xs">
        <CardHeader className="flex flex-col gap-3 border-b border-border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <List className="size-4 text-primary" />
            <CardTitle className="text-base font-bold">
              Leads List ({totalLeads})
            </CardTitle>
            {selectedIds.length > 0 ? (
              <Badge variant="secondary" className="bg-brand-soft text-primary">
                {selectedIds.length} selected
              </Badge>
            ) : null}
            {isFetching && !isLoading ? (
              <Loader2 className="size-4 animate-spin text-primary" />
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <ExportLeadsMenu
              size="sm"
              disabled={totalLeads === 0 && leads.length === 0}
              countHint={
                selectedIds.length > 0
                  ? `${selectedIds.length} selected`
                  : `${totalLeads} matching`
              }
              onExportExcel={() => handleListExport('excel')}
              onExportCsv={() => handleListExport('csv')}
              className="h-8"
            />

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1.5 bg-card"
                  />
                }
              >
                <Columns3 className="size-3.5" />
                Columns
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Toggle Columns</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {COLUMN_OPTIONS.map((col) => (
                    <DropdownMenuCheckboxItem
                      key={col.key}
                      checked={visibleCols[col.key]}
                      onCheckedChange={(checked) =>
                        setVisibleCols((prev) => ({
                          ...prev,
                          [col.key]: Boolean(checked),
                        }))
                      }
                    >
                      {col.label}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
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
              {/* Mobile & Tablet Card View */}
              <div className="divide-y divide-border lg:hidden">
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
                        <StatusBadge status={lead.status} />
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
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <Calendar className="size-3" />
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
              <div className="hidden overflow-x-auto lg:block">
                <Table className="text-xs [&_td]:px-2 [&_td]:py-2.5 [&_th]:px-2 [&_th]:py-2.5 [&_th]:text-[11px] [&_th]:font-semibold">
                  <TableHeader>
                    <TableRow className="bg-muted/70">
                      <TableHead className="w-8 pl-3!">
                        <Checkbox
                          checked={allOnPageSelected}
                          onCheckedChange={(checked) =>
                            toggleSelectAll(Boolean(checked))
                          }
                          aria-label="Select all leads on page"
                        />
                      </TableHead>
                      <TableHead className="w-12 whitespace-nowrap">
                        Sl. No
                      </TableHead>
                      <TableHead>Full Name</TableHead>
                      <TableHead>Phone</TableHead>
                      {visibleCols.email ? <TableHead>Email</TableHead> : null}
                      {visibleCols.city ? <TableHead>City</TableHead> : null}
                      {visibleCols.platform ? (
                        <TableHead>Platform</TableHead>
                      ) : null}
                      {visibleCols.timeline ? (
                        <TableHead className="whitespace-nowrap">
                          Timeline
                        </TableHead>
                      ) : null}
                      {visibleCols.source ? (
                        <TableHead>Source</TableHead>
                      ) : null}
                      {visibleCols.leadDate ? (
                        <TableHead className="whitespace-nowrap">
                          Lead Date
                        </TableHead>
                      ) : null}
                      <TableHead>Status</TableHead>
                      <TableHead className="pr-3! text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {leads.map((lead, idx) => {
                      const slNo = (leadsData?.from ?? 1) + idx
                      const checked = selectedIds.includes(lead.id)
                      return (
                        <TableRow key={String(lead.id)}>
                          <TableCell className="pl-3!">
                            <Checkbox
                              checked={checked}
                              onCheckedChange={(val) =>
                                toggleRow(lead.id, Boolean(val))
                              }
                              aria-label={`Select ${lead.full_name}`}
                            />
                          </TableCell>
                          <TableCell className="font-medium text-muted-foreground">
                            {slNo}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Avatar className="size-7 shrink-0">
                                <AvatarFallback
                                  className={cn(
                                    'text-[11px] font-semibold',
                                    getAvatarToneClass(lead.full_name),
                                  )}
                                >
                                  {(lead.full_name || 'L')
                                    .charAt(0)
                                    .toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <span className="max-w-[125px] truncate font-medium">
                                {lead.full_name}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            <span className="inline-flex items-center gap-1">
                              <Phone className="size-3 shrink-0 text-muted-foreground" />
                              {lead.phone_number || '—'}
                            </span>
                          </TableCell>
                          {visibleCols.email ? (
                            <TableCell className="max-w-[140px] text-muted-foreground">
                              {lead.email ? (
                                <span className="flex items-center gap-1">
                                  <Mail className="size-3 shrink-0" />
                                  <span className="truncate">{lead.email}</span>
                                </span>
                              ) : (
                                '—'
                              )}
                            </TableCell>
                          ) : null}
                          {visibleCols.city ? (
                            <TableCell>
                              {lead.city ? (
                                <Badge
                                  variant="secondary"
                                  className="bg-source-website-bg text-source-website max-w-[95px] truncate px-2 py-0.5 text-[11px]"
                                >
                                  {lead.city}
                                </Badge>
                              ) : (
                                '—'
                              )}
                            </TableCell>
                          ) : null}
                          {visibleCols.platform ? (
                            <TableCell>
                              <PlatformBadge platform={lead.platform} />
                            </TableCell>
                          ) : null}
                          {visibleCols.timeline ? (
                            <TableCell className="max-w-[105px] truncate whitespace-nowrap text-muted-foreground">
                              {formatProjectTimeline(lead.start_your_project)}
                            </TableCell>
                          ) : null}
                          {visibleCols.source ? (
                            <TableCell className="font-medium whitespace-nowrap">
                              {resolveSourceName(lead, sources)}
                            </TableCell>
                          ) : null}
                          {visibleCols.leadDate ? (
                            <TableCell className="whitespace-nowrap text-muted-foreground">
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="size-3 shrink-0 text-muted-foreground" />
                                {lead.lead_date || '—'}
                              </span>
                            </TableCell>
                          ) : null}
                          <TableCell>
                            <StatusBadge status={lead.status} />
                          </TableCell>
                          <TableCell className="pr-3! text-right">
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
                  onClick={() => {
                    setSelectedIds([])
                    setPage((p) => Math.max(1, p - 1))
                  }}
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
                          onClick={() => {
                            setSelectedIds([])
                            setPage(p)
                          }}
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
                  onClick={() => {
                    setSelectedIds([])
                    setPage((p) => Math.min(lastPage, p + 1))
                  }}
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
