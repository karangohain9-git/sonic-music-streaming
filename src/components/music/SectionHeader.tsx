import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

interface SectionHeaderProps {
  title: string
  subtitle?: string
  actionLabel?: string
  actionTo?: string
  onActionClick?: () => void
  rightSlot?: ReactNode
  className?: string
}

export function SectionHeader({
  title,
  subtitle,
  actionLabel = 'Show all',
  actionTo,
  onActionClick,
  rightSlot,
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        'mb-4 flex flex-wrap items-end justify-between gap-3 sm:gap-4',
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-0.5 truncate text-xs text-muted-foreground sm:text-sm">
            {subtitle}
          </p>
        )}
      </div>

      {(rightSlot || actionTo || onActionClick) && (
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          {rightSlot}
          {actionTo ? (
            <Link
              to={actionTo}
              className="group inline-flex shrink-0 items-center gap-1 text-xs font-semibold tracking-wide text-muted-foreground transition-colors hover:text-primary sm:text-sm"
            >
              <span>{actionLabel}</span>
              <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          ) : onActionClick ? (
            <button
              type="button"
              onClick={onActionClick}
              className="group inline-flex shrink-0 items-center gap-1 text-xs font-semibold tracking-wide text-muted-foreground transition-colors hover:text-primary sm:text-sm"
            >
              <span>{actionLabel}</span>
              <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          ) : null}
        </div>
      )}
    </div>
  )
}
