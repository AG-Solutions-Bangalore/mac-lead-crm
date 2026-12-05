import { Eye, MoreVertical, Pencil, Trash2 } from 'lucide-react'

interface LeadActionsMenuProps {
  onView: () => void
  onEdit: () => void
  onDelete?: () => void
  isDeleting?: boolean
}

function closeMenu() {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur()
  }
}

export function LeadActionsMenu({
  onView,
  onEdit,
  onDelete,
  isDeleting = false,
}: LeadActionsMenuProps) {
  return (
    <div className="dropdown dropdown-end">
      <div
        tabIndex={0}
        role="button"
        className="btn btn-sm btn-square size-7 min-h-0 shrink-0 p-0 border border-base-300 bg-base-100 text-base-content hover:bg-base-300"
        aria-label="Lead actions"
        title="Actions"
      >
        <MoreVertical className="size-4 shrink-0" />
      </div>
      <ul
        tabIndex={0}
        className="menu menu-sm dropdown-content z-30 mt-1 w-36 rounded-box border border-base-300 bg-base-200 p-1.5 shadow-xl"
      >
        <li>
          <button
            type="button"
            onClick={() => {
              closeMenu()
              onView()
            }}
          >
            <Eye className="size-3.5" />
            View
          </button>
        </li>
        <li>
          <button
            type="button"
            onClick={() => {
              closeMenu()
              onEdit()
            }}
          >
            <Pencil className="size-3.5" />
            Edit
          </button>
        </li>
        {onDelete ? (
          <li>
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => {
                closeMenu()
                onDelete()
              }}
              className="text-error"
            >
              <Trash2 className="size-3.5" />
              Delete
            </button>
          </li>
        ) : null}
      </ul>
    </div>
  )
}
