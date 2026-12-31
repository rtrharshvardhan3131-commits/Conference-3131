import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { Suspense } from "react"
import { connection } from "next/server"
import { HomeHero } from "@/components/public/home-hero"
import { HomeSlabsTimeline } from "@/components/public/home-slabs-timeline"
import { HostClubsSection } from "@/components/public/host-clubs"
import { showSocialProof } from "@/domain/experience"
import { formatInrFromPaise } from "@/domain/money"
import type { PublicSlab, PublicSite } from "@/domain/public-site"
import { findOpeningSlab, isOpeningSlab } from "@/domain/registration-offer"
import { activeSlabs, isEarlyBirdSlab, isPreEarlyBirdSlab, publicSlabCardState, registrationCta } from "@/domain/slabs"
import { appUrl } from "@/lib/env"
import { formatEventRange } from "@/lib/format"
import { getCachedPublicSite } from "@/server/content"
import { loadSocialProof } from "@/server/social-proof"

export const metadata: Metadata = {
  title: { absolute: "The SOVEREIGN Summit" },
  description: "Two Days. One Summit. A District United. Rotaract District 3131 conference · 13–14 February 2027.",
}

export default async function HomePage() {
  await connection()
  const now = new Date()
  const site = await getCachedPublicSite()
  const publishedSponsors = site.sponsorTiers.filter((tier) => tier.sponsors.length > 0)
  const venuePublished = site.venue.status === "published" && Boolean(site.venue.name)
  const venueGlance = venuePublished ? site.venue.name! : site.venue.region
  const jsonLd = eventJsonLd(site)
  const cta = registrationCta({
    registrationOpen: site.event.registrationOpen,
    slabs: site.slabs,
    now,
  })

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <HomeHero
        tagline={site.event.tagline}
        dates={formatEventRange(site.event.startDate, site.event.endDate)}
        durationLabel={site.event.durationLabel}
        registrationOpen={cta.accepting}
        registrationCtaLabel={cta.label}
        hasAgenda={site.sessions.length > 0}
        startDate={site.event.startDate}
        endDate={site.event.endDate}
        timeZone={site.event.timezone}
        shareUrl={appUrl()}
      />

      <Suspense fallback={null}>
        <SocialProof />
      </Suspense>

      <section className="gateway-pad py-14 md:py-20">
        <p className="eyebrow">At a glance</p>
        <h2 className="section-title mt-2">The district, gathered</h2>
        <div className="section-rule" aria-hidden="true" />
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <article className="panel surface-lift flex flex-col justify-end p-5 sm:p-6">
            <p className="font-serif text-[clamp(2.2rem,8vw,3.25rem)] leading-none text-ivory">2 days</p>
            <p className="mt-1 font-serif text-[clamp(1.85rem,7vw,2.75rem)] italic leading-none text-cranberry-bright">1 night</p>
            <p className="mt-4 text-sm leading-relaxed text-ivory/80">Residential district conference format</p>
          </article>
          <article className="panel surface-lift flex flex-col justify-end p-5 sm:p-6">
            <p className="eyebrow">Scale</p>
            <p className="mt-3 font-serif text-3xl text-ivory sm:text-4xl">About {site.event.planningAttendance}</p>
            <p className="mt-2 text-sm text-ivory/80">delegates planned</p>
          </article>
          <Suspense fallback={<div className="panel min-h-40" aria-hidden="true" />}>
            <EarlyBirdTile slabs={site.slabs} registrationOpen={site.event.registrationOpen} />
          </Suspense>
          {venueGlance ? (
            <article className="panel surface-lift flex flex-col justify-end p-5 sm:p-6 md:col-span-2">
              <p className="eyebrow">Setting</p>
              <p className="mt-3 font-serif text-xl text-ivory sm:text-3xl">{venueGlance}</p>
            </article>
          ) : null}
        </div>
      </section>

      <HomeSlabsTimeline slabs={site.slabs} registrationOpen={site.event.registrationOpen} />

      <section className="gateway-pad py-14 md:py-20">
        <div className="grid items-start gap-8 md:grid-cols-2 md:gap-12">
          <div>
            <p className="eyebrow">Delegate benefits</p>
            <h2 className="section-title mt-2">What registration gathers</h2>
            <div className="section-rule" aria-hidden="true" />
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-ivory/80 sm:text-base">
              Here is what we are planning for delegates. Specific inclusions will be shared as they are confirmed.
            </p>
            <Link
              href="/register"
              className={
                cta.accepting
                  ? "btn mt-6 flex min-h-12 w-full items-center justify-center text-base sm:inline-flex sm:w-auto"
                  : "btn-ghost mt-6 flex min-h-12 w-full items-center justify-center text-base sm:inline-flex sm:w-auto"
              }
            >
              {cta.label}
            </Link>
          </div>
          <ol className="rounded-[1rem] border border-[rgb(198_163_107_/_.2)] bg-[rgb(18_28_46_/_0.55)] px-5">
            {site.highlights.map((item, index) => (
              <li key={item.title} className="border-b border-[rgb(198_163_107_/_.16)] py-4 last:border-b-0">
                <p className="text-[0.65rem] tracking-[0.14em] text-gold">{String(index + 1).padStart(2, "0")}</p>
                <h3 className="mt-1 text-[1rem] font-semibold text-ivory">{item.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ivory/80">{item.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <HostClubsSection tone="dark" />

      {site.speakers.length > 0 ? (
        <section className="gateway-pad py-11 md:py-14">
          <p className="eyebrow">Line-up</p>
          <h2 className="section-title mt-2">Speakers</h2>
          <div className="section-rule" aria-hidden="true" />
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {site.speakers.map((speaker) => (
              <li key={speaker.id} className="panel p-4">
                {speaker.photoUrl ? (
                  <Image
                    src={speaker.photoUrl}
                    alt={speaker.name}
                    width={480}
                    height={600}
                    sizes="(max-width: 1024px) 45vw, 280px"
                    className="mb-3 h-40 w-full object-cover"
                  />
                ) : null}
                <h3 className="font-serif text-2xl text-ivory">{speaker.name}</h3>
                <p className="mt-1 text-sm text-ivory/80">
                  {speaker.designation}
                  {speaker.organization ? `, ${speaker.organization}` : ""}
                </p>
              </li>
            ))}
          </ul>
          <Link href="/speakers" className="btn-ghost mt-6 inline-flex min-h-11">
            All speakers
          </Link>
        </section>
      ) : null}

      <section className="gateway-pad py-14 md:py-20">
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
        <dl className="mt-8 grid gap-4 md:grid-cols-2">
          {site.faqs.slice(0, 4).map((faq) => (
            <div key={faq.id} className="panel surface-lift p-5">
              <dt className="text-[1rem] font-semibold text-ivory">{faq.question}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-ivory/80">{faq.answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="gateway-pad py-14 md:py-20">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">For partners</p>
            <h2 className="section-title mt-2">{publishedSponsors.length > 0 ? "Our partners" : "Partnerships"}</h2>
            <div className="section-rule" aria-hidden="true" />
          </div>
          <Link href="/sponsors" className="btn-ghost inline-flex min-h-11">
            Partner with the Summit
          </Link>
        </div>
        {publishedSponsors.length > 0 ? (
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {publishedSponsors.map((tier) => (
              <li key={tier.id} className="panel surface-lift p-5">
                <p className="text-[1rem] font-semibold text-ivory">{tier.name}</p>
                <p className="mt-2 text-sm leading-relaxed text-ivory/80">{tier.sponsors.map((sponsor) => sponsor.name).join(", ")}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 text-sm leading-relaxed text-ivory/80">
            Interested in partnering with the Summit?{" "}
            <Link href="/sponsors" className="font-semibold text-gold underline underline-offset-4">
              Visit the partners page
            </Link>
            .
          </p>
        )}
      </section>
    </div>
  )
}

function eventJsonLd(site: PublicSite) {
  const venuePublished = site.venue.status === "published" && site.venue.name
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: site.event.name,
    startDate: site.event.startDate,
    endDate: site.event.endDate,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    description: site.event.tagline,
    organizer: {
      "@type": "Organization",
      name: "Rotaract District 3131",
    },
    ...(venuePublished
      ? {
          location: {
            "@type": "Place",
            name: site.venue.name,
            address: site.venue.address ?? undefined,
          },
        }
      : {}),
  }
}

async function EarlyBirdTile({ slabs, registrationOpen }: { slabs: PublicSlab[]; registrationOpen: boolean }) {
  await connection()
  const now = new Date()
  const preEarly = slabs.find((slab) => isPreEarlyBirdSlab(slab))
  const earlyBird = slabs.find((slab) => isEarlyBirdSlab(slab))
  const opening = findOpeningSlab(slabs)
  const open = registrationOpen
    ? activeSlabs(
        slabs.map((slab) => ({ ...slab, status: "published" as const })),
        now,
      ).find((slab) => isOpeningSlab(slab) || isEarlyBirdSlab(slab))
    : null
  const featured = opening ?? earlyBird
  const featuredState = featured
    ? publicSlabCardState(featured, { registrationOpen, now })
    : "soon"
  const priceLabel = featured ? formatInrFromPaise(featured.pricePaise) : formatInrFromPaise(199900)
  const preEarlyPrice = formatInrFromPaise(preEarly?.pricePaise ?? 119900)

  if (featuredState === "open" && open) {
    return (
      <article className="flex flex-col justify-end rounded-[1rem] bg-gradient-to-br from-cranberry to-cranberry-deep p-6 text-white shadow-[0_18px_40px_rgb(210_33_99_/_0.25)]">
        <p className="text-[0.68rem] font-semibold tracking-[0.18em] text-white/85 uppercase">Open now</p>
        <p className="mt-3 font-serif text-2xl leading-tight sm:text-3xl">{open.name}</p>
        <p className="mt-2 font-serif text-xl">{formatInrFromPaise(open.pricePaise)}</p>
        <p className="mt-2 text-sm text-white/80">
          {isOpeningSlab(open)
            ? "Open for Rotaractors and Rotarians until 100 places."
            : `Pre Early Bird closed at ${preEarlyPrice}`}
        </p>
        <Link href="/register" className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold underline decoration-ivory underline-offset-4">
          Register now
        </Link>
      </article>
    )
  }

  if (featuredState === "closed") {
    return (
      <article className="panel flex flex-col justify-end p-5">
        <p className="eyebrow">{featured?.name ?? "First Slab"}</p>
        <p className="mt-2 font-serif text-2xl text-ivory">{featured?.name ?? "First Slab"}</p>
        <p className="mt-2 font-serif text-xl text-gold">{priceLabel}</p>
        <span className="status-pill status-pill-soon mt-3 w-fit">Closed</span>
        <p className="mt-2 text-sm text-ivory/80">This window is closed. Check Fees for the next slab.</p>
      </article>
    )
  }

  return (
    <article className="panel flex flex-col justify-end p-5">
      <p className="eyebrow">{featured?.name ?? "First Slab"}</p>
      <p className="mt-2 font-serif text-2xl text-ivory">{featured?.name ?? "First Slab"}</p>
      <p className="mt-2 font-serif text-xl text-gold">{priceLabel}</p>
      <span className="status-pill status-pill-soon mt-3 w-fit">Opening soon</span>
      <p className="mt-2 text-sm text-ivory/80">Early Bird closed. First Slab at {priceLabel} is next.</p>
    </article>
  )
}

async function SocialProof() {
  const proof = await loadSocialProof()
  if (!proof || !showSocialProof(proof.delegates)) return null
  return (
    <p className="gateway-pad py-3 text-center text-sm text-ivory/80">
      {proof.delegates} delegates registered · {proof.clubs} clubs
    </p>
  )
}
