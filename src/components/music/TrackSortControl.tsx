import { ArrowUpDown, Check, ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  TRACK_SORT_OPTIONS,
  type TrackSortOption,
} from '@/lib/trackSort'
import { cn } from '@/lib/utils'

interface TrackSortControlProps {
  value: TrackSortOption
  onChange: (value: TrackSortOption) => void
  className?: string
}

interface DropdownPosition {
  top?: number
  bottom?: number
  right: number
}

export function TrackSortControl({
  value,
  onChange,
  className,
}: TrackSortControlProps) {
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState<DropdownPosition | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const activeChoice =
    TRACK_SORT_OPTIONS.find((option) => option.value === value) ??
    TRACK_SORT_OPTIONS[0]
  const isCustomSort = value !== 'default'

  useEffect(() => {
    if (!open) return

    const updatePosition = () => {
      const trigger = triggerRef.current
      if (!trigger) return
      const rect = trigger.getBoundingClientRect()
      const right = Math.max(12, window.innerWidth - rect.right)
      const spaceBelow = window.innerHeight - rect.bottom
      const openUpward = spaceBelow < 240 && rect.top > 220

      setPosition(
        openUpward
          ? { bottom: window.innerHeight - rect.top + 6, right }
          : { top: rect.bottom + 6, right },
      )
    }

    updatePosition()

    const handleOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (
        menuRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return
      }
      setOpen(false)
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    const handleScrollOrResize = () => {
      setOpen(false)
    }

    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEscape)
    window.addEventListener('resize', handleScrollOrResize)
    window.addEventListener('scroll', handleScrollOrResize, true)

    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEscape)
      window.removeEventListener('resize', handleScrollOrResize)
      window.removeEventListener('scroll', handleScrollOrResize, true)
    }
  }, [open])

  return (
    <div className={cn('inline-flex', className)}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Sort by: ${activeChoice.label}`}
        className={cn(
          'inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors',
          isCustomSort || open
            ? 'border-primary/50 bg-primary/12 text-foreground'
            : 'border-border bg-card text-muted-foreground hover:border-foreground/20 hover:bg-card-hover hover:text-foreground',
        )}
      >
        <ArrowUpDown
          className={cn(
            'size-3.5 shrink-0',
            isCustomSort ? 'text-primary' : 'text-current',
          )}
        />
        <span className="whitespace-nowrap">
          <span className="text-muted-foreground">Sort by:</span>{' '}
          <span className={cn(isCustomSort && 'font-semibold text-primary')}>
            {activeChoice.label}
          </span>
        </span>
        <ChevronDown
          className={cn(
            'size-3.5 shrink-0 text-muted-foreground transition-transform',
            open && 'rotate-180',
          )}
        />
      </button>

      {typeof document !== 'undefined' &&
        open &&
        position &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            aria-label="Sort songs"
            style={{
              top: position.top,
              bottom: position.bottom,
              right: position.right,
            }}
            className="fixed z-50 max-h-[min(60dvh,18rem)] w-52 max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-2xl border border-border bg-popover p-1.5 shadow-2xl shadow-black/65"
          >
            {TRACK_SORT_OPTIONS.map((option) => {
              const selected = option.value === value
              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onChange(option.value)
                    setOpen(false)
                  }}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors sm:text-sm',
                    selected
                      ? 'bg-primary/15 text-primary'
                      : 'text-foreground/90 hover:bg-foreground/[0.06]',
                  )}
                >
                  <span>{option.label}</span>
                  {selected && <Check className="size-4 shrink-0 text-primary" />}
                </button>
              )
            })}
          </div>,
          document.body,
        )}
    </div>
  )
}
