import { Suspense } from "react"
import { connection } from "next/server"
import { AccountLink } from "@/components/public/account-link"
import { RegisterBar } from "@/components/public/register-bar"
import { SiteFooter } from "@/components/public/site-footer"
import { RegisterFooterGate } from "@/components/public/register-footer-gate"
import { SiteHeader } from "@/components/public/site-header"
import { registrationCta } from "@/domain/slabs"
import { getCachedPublicSite } from "@/server/content"

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  await connection()
  const site = await getCachedPublicSite()
  const showSpeakers = site.speakers.length > 0
  const showVenue = site.venue.status === "published" && Boolean(site.venue.name)
  const showSponsors = site.sponsorTiers.some((tier) => tier.sponsors.length > 0)
  const cta = registrationCta({
    registrationOpen: site.event.registrationOpen,
    slabs: site.slabs,
    now: new Date(),
  })

  return (
    <div className="flex min-h-[100dvh] w-full min-w-0 max-w-full flex-col">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-ivory focus:px-4 focus:py-2 focus:text-navy">
        Skip to content
      </a>
      <SiteHeader
        registrationOpen={site.event.registrationOpen}
        registrationAccepting={cta.accepting}
        registrationCtaLabel={cta.label}
        showSpeakers={showSpeakers}
        showVenue={showVenue}
        showSponsors={showSponsors}
        account={
          <Suspense fallback={null}>
            <AccountLink />
          </Suspense>
        }
      />
      {site.unavailable ? (
        <p className="border-b border-line bg-navy px-5 py-3 text-center text-sm text-ivory" role="status">
          We&apos;re having a little trouble loading the latest updates, so some details may be slightly out of date. Registration can&apos;t be completed right now. Please check back in a few minutes.
        </p>
      ) : !site.configured ? (
        <p className="border-b border-line bg-navy px-5 py-2 text-center text-sm text-ivory/80">
          You&apos;re viewing our core conference information. Registration and live updates will be available shortly.
        </p>
      ) : null}
      <main id="content" className="w-full min-w-0 max-w-full flex-1 pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
        {children}
      </main>
      <RegisterBar registrationOpen={cta.accepting} registrationCtaLabel={cta.label} />
      <RegisterFooterGate>
        <SiteFooter
          site={site}
          showSpeakers={showSpeakers}
          showVenue={showVenue}
          showSponsors={showSponsors}
        />
      </RegisterFooterGate>
    </div>
  )
}
