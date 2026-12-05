import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  BarChart3,
  Bell,
  ChevronDown,
  Home,
  KeyRound,
  LogOut,
  Menu,
  PlusSquare,
  Search,
  Settings,
  Users,
} from 'lucide-react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { ThemeToggle } from '@/lib/theme'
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
  const [globalSearch, setGlobalSearch] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)
  const drawerToggleRef = useRef<HTMLInputElement>(null)

  const displayName = user?.name || user?.username || 'Admin'
  const initials = displayName
    .split(' ')
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase()

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault()
    const q = globalSearch.trim()
    navigate(q ? `/leads?q=${encodeURIComponent(q)}` : '/leads')
  }

  const closeDropdown = () => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
  }

  const closeMobileDrawer = () => {
    if (drawerToggleRef.current) {
      drawerToggleRef.current.checked = false
    }
  }

  const handleLogout = () => {
    closeDropdown()
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="drawer min-h-screen bg-base-100 text-base-content lg:drawer-open">
      <input
        ref={drawerToggleRef}
        id="crm-drawer"
        type="checkbox"
        className="drawer-toggle"
      />

      <div className="drawer-content flex min-w-0 flex-col">
        {/* Top Navbar */}
        <header className="navbar sticky top-0 z-20 border-b border-base-300 bg-base-200 px-4 sm:px-6">
          <div className="flex flex-1 items-center gap-3">
            <label
              htmlFor="crm-drawer"
              className="btn btn-ghost btn-square btn-sm lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="size-5" />
            </label>

            <form
              onSubmit={handleSearchSubmit}
              className="w-full max-w-md"
            >
              <label className="input input-bordered input-sm flex w-full items-center gap-2 bg-base-100">
                <Search className="size-4 opacity-60" />
                <input
                  ref={searchRef}
                  type="search"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Search leads, customers, phone or email..."
                  className="grow"
                />
                <kbd className="kbd kbd-xs hidden sm:inline-flex">Ctrl + K</kbd>
              </label>
            </form>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <ThemeToggle />

            <button
              type="button"
              className="btn btn-ghost btn-circle btn-sm"
              aria-label="Notifications"
            >
              <div className="indicator">
                <Bell className="size-4" />
                <span className="badge badge-error badge-xs indicator-item" />
              </div>
            </button>

            <div className="dropdown dropdown-end">
              <div
                tabIndex={0}
                role="button"
                className="btn btn-ghost btn-sm flex h-auto items-center gap-2.5 px-2 py-1"
              >
                <div className="avatar placeholder">
                  <div className="w-8 rounded-full bg-primary text-xs font-semibold text-white">
                    <span>{initials || 'ML'}</span>
                  </div>
                </div>
                <div className="hidden text-left leading-tight sm:block">
                  <p className="text-sm font-semibold">{displayName}</p>
                  <p className="text-xs opacity-60">
                    {user?.email || 'CRM User'}
                  </p>
                </div>
                <ChevronDown className="size-4 opacity-60" />
              </div>
              <ul
                tabIndex={0}
                className="menu dropdown-content z-30 mt-2 w-52 rounded-box border border-base-300 bg-base-200 p-2 shadow-xl"
              >
                <li className="menu-title">My Account</li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      closeDropdown()
                      setChangePwdOpen(true)
                    }}
                  >
                    <KeyRound className="size-4" />
                    Change Password
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      closeDropdown()
                      navigate('/settings')
                    }}
                  >
                    <Settings className="size-4" />
                    Settings
                  </button>
                </li>
                <div className="divider my-1" />
                <li>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="text-error"
                  >
                    <LogOut className="size-4" />
                    Sign out
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </header>

        {/* Main Page Content */}
        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>

      {/* Sidebar Drawer */}
      <aside className="drawer-side z-30">
        <label
          htmlFor="crm-drawer"
          aria-label="Close sidebar"
          className="drawer-overlay"
        />
        <div className="flex min-h-full w-60 flex-col justify-between border-r border-base-300 bg-base-200">
          <div>
            <div className="flex items-center gap-3 px-5 py-5">
              <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-base font-extrabold text-white shadow-sm">
                ML
              </div>
              <div className="leading-tight">
                <p className="text-sm font-bold text-base-content">Mac Lead</p>
                <p className="text-[11px] font-medium tracking-wider uppercase opacity-60">
                  CRM
                </p>
              </div>
            </div>

            <ul className="menu w-full gap-1 px-3">
              {NAV_ITEMS.map(({ label, to, icon: Icon, end }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    onClick={closeMobileDrawer}
                    className={({ isActive }) =>
                      isActive
                        ? 'rounded-lg bg-primary font-semibold text-white'
                        : 'rounded-lg text-base-content/75 hover:bg-base-300 hover:text-base-content'
                    }
                  >
                    <Icon className="size-4 shrink-0" />
                    <span>{label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-base-300 px-5 py-4 text-xs opacity-60">
            Mac Lead CRM v1.0
          </div>
        </div>
      </aside>

      <ChangePasswordDialog
        open={changePwdOpen}
        onOpenChange={setChangePwdOpen}
      />
    </div>
  )
}
