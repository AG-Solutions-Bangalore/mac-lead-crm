import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  BarChart3,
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
import { Blobatar } from '@blobatar/react'
import { useGaze } from '@blobatar/react/gaze'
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
  const { ref: avatarGazeRef } = useGaze({ travel: 3, lookAt: 'pointer' })
  const { ref: logoGazeRef } = useGaze({ travel: 3, lookAt: 'pointer' })

  const displayName = user?.name || user?.username || 'Admin'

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

      <div className="drawer-content flex min-w-0 max-w-full flex-col overflow-x-hidden">
        {/* Top Navbar */}
        <header className="navbar sticky top-0 z-20 w-full border-b border-base-300 bg-base-200 px-3 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <label
              htmlFor="crm-drawer"
              className="btn btn-circle btn-sm shrink-0 border border-base-300 bg-base-100 text-base-content hover:bg-base-300 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="size-4 shrink-0" strokeWidth={2.2} />
            </label>

            <form
              onSubmit={handleSearchSubmit}
              className="min-w-0 flex-1 max-w-md"
            >
              <label className="input input-bordered flex w-full items-center gap-2 bg-base-100">
                <Search className="size-4 opacity-60" />
                <input
                  ref={searchRef}
                  type="search"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Search leads, customers, phone or email..."
                  className="grow text-sm"
                />
                
              </label>
            </form>
          </div>

          <div className="ml-2 flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ThemeToggle className="hidden sm:inline-flex" />

  

              <div className="dropdown dropdown-end">
                <div
                  tabIndex={0}
                  role="button"
                  className="btn btn-ghost flex h-auto items-center gap-2.5 px-2 py-1.5"
                >
                <div className="size-8 shrink-0 [&>*]:block [&>*]:size-full">
                  <Blobatar
                    ref={avatarGazeRef}
                    name="alain00"
                    size={32}
                    animate="always"
                  />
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
                className="menu dropdown-content z-30 mt-3 w-64 rounded-box border border-base-300 bg-base-200 p-3 shadow-xl"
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
        <main className="w-full min-w-0 flex-1 p-3 sm:p-6">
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
            <div className="flex min-h-full w-64 flex-col justify-between border-r border-base-300 bg-base-200">
          <div>
            <div className="flex items-center gap-4 px-6 py-6">
              <div className="size-9 shrink-0 overflow-hidden rounded-full [&>*]:block [&>*]:size-full">
                <Blobatar
                  ref={logoGazeRef}
                  name="ML"
                  size={36}
                  animate="always"
                />
              </div>
              <div className="leading-tight">
                <p className="text-sm font-bold text-base-content">Mac Lead</p>
                <p className="text-sm font-medium tracking-wider uppercase opacity-60">
                  CRM
                </p>
              </div>
            </div>

            <ul className="menu w-full gap-2.5 px-5">
              {NAV_ITEMS.map(({ label, to, icon: Icon, end }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    onClick={closeMobileDrawer}
                    className={({ isActive }) =>
                      isActive
                        ? 'rounded-full bg-primary font-semibold text-white text-base py-2.5'
                        : 'rounded-full text-base-content/75 hover:bg-base-300 hover:text-base-content text-base py-2.5'
                    }
                  >
                    <Icon className="size-5 shrink-0" />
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
