import { useState, type FormEvent } from 'react'
import { ArrowLeft, Mail, Send, User } from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { ThemeToggle } from '@/lib/theme'
import { useForgotPasswordMutation } from '../hooks/useAuth'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function ForgotPasswordPage() {
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const forgotMutation = useForgotPasswordMutation()

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!username.trim() || !email.trim()) {
      toast.error('Please enter both username and email address.')
      return
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      toast.error('Please enter a valid email address.')
      return
    }

    try {
      const res = await forgotMutation.mutateAsync({ username, email })
      if (res?.code === 200 || res?.status === true || res?.success) {
        toast.success(res?.message || 'Password reset sent to your email.')
        setUsername('')
        setEmail('')
      } else {
        toast.error(res?.message || 'Failed to send reset link.')
      }
    } catch (error: unknown) {
      const msg =
        (error as { response?: { data?: { message?: string } }; message?: string })
          ?.response?.data?.message ||
        (error as { message?: string })?.message ||
        'Something went wrong. Please try again.'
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
            <div className="mx-auto flex size-12 items-center justify-center rounded-lg bg-primary text-lg font-extrabold text-white shadow-md">
              ML
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-base-content">
                Forgot Password
              </h1>
              <p className="text-sm text-base-content/70">
                Enter your username and registered email to recover your password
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
                />
              </label>
            </label>

            <label className="form-control w-full">
              <div className="label">
                <span className="label-text font-medium">Email Address</span>
              </div>
              <label className="input input-bordered flex w-full items-center gap-2 bg-base-100">
                <Mail className="size-4 opacity-60" />
                <input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="grow"
                />
              </label>
            </label>

            <button
              type="submit"
              disabled={forgotMutation.isPending}
              className="btn btn-primary w-full"
            >
              {forgotMutation.isPending ? (
                <>
                  <span className="loading loading-spinner loading-sm" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="size-4" />
                  Send Password
                </>
              )}
            </button>

            <div className="pt-1 text-center">
              <Link
                to="/login"
                className="link link-primary inline-flex items-center gap-1.5 text-sm font-medium no-underline hover:underline"
              >
                <ArrowLeft className="size-4" />
                Back to Sign In
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
