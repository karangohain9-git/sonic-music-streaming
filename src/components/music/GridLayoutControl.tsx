import { Grid2x2, Grid3x3, LayoutGrid } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  GRID_LAYOUT_OPTIONS,
  usePreferencesStore,
  type GridDensity,
} from '@/stores/usePreferencesStore'

interface GridLayoutControlProps {
  className?: string
}

function getOptionIcon(value: GridDensity) {
  switch (value) {
    case 'compact':
      return Grid3x3
    case 'spacious':
      return Grid2x2
    case 'comfortable':
    default:
      return LayoutGrid
  }
}

export function GridLayoutControl({ className }: GridLayoutControlProps) {
  const gridDensity = usePreferencesStore((s) => s.gridDensity)
  const setGridDensity = usePreferencesStore((s) => s.setGridDensity)

  return (
    <div
      role="group"
      aria-label="Grid layout density"
      className={cn(
        'inline-flex items-center rounded-full border border-border bg-card p-0.5',
        className,
      )}
    >
      {GRID_LAYOUT_OPTIONS.map((option) => {
        const Icon = getOptionIcon(option.value)
        const active = gridDensity === option.value

        return (
          <button
            key={option.value}
            type="button"
            onClick={() => setGridDensity(option.value)}
            title={`${option.label} grid`}
            aria-label={`${option.label} grid`}
            aria-pressed={active}
            className={cn(
              'inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-colors',
              active
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Icon className="size-3.5 shrink-0" />
            <span className="hidden xl:inline">{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}
