import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { Suspense, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { MobileNav } from '@/components/layout/MobileNav'
import { Sidebar } from '@/components/layout/Sidebar'
import { TopBar } from '@/components/layout/TopBar'
import { PlayerBar } from '@/components/player/PlayerBar'
import { QueueDrawer } from '@/components/player/QueueDrawer'
import { CreatePlaylistModal } from '@/components/playlist/CreatePlaylistModal'
import { ToastViewport } from '@/components/ui/ToastViewport'
import { cn } from '@/lib/utils'
import { usePlayerStore } from '@/stores/usePlayerStore'

function PageFallback() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-44 rounded-3xl bg-card" />
      <div className="space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-14 rounded-xl bg-card" />
        ))}
      </div>
    </div>
  )
}

export function AppShell() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const hasCurrentTrack = usePlayerStore((s) => Boolean(s.currentTrack))

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-background text-foreground">
      {/* Desktop & Tablet Sidebar */}
      <div
        className={cn(
          'hidden h-full md:block',
          hasCurrentTrack && 'md:pb-20',
        )}
      >
        <Sidebar className="h-full" />
      </div>

      {/* Mobile Slide-over Sidebar Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="relative z-10 h-full w-72 max-w-[85vw]"
            >
              <Sidebar
                className="h-full w-full"
                onNavigate={() => setMobileMenuOpen(false)}
              />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="absolute top-4 right-3 rounded-lg p-1.5 text-muted-foreground hover:bg-foreground/10 hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="relative flex min-w-0 flex-1 flex-col bg-surface-elevated">
        <TopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main
          className={cn(
            'relative z-10 flex-1 overflow-y-auto px-3.5 pt-4 sm:px-6 sm:pt-5 lg:px-8',
            hasCurrentTrack ? 'pb-44 md:pb-28' : 'pb-24 md:pb-10',
          )}
        >
          <div className="mx-auto w-full max-w-screen-2xl">
            <Suspense fallback={<PageFallback />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>

      {/* Persistent Player Shell & Overlays */}
      <QueueDrawer />
      <PlayerBar />
      <MobileNav />
      <CreatePlaylistModal />
      <ToastViewport />
    </div>
  )
}
