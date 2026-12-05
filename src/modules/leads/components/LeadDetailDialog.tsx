import { useEffect, useState, type FormEvent } from 'react'
import { Mail, MapPin, Phone } from 'lucide-react'
import { toast } from 'sonner'
import { getStatusStyle } from '@/lib/status-config'
import { LEAD_STATUSES, type LeadStatus } from '@/types/lead'
import {
  useActiveSourcesQuery,
  useLeadDetailQuery,
  useUpdateLeadMutation,
} from '../hooks/useLeads'
import { resolveSourceName } from '../lib/lead-summary'

interface LeadDetailDialogProps {
  leadId: string | number | null
  initialMode?: 'view' | 'edit'
  onClose: () => void
}

export function LeadDetailDialog({
  leadId,
  initialMode = 'view',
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
    <dialog className={`modal ${leadId ? 'modal-open' : ''}`}>
      <div className="modal-box max-w-lg border border-base-300 bg-base-200">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-base-content">
              {lead?.full_name || 'Lead Details'}
            </h3>
            <p className="text-xs opacity-60">
              Lead #{leadId} • {lead?.lead_date || '—'}
            </p>
          </div>
          {lead?.status ? (
            <span className={`badge ${getStatusStyle(lead.status).badge}`}>
              {lead.status}
            </span>
          ) : null}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-10">
            <span className="loading loading-spinner loading-md text-primary" />
          </div>
        ) : lead ? (
          <form onSubmit={handleSave} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 rounded-box bg-base-100 p-4 text-sm sm:grid-cols-2">
              <div className="flex items-center gap-2">
                <Phone className="size-4 opacity-60" />
                <span>{lead.phone_number || '—'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="size-4 opacity-60" />
                <span className="truncate">{lead.email || '—'}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="size-4 opacity-60" />
                <span>{lead.city || '—'}</span>
              </div>
              <div>
                <span className="opacity-60">Platform: </span>
                <span className="font-medium">{lead.platform || '—'}</span>
              </div>
              <div>
                <span className="opacity-60">Source: </span>
                <span className="font-medium">
                  {resolveSourceName(lead, sources)}
                </span>
              </div>
              <div>
                <span className="opacity-60">Start Project: </span>
                <span className="font-medium">
                  {lead.start_your_project || '—'}
                </span>
              </div>
              {lead.address ? (
                <div className="sm:col-span-2">
                  <span className="opacity-60">Address: </span>
                  <span>{lead.address}</span>
                </div>
              ) : null}
            </div>

            {isEditing ? (
              <div className="space-y-3">
                <label className="form-control w-full">
                  <div className="label">
                    <span className="label-text">Status</span>
                  </div>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as LeadStatus)}
                    className="select select-bordered w-full bg-base-100"
                  >
                    {LEAD_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="form-control w-full">
                  <div className="label">
                    <span className="label-text">Remarks</span>
                  </div>
                  <textarea
                    rows={3}
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Add remarks or follow-up notes..."
                    className="textarea textarea-bordered w-full bg-base-100"
                  />
                </label>
              </div>
            ) : (
              <div className="rounded-box border border-base-300 bg-base-100 p-3 text-sm">
                <p className="text-xs font-medium opacity-60">Remarks</p>
                <p className="mt-1">
                  {lead.remarks || 'No remarks added yet.'}
                </p>
              </div>
            )}

            <div className="modal-action">
              {isEditing ? (
                <>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      if (initialMode === 'edit') {
                        onClose()
                      } else {
                        setIsEditing(false)
                      }
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={updateMutation.isPending}
                    className="btn btn-primary"
                  >
                    {updateMutation.isPending ? (
                      <>
                        <span className="loading loading-spinner loading-sm" />
                        Saving...
                      </>
                    ) : (
                      'Save Changes'
                    )}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={onClose}
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="btn btn-primary"
                  >
                    Edit Status / Remarks
                  </button>
                </>
              )}
            </div>
          </form>
        ) : (
          <p className="py-6 text-center text-sm opacity-60">Lead not found.</p>
        )}
      </div>
      <form method="dialog" className="modal-backdrop">
        <button type="button" onClick={onClose}>
          close
        </button>
      </form>
    </dialog>
  )
}
