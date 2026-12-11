import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

interface SonicLogoProps {
  compact?: boolean
  showTagline?: boolean
  className?: string
}

export function SonicLogo({
  compact = false,
  showTagline = false,
  className,
}: SonicLogoProps) {
  return (
    <Link
      to="/"
      className={cn('group inline-flex items-center gap-2.5 select-none', className)}
    >
      <div className="relative flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card transition-transform duration-200 group-hover:scale-105 group-hover:border-primary/40">
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className="size-5"
        >
          <path
            d="M7 20V12"
            stroke="#ECE8E1"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M13 24V8"
            stroke="#ECE8E1"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M19 26V6"
            stroke="#FF5A1F"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M25 21V11"
            stroke="#ECE8E1"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {!compact && (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-lg font-bold tracking-[0.14em] text-foreground">
              SONIC
            </span>
          </div>
          {showTagline && (
            <p className="truncate text-[10px] font-medium tracking-wide text-muted-foreground">
              Your Music. Your Vibe.
            </p>
          )}
        </div>
      )}
    </Link>
  )
}
