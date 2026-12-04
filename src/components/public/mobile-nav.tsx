"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useId, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { primaryNav } from "@/components/public/nav"

function moreLinks(registrationOpen: boolean) {
  const links = [
    { href: "/contact", label: "Contact" },
    { href: "/faq", label: "FAQ" },
    { href: "/privacy", label: "Privacy Policy" },
    { href: "/terms", label: "Terms and Conditions" },
    { href: "/refunds", label: "Refund and Cancellation Policy" },
    { href: "/accessibility", label: "Accessibility" },
  ]
  if (registrationOpen) {
    links.unshift({ href: "/register/status", label: "My registration" })
  }
  return links
}

function pathOf(href: string) {
  const path = href.split("#")[0]?.split("?")[0] || "/"
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path
}

function subscribe() {
  return () => {}
}

export function MobileNav({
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
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [menuPath, setMenuPath] = useState(pathname)
  const mounted = useSyncExternalStore(subscribe, () => true, () => false)
  const panelId = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const ignoreOpen = useRef(false)
  const menuEntry = useRef(false)
  const ctaHref = registrationOpen ? "/register" : "/#early-bird-alert"
  const ctaLabel = registrationOpen ? "Register now" : "Get early-bird alert"

  if (pathname !== menuPath) {
    setMenuPath(pathname)
    if (open) setOpen(false)
  }

  useEffect(() => {
    function onPop() {
      if (!menuEntry.current) return
      menuEntry.current = false
      setOpen(false)
    }
    window.addEventListener("popstate", onPop)
    return () => window.removeEventListener("popstate", onPop)
  }, [])

  useEffect(() => {
    if (!open) return
    const pathAtOpen = window.location.pathname
    const scrollY = window.scrollY
    const body = document.body
    const previous = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
    }
    body.style.position = "fixed"
    body.style.top = `-${scrollY}px`
    body.style.left = "0"
    body.style.right = "0"
    body.style.width = "100%"

    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return
      closeMenu(false)
      buttonRef.current?.focus()
    }
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("keydown", onKey)
      body.style.position = previous.position
      body.style.top = previous.top
      body.style.left = previous.left
      body.style.right = previous.right
      body.style.width = previous.width
      if (window.location.pathname === pathAtOpen) window.scrollTo(0, scrollY)
    }
  }, [open])

  function closeMenu(fromPop: boolean) {
    ignoreOpen.current = true
    setOpen(false)
    window.setTimeout(() => {
      ignoreOpen.current = false
    }, 700)
    if (!fromPop && menuEntry.current) {
      menuEntry.current = false
      window.history.back()
      return
    }
    menuEntry.current = false
  }

  function openMenu() {
    if (ignoreOpen.current || open) return
    setOpen(true)
    if (!menuEntry.current) {
      window.history.pushState({ sovereignMenu: true }, "")
      menuEntry.current = true
    }
  }

  function onMenuClickCapture(event: MouseEvent<HTMLElement>) {
    const anchor = (event.target as Element | null)?.closest("a")
    if (!anchor) return
    const href = anchor.getAttribute("href")
    if (!href) return
    const internal = href.startsWith("/")
    if (!internal) {
      menuEntry.current = false
      ignoreOpen.current = true
      setOpen(false)
      window.setTimeout(() => {
        ignoreOpen.current = false
      }, 700)
      return
    }
    if (pathOf(href) === pathname && !href.includes("#")) {
      event.preventDefault()
      event.stopPropagation()
      closeMenu(false)
      return
    }
    document.body.style.position = ""
    document.body.style.top = ""
    document.body.style.left = ""
    document.body.style.right = ""
    document.body.style.width = ""
    menuEntry.current = false
    ignoreOpen.current = true
    setOpen(false)
    window.setTimeout(() => {
      ignoreOpen.current = false
    }, 700)
  }

  function itemClass(href: string) {
    const current = pathOf(href) === pathname
    return `flex min-h-12 touch-manipulation items-center border-b border-[rgb(198_163_107_/_.2)] py-3.5 text-base font-semibold ${
      current ? "text-cranberry-bright" : "text-ivory"
    }`
  }

  const navItems = primaryNav.filter((item) => {
    if (item.href === "/") return false
    if (item.href === "/speakers") return showSpeakers
    if (item.href === "/venue") return showVenue
    if (item.href === "/sponsors") return showSponsors
    return true
  })

  const panel = (
    <nav
      id={panelId}
      className="fixed inset-0 z-[80] flex h-[100dvh] max-h-[100dvh] flex-col bg-navy text-ivory"
      aria-label="Site menu"
      onClickCapture={onMenuClickCapture}
    >
      <div className="flex items-center justify-between border-b border-[rgb(198_163_107_/_.3)] px-4 py-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <p className="text-sm font-semibold tracking-[0.14em] text-gold uppercase">Menu</p>
        <button
          type="button"
          className="inline-flex h-12 min-w-12 touch-manipulation items-center justify-center border border-[rgb(198_163_107_/_.5)] px-4 text-sm font-semibold"
          onClick={() => closeMenu(false)}
        >
          Close
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4">
        {navItems.map((item) => (
          <Link key={item.href} href={item.href} aria-current={pathOf(item.href) === pathname ? "page" : undefined} className={itemClass(item.href)}>
            {item.label}
          </Link>
        ))}
        {account ? (
          <div className="border-b border-[rgb(198_163_107_/_.2)] text-base text-ivory [&_a]:flex [&_a]:min-h-12 [&_a]:w-full [&_a]:touch-manipulation [&_a]:items-center [&_a]:py-3.5 [&_a]:font-semibold">
            {account}
          </div>
        ) : null}
        {moreLinks(registrationOpen).map((item) => (
          <Link key={item.href} href={item.href} aria-current={pathOf(item.href) === pathname ? "page" : undefined} className={itemClass(item.href)}>
            {item.label}
          </Link>
        ))}
      </div>
      <div className="border-t border-[rgb(198_163_107_/_.3)] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Link href={ctaHref} className="btn flex min-h-12 w-full items-center justify-center text-base">
          {ctaLabel}
        </Link>
      </div>
    </nav>
  )

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="inline-flex h-12 min-h-12 min-w-12 touch-manipulation items-center justify-center border border-ink px-4 text-sm font-semibold text-ink"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label="Open menu"
        onClick={openMenu}
      >
        Menu
      </button>
      {open && mounted ? createPortal(panel, document.body) : null}
    </>
  )
}
