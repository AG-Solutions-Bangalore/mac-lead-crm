import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Eye, MoreVertical, Pencil, Trash2 } from 'lucide-react'

interface LeadActionsMenuProps {
  onView: () => void
  onEdit: () => void
  onDelete?: () => void
  isDeleting?: boolean
}

export function LeadActionsMenu({
  onView,
  onEdit,
  onDelete,
  isDeleting = false,
}: LeadActionsMenuProps) {
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState({ top: 0, right: 0 })
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLUListElement>(null)

  const handleToggle = () => {
    if (open) {
      setOpen(false)
      return
    }
    const rect = triggerRef.current?.getBoundingClientRect()
    if (!rect) return
    const menuHeight = onDelete ? 124 : 88
    const openUpward = rect.bottom + menuHeight > window.innerHeight - 12
    setCoords({
      top: openUpward ? rect.top - menuHeight - 6 : rect.bottom + 6,
      right: window.innerWidth - rect.right,
    })
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return

    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node
      if (
        !triggerRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        setOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    const onScrollOrResize = () => setOpen(false)

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('scroll', onScrollOrResize, true)
    window.addEventListener('resize', onScrollOrResize)

    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('scroll', onScrollOrResize, true)
      window.removeEventListener('resize', onScrollOrResize)
    }
  }, [open])

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        className="btn btn-sm btn-square size-7 min-h-0 shrink-0 p-0 border border-base-300 bg-base-100 text-base-content hover:bg-base-300"
        aria-label="Lead actions"
        aria-expanded={open}
        title="Actions"
      >
        <MoreVertical className="size-4 shrink-0" />
      </button>

      {open
        ? createPortal(
            <ul
              ref={menuRef}
              style={{ top: coords.top, right: coords.right }}
              className="menu menu-sm fixed z-50 w-36 rounded-box border border-base-300 bg-base-200 p-1.5 shadow-2xl"
            >
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false)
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
                    setOpen(false)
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
                      setOpen(false)
                      onDelete()
                    }}
                    className="text-error"
                  >
                    <Trash2 className="size-3.5" />
                    Delete
                  </button>
                </li>
              ) : null}
            </ul>,
            document.body,
          )
        : null}
    </>
  )
}
