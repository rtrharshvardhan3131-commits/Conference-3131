"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

export function RegisterBar({ registrationOpen = false }: { registrationOpen?: boolean }) {
  const pathname = usePathname()
  if (pathname.startsWith("/register")) return null
  const href = registrationOpen ? "/register" : "/#early-bird-alert"
  const label = registrationOpen ? "Register now" : "Get early-bird alert"
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
      <Link
        href={href}
        className={
          registrationOpen
            ? "btn w-full min-h-11"
            : "btn-ghost w-full min-h-11 border-ink/25 text-ink hover:border-cranberry hover:text-cranberry-deep"
        }
      >
        {label}
      </Link>
    </div>
  )
}
