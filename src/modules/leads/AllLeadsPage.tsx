import { useMemo, useState } from 'react'
import {
  Eye,
  Filter,
  Loader2,
  Mail,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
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
import { getPlatformBadgeClass, getStatusStyle } from '@/lib/status-config'
import { cn } from '@/lib/utils'
import { LEAD_STATUSES } from '@/types/lead'
import { LeadDetailDialog } from './components/LeadDetailDialog'
import { LeadStatusSelect } from './components/LeadStatusSelect'
import {
  useActiveSourcesQuery,
  useDeleteLeadMutation,
  useLeadsQuery,
} from './hooks/useLeads'

const PAGE_SIZE = 10

export function AllLeadsPage() {
  const { data: leads = [], isLoading } = useLeadsQuery()
  const { data: sources = [] } = useActiveSourcesQuery()
  const deleteMutation = useDeleteLeadMutation()

  const [search, setSearch] = useState('')
  const [sourceFilter, setSourceFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [dialogState, setDialogState] = useState<{
    id: string | number | null
    mode: 'view' | 'edit'
  }>({ id: null, mode: 'view' })

  const sourceMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const s of sources) {
      map.set(
        String(s.id),
        s.source_name ?? s.name ?? s.title ?? `Source ${s.id}`,
      )
    }
    return map
  }, [sources])

  const counts = useMemo(() => {
    const summary = {
      All: leads.length,
      Pending: 0,
      Ongoing: 0,
      Approved: 0,
      Cancel: 0,
    }
    for (const lead of leads) {
      if (lead.status === 'Pending') summary.Pending += 1
      else if (lead.status === 'Ongoing') summary.Ongoing += 1
      else if (lead.status === 'Approved') summary.Approved += 1
      else if (lead.status === 'Cancel' || lead.status === 'Canceled') {
        summary.Cancel += 1
      }
    }
    return summary
  }, [leads])

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase()
    return leads.filter((lead) => {
      if (sourceFilter !== 'all' && String(lead.source_id) !== sourceFilter) {
        return false
      }
      if (statusFilter !== 'all' && lead.status !== statusFilter) {
        return false
      }
      if (!q) return true
      return (
        lead.full_name?.toLowerCase().includes(q) ||
        lead.phone_number?.toLowerCase().includes(q) ||
        lead.email?.toLowerCase().includes(q) ||
        lead.city?.toLowerCase().includes(q) ||
        String(lead.id).toLowerCase().includes(q)
      )
    })
  }, [leads, search, sourceFilter, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginatedLeads = filteredLeads.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  const handleDelete = async (id: string | number, name: string) => {
    if (!window.confirm(`Delete lead "${name}"?`)) return
    try {
      await deleteMutation.mutateAsync(id)
      toast.success('Lead deleted.')
    } catch {
      toast.error('Failed to delete lead.')
    }
  }

  const handleResetFilters = () => {
    setSearch('')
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

      {/* Status Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {(
          [
            { label: 'All Leads', count: counts.All, status: 'all', card: 'bg-status-all-card', text: 'text-status-all' },
            { label: 'Pending', count: counts.Pending, status: 'Pending', ...getStatusStyle('Pending') },
            { label: 'Ongoing', count: counts.Ongoing, status: 'Ongoing', ...getStatusStyle('Ongoing') },
            { label: 'Approved', count: counts.Approved, status: 'Approved', ...getStatusStyle('Approved') },
            { label: 'Cancel', count: counts.Cancel, status: 'Cancel', ...getStatusStyle('Cancel') },
          ] as const
        ).map((item) => (
          <Card
            key={item.label}
            className={cn(
              'cursor-pointer transition-all hover:shadow-sm',
              item.card,
              statusFilter === item.status && 'ring-2 ring-primary/40',
            )}
            onClick={() => {
              setStatusFilter(item.status)
              setPage(1)
            }}
          >
            <CardContent className="p-4">
              <p className={cn('text-xs font-semibold', item.text)}>
                {item.label}
              </p>
              <p className="mt-1 text-2xl font-bold text-foreground">
                {item.count}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters Bar */}
      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 p-4">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <Filter className="size-4 text-primary" />
            <span>Filters</span>
          </div>

          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search name, phone, email or city..."
            className="h-9 w-full sm:w-64"
          />

          <Select
            value={sourceFilter}
            onValueChange={(val) => {
              setSourceFilter(val ?? 'all')
              setPage(1)
            }}
          >
            <SelectTrigger className="h-9 w-44">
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

          <Select
            value={statusFilter}
            onValueChange={(val) => {
              setStatusFilter(val ?? 'all')
              setPage(1)
            }}
          >
            <SelectTrigger className="h-9 w-40">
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

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleResetFilters}
            className="ml-auto gap-1.5"
          >
            <RotateCcw className="size-3.5" />
            Clear
          </Button>
        </CardContent>
      </Card>

      {/* Leads Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Leads List ({filteredLeads.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-14">
              <Loader2 className="size-6 animate-spin text-primary" />
            </div>
          ) : paginatedLeads.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No leads found matching your filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/70">
                    <TableHead>#</TableHead>
                    <TableHead>Full Name</TableHead>
                    <TableHead>Phone & Email</TableHead>
                    <TableHead>City</TableHead>
                    <TableHead>Platform</TableHead>
                    <TableHead>Start Project</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Lead Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedLeads.map((lead) => {
                    const initial = (lead.full_name || 'L')
                      .trim()
                      .charAt(0)
                      .toUpperCase()
                    return (
                      <TableRow key={String(lead.id)}>
                        <TableCell className="font-medium text-muted-foreground">
                          #{lead.id}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <Avatar className="size-8">
                              <AvatarFallback className="bg-brand-soft text-xs font-semibold text-primary">
                                {initial}
                              </AvatarFallback>
                            </Avatar>
                            <span className="font-medium text-foreground">
                              {lead.full_name}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-0.5 text-xs">
                            <div className="flex items-center gap-1.5 text-foreground">
                              <Phone className="size-3 text-muted-foreground" />
                              <span>{lead.phone_number || '—'}</span>
                            </div>
                            {lead.email ? (
                              <div className="flex items-center gap-1.5 text-muted-foreground">
                                <Mail className="size-3" />
                                <span className="max-w-[180px] truncate">
                                  {lead.email}
                                </span>
                              </div>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell>
                          {lead.city ? (
                            <Badge
                              variant="secondary"
                              className="bg-source-website-bg text-source-website"
                            >
                              {lead.city}
                            </Badge>
                          ) : (
                            '—'
                          )}
                        </TableCell>
                        <TableCell>
                          {lead.platform ? (
                            <Badge
                              variant="secondary"
                              className={getPlatformBadgeClass(lead.platform)}
                            >
                              {lead.platform}
                            </Badge>
                          ) : (
                            '—'
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {lead.start_your_project || '—'}
                        </TableCell>
                        <TableCell className="text-xs font-medium">
                          {lead.source_name ||
                            sourceMap.get(String(lead.source_id)) ||
                            lead.source_id}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {lead.lead_date || '—'}
                        </TableCell>
                        <TableCell>
                          <LeadStatusSelect
                            leadId={lead.id}
                            status={lead.status}
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8"
                              onClick={() =>
                                setDialogState({ id: lead.id, mode: 'view' })
                              }
                              aria-label="View lead"
                            >
                              <Eye className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8"
                              onClick={() =>
                                setDialogState({ id: lead.id, mode: 'edit' })
                              }
                              aria-label="Edit lead"
                            >
                              <Pencil className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 text-destructive hover:text-destructive"
                              onClick={() =>
                                handleDelete(lead.id, lead.full_name)
                              }
                              disabled={deleteMutation.isPending}
                              aria-label="Delete lead"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Pagination */}
          {filteredLeads.length > 0 ? (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-muted-foreground sm:flex-row">
              <span>
                Showing {(safePage - 1) * PAGE_SIZE + 1} –{' '}
                {Math.min(safePage * PAGE_SIZE, filteredLeads.length)} of{' '}
                {filteredLeads.length} leads
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <span className="px-2 font-medium text-foreground">
                  Page {safePage} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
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
    </div>
  )
}
