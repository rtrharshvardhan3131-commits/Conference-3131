"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { primaryNav } from "@/components/public/nav"

function current(pathname: string, href: string) {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function PrimaryLinks({
  registrationOpen = false,
  showSpeakers = false,
  showVenue = false,
  showSponsors = false,
}: {
  registrationOpen?: boolean
  showSpeakers?: boolean
  showVenue?: boolean
  showSponsors?: boolean
}) {
  const pathname = usePathname()
  const items = primaryNav.filter((item) => {
    if (item.href === "/") return false
    if (item.href === "/speakers") return showSpeakers
    if (item.href === "/venue") return showVenue
    if (item.href === "/sponsors") return showSponsors
    return true
  })

  return (
    <>
      {items.map((item) => {
        const active = current(pathname, item.href)
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex min-h-11 items-center ${active ? "text-cranberry-deep" : "text-ink hover:text-navy"}`}
          >
            {item.label}
          </Link>
        )
      })}
      {registrationOpen ? (
        <Link
          href="/register/status"
          aria-current={current(pathname, "/register/status") ? "page" : undefined}
          className={`inline-flex min-h-11 items-center ${current(pathname, "/register/status") ? "text-cranberry-deep" : "text-ink hover:text-navy"}`}
        >
          My registration
        </Link>
      ) : (
        <Link href="/#early-bird-alert" className="inline-flex min-h-11 items-center text-ink hover:text-navy">
          Early Bird alert
        </Link>
      )}
    </>
  )
}
