import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import type { Genre } from '@/types/music'

interface GenreCardProps {
  genre: Genre
  className?: string
}

export function GenreCard({ genre, className }: GenreCardProps) {
  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
    >
      <Link
        to={`/genre/${genre.id}`}
        className={cn(
          'group relative flex h-28 flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/45 hover:bg-card-hover sm:h-32',
          className,
        )}
      >
        <div className="relative z-10 max-w-[70%]">
          <span className="mb-1.5 inline-block h-0.5 w-6 rounded-full bg-primary transition-all duration-200 group-hover:w-10" />
          <h3 className="text-base font-bold tracking-tight text-foreground sm:text-lg">
            {genre.name}
          </h3>
          <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
            {genre.tagline}
          </p>
        </div>

        <img
          src={genre.coverUrl}
          alt={genre.name}
          loading="lazy"
          className="pointer-events-none absolute -right-3 -bottom-3 size-20 rotate-[14deg] rounded-xl border border-border object-cover opacity-85 shadow-xl shadow-black/50 transition-transform duration-300 group-hover:rotate-[8deg] group-hover:scale-105 group-hover:opacity-100 sm:size-24"
        />
      </Link>
    </motion.div>
  )
}
