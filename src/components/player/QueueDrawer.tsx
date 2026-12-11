import { AnimatePresence, motion } from 'framer-motion'
import { ListMusic, Pause, Play, Trash2, X } from 'lucide-react'
import { formatDuration } from '@/lib/formatters'
import { cn } from '@/lib/utils'
import { usePlayerStore } from '@/stores/usePlayerStore'

export function QueueDrawer() {
  const isQueueOpen = usePlayerStore((s) => s.isQueueOpen)
  const setQueueOpen = usePlayerStore((s) => s.setQueueOpen)
  const currentTrack = usePlayerStore((s) => s.currentTrack)
  const queue = usePlayerStore((s) => s.queue)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const playTrack = usePlayerStore((s) => s.playTrack)
  const togglePlay = usePlayerStore((s) => s.togglePlay)
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue)

  return (
    <AnimatePresence>
      {isQueueOpen && (
        <motion.aside
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 24 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          aria-label="Playback Queue"
          className="fixed inset-x-3 bottom-[164px] z-40 flex max-h-[calc(100dvh-14.5rem)] flex-col overflow-hidden rounded-2xl border border-border bg-popover/95 shadow-2xl shadow-black/60 backdrop-blur-2xl sm:inset-x-auto sm:right-4 sm:w-96 md:bottom-24 md:max-h-[68vh]"
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
            <div className="flex items-center gap-2">
              <ListMusic className="size-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">
                Play Queue
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setQueueOpen(false)}
              aria-label="Close queue"
              className="rounded-lg p-1 text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            {currentTrack && (
              <div className="mb-4">
                <p className="mb-2 px-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Now Playing
                </p>
                <div className="flex items-center gap-3 rounded-xl border border-primary/25 bg-primary/[0.08] p-2.5">
                  <img
                    src={currentTrack.coverUrl}
                    alt={currentTrack.albumTitle}
                    className="size-11 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-primary">
                      {currentTrack.title}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {currentTrack.artistName}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                    className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform hover:scale-105 hover:bg-primary-hover"
                  >
                    {isPlaying ? (
                      <Pause className="size-3.5 fill-current" />
                    ) : (
                      <Play className="ml-0.5 size-3.5 fill-current" />
                    )}
                  </button>
                </div>
              </div>
            )}

            <div>
              <p className="mb-2 px-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Next Up ({queue.length})
              </p>

              {queue.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-6 text-center">
                  <p className="text-xs text-muted-foreground">
                    Your queue is empty. Add songs from any album or playlist.
                  </p>
                </div>
              ) : (
                <ul className="space-y-1">
                  {queue.map((track) => (
                    <li
                      key={track.id}
                      className={cn(
                        'group flex items-center gap-2.5 rounded-xl p-2 transition-colors hover:bg-foreground/[0.05]',
                      )}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          playTrack(track, undefined, { type: 'queue' })
                        }
                        className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-secondary"
                        aria-label={`Play ${track.title}`}
                      >
                        <img
                          src={track.coverUrl}
                          alt={track.albumTitle}
                          className="size-full object-cover"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/55 opacity-0 transition-opacity group-hover:opacity-100">
                          <Play className="size-3.5 fill-foreground text-foreground" />
                        </div>
                      </button>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-foreground">
                          {track.title}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {track.artistName}
                        </p>
                      </div>

                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        {formatDuration(track.durationSeconds)}
                      </span>

                      <button
                        type="button"
                        onClick={() => removeFromQueue(track.id)}
                        aria-label={`Remove ${track.title} from queue`}
                        className="rounded-md p-1.5 text-muted-foreground opacity-80 transition-all hover:bg-foreground/10 hover:text-foreground focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
