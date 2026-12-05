import { PageHeader } from '@/components/shared/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function ReportsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        subtitle="Analyze lead conversion, source ROI and team performance."
      />
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Lead Analytics & Exports</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Reports module ready.
        </CardContent>
      </Card>
    </div>
  )
}
