import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'accent' | 'outline'
}

export function Badge({
  className,
  variant = 'default',
  ...props
}: BadgeProps) {
  const variantClasses =
    variant === 'accent'
      ? 'bg-primary/12 text-primary border-primary/30'
      : variant === 'outline'
        ? 'bg-transparent text-muted-foreground border-border'
        : 'bg-secondary text-foreground/90 border-border'

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide',
        variantClasses,
        className,
      )}
      {...props}
    />
  )
}
