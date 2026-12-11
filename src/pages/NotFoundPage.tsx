import { Disc3 } from 'lucide-react'
import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center rounded-3xl border border-border bg-card px-6 py-16 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
        <Disc3 className="size-7" />
      </div>
      <h1 className="mt-5 text-2xl font-bold tracking-tight text-foreground">
        Page not found
      </h1>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        The track, playlist, or page you&apos;re looking for isn&apos;t in this frequency.
      </p>
      <Link
        to="/"
        className="mt-6 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
      >
        Back to Home
      </Link>
    </div>
  )
}
