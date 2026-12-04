import Link from "next/link"
import { Suspense } from "react"
import { connection } from "next/server"
import { HomeHero } from "@/components/public/home-hero"
import { HomeSlabsTimeline } from "@/components/public/home-slabs-timeline"
import { HostClubsSection } from "@/components/public/host-clubs"
import { NotifyForm } from "@/components/public/notify-form"
import { showPriceOnHome, showSocialProof } from "@/domain/experience"
import type { PublicSlab } from "@/domain/public-site"
import { activeSlabs } from "@/domain/slabs"
import { formatInrFromPaise } from "@/domain/money"
import { formatEventRange } from "@/lib/format"
import { getCachedPublicSite } from "@/server/content"
import { loadSocialProof } from "@/server/social-proof"

export default async function HomePage() {
  const site = await getCachedPublicSite()
  const venueName = site.venue.status === "published" && site.venue.name ? site.venue.name : "Venue announcement coming soon"
  const publishedSponsors = site.sponsorTiers.filter((tier) => tier.sponsors.length > 0)
  const venueGlance = site.venue.status === "published" && site.venue.name
    ? site.venue.name
    : "A resort outside Pune — announcement coming soon"
  const showOpenPrice = showPriceOnHome(process.env.NEXT_PUBLIC_SHOW_PRICE_ON_HOME)

  return (
    <div>
      <HomeHero
        tagline={site.event.tagline}
        dates={formatEventRange(site.event.startDate, site.event.endDate)}
        durationLabel={site.event.durationLabel}
        registrationOpen={site.event.registrationOpen}
        hasAgenda={site.sessions.length > 0}
        startDate={site.event.startDate}
        endDate={site.event.endDate}
        timeZone={site.event.timezone}
      />

      <Suspense fallback={null}>
        <SocialProof />
      </Suspense>

      <section className="gateway-pad py-11 md:py-14">
        <p className="eyebrow">At a glance</p>
        <h2 className="section-title mt-2">The district, gathered</h2>
        <div className="section-rule" aria-hidden="true" />
        <div className="mt-6 grid gap-3 md:grid-cols-4">
          <article className="panel flex flex-col justify-end p-5 md:col-span-2 md:min-h-[200px]">
            <p className="font-serif text-[clamp(2.4rem,4vw,3.4rem)] leading-none text-ivory">2 days</p>
            <p className="mt-1 font-serif text-[clamp(2rem,3.4vw,3rem)] italic leading-none text-cranberry-bright">1 night</p>
            <p className="mt-3 text-sm text-ivory/65">Residential district conference format</p>
          </article>
          <article className="panel flex flex-col justify-end p-5">
            <p className="eyebrow">Scale</p>
            <p className="mt-2 font-serif text-3xl text-ivory">About {site.event.planningAttendance}</p>
            <p className="mt-1 text-sm text-ivory/65">delegates planned</p>
          </article>
          <Suspense fallback={<div className="panel" aria-hidden="true" />}>
            <EarlyBirdTile slabs={site.slabs} registrationOpen={site.event.registrationOpen} />
          </Suspense>
          <article className="panel flex flex-col justify-end p-5 md:col-span-4">
            <p className="eyebrow">Setting</p>
            <p className="mt-2 font-serif text-xl text-ivory md:text-2xl">{venueGlance}</p>
          </article>
        </div>
      </section>

      <HomeSlabsTimeline slabs={site.slabs} registrationOpen={site.event.registrationOpen} />

      <HostClubsSection tone="dark" />

      {showOpenPrice ? (
        <Suspense fallback={null}>
          <OpenSlabPrice slabs={site.slabs} registrationOpen={site.event.registrationOpen} />
        </Suspense>
      ) : null}

      <section className="gateway-pad py-11 md:py-14">
        <p className="eyebrow">Programme</p>
        <h2 className="section-title mt-2">Agenda, speakers, and venue</h2>
        <div className="section-rule" aria-hidden="true" />
        <p className="mt-3 max-w-2xl text-sm text-ivory/70">
          {site.speakers.length === 0 && site.sessions.length === 0 && site.venue.status !== "published"
            ? "Speakers, session timings, and the venue will be announced soon. Check back here for updates."
            : "Everything announced so far is linked below. More will be added as it is confirmed."}
        </p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          <TeaserCard href="/agenda" title="Agenda" detail={site.sessions.length === 0 ? "Coming soon" : `${site.sessions.length} published sessions`} />
          <TeaserCard href="/speakers" title="Speakers" detail={site.speakers.length === 0 ? "Coming soon" : site.speakers.map((speaker) => speaker.name).join(", ")} />
          <TeaserCard href="/venue" title="Venue" detail={venueName} />
          <TeaserCard href="/about" title="Recognition" detail="Coming soon — awards will be shared here." />
        </ul>
      </section>

      <section className="gateway-pad py-11 md:py-14">
        <div className="grid items-start gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="eyebrow">Delegate benefits</p>
            <h2 className="section-title mt-2">What registration gathers</h2>
            <div className="section-rule" aria-hidden="true" />
            <p className="mt-3 max-w-xl text-sm text-ivory/70">
              Here is what we are planning for delegates. Specific inclusions will be shared as they are confirmed.
            </p>
            <Link href="/register" className="btn mt-5 inline-flex">
              Registration opening soon
            </Link>
          </div>
          <ol className="border-t border-[rgb(198_163_107_/_.25)]">
            {site.highlights.map((item, index) => (
              <li key={item.title} className="border-b border-[rgb(198_163_107_/_.18)] py-3.5">
                <p className="text-[0.65rem] tracking-[0.14em] text-gold">{String(index + 1).padStart(2, "0")}</p>
                <h3 className="mt-0.5 text-[0.95rem] font-semibold text-ivory">{item.title}</h3>
                <p className="mt-0.5 text-sm text-ivory/70">{item.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="gateway-pad py-11 md:py-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Questions</p>
            <h2 className="section-title mt-2">Before you register</h2>
            <div className="section-rule" aria-hidden="true" />
          </div>
          <Link href="/faq" className="inline-flex min-h-11 items-center text-sm font-semibold text-ivory underline decoration-gold underline-offset-4">
            All questions
          </Link>
        </div>
        <dl className="mt-6 grid gap-3 md:grid-cols-2">
          {site.faqs.slice(0, 4).map((faq) => (
            <div key={faq.id} className="panel surface-lift p-4">
              <dt className="text-[0.95rem] font-semibold text-ivory">{faq.question}</dt>
              <dd className="mt-1.5 text-sm text-ivory/70">{faq.answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="gateway-pad py-11 md:py-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">For partners</p>
            <h2 className="section-title mt-2">Partnership categories</h2>
            <div className="section-rule" aria-hidden="true" />
          </div>
          <Link href="/sponsors" className="btn-ghost inline-flex">
            Partner with the Summit
          </Link>
        </div>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {site.sponsorTiers.map((tier) => (
            <li key={tier.id} className="panel surface-lift p-4">
              <p className="text-[0.95rem] font-semibold text-ivory">{tier.name}</p>
              <p className="mt-1 text-sm text-ivory/70">
                {tier.sponsors.length > 0 ? tier.sponsors.map((sponsor) => sponsor.name).join(", ") : "Open — partners will be announced soon."}
              </p>
            </li>
          ))}
        </ul>
        {publishedSponsors.length === 0 ? (
          <div className="mt-5 max-w-md">
            <p className="text-sm text-ivory/70">Partners will be announced here soon. Leave your email and we will let you know.</p>
            <NotifyForm topic="sponsors" targetNote={site.event.sponsorsTargetNote} />
          </div>
        ) : null}
      </section>
    </div>
  )
}

function TeaserCard({ href, title, detail }: { href: string; title: string; detail: string }) {
  return (
    <li className="panel surface-lift p-5">
      <Link href={href} className="font-serif text-xl text-ivory hover:text-cranberry-bright">
        {title}
      </Link>
      <p className="mt-1.5 text-sm text-ivory/70">{detail}</p>
    </li>
  )
}

async function EarlyBirdTile({ slabs, registrationOpen }: { slabs: PublicSlab[]; registrationOpen: boolean }) {
  await connection()
  const earlyBird = slabs.find((slab) => /early bird/i.test(slab.name))
  const open = registrationOpen
    ? activeSlabs(
        slabs.map((slab) => ({ ...slab, status: "published" as const })),
        new Date(),
      )[0]
    : null

  if (!registrationOpen) {
    return (
      <article className="panel flex flex-col justify-end p-5">
        <p className="eyebrow">First slab</p>
        <p className="mt-2 font-serif text-2xl text-ivory">{earlyBird?.name ?? "Early Bird"}</p>
        <span className="status-pill status-pill-soon mt-3 w-fit">Opening soon</span>
        <p className="mt-2 text-sm text-ivory/65">No slab is open yet.</p>
      </article>
    )
  }

  if (!open) {
    return (
      <article className="panel flex flex-col justify-end p-5">
        <p className="eyebrow">Registration</p>
        <p className="mt-2 font-serif text-2xl text-ivory">{earlyBird?.name ?? "Early Bird"}</p>
        <p className="mt-2 text-sm text-ivory/65">No slab window is open yet.</p>
      </article>
    )
  }

  const isEarlyBird = /early bird/i.test(open.name)
  return (
    <article className={`flex flex-col justify-end p-5 ${isEarlyBird ? "bg-cranberry text-ivory" : "panel text-ivory"}`}>
      <p className={`text-[0.68rem] font-semibold tracking-[0.18em] uppercase ${isEarlyBird ? "text-ivory/80" : "text-gold"}`}>Open now</p>
      <p className="mt-2 font-serif text-2xl leading-tight">{open.name}</p>
      <Link href="/register" className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold underline decoration-ivory underline-offset-4">
        Register now
      </Link>
    </article>
  )
}

async function SocialProof() {
  const proof = await loadSocialProof()
  if (!proof || !showSocialProof(proof.delegates)) return null
  return (
    <p className="gateway-pad py-3 text-center text-sm text-ivory/75">
      {proof.delegates} delegates registered · {proof.clubs} clubs
    </p>
  )
}

async function OpenSlabPrice({ slabs, registrationOpen }: { slabs: PublicSlab[]; registrationOpen: boolean }) {
  await connection()
  if (!registrationOpen) return null
  const open = activeSlabs(
    slabs.map((slab) => ({ ...slab, status: "published" as const })),
    new Date(),
  )[0]
  if (!open) return null
  return (
    <p className="gateway-pad pb-6 text-sm text-ivory">
      Open now: {open.name} · {formatInrFromPaise(open.pricePaise)}
    </p>
  )
}
