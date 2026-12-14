"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { DistrictLogo } from "@/components/public/district-logo"
import { MobileNav } from "@/components/public/mobile-nav"

/** Phone-first header on every viewport: logo + menu only. */
export function SiteHeader({
  account,
  registrationOpen = false,
  registrationAccepting = false,
  registrationCtaLabel = "Registration opening soon",
  showSpeakers = false,
  showVenue = false,
  showSponsors = false,
}: {
  account: ReactNode
  registrationOpen?: boolean
  registrationAccepting?: boolean
  registrationCtaLabel?: string
  showSpeakers?: boolean
  showVenue?: boolean
  showSponsors?: boolean
}) {
  return (
    <header className="gateway-topbar sticky top-0 z-50 w-full max-w-full">
      <div className="mx-auto flex min-h-14 w-full max-w-[1100px] items-center gap-3 px-4 py-2">
        <Link href="/" className="min-w-0 flex-1" aria-label="Rotaract District 3131 home">
          <DistrictLogo priority className="h-8 w-auto max-w-[min(100%,168px)]" />
        </Link>
        <div className="shrink-0 text-sm font-semibold text-ink [&_a]:inline-flex [&_a]:min-h-12 [&_a]:items-center [&_a]:px-2 [&_a]:hover:text-cranberry-deep">
          {account}
        </div>
        <MobileNav
          registrationOpen={registrationOpen}
          registrationAccepting={registrationAccepting}
          registrationCtaLabel={registrationCtaLabel}
          showSpeakers={showSpeakers}
          showVenue={showVenue}
          showSponsors={showSponsors}
        />
      </div>
    </header>
  )
}
