import { Eye, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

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

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-6 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="More actions"
              title="More actions"
            />
          }
        >
          <MoreHorizontal className="size-3.5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-36">
          <DropdownMenuItem onClick={onView}>
            <Eye className="mr-2 size-3.5" />
            View Details
          </DropdownMenuItem>
          {onEdit ? (
            <DropdownMenuItem onClick={onEdit}>
              <Pencil className="mr-2 size-3.5" />
              Edit Lead
            </DropdownMenuItem>
          ) : null}
          {onDelete ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={isDeleting}
                onClick={onDelete}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="mr-2 size-3.5" />
                Delete
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
