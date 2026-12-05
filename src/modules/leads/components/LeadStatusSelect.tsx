import { toast } from 'sonner'
import { getStatusStyle } from '@/lib/status-config'
import { LEAD_STATUSES, type LeadStatus } from '@/types/lead'
import { useUpdateLeadStatusMutation } from '../hooks/useLeads'

interface LeadStatusSelectProps {
  leadId: string | number
  status: string
}

export function LeadStatusSelect({ leadId, status }: LeadStatusSelectProps) {
  const mutation = useUpdateLeadStatusMutation()
  const style = getStatusStyle(status)

  const handleChange = async (next: string) => {
    try {
      await mutation.mutateAsync({
        id: leadId,
        status: next as LeadStatus,
      })
      toast.success(`Status updated to ${next}`)
    } catch {
      toast.error('Failed to update status.')
    }
  }

  return (
    <select
      value={status}
      onChange={(e) => void handleChange(e.target.value)}
      disabled={mutation.isPending}
      className={`select select-xs w-28 font-semibold ${style.text} bg-base-100 border-base-300`}
      aria-label="Lead status"
    >
      {LEAD_STATUSES.map((s) => (
        <option key={s} value={s}>
          {s}
        </option>
      ))}
    </select>
  )
}
