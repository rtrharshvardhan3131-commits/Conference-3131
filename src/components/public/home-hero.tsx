import Link from "next/link"
import { LiveCountdown } from "@/components/public/countdown"
import { ReignEmblem } from "@/components/public/reign-logo"
import { WhatsAppShareButton } from "@/components/public/whatsapp-share"

export function HomeHero({
  tagline,
  dates,
  durationLabel,
  registrationOpen,
  registrationCtaLabel,
  hasAgenda,
  startDate,
  endDate,
  timeZone,
  shareUrl,
}: {
  tagline: string
  dates: string
  durationLabel: string
  registrationOpen: boolean
  registrationCtaLabel: string
  hasAgenda: boolean
  startDate: string
  endDate: string
  timeZone: string
  shareUrl: string
}) {
  const ctaHref = "/register"
  const ctaLabel = registrationCtaLabel

  return (
    <section className="gateway-pad relative overflow-x-clip pb-8 pt-5 sm:pb-10 sm:pt-8">
      <div className="mx-auto flex max-w-[40rem] flex-col items-stretch">
        <div className="mx-auto mb-4 w-[168px] sm:mb-5 sm:w-[190px]">
          <GatewayPortal />
        </div>

        <p className="eyebrow text-center">Rotaract District 3131 · RIY 2026–27</p>
        <p className="mt-3 text-center font-serif text-[clamp(1.05rem,4vw,1.35rem)] italic font-medium text-gold">The</p>
        <h1 className="mt-0 text-center">
          <span
            className="block font-serif font-semibold text-ivory"
            style={{
              fontSize: "clamp(2.05rem, 11vw, 3.75rem)",
              lineHeight: 0.95,
              letterSpacing: "-0.03em",
            }}
          >
            SOVEREIGN
          </span>
          <span
            className="mt-1 block font-serif italic font-medium text-cranberry-bright"
            style={{
              fontSize: "clamp(2.05rem, 11vw, 3.75rem)",
              lineHeight: 0.95,
              letterSpacing: "-0.03em",
            }}
          >
            Summit
          </span>
        </h1>

        <p className="mt-3 text-center text-base font-medium text-ivory sm:text-lg">{tagline}</p>

        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <span className="meta-chip text-sm">{dates}</span>
          <span className="meta-chip text-sm">{durationLabel}</span>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <Link
            href={ctaHref}
            className={
              registrationOpen
                ? "btn flex min-h-12 w-full items-center justify-center text-base"
                : "btn-ghost flex min-h-12 w-full items-center justify-center text-base"
            }
          >
            {ctaLabel}
          </Link>
          {hasAgenda ? (
            <Link href="/agenda" className="btn-ghost flex min-h-12 w-full items-center justify-center text-base">
              View agenda
            </Link>
          ) : null}
          <WhatsAppShareButton
            url={shareUrl}
            message={`The SOVEREIGN Summit · Rotaract District 3131 · 13–14 Feb 2027\n${shareUrl}`}
          />
        </div>

        <div className="mt-5 border border-[rgb(198_163_107_/_.25)] bg-[rgb(18_28_46_/_0.88)] px-3 py-3.5 sm:px-4">
          <LiveCountdown startDate={startDate} endDate={endDate} timeZone={timeZone} tone="band" label="Summit begins in" />
        </div>
      </div>
    </section>
  )
}

function GatewayPortal() {
  return (
    <div className="relative aspect-square w-full">
      <div
        className="pointer-events-none absolute inset-[12%] rounded-full"
        style={{ boxShadow: "0 0 48px rgba(210,33,99,.24), 0 0 20px rgba(198,163,107,.1)" }}
        aria-hidden="true"
      />
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 560 560" fill="none" aria-hidden="true">
        <g className="gateway-ring-spin">
          <circle cx="280" cy="280" r="256" stroke="#c6a36b" strokeOpacity="0.4" strokeWidth="1.2" strokeDasharray="5 9" />
        </g>
        <g className="gateway-ring-spin-reverse">
          <circle cx="280" cy="280" r="232" stroke="#d22163" strokeOpacity="0.55" strokeWidth="1.2" />
        </g>
      </svg>
      <div className="absolute inset-8 flex items-center justify-center overflow-hidden rounded-full sm:inset-9">
        <ReignEmblem priority className="h-auto w-[94%] max-w-[94%] object-contain" />
      </div>
    </div>
  )
}
