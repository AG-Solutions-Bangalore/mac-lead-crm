import { useMemo, useState } from 'react'
import { Eye, Loader2, Pencil, Plus, Upload } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/shared/PageHeader'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { getPlatformBadgeClass, getStatusStyle } from '@/lib/status-config'
import { cn } from '@/lib/utils'
import { LeadDetailDialog } from '@/modules/leads/components/LeadDetailDialog'
import { LeadStatusSelect } from '@/modules/leads/components/LeadStatusSelect'
import { useLeadsQuery } from '@/modules/leads/hooks/useLeads'
import { LEAD_STATUSES } from '@/types/lead'

export function DashboardPage() {
  const { data: leads = [], isLoading } = useLeadsQuery()
  const [activeStatus, setActiveStatus] = useState('All')
  const [dialogState, setDialogState] = useState<{
    id: string | number | null
    mode: 'view' | 'edit'
  }>({ id: null, mode: 'view' })

  const counts = useMemo(() => {
    const map = {
      All: leads.length,
      Pending: 0,
      Ongoing: 0,
      Approved: 0,
      Cancel: 0,
    }
    for (const lead of leads) {
      if (lead.status === 'Pending') map.Pending += 1
      else if (lead.status === 'Ongoing') map.Ongoing += 1
      else if (lead.status === 'Approved') map.Approved += 1
      else if (lead.status === 'Cancel' || lead.status === 'Canceled') {
        map.Cancel += 1
      }
    }
    return map
  }, [leads])

  const platformBreakdown = useMemo(() => {
    const groups = new Map<string, number>()
    for (const lead of leads) {
      const key = lead.platform || 'Other'
      groups.set(key, (groups.get(key) ?? 0) + 1)
    }
    return Array.from(groups.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
  }, [leads])

  const visibleLeads = useMemo(() => {
    const filtered =
      activeStatus === 'All'
        ? leads
        : leads.filter((l) => l.status === activeStatus)
    return filtered.slice(0, 8)
  }, [leads, activeStatus])

  const totalForPct = Math.max(1, counts.All)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lead Management Dashboard"
        subtitle="Track, manage and convert your leads into customers"
        actions={
          <>
            <Link
              to="/add-leads?tab=bulk"
              className={cn(
                buttonVariants({ variant: 'outline' }),
                'gap-2 bg-card',
              )}
            >
              <Upload className="size-4" />
              Bulk Import
            </Link>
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

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {[
          {
            label: 'All Leads',
            value: counts.All,
            cardClass: 'bg-status-all-card',
            textClass: 'text-status-all',
          },
          {
            label: 'Pending',
            value: counts.Pending,
            cardClass: getStatusStyle('Pending').card,
            textClass: getStatusStyle('Pending').text,
          },
          {
            label: 'Ongoing',
            value: counts.Ongoing,
            cardClass: getStatusStyle('Ongoing').card,
            textClass: getStatusStyle('Ongoing').text,
          },
          {
            label: 'Approved',
            value: counts.Approved,
            cardClass: getStatusStyle('Approved').card,
            textClass: getStatusStyle('Approved').text,
          },
          {
            label: 'Cancel',
            value: counts.Cancel,
            cardClass: getStatusStyle('Cancel').card,
            textClass: getStatusStyle('Cancel').text,
          },
        ].map((item) => (
          <Card key={item.label} className={item.cardClass}>
            <CardContent className="p-4">
              <span className={cn('text-xs font-semibold', item.textClass)}>
                {item.label}
              </span>
              <p className="mt-2 text-2xl font-bold text-foreground">
                {item.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Analytics Summary */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Leads by Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {LEAD_STATUSES.map((status) => {
              const count = counts[status]
              const pct = Math.round((count / totalForPct) * 100)
              const style = getStatusStyle(status)
              return (
                <div key={status} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">{status}</span>
                    <span className="text-muted-foreground">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <Progress
                    value={pct}
                    className={cn('h-2', `[&>div]:${style.dot}`)}
                  />
                </div>
              )
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top Platforms</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {platformBreakdown.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No platform data available yet.
              </p>
            ) : (
              platformBreakdown.map(([platform, count]) => (
                <div
                  key={platform}
                  className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
                >
                  <Badge
                    variant="secondary"
                    className={getPlatformBadgeClass(platform)}
                  >
                    {platform}
                  </Badge>
                  <span className="text-sm font-semibold text-foreground">
                    {count} leads
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Leads Table with Status Tabs */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Tabs value={activeStatus} onValueChange={setActiveStatus}>
            <TabsList>
              <TabsTrigger value="All">All ({counts.All})</TabsTrigger>
              {LEAD_STATUSES.map((s) => (
                <TabsTrigger key={s} value={s}>
                  {s} ({counts[s]})
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <Link
            to="/leads"
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
          >
            View All Leads
          </Link>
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
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/70">
                    <TableHead>ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Platform</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Lead Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleLeads.map((lead) => (
                    <TableRow key={String(lead.id)}>
                      <TableCell className="font-medium text-muted-foreground">
                        #{lead.id}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <Avatar className="size-8">
                            <AvatarFallback className="bg-brand-soft text-xs font-semibold text-primary">
                              {(lead.full_name || 'L').charAt(0).toUpperCase()}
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
                      <TableCell className="text-xs">
                        {lead.phone_number}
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
                      <TableCell>
                        <LeadStatusSelect
                          leadId={lead.id}
                          status={lead.status}
                        />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {lead.lead_date || '—'}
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
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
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
