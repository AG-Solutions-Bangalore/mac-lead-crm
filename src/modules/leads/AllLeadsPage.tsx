import { Plus, Upload } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/shared/PageHeader'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { LEAD_STATUS_STYLES } from '@/lib/status-config'
import { cn } from '@/lib/utils'
import type { LeadStatus } from '@/types/lead'

const STATUS_PREVIEW: LeadStatus[] = [
  'Pending',
  'Ongoing',
  'Approved',
  'Completed',
  'Canceled',
]

export function AllLeadsPage() {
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

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Leads List (1,248)</CardTitle>
          <div className="flex flex-wrap gap-2">
            {STATUS_PREVIEW.map((status) => (
              <Badge
                key={status}
                variant="secondary"
                className={LEAD_STATUS_STYLES[status].badge}
              >
                {status}
              </Badge>
            ))}
          </div>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          All Leads table, filters, column chooser, and pagination module ready.
        </CardContent>
      </Card>
    </div>
  )
}
