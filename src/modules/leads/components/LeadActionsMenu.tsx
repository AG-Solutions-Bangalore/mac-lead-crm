import { Eye, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface LeadActionsMenuProps {
  onView: () => void
  onEdit?: () => void
  onDelete?: () => void
  isDeleting?: boolean
}

export function LeadActionsMenu({
  onView,
  onEdit,
  onDelete,
  isDeleting = false,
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

      {onDelete ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={isDeleting}
          onClick={onDelete}
          className="size-6 rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          aria-label="Delete lead"
          title="Delete lead"
        >
          <Trash2 className="size-3.5" />
        </Button>
      ) : null}
    </div>
  )
}
