"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"

const HIDE_PATHS = ["/register", "/contact", "/login"]

export function RegisterBar({ registrationOpen = false }: { registrationOpen?: boolean }) {
  const pathname = usePathname()
  const [formInView, setFormInView] = useState(false)
  const hideByPath = HIDE_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))

  useEffect(() => {
    if (hideByPath) return
    const target = document.getElementById("early-bird-alert")
    if (!target) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        setFormInView(Boolean(entry?.isIntersecting))
      },
      { rootMargin: "-10% 0px -20% 0px", threshold: 0.15 },
    )
    observer.observe(target)
    return () => {
      observer.disconnect()
    }
  }, [pathname, hideByPath])

  if (hideByPath || formInView) return null

  const href = registrationOpen ? "/register" : "/#early-bird-alert"
  const label = registrationOpen ? "Register now" : "Get early-bird alert"

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto w-full max-w-[34rem]">
        <Link href={href} className="btn flex min-h-12 w-full items-center justify-center text-base">
          {label}
        </Link>
      </div>
    </div>
  )
}
