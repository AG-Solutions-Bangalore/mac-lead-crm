import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, Mail, MapPin, Phone } from 'lucide-react'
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
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { LEAD_STATUSES, type LeadStatus } from '@/types/lead'
import {
  useActiveSourcesQuery,
  useLeadDetailQuery,
  useUpdateLeadMutation,
} from '../hooks/useLeads'
import { resolveSourceName } from '../lib/lead-summary'
import { StatusBadge } from './LeadBadges'

interface LeadDetailDialogProps {
  leadId: string | number | null
  initialMode?: 'view' | 'edit'
  readOnly?: boolean
  onClose: () => void
}

export function LeadDetailDialog({
  leadId,
  initialMode = 'view',
  readOnly = false,
  onClose,
}: LeadDetailDialogProps) {
  const { data: lead, isLoading } = useLeadDetailQuery(leadId)
  const { data: sources = [] } = useActiveSourcesQuery()
  const updateMutation = useUpdateLeadMutation()

  const [isEditing, setIsEditing] = useState(initialMode === 'edit')
  const [status, setStatus] = useState<LeadStatus>('Pending')
  const [remarks, setRemarks] = useState('')

  useEffect(() => {
    setIsEditing(initialMode === 'edit')
  }, [initialMode, leadId])

  useEffect(() => {
    if (lead) {
      const normalized = LEAD_STATUSES.includes(lead.status as LeadStatus)
        ? (lead.status as LeadStatus)
        : 'Pending'
      setStatus(normalized)
      setRemarks(lead.remarks ?? '')
    }
  }, [lead])

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!leadId) return

    try {
      await updateMutation.mutateAsync({
        id: leadId,
        payload: { status, remarks },
      })
      toast.success('Lead updated successfully.')
      onClose()
    } catch {
      toast.error('Failed to update lead.')
    }
  }

  return (
    <Dialog open={Boolean(leadId)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between pr-6">
            <span>{lead?.full_name || 'Lead Details'}</span>
            {lead?.status ? <StatusBadge status={lead.status} /> : null}
          </DialogTitle>
          <DialogDescription>
            Lead #{leadId} • {lead?.lead_date || '—'}
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="size-6 animate-spin text-primary" />
          </div>
        ) : lead ? (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 rounded-lg bg-muted p-3.5 text-sm sm:grid-cols-2">
              <div className="flex items-center gap-2">
                <Phone className="size-4 text-muted-foreground" />
                <span>{lead.phone_number || '—'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="size-4 text-muted-foreground" />
                <span className="truncate">{lead.email || '—'}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="size-4 text-muted-foreground" />
                <span>{lead.city || '—'}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Platform: </span>
                <span className="font-medium">{lead.platform || '—'}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Source: </span>
                <span className="font-medium">
                  {resolveSourceName(lead, sources)}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Start Project: </span>
                <span className="font-medium">
                  {lead.start_your_project || '—'}
                </span>
              </div>
              {lead.address ? (
                <div className="sm:col-span-2">
                  <span className="text-muted-foreground">Address: </span>
                  <span>{lead.address}</span>
                </div>
              ) : null}
            </div>

            {isEditing && !readOnly ? (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label>Status</Label>
                  <Select
                    value={status}
                    onValueChange={(val) => setStatus(val as LeadStatus)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      {LEAD_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lead-remarks">Remarks</Label>
                  <Textarea
                    id="lead-remarks"
                    rows={3}
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Add remarks or follow-up notes..."
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1 rounded-lg border border-border p-3 text-sm">
                <p className="text-xs font-medium text-muted-foreground">
                  Remarks
                </p>
                <p>{lead.remarks || 'No remarks added yet.'}</p>
              </div>
            )}

            <DialogFooter>
              {isEditing && !readOnly ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      if (initialMode === 'edit') {
                        onClose()
                      } else {
                        setIsEditing(false)
                      }
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={updateMutation.isPending}
                    className="bg-brand-gradient text-white hover:opacity-95"
                  >
                    {updateMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 size-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      'Save Changes'
                    )}
                  </Button>
                </>
              ) : (
                <>
                  <Button type="button" variant="outline" onClick={onClose}>
                    Close
                  </Button>
                  {!readOnly ? (
                    <Button
                      type="button"
                      onClick={() => setIsEditing(true)}
                      className="bg-brand-gradient text-white hover:opacity-95"
                    >
                      Edit Status / Remarks
                    </Button>
                  ) : null}
                </>
              )}
            </DialogFooter>
          </form>
        ) : (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Lead not found.
          </p>
        )}
      </DialogContent>
    </Dialog>
  )
}
