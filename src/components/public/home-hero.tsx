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
  return (
    <section className="relative isolate overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(ellipse 80% 55% at 50% -5%, rgb(210 33 99 / 0.22), transparent 55%), radial-gradient(ellipse 55% 40% at 85% 30%, rgb(198 163 107 / 0.12), transparent 50%), linear-gradient(180deg, rgb(11 18 32 / 0.2), transparent 40%)",
        }}
      />

      <div className="gateway-pad relative grid min-h-[min(88dvh,52rem)] items-center gap-10 py-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(16rem,0.85fr)] lg:gap-12 lg:py-14">
        <div className="mx-auto w-full max-w-[38rem] lg:mx-0">
          <p className="eyebrow reveal-up">Rotaract District 3131 · RIY 2026–27</p>
          <p className="reveal-up reveal-delay-1 mt-5 font-serif text-[clamp(1.05rem,3vw,1.35rem)] font-medium italic text-gold">The</p>
          <h1 className="reveal-up reveal-delay-1 mt-0">
            <span
              className="block font-serif font-semibold text-ivory"
              style={{
                fontSize: "clamp(2.6rem, 10vw, 5.2rem)",
                lineHeight: 0.92,
                letterSpacing: "-0.035em",
              }}
            >
              SOVEREIGN
            </span>
            <span
              className="mt-1 block font-serif font-medium italic text-cranberry-bright"
              style={{
                fontSize: "clamp(2.6rem, 10vw, 5.2rem)",
                lineHeight: 0.92,
                letterSpacing: "-0.035em",
              }}
            >
              Summit
            </span>
          </h1>

          <p className="reveal-up reveal-delay-2 mt-5 max-w-md text-base font-medium leading-relaxed text-ivory/90 sm:text-lg">
            {tagline}
          </p>

          <div className="reveal-up reveal-delay-2 mt-5 flex flex-wrap gap-2">
            <span className="meta-chip">{dates}</span>
            <span className="meta-chip">{durationLabel}</span>
          </div>

          <div className="reveal-up reveal-delay-3 mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Link
              href="/register"
              className={
                registrationOpen
                  ? "btn flex min-h-12 w-full items-center justify-center text-base sm:w-auto sm:min-w-[12rem]"
                  : "btn-ghost flex min-h-12 w-full items-center justify-center text-base sm:w-auto sm:min-w-[12rem]"
              }
            >
              {registrationCtaLabel}
            </Link>
            {hasAgenda ? (
              <Link href="/agenda" className="btn-ghost flex min-h-12 w-full items-center justify-center text-base sm:w-auto">
                View agenda
              </Link>
            ) : null}
            <WhatsAppShareButton
              url={shareUrl}
              message={`The SOVEREIGN Summit · Rotaract District 3131 · 13–14 Feb 2027\n${shareUrl}`}
            />
          </div>
        </div>

        <div className="reveal-up reveal-delay-2 mx-auto w-full max-w-[22rem] lg:max-w-none">
          <div className="relative mx-auto aspect-square w-[min(100%,20rem)] lg:w-full lg:max-w-[24rem]">
            <GatewayPortal />
          </div>
          <div className="mt-6 rounded-[1rem] border border-[rgb(198_163_107_/_.22)] bg-[rgb(18_28_46_/_0.72)] px-4 py-4 backdrop-blur-sm">
            <LiveCountdown startDate={startDate} endDate={endDate} timeZone={timeZone} tone="band" label="Summit begins in" />
          </div>
        </div>
      </div>
    </section>
  )
}

function GatewayPortal() {
  return (
    <div className="relative aspect-square w-full">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 560 560" fill="none" aria-hidden="true">
        <g className="gateway-ring-spin">
          <circle cx="280" cy="280" r="256" stroke="#c6a36b" strokeOpacity="0.35" strokeWidth="1.2" strokeDasharray="5 9" />
        </g>
        <g className="gateway-ring-spin-reverse">
          <circle cx="280" cy="280" r="232" stroke="#d22163" strokeOpacity="0.45" strokeWidth="1.2" />
        </g>
        <circle cx="280" cy="280" r="188" stroke="#c6a36b" strokeOpacity="0.16" strokeWidth="1" />
      </svg>
      <div className="absolute inset-[14%] flex items-center justify-center overflow-hidden rounded-full border border-[rgb(198_163_107_/_.18)] bg-[rgb(11_18_32_/_0.55)] backdrop-blur-[2px]">
        <ReignEmblem priority className="h-auto w-[88%] max-w-[88%] object-contain" />
      </div>
    </div>
  )
}
