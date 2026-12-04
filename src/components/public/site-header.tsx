"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { DistrictLogo } from "@/components/public/district-logo"
import { MobileNav } from "@/components/public/mobile-nav"
import { PrimaryLinks } from "@/components/public/primary-links"

export function SiteHeader({
  account,
  registrationOpen = false,
}: {
  account: ReactNode
  registrationOpen?: boolean
}) {
  const registerLabel = registrationOpen ? "Register now" : "Registration opening soon"
  return (
    <header className="gateway-topbar sticky top-0 z-50 w-full max-w-full">
      <div className="flex min-h-[64px] w-full items-center gap-3 px-4 py-2 lg:hidden">
        <Link href="/" className="min-w-0 flex-1" aria-label="Rotaract District 3131 home">
          <DistrictLogo priority className="h-8 w-auto max-w-[min(100%,168px)]" />
        </Link>
        <MobileNav account={account} registrationOpen={registrationOpen} />
      </div>

      <div className="hidden min-h-[68px] lg:block">
        <div className="flex min-h-[68px] items-center gap-6 px-8 py-2 xl:px-10">
          <Link href="/" className="shrink-0" aria-label="Rotaract District 3131 home">
            <DistrictLogo priority className="h-10 w-auto" />
          </Link>
          <nav className="flex min-w-0 flex-1 items-center justify-center gap-5 text-[13px] font-semibold text-ink" aria-label="Primary">
            <PrimaryLinks />
          </nav>
          <div className="flex shrink-0 items-center gap-4">
            <span className="text-sm font-semibold text-ink/75 [&_a]:text-ink [&_a]:hover:text-cranberry-deep">{account}</span>
            <Link
              href="/register"
              className={registrationOpen ? "btn inline-flex px-4 text-sm" : "btn-quiet inline-flex px-4 text-sm"}
            >
              {registerLabel}
            </Link>
          </div>
        </div>
      </div>
    </header>
  )
}
