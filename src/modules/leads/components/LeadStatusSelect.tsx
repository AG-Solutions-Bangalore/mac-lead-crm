import { toast } from 'sonner'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import { getStatusStyle } from '@/lib/status-config'
import { cn } from '@/lib/utils'
import { LEAD_STATUSES, type LeadStatus } from '@/types/lead'
import { useUpdateLeadStatusMutation } from '../hooks/useLeads'
import { StatusIcon } from './LeadBadges'

interface LeadStatusSelectProps {
  leadId: string | number
  status: string
}

export function LeadStatusSelect({ leadId, status }: LeadStatusSelectProps) {
  const mutation = useUpdateLeadStatusMutation()
  const label = status || 'Pending'
  const style = getStatusStyle(label)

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
      value={label}
      onValueChange={(val) => {
        if (val) void handleChange(val)
      }}
      disabled={mutation.isPending}
    >
      <SelectTrigger
        className={cn(
          'h-6.5! w-auto min-w-[92px] gap-1 rounded-full border-0 px-2 text-[11px] font-semibold shadow-none focus-visible:ring-1',
          style.badge,
        )}
      >
        <span className="inline-flex items-center gap-1 whitespace-nowrap">
          <StatusIcon status={label} className="size-3 shrink-0" />
          <span>{label}</span>
        </span>
      </SelectTrigger>
      <SelectContent>
        {LEAD_STATUSES.map((s) => (
          <SelectItem key={s} value={s} className="text-xs">
            <span className="inline-flex items-center gap-1.5">
              <StatusIcon status={s} className="size-3 shrink-0" />
              <span>{s}</span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
