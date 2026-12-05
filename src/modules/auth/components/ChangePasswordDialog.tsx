import { useState, type FormEvent } from 'react'
import { Loader2, Lock, User } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
  const [usernameError, setUsernameError] = useState('')
  const [oldPasswordError, setOldPasswordError] = useState('')
  const [newPasswordError, setNewPasswordError] = useState('')
  const [confirmPasswordError, setConfirmPasswordError] = useState('')
  const [passwordStrength, setPasswordStrength] = useState(0)

  const changeMutation = useChangePasswordMutation()

  const clearErrors = () => {
    setUsernameError('')
    setOldPasswordError('')
    setNewPasswordError('')
    setConfirmPasswordError('')
  }

  const computeStrength = (val: string): number => {
    let score = 0
    if (val.length >= 8) score += 1
    if (/[a-z]/.test(val) && /[A-Z]/.test(val)) score += 1
    if (/\d/.test(val)) score += 1
    if (/[^A-Za-z0-9]/.test(val)) score += 1
    if (val.length >= 12) score += 1
    return Math.min(score, 4)
  }

  const validate = (): boolean => {
    clearErrors()
    let valid = true
    if (!username.trim()) {
      setUsernameError('Username is required.')
      valid = false
    }
    if (!oldPassword.trim()) {
      setOldPasswordError('Current password is required.')
      valid = false
    }
    if (!newPassword.trim()) {
      setNewPasswordError('New password is required.')
      valid = false
    } else if (newPassword.trim().length < 8) {
      setNewPasswordError('New password must be at least 8 characters.')
      valid = false
    } else if (newPassword.trim() === oldPassword.trim()) {
      setNewPasswordError('New password must differ from current password.')
      valid = false
    }
    if (!confirmPassword.trim()) {
      setConfirmPasswordError('Please confirm your new password.')
      valid = false
    } else if (newPassword.trim() !== confirmPassword.trim()) {
      setConfirmPasswordError('New password and confirm password do not match.')
      valid = false
    }
    return valid
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    try {
      const res = await changeMutation.mutateAsync({
        username,
        oldPassword,
        newPassword: newPassword.trim(),
      })
      if (res?.code === 200 || res?.status === true || res?.success) {
        toast.success(res?.message || 'Password changed successfully.')
        setOldPassword('')
        setNewPassword('')
        setConfirmPassword('')
        setPasswordStrength(0)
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Change Password</DialogTitle>
          <DialogDescription>
            Update your Mac Lead CRM account password.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="cp-username">Username</Label>
            <Input
              id="cp-username"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value)
                if (usernameError) setUsernameError('')
              }}
              placeholder="Enter username"
              className={`pl-9 ${usernameError ? 'border-destructive' : ''}`}
              aria-invalid={Boolean(usernameError)}
              aria-describedby={usernameError ? 'cp-username-error' : undefined}
            />
            {usernameError && (
              <p id="cp-username-error" className="text-xs text-destructive mt-1 pl-9">
                {usernameError}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="cp-old">Current Password</Label>
              <User className="pointer-events-none size-4 text-muted-foreground" />
            </div>
            <Input
              id="cp-old"
              type="password"
              value={oldPassword}
              onChange={(e) => {
                setOldPassword(e.target.value)
                if (oldPasswordError) setOldPasswordError('')
              }}
              placeholder="Enter current password"
              className={`pr-10 pl-9 ${oldPasswordError ? 'border-destructive' : ''}`}
              aria-invalid={Boolean(oldPasswordError)}
              aria-describedby={oldPasswordError ? 'cp-old-error' : undefined}
            />
            {oldPasswordError && (
              <p id="cp-old-error" className="text-xs text-destructive mt-1 pl-9">
                {oldPasswordError}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="cp-new">New Password</Label>
              <Lock className="pointer-events-none size-4 text-muted-foreground" />
            </div>
            <Input
              id="cp-new"
              type="password"
              value={newPassword}
              onChange={(e) => {
                const val = e.target.value
                setNewPassword(val)
                setPasswordStrength(computeStrength(val))
                if (newPasswordError) setNewPasswordError('')
              }}
              placeholder="Enter new password"
              className={`pr-10 pl-9 ${newPasswordError ? 'border-destructive' : ''}`}
              aria-invalid={Boolean(newPasswordError)}
              aria-describedby={newPasswordError ? 'cp-new-error' : undefined}
            />
            {newPasswordError && (
              <p id="cp-new-error" className="text-xs text-destructive mt-1 pl-9">
                {newPasswordError}
              </p>
            )}
            <div className="flex w-full gap-1 pl-9">
              {[0, 1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className={`h-1.5 flex-1 rounded ${
                    i < passwordStrength
                      ? passwordStrength < 2
                        ? 'bg-destructive'
                        : passwordStrength < 4
                          ? 'bg-warning'
                          : 'bg-success'
                      : 'bg-border'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cp-confirm">Confirm New Password</Label>
            <Input
              id="cp-confirm"
              type="password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value)
                if (confirmPasswordError) setConfirmPasswordError('')
              }}
              placeholder="Confirm new password"
              className={`pr-10 pl-9 ${confirmPasswordError ? 'border-destructive' : ''}`}
              aria-invalid={Boolean(confirmPasswordError)}
              aria-describedby={confirmPasswordError ? 'cp-confirm-error' : undefined}
            />
            {confirmPasswordError && (
              <p id="cp-confirm-error" className="text-xs text-destructive mt-1 pl-9">
                {confirmPasswordError}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={changeMutation.isPending}
              className="bg-brand-gradient text-white hover:opacity-95"
            >
              {changeMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Updating...
                </>
              ) : (
                'Update Password'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
