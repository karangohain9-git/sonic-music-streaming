import { cn } from '@/lib/utils'

interface SliderProps {
  value: number
  max: number
  min?: number
  step?: number
  onChange: (value: number) => void
  ariaLabel: string
  className?: string
  trackClassName?: string
}

export function Slider({
  value,
  max,
  min = 0,
  step = 1,
  onChange,
  ariaLabel,
  className,
  trackClassName,
}: SliderProps) {
  const safeMax = max > min ? max : min + 1
  const percentage = Math.max(
    0,
    Math.min(100, ((value - min) / (safeMax - min)) * 100),
  )

  return (
    <div
      className={cn(
        'group relative flex h-4 w-full cursor-pointer items-center select-none',
        className,
      )}
    >
      <div
        className={cn(
          'relative h-1 w-full overflow-hidden rounded-full bg-foreground/15 transition-all group-hover:h-1.5',
          trackClassName,
        )}
      >
        <div
          className="h-full rounded-full bg-primary transition-colors group-hover:bg-primary-hover"
          style={{ width: `${percentage}%` }}
        />
      </div>

      <div
        className="pointer-events-none absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground opacity-0 shadow-md ring-2 ring-background transition-opacity group-hover:opacity-100"
        style={{ left: `${percentage}%` }}
      />

      <input
        type="range"
        min={min}
        max={safeMax}
        step={step}
        value={Math.min(safeMax, Math.max(min, value))}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={ariaLabel}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
    </div>
  )
}
