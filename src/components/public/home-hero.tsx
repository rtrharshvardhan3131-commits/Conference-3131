import Link from "next/link"
import { LiveCountdown } from "@/components/public/countdown"
import { ReignEmblem } from "@/components/public/reign-logo"

export function HomeHero({
  tagline,
  dates,
  durationLabel,
  registrationOpen,
  hasAgenda,
  startDate,
  endDate,
  timeZone,
  primaryHref = "/#early-bird-alert",
  primaryLabel = "Get early-bird alert",
}: {
  tagline: string
  dates: string
  durationLabel: string
  registrationOpen: boolean
  hasAgenda: boolean
  startDate: string
  endDate: string
  timeZone: string
  primaryHref?: string
  primaryLabel?: string
}) {
  const ctaHref = registrationOpen ? "/register" : primaryHref
  const ctaLabel = registrationOpen ? "Register now" : primaryLabel

  return (
    <section className="gateway-pad relative overflow-x-clip pb-10 pt-9 lg:pb-12 lg:pt-14">
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.78fr)] lg:gap-12">
        <div className="min-w-0 reveal-up">
          <div className="mb-6 flex justify-center lg:hidden">
            <GatewayPortal compact />
          </div>
          <p className="eyebrow">Rotaract District 3131 · District Conference · RIY 2026–27</p>
          <p className="mt-5 font-serif text-[clamp(1.15rem,2.2vw,1.7rem)] italic font-medium text-gold">The</p>
          <h1 className="mt-0.5 min-w-0">
            <span
              className="block font-serif font-semibold text-ivory"
              style={{
                fontSize: "clamp(2.35rem, 8vw, 5.25rem)",
                lineHeight: 0.94,
                letterSpacing: "-0.025em",
              }}
            >
              SOVEREIGN
            </span>
            <span
              className="mt-1 block font-serif italic font-medium text-cranberry-bright"
              style={{
                fontSize: "clamp(2.35rem, 8vw, 5.25rem)",
                lineHeight: 0.94,
                letterSpacing: "-0.025em",
              }}
            >
              Summit
            </span>
          </h1>
          <div className="section-rule" aria-hidden="true" />
          <p className="mt-5 max-w-xl text-lg font-medium text-ivory md:text-xl">{tagline}</p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <Link href={ctaHref} className="btn min-h-11 px-6">
              {ctaLabel}
            </Link>
            {hasAgenda ? (
              <Link href="/agenda" className="btn-ghost min-h-11 px-6">
                View agenda
              </Link>
            ) : null}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="meta-chip">{dates}</span>
            <span className="meta-chip">{durationLabel}</span>
          </div>
          <div className="mt-7 border border-[rgb(198_163_107_/_.25)] bg-[rgb(18_28_46_/_0.88)] px-4 py-5 md:px-5">
            <LiveCountdown startDate={startDate} endDate={endDate} timeZone={timeZone} tone="band" label="Summit begins in" />
          </div>
        </div>

        <div className="mx-auto hidden w-full max-w-[360px] justify-center lg:flex lg:max-w-[400px]">
          <GatewayPortal />
        </div>
      </div>
    </section>
  )
}

function GatewayPortal({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`relative aspect-square w-full reveal-up ${compact ? "max-w-[220px]" : "max-w-[400px]"}`}
      style={{ animationDelay: compact ? undefined : "120ms" }}
    >
      <div
        className="pointer-events-none absolute inset-[12%] rounded-full"
        style={{ boxShadow: "0 0 90px rgba(210,33,99,.28), 0 0 40px rgba(198,163,107,.12)" }}
        aria-hidden="true"
      />
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 560 560" fill="none" aria-hidden="true">
        <g className="gateway-ring-spin">
          <circle cx="280" cy="280" r="256" stroke="#c6a36b" strokeOpacity="0.4" strokeWidth="1.2" strokeDasharray="5 9" />
          <circle cx="280" cy="24" r="3" fill="#c6a36b" fillOpacity="0.85" />
          <circle cx="500" cy="280" r="2" fill="#c6a36b" fillOpacity="0.65" />
          <circle cx="120" cy="460" r="2" fill="#c6a36b" fillOpacity="0.6" />
        </g>
        <g className="gateway-ring-spin-reverse">
          <circle cx="280" cy="280" r="232" stroke="#d22163" strokeOpacity="0.55" strokeWidth="1.2" />
          <circle cx="280" cy="48" r="2.5" fill="#f2528f" fillOpacity="0.85" />
          <circle cx="480" cy="320" r="2" fill="#f2528f" fillOpacity="0.7" />
        </g>
      </svg>
      <div className="absolute inset-9 flex items-center justify-center overflow-hidden rounded-full">
        <ReignEmblem priority className="h-auto w-[94%] max-w-[94%] object-contain" />
      </div>
    </div>
  )
}
