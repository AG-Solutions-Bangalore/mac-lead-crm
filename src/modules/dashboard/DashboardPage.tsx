import { Download, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const KPI_CARDS = [
  {
    label: 'All Leads',
    value: '1,248',
    trend: '+12%',
    positive: true,
    cardClass: 'bg-status-all-card',
    iconClass: 'bg-status-all-bg text-status-all',
  },
  {
    label: 'Pending',
    value: '236',
    trend: '+8%',
    positive: true,
    cardClass: 'bg-status-pending-card',
    iconClass: 'bg-status-pending-bg text-status-pending',
  },
  {
    label: 'Ongoing',
    value: '312',
    trend: '+15%',
    positive: true,
    cardClass: 'bg-status-ongoing-card',
    iconClass: 'bg-status-ongoing-bg text-status-ongoing',
  },
  {
    label: 'Approved',
    value: '178',
    trend: '+10%',
    positive: true,
    cardClass: 'bg-status-approved-card',
    iconClass: 'bg-status-approved-bg text-status-approved',
  },
  {
    label: 'Completed',
    value: '298',
    trend: '+18%',
    positive: true,
    cardClass: 'bg-status-completed-card',
    iconClass: 'bg-status-completed-bg text-status-completed',
  },
  {
    label: 'Canceled',
    value: '96',
    trend: '-6%',
    positive: false,
    cardClass: 'bg-status-canceled-card',
    iconClass: 'bg-status-canceled-bg text-status-canceled',
  },
]

export function DashboardPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Lead Management Dashboard"
        subtitle="Track, manage and convert your leads into customers"
        actions={
          <>
            <Button variant="outline" className="gap-2 bg-card">
              <Download className="size-4" />
              Export
            </Button>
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
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
        {KPI_CARDS.map((item) => (
          <Card key={item.label} className={item.cardClass}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  {item.label}
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                    item.positive
                      ? 'bg-trend-up-bg text-trend-up'
                      : 'bg-trend-down-bg text-trend-down'
                  }`}
                >
                  {item.trend}
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-foreground">
                {item.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Analytics Row Placeholder */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Leads by Status</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Donut chart module ready for data integration.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Lead Performance</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Area trend chart module ready for data integration.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Lead Conversion Funnel</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Conversion funnel module ready for data integration.
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
