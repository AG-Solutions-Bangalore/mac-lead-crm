import { useState } from 'react'
import { KeyRound, Moon, Sun } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useTheme } from '@/lib/theme'
import { ChangePasswordDialog } from '@/modules/auth'

export function SettingsPage() {
  const [changePwdOpen, setChangePwdOpen] = useState(false)
  const { theme, setTheme } = useTheme()

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        subtitle="Manage your Mac Lead CRM appearance and account security."
      />

      <div className="grid max-w-3xl gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Appearance</CardTitle>
            <CardDescription>
              Switch between Light and Dark mode for your workspace.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant={theme === 'light' ? 'default' : 'outline'}
              onClick={() => setTheme('light')}
              className={
                theme === 'light'
                  ? 'bg-brand-gradient gap-2 text-white'
                  : 'gap-2'
              }
            >
              <Sun className="size-4" />
              Light
            </Button>
            <Button
              type="button"
              size="sm"
              variant={theme === 'dark' ? 'default' : 'outline'}
              onClick={() => setTheme('dark')}
              className={
                theme === 'dark'
                  ? 'bg-brand-gradient gap-2 text-white'
                  : 'gap-2'
              }
            >
              <Moon className="size-4" />
              Dark
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Account Security</CardTitle>
            <CardDescription>
              Update your login password anytime using your current password.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              type="button"
              size="sm"
              onClick={() => setChangePwdOpen(true)}
              className="bg-brand-gradient gap-2 text-white hover:opacity-95"
            >
              <KeyRound className="size-4" />
              Change Password
            </Button>
          </CardContent>
        </Card>
      </div>

      <ChangePasswordDialog
        open={changePwdOpen}
        onOpenChange={setChangePwdOpen}
      />
    </div>
  )
}
