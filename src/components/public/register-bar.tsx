"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

export function RegisterBar({ registrationOpen = false }: { registrationOpen?: boolean }) {
  const pathname = usePathname()
  if (pathname.startsWith("/register")) return null
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
      <Link href="/register" className={registrationOpen ? "btn w-full" : "btn-ghost w-full border-ink/25 text-ink hover:border-cranberry hover:text-cranberry-deep"}>
        {registrationOpen ? "Register now" : "Registration opening soon"}
      </Link>
    </div>
  )
}
