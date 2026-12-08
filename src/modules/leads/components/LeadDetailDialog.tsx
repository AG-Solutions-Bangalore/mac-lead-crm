import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, Mail, MapPin, Phone } from 'lucide-react'
import { toast } from 'sonner'
import { formatDateDDMMYYYY } from '@/lib/date-format'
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
import {
  useActiveSourcesQuery,
  useActiveStatusesQuery,
  useActiveSubStatusesQuery,
  useLeadDetailQuery,
  useUpdateLeadMutation,
} from '../hooks/useLeads'
import { getFollowUpEntries, resolveSourceName } from '../lib/lead-summary'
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
  const { data: statuses = [] } = useActiveStatusesQuery()
  const updateMutation = useUpdateLeadMutation()

  const [isEditing, setIsEditing] = useState(initialMode === 'edit')
  const [statusId, setStatusId] = useState('')
  const [statusSubId, setStatusSubId] = useState('0')
  const [remarks, setRemarks] = useState('')
  const [followup, setFollowup] = useState('')
  const { data: subStatuses = [] } = useActiveSubStatusesQuery(statusId || null)

  const initialStatusId = String(
    lead?.status_id ??
      statuses.find((statusOption) => statusOption.status_name === lead?.status_name)?.id ??
      '',
  )
  const initialStatusSubId = String(lead?.status_sub_id ?? 0)
  const isDirty =
    Boolean(lead && statuses.length > 0) &&
    (statusId !== initialStatusId ||
      statusSubId !== initialStatusSubId ||
      remarks !== (lead?.remarks ?? '') ||
      followup.trim() !== '')
  const followUpEntries = getFollowUpEntries(lead?.followup, statuses, subStatuses)

  const statusItems = Object.fromEntries(
    statuses.map((statusOption) => [
      String(statusOption.id),
      statusOption.status_name,
    ]),
  )
  const subStatusItems = Object.fromEntries([
    ['0', 'No sub-status'],
    ...subStatuses.map((subStatus) => [
      String(subStatus.id),
      subStatus.status_sub_name,
    ]),
  ])

  useEffect(() => {
    setIsEditing(initialMode === 'edit')
  }, [initialMode, leadId])

  useEffect(() => {
    if (lead) {
      const fallbackStatus = statuses.find(
        (statusOption) => statusOption.status_name === lead.status_name,
      )
      setStatusId(String(lead.status_id ?? fallbackStatus?.id ?? ''))
      setStatusSubId(String(lead.status_sub_id ?? 0))
      setRemarks(lead.remarks ?? '')
      setFollowup('')
    }
  }, [lead, statuses])

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!leadId) return

    try {
      await updateMutation.mutateAsync({
        id: leadId,
        payload: {
          status_id: statusId,
          status_sub_id: statusSubId && statusSubId !== '0' ? statusSubId : null,
          followup: followup.trim(),
          remarks,
        },
      })
      toast.success('Lead updated successfully.')
      onClose()
    } catch {
      toast.error('Failed to update lead.')
    }
  }

  return (
    <Dialog open={Boolean(leadId)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-lg overflow-y-auto p-3 sm:max-h-[calc(100dvh-2rem)] sm:p-4 lg:max-w-2xl xl:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-start gap-2 pr-8">
            <span>{lead?.full_name || 'Lead Details'}</span>
            {lead?.status ? (
              <StatusBadge
                status={lead.status_name ?? lead.status}
                subStatus={lead.status_sub_name}
              />
            ) : null}
          </DialogTitle>
          <DialogDescription>
            Lead #{leadId} • {formatDateDDMMYYYY(lead?.lead_date)}
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="size-6 animate-spin text-primary" />
          </div>
        ) : lead ? (
          <form
            onSubmit={
              isEditing && !readOnly
                ? handleSave
                : (event) => event.preventDefault()
            }
            className="space-y-4"
          >
            <div className="grid min-w-0 grid-cols-1 gap-2 rounded-lg bg-muted p-3.5 text-sm sm:grid-cols-2">
              <div className="flex items-center gap-2">
                <Phone className="size-4 text-muted-foreground" />
                <span>{lead.phone_number || '—'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="size-4 text-muted-foreground" />
                <span className="min-w-0 break-all">{lead.email || '—'}</span>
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
              <div>
                <span className="text-muted-foreground">Sub-status: </span>
                <span className="font-medium">{lead.status_sub_name || '—'}</span>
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
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Status</Label>
                    <Select
                      items={statusItems}
                      value={statusId}
                      onValueChange={(val) => {
                        setStatusId(val ?? '')
                        setStatusSubId('0')
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        {statuses.map((statusOption) => (
                          <SelectItem
                            key={String(statusOption.id)}
                            value={String(statusOption.id)}
                          >
                            {statusOption.status_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Sub-status</Label>
                    <Select
                      items={subStatusItems}
                      value={statusSubId}
                      onValueChange={(val) => setStatusSubId(val ?? '0')}
                      disabled={subStatuses.length === 0}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="No sub-status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">No sub-status</SelectItem>
                        {subStatuses.map((subStatus) => (
                          <SelectItem
                            key={String(subStatus.id)}
                            value={String(subStatus.id)}
                          >
                            {subStatus.status_sub_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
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

                <div className="space-y-1.5">
                  <Label htmlFor="lead-followup">Follow-up note</Label>
                  <Textarea
                    id="lead-followup"
                    rows={2}
                    value={followup}
                    onChange={(e) => setFollowup(e.target.value)}
                    placeholder="Optional note for this follow-up"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3 rounded-lg border border-border p-3 text-sm">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">Remarks</p>
                  <p>{lead.remarks || 'No remarks added yet.'}</p>
                </div>
                <div className="space-y-1 border-t border-border pt-3">
                  <p className="text-xs font-medium text-muted-foreground">Follow-up history</p>
                  {followUpEntries.length > 0 ? (
                    <ul className="space-y-2">
                      {followUpEntries.map((entry, index) => (
                        <li
                          key={`${entry.dateTime}-${entry.userName}-${index}`}
                          className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs"
                        >
                          <span>{entry.dateTime}</span>
                          <span aria-hidden="true">-</span>
                          <span>{entry.userName}</span>
                          <span aria-hidden="true">-</span>
                          <span className="font-medium">{entry.followup}</span>
                          <span aria-hidden="true">-</span>
                          <span>{entry.status}</span>
                          <span aria-hidden="true">-</span>
                          <span>{entry.subStatus}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>No follow-ups recorded yet.</p>
                  )}
                </div>
              </div>
            )}

            <DialogFooter className="sticky bottom-0 z-10 -mx-3 -mb-3 bg-popover/95 backdrop-blur-sm sm:-mx-4 sm:-mb-4">
              {isEditing && !readOnly ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-10 w-full sm:w-auto"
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
                    disabled={updateMutation.isPending || !isDirty}
                    className="bg-brand-gradient min-h-10 w-full text-white hover:opacity-95 sm:w-auto"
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
                      onClick={(event) => {
                        event.preventDefault()
                        event.stopPropagation()
                        setIsEditing(true)
                      }}
                      className="bg-brand-gradient text-white hover:opacity-95"
                    >
                      Edit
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
