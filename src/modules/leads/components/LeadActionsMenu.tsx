import { Eye, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface LeadActionsMenuProps {
  onView: () => void
  onEdit?: () => void
}

export function LeadActionsMenu({
  onView,
  onEdit,
}: LeadActionsMenuProps) {
  return (
    <div className="inline-flex items-center justify-end gap-0.5">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onView}
        className="size-6 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        aria-label="View lead"
        title="View lead"
      >
        <Eye className="size-3.5" />
      </Button>

      {onEdit ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onEdit}
          className="size-6 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label="Edit lead"
          title="Edit lead"
        >
          <Pencil className="size-3.5" />
        </Button>
      ) : null}
    </div>
  )
}
