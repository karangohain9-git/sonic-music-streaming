import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { usePlayerStore } from '@/stores/usePlayerStore'
import { useToastStore } from '@/stores/useToastStore'

export function ToastViewport() {
  const toasts = useToastStore((s) => s.toasts)
  const dismissToast = useToastStore((s) => s.dismissToast)
  const hasCurrentTrack = usePlayerStore((s) => Boolean(s.currentTrack))

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className={cn(
        'pointer-events-none fixed right-3 z-50 flex w-[calc(100vw-1.5rem)] max-w-sm flex-col gap-2 sm:right-6',
        hasCurrentTrack ? 'bottom-[164px] md:bottom-24' : 'bottom-20 md:bottom-6',
      )}
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            role={toast.variant === 'error' ? 'alert' : 'status'}
            className={cn(
              'pointer-events-auto flex items-center gap-3 rounded-2xl border bg-popover/95 px-4 py-3 shadow-2xl shadow-black/60 backdrop-blur-xl',
              toast.variant === 'error'
                ? 'border-destructive/45'
                : toast.variant === 'success'
                  ? 'border-primary/40'
                  : 'border-border',
            )}
          >
            {toast.variant === 'error' ? (
              <AlertCircle className="size-4 shrink-0 text-destructive" />
            ) : toast.variant === 'info' ? (
              <Info className="size-4 shrink-0 text-muted-foreground" />
            ) : (
              <CheckCircle2 className="size-4 shrink-0 text-primary" />
            )}

            <p className="min-w-0 flex-1 text-xs font-medium text-foreground sm:text-sm">
              {toast.message}
            </p>

            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
