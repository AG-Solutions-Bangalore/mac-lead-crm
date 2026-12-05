import { toast } from 'sonner'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { getStatusStyle } from '@/lib/status-config'
import { cn } from '@/lib/utils'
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
    <Select
      value={status}
      onValueChange={(val) => {
        if (val) void handleChange(val)
      }}
      disabled={mutation.isPending}
    >
      <SelectTrigger
        className={cn(
          'h-7 w-[115px] rounded-full border-0 px-2.5 text-xs font-semibold shadow-none',
          style.badge,
        )}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {LEAD_STATUSES.map((s) => (
          <SelectItem key={s} value={s} className="text-xs">
            {s}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
