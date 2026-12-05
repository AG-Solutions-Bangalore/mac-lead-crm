import { useState } from 'react'
import {
  BarChart3,
  Bell,
  ChevronDown,
  Home,
  KeyRound,
  LogOut,
  PlusSquare,
  Search,
  Settings,
  Users,
} from 'lucide-react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { ChangePasswordDialog, useAuth } from '@/modules/auth'

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/', icon: Home, end: true },
  { label: 'Leads', to: '/leads', icon: Users },
  { label: 'Add Leads', to: '/add-leads', icon: PlusSquare },
  { label: 'Reports', to: '/reports', icon: BarChart3 },
  { label: 'Settings', to: '/settings', icon: Settings },
]

export function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [changePwdOpen, setChangePwdOpen] = useState(false)

  const displayName = user?.name || user?.username || 'Admin'
  const initials = displayName
    .split(' ')
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Sidebar */}
      <aside className="bg-sidebar-gradient hidden w-60 shrink-0 flex-col justify-between text-sidebar-foreground lg:flex">
        <div>
          <div className="flex items-center gap-3 px-5 py-5">
            <div className="flex size-9 items-center justify-center rounded-lg bg-white text-primary shadow-sm">
              <span className="text-base font-extrabold tracking-tight">ML</span>
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold text-white">Mac Lead</p>
              <p className="text-[11px] font-medium tracking-wider text-sidebar-muted uppercase">
                CRM
              </p>
            </div>
          </div>

          <nav className="mt-2 space-y-1 px-3" aria-label="Main navigation">
            {NAV_ITEMS.map(({ label, to, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all',
                    isActive
                      ? 'bg-brand-gradient text-white shadow-md'
                      : 'text-sidebar-muted hover:bg-sidebar-accent hover:text-white',
                  )
                }
              >
                <Icon className="size-4 shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="border-t border-sidebar-border px-5 py-4 text-xs text-sidebar-muted">
          Mac Lead CRM v1.0
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-card px-4 sm:px-6">
          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search leads, customers, phone or email..."
              className="h-9 bg-muted pr-16 pl-9 text-sm"
            />
            <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded border border-border bg-card px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground sm:inline-block">
              Ctrl + K
            </kbd>
          </div>

          <div className="ml-4 flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="relative text-muted-foreground hover:text-foreground"
              aria-label="Notifications"
            >
              <Bell className="size-5" />
              <span className="absolute top-2 right-2 size-2 rounded-full bg-status-canceled" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    className="flex items-center gap-2.5 px-2 hover:bg-muted"
                  />
                }
              >
                <Avatar className="size-8">
                  <AvatarFallback className="bg-brand-gradient text-xs font-semibold text-white">
                    {initials || 'ML'}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden text-left leading-tight sm:block">
                  <p className="text-sm font-semibold text-foreground">
                    {displayName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {user?.email || 'CRM User'}
                  </p>
                </div>
                <ChevronDown className="size-4 text-muted-foreground" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setChangePwdOpen(true)}>
                  <KeyRound className="mr-2 size-4" />
                  Change Password
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/settings')}>
                  <Settings className="mr-2 size-4" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-destructive"
                >
                  <LogOut className="mr-2 size-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>

      <ChangePasswordDialog
        open={changePwdOpen}
        onOpenChange={setChangePwdOpen}
      />
    </div>
  )
}
