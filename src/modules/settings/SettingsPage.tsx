import { useState } from 'react'
import { KeyRound, Moon, Sun } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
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
        <div className="card border border-base-300 bg-base-200 shadow-sm">
          <div className="card-body">
            <h2 className="card-title text-base">Appearance</h2>
            <p className="text-sm opacity-70">
              Switch between Light and Dark mode for your workspace.
            </p>
            <div className="card-actions mt-3 gap-2">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`btn btn-sm ${
                  theme === 'light' ? 'btn-primary' : 'btn-outline'
                }`}
              >
                <Sun className="size-4" />
                Light
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`btn btn-sm ${
                  theme === 'dark' ? 'btn-primary' : 'btn-outline'
                }`}
              >
                <Moon className="size-4" />
                Dark
              </button>
            </div>
          </div>
        </div>

        <div className="card border border-base-300 bg-base-200 shadow-sm">
          <div className="card-body">
            <h2 className="card-title text-base">Account Security</h2>
            <p className="text-sm opacity-70">
              Update your login password anytime using your current password.
            </p>
            <div className="card-actions mt-3">
              <button
                type="button"
                onClick={() => setChangePwdOpen(true)}
                className="btn btn-primary btn-sm"
              >
                <KeyRound className="size-4" />
                Change Password
              </button>
            </div>
          </div>
        </div>
      </div>

      <ChangePasswordDialog
        open={changePwdOpen}
        onOpenChange={setChangePwdOpen}
      />
    </div>
  )
}
