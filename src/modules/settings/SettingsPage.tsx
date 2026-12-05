import { useState } from 'react'
import { KeyRound } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { ChangePasswordDialog } from '@/modules/auth'

export function SettingsPage() {
  const [changePwdOpen, setChangePwdOpen] = useState(false)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        subtitle="Manage your Mac Lead CRM account security and preferences."
      />

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle className="text-base">Account Security</CardTitle>
          <CardDescription>
            Update your login password anytime using your current password.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            type="button"
            onClick={() => setChangePwdOpen(true)}
            className="bg-brand-gradient gap-2 text-white hover:opacity-95"
          >
            <KeyRound className="size-4" />
            Change Password
          </Button>
        </CardContent>
      </Card>

      <ChangePasswordDialog
        open={changePwdOpen}
        onOpenChange={setChangePwdOpen}
      />
    </div>
  )
}
