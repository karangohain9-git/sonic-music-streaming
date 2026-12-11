import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  Library,
  ListPlus,
  LogOut,
  Menu,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { SonicLogo } from '@/components/layout/SonicLogo'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/useAuthStore'
import { useLibraryStore } from '@/stores/useLibraryStore'

interface TopBarProps {
  onOpenMobileMenu: () => void
}

function deriveAvatarInitials(displayName: string): string {
  const lettersOnly = displayName.replace(/[^A-Za-z]/g, '')
  const source = lettersOnly.length > 0 ? lettersOnly : displayName.trim()
  return source.slice(0, 2).toUpperCase() || 'SL'
}

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const openCreatePlaylist = useLibraryStore((s) => s.openCreatePlaylist)

  const user = useAuthStore((s) => s.user)
  const profile = useAuthStore((s) => s.profile)
  const isLoading = useAuthStore((s) => s.isLoading)
  const signOut = useAuthStore((s) => s.signOut)

  const {
    isAuthenticated,
    isInitialized,
    loginTarget,
    signupTarget,
    requireAuth,
  } = useRequireAuth()

  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const isSearchRoute = location.pathname.startsWith('/search')
  const queryValue = isSearchRoute ? (searchParams.get('q') ?? '') : ''

  const metadataDisplayName =
    typeof user?.user_metadata?.display_name === 'string'
      ? user.user_metadata.display_name.trim()
      : ''
  const emailPrefix = user?.email ? (user.email.split('@')[0]?.trim() ?? '') : ''
  const displayName =
    profile?.displayName || metadataDisplayName || emailPrefix || 'SONIC Listener'
  const avatarInitials =
    profile?.avatarInitials || deriveAvatarInitials(displayName)
  const secondaryText = profile?.handle || user?.email || ''
  const tierLabel = profile?.tierLabel || 'SONIC Free'

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const handleSearchChange = (value: string) => {
    if (isSearchRoute) {
      if (value) {
        setSearchParams({ q: value }, { replace: true })
      } else {
        setSearchParams({}, { replace: true })
      }
    } else if (value.trim().length > 0) {
      navigate(`/search?q=${encodeURIComponent(value)}`)
    }
  }

  const handleSignOut = async () => {
    if (isLoading) return
    const result = await signOut()
    if (!result.error) {
      setMenuOpen(false)
    }
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border bg-background/90 px-3 backdrop-blur-xl sm:gap-3 sm:px-6">
      {/* Left: Mobile Drawer Trigger + Back / Forward Controls */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-card-hover md:hidden"
        >
          <Menu className="size-4" />
        </button>

        <div className="md:hidden">
          <SonicLogo compact />
        </div>

        <div className="hidden items-center gap-1.5 md:flex">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="flex size-8 items-center justify-center rounded-full border border-border bg-sidebar text-muted-foreground transition-colors hover:border-foreground/20 hover:text-foreground"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate(1)}
            aria-label="Go forward"
            className="flex size-8 items-center justify-center rounded-full border border-border bg-sidebar text-muted-foreground transition-colors hover:border-foreground/20 hover:text-foreground"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      {/* Center: Search Entry Point (sm+ inline bar) */}
      <div className="hidden min-w-0 flex-1 justify-center sm:flex md:justify-start">
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={queryValue}
            onFocus={() => {
              if (!isSearchRoute) navigate('/search')
            }}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search songs, artists, albums..."
            aria-label="Search music"
            className="h-10 w-full rounded-full border border-border bg-card pr-9 pl-10 text-sm text-foreground transition-colors placeholder:text-muted-foreground focus:border-primary/60 focus:bg-card-hover focus:outline-none focus:ring-2 focus:ring-primary/25"
          />
          {queryValue && (
            <button
              type="button"
              onClick={() => handleSearchChange('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-foreground/10 hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Right: Mobile Search Trigger + Auth / User Avatar Menu */}
      <div className="relative flex shrink-0 items-center gap-1.5 sm:gap-2" ref={menuRef}>
        <button
          type="button"
          onClick={() => navigate('/search')}
          aria-label="Search music"
          className={cn(
            'inline-flex size-9 items-center justify-center rounded-full border transition-colors sm:hidden',
            isSearchRoute
              ? 'border-primary/45 bg-primary/15 text-primary'
              : 'border-border bg-card text-foreground hover:bg-card-hover',
          )}
        >
          <Search className="size-4" />
        </button>
        {!isInitialized ? (
          <div
            aria-hidden="true"
            className="h-9 w-24 animate-pulse rounded-full border border-border bg-card sm:w-32"
          />
        ) : isAuthenticated ? (
          <>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="flex items-center gap-2 rounded-full border border-border bg-card py-1 pr-2.5 pl-1 transition-colors hover:border-foreground/20 hover:bg-card-hover"
            >
              <div className="flex size-7 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                {avatarInitials}
              </div>
              <span className="hidden max-w-36 truncate text-xs font-semibold text-foreground sm:inline">
                {displayName}
              </span>
              <ChevronDown
                className={cn(
                  'hidden size-3.5 text-muted-foreground transition-transform sm:inline',
                  menuOpen && 'rotate-180',
                )}
              />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute top-12 right-0 z-50 w-60 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-border bg-popover p-1.5 shadow-2xl shadow-black/60"
              >
                <div className="border-b border-border px-3 py-2.5">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {displayName}
                  </p>
                  {secondaryText && (
                    <p className="truncate text-xs text-muted-foreground">
                      {secondaryText}
                    </p>
                  )}
                  <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">
                    <Sparkles className="size-3" />
                    {tierLabel}
                  </span>
                </div>

                <div className="py-1">
                  <Link
                    to="/library"
                    onClick={() => setMenuOpen(false)}
                    role="menuitem"
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-foreground/90 transition-colors hover:bg-foreground/[0.06]"
                  >
                    <Library className="size-4 text-muted-foreground" />
                    <span>Your Library</span>
                  </Link>
                  <Link
                    to="/liked"
                    onClick={() => setMenuOpen(false)}
                    role="menuitem"
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-foreground/90 transition-colors hover:bg-foreground/[0.06]"
                  >
                    <Heart className="size-4 text-primary" />
                    <span>Liked Songs</span>
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false)
                      if (!requireAuth()) return
                      openCreatePlaylist()
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-foreground/90 transition-colors hover:bg-foreground/[0.06]"
                  >
                    <ListPlus className="size-4 text-muted-foreground" />
                    <span>Create Playlist</span>
                  </button>
                </div>

                <div className="border-t border-border pt-1">
                  <button
                    type="button"
                    role="menuitem"
                    disabled={isLoading}
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-foreground/90 transition-colors hover:bg-foreground/[0.06] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <LogOut className="size-4 text-muted-foreground" />
                    <span>{isLoading ? 'Signing out...' : 'Sign out'}</span>
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              to={loginTarget()}
              className="inline-flex h-8 items-center justify-center rounded-full border border-border bg-card px-2.5 text-xs font-medium whitespace-nowrap text-foreground transition-colors hover:border-foreground/20 hover:bg-card-hover sm:h-9 sm:px-4"
            >
              Sign in
            </Link>
            <Link
              to={signupTarget()}
              className="inline-flex h-8 items-center justify-center rounded-full bg-primary px-3 text-xs font-semibold whitespace-nowrap text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover sm:h-9 sm:px-4"
            >
              Sign up
            </Link>
          </div>
        )}
      </div>
    </header>
  )
}
