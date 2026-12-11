import { motion } from 'framer-motion'
import {
  AudioLines,
  Ban,
  Check,
  Crown,
  GraduationCap,
  Headphones,
  Info,
  ListMusic,
  ListVideo,
  Sparkles,
} from 'lucide-react'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { useToastStore } from '@/stores/useToastStore'

interface PremiumPlan {
  id: 'student' | 'standard' | 'platinum'
  name: string
  priceInr: number
  tagline: string
  badge?: string
  recommended?: boolean
  icon: typeof Crown
  highlights: string[]
}

const DEMO_MESSAGE =
  'This is a subscription UI demonstration. Payment integration is not enabled in this version.'

const PREMIUM_BENEFITS = [
  {
    icon: AudioLines,
    title: 'Full-length music playback',
    description: 'Listen to every track from start to finish without preview caps.',
  },
  {
    icon: Ban,
    title: 'Ad-free listening',
    description: 'Uninterrupted sessions across every album, artist, and mix.',
  },
  {
    icon: ListMusic,
    title: 'Unlimited playlists',
    description: 'Build as many personal mixes and mood collections as you want.',
  },
  {
    icon: ListVideo,
    title: 'Auto Next and Queue',
    description: 'Continuous queue progression from one track seamlessly to the next.',
  },
  {
    icon: Headphones,
    title: 'High-quality audio',
    description: 'Crisper, richer playback streams wherever higher bitrates are available.',
  },
] as const

const PREMIUM_PLANS: readonly PremiumPlan[] = [
  {
    id: 'student',
    name: 'Student',
    priceInr: 69,
    tagline: 'Essential SONIC Premium access for eligible college students.',
    icon: GraduationCap,
    highlights: [
      'Full-length music playback',
      'Ad-free listening',
      'Unlimited playlists',
      'Auto Next and Queue',
      'High-quality audio where available',
      '1 account · Student ID verification required',
    ],
  },
  {
    id: 'standard',
    name: 'Standard',
    priceInr: 139,
    tagline: 'Our most balanced everyday listening experience on SONIC.',
    badge: 'Recommended',
    recommended: true,
    icon: Crown,
    highlights: [
      'Full-length music playback',
      'Ad-free listening',
      'Unlimited playlists',
      'Auto Next and Queue',
      'High-quality audio where available',
      '1 account · Monthly flexibility',
    ],
  },
  {
    id: 'platinum',
    name: 'Platinum',
    priceInr: 299,
    tagline: 'Priority audio quality and early access to curated SONIC drops.',
    icon: Sparkles,
    highlights: [
      'Full-length music playback',
      'Ad-free listening',
      'Unlimited playlists',
      'Auto Next and Queue',
      'High-quality audio where available',
      '1 account · Exclusive member perks',
    ],
  },
] as const

export function PremiumPage() {
  const [selectedPlanName, setSelectedPlanName] = useState<string | null>(null)
  const [hoveredPlanId, setHoveredPlanId] = useState<PremiumPlan['id'] | null>(
    null,
  )
  const [focusedPlanId, setFocusedPlanId] = useState<PremiumPlan['id'] | null>(
    null,
  )
  const showToast = useToastStore((s) => s.showToast)

  const highlightedPlanId: PremiumPlan['id'] =
    hoveredPlanId ?? focusedPlanId ?? 'standard'

  const handleSubscribeClick = (plan: PremiumPlan) => {
    setSelectedPlanName(plan.name)
    showToast(DEMO_MESSAGE, 'info', 4200)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className="space-y-8"
    >
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-xl shadow-black/35 sm:p-8 lg:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-primary via-primary/45 to-transparent"
        />

        <div className="max-w-2xl space-y-3.5">
          <Badge variant="accent" className="gap-1.5 px-3 py-1">
            <Crown className="size-3.5 shrink-0" />
            <span>SONIC PREMIUM</span>
          </Badge>

          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            Upgrade your SONIC listening
          </h1>

          <p className="text-xs leading-relaxed text-muted-foreground sm:text-base">
            Unlock full-length tracks, uninterrupted ad-free streaming, seamless queue auto-play, and unlimited personal playlists with a monthly plan built for how you listen.
          </p>
        </div>

        {/* Core Benefits Grid */}
        <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {PREMIUM_BENEFITS.map((benefit) => {
            const Icon = benefit.icon
            return (
              <div
                key={benefit.title}
                className="rounded-2xl border border-border bg-secondary/50 p-3.5"
              >
                <div className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <Icon className="size-4" />
                </div>
                <h2 className="mt-2.5 text-xs font-semibold text-foreground sm:text-sm">
                  {benefit.title}
                </h2>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  {benefit.description}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Demo Notice Banner when Subscribe is clicked */}
      {selectedPlanName && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-3 rounded-2xl border border-primary/40 bg-primary/10 px-4 py-3.5 text-xs text-foreground sm:items-center sm:px-5 sm:text-sm"
        >
          <Info className="mt-0.5 size-4 shrink-0 text-primary sm:mt-0" />
          <p className="leading-relaxed">
            <span className="font-semibold text-primary">
              {selectedPlanName} Plan selected:
            </span>{' '}
            {DEMO_MESSAGE}
          </p>
        </div>
      )}

      {/* Monthly Plans */}
      <section aria-labelledby="premium-plans-heading" className="space-y-4">
        <div>
          <h2
            id="premium-plans-heading"
            className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
          >
            Choose your monthly plan
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            Simple monthly pricing in INR. Switch or explore tiers anytime.
          </p>
        </div>

        <div
          onMouseLeave={() => setHoveredPlanId(null)}
          className="grid grid-cols-1 gap-5 md:grid-cols-3"
        >
          {PREMIUM_PLANS.map((plan) => {
            const PlanIcon = plan.icon
            const isRecommended = Boolean(plan.recommended)
            const isHighlighted = highlightedPlanId === plan.id

            return (
              <article
                key={plan.id}
                onMouseEnter={() => setHoveredPlanId(plan.id)}
                onMouseLeave={() =>
                  setHoveredPlanId((prev) => (prev === plan.id ? null : prev))
                }
                onFocus={() => setFocusedPlanId(plan.id)}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) {
                    setFocusedPlanId((prev) =>
                      prev === plan.id ? null : prev,
                    )
                  }
                }}
                className={cn(
                  'relative flex flex-col justify-between overflow-hidden rounded-3xl border bg-card p-6 transition-all duration-300 ease-out focus-within:-translate-y-1 focus-within:border-primary/75 focus-within:shadow-[0_18px_44px_-16px_rgba(255,90,31,0.42)] focus-within:ring-2 focus-within:ring-primary/35',
                  isHighlighted
                    ? '-translate-y-1 border-primary/75 bg-card-hover/80 shadow-[0_18px_44px_-16px_rgba(255,90,31,0.42)]'
                    : 'border-border shadow-none',
                )}
              >
                <div
                  aria-hidden="true"
                  className={cn(
                    'pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-primary transition-opacity duration-300',
                    isHighlighted ? 'opacity-100' : 'opacity-0',
                  )}
                />

                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={cn(
                        'flex size-11 items-center justify-center rounded-2xl border transition-colors duration-300',
                        isHighlighted
                          ? 'border-primary/40 bg-primary/15 text-primary'
                          : 'border-border bg-secondary text-foreground',
                      )}
                    >
                      <PlanIcon className="size-5" />
                    </div>

                    {isRecommended && plan.badge && (
                      <Badge variant="accent" className="px-2.5 py-0.5">
                        {plan.badge}
                      </Badge>
                    )}
                  </div>

                  <div className="mt-4">
                    <h3 className="text-xl font-bold tracking-tight text-foreground">
                      {plan.name}
                    </h3>
                    <p className="mt-1 min-h-[2.5rem] text-xs leading-relaxed text-muted-foreground sm:text-sm">
                      {plan.tagline}
                    </p>
                  </div>

                  <div className="mt-5 flex items-baseline gap-1 border-y border-border py-4">
                    <span className="text-3xl font-bold tracking-tight text-foreground tabular-nums sm:text-4xl">
                      ₹{plan.priceInr}
                    </span>
                    <span className="text-xs font-medium text-muted-foreground sm:text-sm">
                      /month
                    </span>
                  </div>

                  <ul className="mt-5 space-y-2.5">
                    {plan.highlights.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2.5 text-xs text-foreground/90 sm:text-sm"
                      >
                        <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-7 pt-2">
                  <button
                    type="button"
                    onClick={() => handleSubscribeClick(plan)}
                    className={cn(
                      'inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold transition-all active:scale-[0.99]',
                      isRecommended
                        ? 'bg-primary text-primary-foreground shadow-md hover:bg-primary-hover'
                        : 'border border-border bg-secondary text-foreground hover:border-primary/40 hover:bg-accent',
                    )}
                  >
                    <span>Subscribe to {plan.name}</span>
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </section>
    </motion.div>
  )
}
