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
    <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
      <div className="mx-auto w-full max-w-[34rem] rounded-[1rem] border border-[rgb(198_163_107_/_.28)] bg-[rgb(255_253_248_/_0.92)] p-3 shadow-[0_16px_40px_rgb(11_18_32_/_0.18)] backdrop-blur-md">
        <Link
          href={href}
          className={
            registrationOpen
              ? "btn flex min-h-12 w-full items-center justify-center text-base"
              : "btn-quiet flex min-h-12 w-full items-center justify-center text-base"
          }
        >
          {registrationCtaLabel}
        </Link>
      </div>
    </div>
  )
}
