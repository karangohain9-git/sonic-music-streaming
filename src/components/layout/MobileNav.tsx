import { Crown, Heart, Home, Library, PlusSquare, Search } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { cn } from '@/lib/utils'
import { useLibraryStore } from '@/stores/useLibraryStore'

export function MobileNav() {
  const openCreatePlaylist = useLibraryStore((s) => s.openCreatePlaylist)
  const { requireAuth } = useRequireAuth()

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-30 grid min-h-[60px] grid-cols-6 border-t border-border bg-sidebar/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      <NavLink
        to="/"
        end
        className={({ isActive }) =>
          cn(
            'flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors',
            isActive ? 'text-primary' : 'text-muted-foreground',
          )
        }
      >
        <Home className="size-5" />
        <span>Home</span>
      </NavLink>

      <NavLink
        to="/search"
        className={({ isActive }) =>
          cn(
            'flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors',
            isActive ? 'text-primary' : 'text-muted-foreground',
          )
        }
      >
        <Search className="size-5" />
        <span>Search</span>
      </NavLink>

      <NavLink
        to="/library"
        className={({ isActive }) =>
          cn(
            'flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors',
            isActive ? 'text-primary' : 'text-muted-foreground',
          )
        }
      >
        <Library className="size-5" />
        <span>Library</span>
      </NavLink>

      <NavLink
        to="/liked"
        className={({ isActive }) =>
          cn(
            'flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors',
            isActive ? 'text-primary' : 'text-muted-foreground',
          )
        }
      >
        <Heart className="size-5" />
        <span>Liked</span>
      </NavLink>

      <NavLink
        to="/premium"
        className={({ isActive }) =>
          cn(
            'flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors',
            isActive ? 'text-primary' : 'text-muted-foreground',
          )
        }
      >
        <Crown className="size-5" />
        <span>Premium</span>
      </NavLink>

      <button
        type="button"
        onClick={() => {
          if (!requireAuth()) return
          openCreatePlaylist()
        }}
        className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:text-primary"
      >
        <PlusSquare className="size-5" />
        <span>Create</span>
      </button>
    </nav>
  )
}
