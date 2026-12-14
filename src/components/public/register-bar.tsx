"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

const HIDE_PATHS = ["/register", "/contact", "/login"]

export function RegisterBar({
  registrationOpen = false,
  registrationCtaLabel = "Registration opening soon",
}: {
  registrationOpen?: boolean
  registrationCtaLabel?: string
}) {
  const pathname = usePathname()
  if (HIDE_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return null

  const href = "/register"

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto w-full max-w-[34rem]">
        <Link
          href={href}
          className={
            registrationOpen
              ? "btn flex min-h-12 w-full items-center justify-center text-base"
              : "btn-ghost flex min-h-12 w-full items-center justify-center border-ink/25 text-base text-ink hover:border-cranberry hover:text-cranberry-deep"
          }
        >
          {registrationCtaLabel}
        </Link>
      </div>
    </div>
  )
}
