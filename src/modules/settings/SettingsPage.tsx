import { PageHeader } from '@/components/shared/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function SettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        subtitle="Manage lead sources, statuses, team roles and CRM preferences."
      />
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Workspace Preferences</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Settings module ready.
        </CardContent>
      </Card>
    </div>
  )
}
