"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { DistrictLogo } from "@/components/public/district-logo"
import { MobileNav } from "@/components/public/mobile-nav"
import { PrimaryLinks } from "@/components/public/primary-links"

export function SiteHeader({
  account,
  registrationOpen = false,
  showSpeakers = false,
  showVenue = false,
  showSponsors = false,
}: {
  account: ReactNode
  registrationOpen?: boolean
  showSpeakers?: boolean
  showVenue?: boolean
  showSponsors?: boolean
}) {
  const ctaHref = registrationOpen ? "/register" : "/#early-bird-alert"
  const ctaLabel = registrationOpen ? "Register now" : "Get early-bird alert"
  return (
    <header className="gateway-topbar sticky top-0 z-50 w-full max-w-full">
      <div className="flex min-h-[64px] w-full items-center gap-2 px-3 py-2 sm:gap-3 sm:px-4 lg:hidden">
        <Link href="/" className="min-w-0 flex-1" aria-label="Rotaract District 3131 home">
          <DistrictLogo priority className="h-8 w-auto max-w-[min(100%,168px)]" />
        </Link>
        <Link
          href={ctaHref}
          className={`inline-flex min-h-11 shrink-0 items-center px-3 text-sm font-semibold ${
            registrationOpen ? "btn" : "btn-quiet"
          }`}
        >
          {registrationOpen ? "Register" : "Early Bird"}
        </Link>
        <MobileNav
          account={account}
          registrationOpen={registrationOpen}
          showSpeakers={showSpeakers}
          showVenue={showVenue}
          showSponsors={showSponsors}
        />
      </div>

      <div className="hidden min-h-[68px] lg:block">
        <div className="flex min-h-[68px] items-center gap-6 px-8 py-2 xl:px-10">
          <Link href="/" className="shrink-0" aria-label="Rotaract District 3131 home">
            <DistrictLogo priority className="h-10 w-auto" />
          </Link>
          <nav className="flex min-w-0 flex-1 items-center justify-center gap-5 text-[13px] font-semibold text-ink" aria-label="Primary">
            <PrimaryLinks
              registrationOpen={registrationOpen}
              showSpeakers={showSpeakers}
              showVenue={showVenue}
              showSponsors={showSponsors}
            />
          </nav>
          <div className="flex shrink-0 items-center gap-4">
            <span className="text-sm font-semibold text-ink/75 [&_a]:text-ink [&_a]:hover:text-cranberry-deep">{account}</span>
            <Link
              href={ctaHref}
              className={registrationOpen ? "btn inline-flex min-h-11 px-4 text-sm" : "btn-quiet inline-flex min-h-11 px-4 text-sm"}
            >
              {ctaLabel}
            </Link>
          </div>
        </div>
      </div>
    </header>
  )
}
