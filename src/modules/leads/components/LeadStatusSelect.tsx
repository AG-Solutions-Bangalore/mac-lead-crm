import { toast } from 'sonner'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import { getStatusStyle } from '@/lib/status-config'
import { cn } from '@/lib/utils'
import {
  useActiveStatusesQuery,
  useUpdateLeadStatusMutation,
} from '../hooks/useLeads'
import { StatusIcon } from './LeadBadges'

interface LeadStatusSelectProps {
  leadId: string | number
  status: string
  statusId?: string | number
}

export function LeadStatusSelect({ leadId, status, statusId }: LeadStatusSelectProps) {
  const mutation = useUpdateLeadStatusMutation()
  const { data: statuses = [] } = useActiveStatusesQuery()
  const label = status || 'Pending'
  const style = getStatusStyle(label)
  const selectedId = String(
    statusId ??
      statuses.find((statusOption) => statusOption.status_name === label)?.id ??
      '',
  )
  const statusItems = Object.fromEntries(
    statuses.map((statusOption) => [
      String(statusOption.id),
      statusOption.status_name,
    ]),
  )

  const handleChange = async (nextId: string) => {
    try {
      await mutation.mutateAsync({
        id: leadId,
        status: nextId,
      })
      const nextLabel =
        statuses.find((statusOption) => String(statusOption.id) === nextId)
          ?.status_name ?? 'new status'
      toast.success(`Status updated to ${nextLabel}`)
    } catch {
      toast.error('Failed to update status.')
    }
  }

  return (
    <Select
      items={statusItems}
      value={selectedId}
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
        {statuses.map((statusOption) => (
          <SelectItem
            key={String(statusOption.id)}
            value={String(statusOption.id)}
            className="text-xs"
          >
            <span className="inline-flex items-center gap-1.5">
              <StatusIcon
                status={statusOption.status_name}
                className="size-3 shrink-0"
              />
              <span>{statusOption.status_name}</span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
