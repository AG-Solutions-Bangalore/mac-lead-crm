import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, Lock, User, X } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../context/AuthContext'
import { useChangePasswordMutation } from '../hooks/useAuth'

interface ChangePasswordDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ChangePasswordDialog({
  open,
  onOpenChange,
}: ChangePasswordDialogProps) {
  const { user } = useAuth()
  const [username, setUsername] = useState(
    () => user?.username || user?.name || '',
  )
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPasswords, setShowPasswords] = useState(false)

  const changeMutation = useChangePasswordMutation()

  const computeStrength = (val: string): number => {
    let score = 0
    if (val.length >= 8) score += 1
    if (/[a-z]/.test(val) && /[A-Z]/.test(val)) score += 1
    if (/\d/.test(val)) score += 1
    if (/[^A-Za-z0-9]/.test(val)) score += 1
    return score
  }

  const strength = computeStrength(newPassword)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!username.trim() || !oldPassword.trim() || !newPassword.trim()) {
      toast.error('Please fill in all required fields.')
      return
    }
    if (newPassword.trim().length < 6) {
      toast.error('New password must be at least 6 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirm password do not match.')
      return
    }

    try {
      const res = await changeMutation.mutateAsync({
        username: username.trim(),
        oldPassword,
        newPassword: newPassword.trim(),
      })
      if (res?.code === 200 || res?.status === true || res?.success) {
        toast.success(res?.message || 'Password changed successfully.')
        setOldPassword('')
        setNewPassword('')
        setConfirmPassword('')
        onOpenChange(false)
      } else {
        toast.error(res?.message || 'Failed to change password.')
      }
    } catch (error: unknown) {
      const msg =
        (error as { response?: { data?: { message?: string } }; message?: string })
          ?.response?.data?.message ||
        (error as { message?: string })?.message ||
        'Failed to change password.'
      toast.error(msg)
    }
  }

  return (
    <dialog className={`modal ${open ? 'modal-open' : ''}`}>
      <div className="modal-box max-w-md border border-base-300 bg-base-200 shadow-2xl">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-base-content">
              Change Password
            </h3>
            <p className="mt-0.5 text-sm text-base-content/70">
              Update your Mac Lead CRM account password.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="btn btn-ghost btn-sm btn-circle"
            aria-label="Close modal"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <label className="form-control w-full">
            <div className="label">
              <span className="label-text font-medium">Username</span>
            </div>
            <label className="input input-bordered flex w-full items-center gap-2 bg-base-100">
              <User className="size-4 opacity-60" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                className="grow"
              />
            </label>
          </label>

          <label className="form-control w-full">
            <div className="label">
              <span className="label-text font-medium">Current Password</span>
            </div>
            <label className="input input-bordered flex w-full items-center gap-2 bg-base-100">
              <Lock className="size-4 opacity-60" />
              <input
                type={showPasswords ? 'text' : 'password'}
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="Enter current password"
                className="grow"
              />
              <button
                type="button"
                onClick={() => setShowPasswords((p) => !p)}
                className="btn btn-ghost btn-xs btn-circle"
                aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
              >
                {showPasswords ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </label>
          </label>

          <label className="form-control w-full">
            <div className="label">
              <span className="label-text font-medium">New Password</span>
            </div>
            <label className="input input-bordered flex w-full items-center gap-2 bg-base-100">
              <Lock className="size-4 opacity-60" />
              <input
                type={showPasswords ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="grow"
              />
            </label>
            {newPassword ? (
              <div className="mt-2 flex gap-1">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className={`h-1.5 flex-1 rounded-full ${
                      i < strength
                        ? strength <= 1
                          ? 'bg-error'
                          : strength <= 2
                            ? 'bg-warning'
                            : 'bg-success'
                        : 'bg-base-300'
                    }`}
                  />
                ))}
              </div>
            ) : null}
          </label>

          <label className="form-control w-full">
            <div className="label">
              <span className="label-text font-medium">
                Confirm New Password
              </span>
            </div>
            <label className="input input-bordered flex w-full items-center gap-2 bg-base-100">
              <Lock className="size-4 opacity-60" />
              <input
                type={showPasswords ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                className="grow"
              />
            </label>
          </label>

          <div className="modal-action pt-2">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={changeMutation.isPending}
              className="btn btn-primary btn-sm"
            >
              {changeMutation.isPending ? (
                <>
                  <span className="loading loading-spinner loading-xs" />
                  Updating...
                </>
              ) : (
                'Update Password'
              )}
            </button>
          </div>
        </form>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button type="button" onClick={() => onOpenChange(false)}>
          close
        </button>
      </form>
    </dialog>
  )
}
