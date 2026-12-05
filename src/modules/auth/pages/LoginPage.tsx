import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, Lock, User } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { ThemeToggle } from '@/lib/theme'
import { useAuth } from '../context/AuthContext'
import { useLoginMutation } from '../hooks/useAuth'

export function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const navigate = useNavigate()
  const { isAuthenticated, setSession } = useAuth()
  const loginMutation = useLoginMutation()

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!username.trim() || !password.trim()) {
      toast.error('Please enter both username and password.')
      return
    }

    try {
      const res = await loginMutation.mutateAsync({ username, password })
      if (res?.code === 200 || res?.code === 201) {
        const token = res.UserInfo?.token
        if (!token) {
          toast.error('Login failed: No token received.')
          return
        }
        setSession(token, res.UserInfo?.user ?? { username })
        toast.success(res.message || 'Welcome to Mac Lead!')
        navigate('/', { replace: true })
      } else {
        toast.error(res?.message || 'Invalid credentials.')
      }
    } catch (error: unknown) {
      const msg =
        (error as { response?: { data?: { message?: string } }; message?: string })
          ?.response?.data?.message ||
        (error as { message?: string })?.message ||
        'Login failed. Please try again.'
      toast.error(msg)
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-base-100 p-4">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="card w-full max-w-md border border-base-300 bg-base-200 shadow-2xl">
        <div className="card-body gap-6">
          <div className="space-y-3 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-box bg-primary text-lg font-extrabold text-primary-content shadow-md">
              ML
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-base-content">
                Mac Lead CRM
              </h1>
              <p className="text-sm text-base-content/70">
                Sign in to manage and convert your leads
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="form-control w-full">
              <div className="label">
                <span className="label-text font-medium">Username</span>
              </div>
              <label className="input input-bordered flex w-full items-center gap-2 bg-base-100">
                <User className="size-4 opacity-60" />
                <input
                  type="text"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="grow"
                  autoFocus
                />
              </label>
            </label>

            <label className="form-control w-full">
              <div className="label flex items-center justify-between">
                <span className="label-text font-medium">Password</span>
                <Link
                  to="/forgot-password"
                  className="link link-primary text-xs font-medium no-underline hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <label className="input input-bordered flex w-full items-center gap-2 bg-base-100">
                <Lock className="size-4 opacity-60" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="grow"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="btn btn-ghost btn-xs btn-circle"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </label>
            </label>

            <button
              type="submit"
              disabled={loginMutation.isPending}
              className="btn btn-primary w-full"
            >
              {loginMutation.isPending ? (
                <>
                  <span className="loading loading-spinner loading-sm" />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
