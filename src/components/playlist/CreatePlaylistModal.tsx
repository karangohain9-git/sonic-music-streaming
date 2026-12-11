import { AnimatePresence, motion } from 'framer-motion'
import { ListMusic, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Input } from '@/components/ui/input'
import { createPlaylistSchema } from '@/schemas/playlist'
import { useLibraryStore } from '@/stores/useLibraryStore'

export function CreatePlaylistModal() {
  const isOpen = useLibraryStore((s) => s.isCreatePlaylistOpen)
  const close = useLibraryStore((s) => s.closeCreatePlaylist)
  const createPlaylist = useLibraryStore((s) => s.createPlaylist)
  const navigate = useNavigate()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleClose = () => {
    if (isSubmitting) return
    setError(null)
    setTitle('')
    setDescription('')
    close()
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return

    const parsed = createPlaylistSchema.safeParse({ title, description })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid playlist details')
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      const result = await createPlaylist(parsed.data)
      if (result.error) {
        setError(result.error.message)
        return
      }

      setTitle('')
      setDescription('')
      setError(null)
      navigate(`/playlist/${result.data.id}`)
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Failed to create playlist.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-playlist-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-popover p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                  <ListMusic className="size-5" />
                </div>
                <div>
                  <h2
                    id="create-playlist-title"
                    className="text-lg font-semibold text-foreground"
                  >
                    Create playlist
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Organize your favorite SONIC tracks
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClose}
                disabled={isSubmitting}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="playlist-name"
                  className="mb-1.5 block text-xs font-medium text-foreground/90"
                >
                  Playlist name
                </label>
                <Input
                  id="playlist-name"
                  placeholder="e.g. Midnight Synth Session"
                  value={title}
                  disabled={isSubmitting}
                  onChange={(e) => {
                    setTitle(e.target.value)
                    if (error) setError(null)
                  }}
                  autoFocus
                />
              </div>

              <div>
                <label
                  htmlFor="playlist-desc"
                  className="mb-1.5 block text-xs font-medium text-foreground/90"
                >
                  Description <span className="text-muted-foreground">(optional)</span>
                </label>
                <textarea
                  id="playlist-desc"
                  rows={3}
                  placeholder="Add a short vibe note..."
                  value={description}
                  disabled={isSubmitting}
                  onChange={(e) => {
                    setDescription(e.target.value)
                    if (error) setError(null)
                  }}
                  className="w-full rounded-lg border border-input bg-secondary/70 px-3 py-2 text-sm text-foreground transition-colors placeholder:text-muted-foreground focus-visible:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={isSubmitting}
                  className="h-9 rounded-full px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-foreground/[0.07] hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-9 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
