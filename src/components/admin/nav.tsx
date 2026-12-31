"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

type NavIcon =
  | "dashboard"
  | "analytics"
  | "registrations"
  | "search"
  | "alerts"
  | "duplicates"
  | "documents"
  | "payments"
  | "checkin"
  | "tshirts"
  | "clubs"
  | "zones"
  | "firstSlab"
  | "council"
  | "host"
  | "agenda"
  | "speakers"
  | "sponsors"
  | "venue"
  | "announcements"
  | "content"
  | "slabs"
  | "offers"
  | "communications"
  | "enquiries"
  | "exports"
  | "audit"
  | "settings"

const iconPaths: Record<NavIcon, string> = {
  dashboard: "M3 3h8v8H3V3zm10 0h8v5h-8V3zM3 13h5v8H3v-8zm7 0h11v8H10v-8z",
  analytics: "M4 19V9m5 10V5m5 14v-7m5 7V3",
  registrations: "M16 11c1.66 0 3-1.57 3-3.5S17.66 4 16 4s-3 1.57-3 3.5 1.34 3.5 3 3.5zM8 11c1.66 0 3-1.57 3-3.5S9.66 4 8 4 5 5.57 5 7.5 6.34 11 8 11zm0 2c-2.67 0-8 1.34-8 4v2h10v-2c0-2.66-5.33-4-8-4zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.95v2h8v-2c0-2.66-5.33-4-8-4z",
  search: "M11 4a7 7 0 015.2 11.7l3.5 3.5-1.4 1.4-3.5-3.5A7 7 0 1111 4zm0 2a5 5 0 100 10 5 5 0 000-10z",
  alerts: "M12 3l9 16H3L12 3zm0 5v5m0 3h.01",
  duplicates: "M8 7h11v11H8V7zm-3 3h2v9h9v2H5V10z",
  documents: "M7 3h7l5 5v13H7V3zm7 0v5h5",
  payments: "M3 7h18v10H3V7zm0 3h18M7 15h3",
  checkin: "M9 11l3 3L22 4M3 12a9 9 0 1018 0 9 9 0 00-18 0z",
  tshirts: "M8 4l-4 3v4l3-1v10h10V10l3 1V7l-4-3-2 2h-2L8 4z",
  clubs: "M4 20V10l8-6 8 6v10H4zm4 0v-6h8v6",
  zones: "M4 10l8-7 8 7v9H4v-9zm5 9v-5h6v5",
  firstSlab: "M4 5h16v4H4V5zm0 6h16v4H4v-4zm0 6h10v3H4v-3z",
  council: "M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7l8-4z",
  host: "M5 20V8l7-4 7 4v12H5zm4-2h6v-5H9v5z",
  agenda: "M7 3v2M17 3v2M4 8h16M6 5h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2z",
  speakers: "M12 3a4 4 0 014 4v4a4 4 0 11-8 0V7a4 4 0 014-4zm-7 14a7 7 0 0114 0v2H5v-2z",
  sponsors: "M12 2l3 7h7l-5.5 4.5L19 21l-7-4-7 4 2.5-7.5L2 9h7l3-7z",
  venue: "M12 2C8 2 5 5.2 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.8-3-7-7-7zm0 9.5A2.5 2.5 0 1112 6a2.5 2.5 0 010 5.5z",
  announcements: "M4 10v4h3l5 4V6l-5 4H4zm12.5 2a2.5 2.5 0 000-5M18 17a6 6 0 000-10",
  content: "M5 4h14v16H5V4zm3 4h8M8 12h8M8 16h5",
  slabs: "M4 6h16v4H4V6zm0 6h16v4H4v-4zm0 6h16v2H4v-2z",
  offers: "M12 2l2.4 7.2H22l-6 4.8 2.3 7L12 16.8 5.7 21 8 14 2 9.2h7.6L12 2z",
  communications: "M4 5h16v11H8l-4 4V5z",
  enquiries: "M4 5h16v14H4V5zm3 4h10M7 13h7",
  exports: "M12 3v10m0 0l-4-4m4 4l4-4M5 17h14v4H5v-4z",
  audit: "M9 5H5v14h14v-4M14 5h5v5M20 4L9 15",
  settings: "M12 8a4 4 0 100 8 4 4 0 000-8zm8.5 4a1.5 1.5 0 01.1.6l1.7 1.3-1.6 2.8-2-.5a6.8 6.8 0 01-1 .6l-.3 2.1h-3.2l-.3-2.1a6.8 6.8 0 01-1-.6l-2 .5-1.6-2.8 1.7-1.3a1.5 1.5 0 010-1.2L6.6 9.5l1.6-2.8 2 .5a6.8 6.8 0 011-.6l.3-2.1h3.2l.3 2.1a6.8 6.8 0 011 .6l2-.5 1.6 2.8-1.7 1.3c.1.2.1.4.1.6z",
}

function NavGlyph({ name }: { name: NavIcon }) {
  return (
    <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d={iconPaths[name]} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const iconByHref: Record<string, NavIcon> = {
  "/admin": "dashboard",
  "/admin/analytics": "analytics",
  "/admin/registrations": "registrations",
  "/admin/search": "search",
  "/admin/alerts": "alerts",
  "/admin/duplicates": "duplicates",
  "/admin/documents": "documents",
  "/admin/payments": "payments",
  "/admin/check-in": "checkin",
  "/admin/tshirts": "tshirts",
  "/admin/clubs": "clubs",
  "/admin/zones": "zones",
  "/admin/first-slab": "firstSlab",
  "/admin/council": "council",
  "/admin/host-clubs": "host",
  "/admin/agenda": "agenda",
  "/admin/speakers": "speakers",
  "/admin/sponsors": "sponsors",
  "/admin/venue": "venue",
  "/admin/announcements": "announcements",
  "/admin/content": "content",
  "/admin/slabs": "slabs",
  "/admin/offers": "offers",
  "/admin/communications": "communications",
  "/admin/enquiries": "enquiries",
  "/admin/exports": "exports",
  "/admin/reports": "analytics",
  "/admin/audit-logs": "audit",
  "/admin/settings": "settings",
}

export function AdminNav({ links }: { links: { href: string; label: string }[] }) {
  const pathname = usePathname()
  const groups = [
    {
      label: "Monitor",
      hrefs: [
        "/admin",
        "/admin/analytics",
        "/admin/registrations",
        "/admin/search",
        "/admin/alerts",
        "/admin/duplicates",
        "/admin/documents",
        "/admin/payments",
        "/admin/check-in",
      ],
    },
    {
      label: "Breakdowns",
      hrefs: ["/admin/first-slab", "/admin/tshirts", "/admin/clubs", "/admin/zones", "/admin/council", "/admin/host-clubs"],
    },
    {
      label: "Programme",
      hrefs: ["/admin/agenda", "/admin/speakers", "/admin/sponsors", "/admin/venue", "/admin/announcements", "/admin/content"],
    },
    {
      label: "Desk",
      hrefs: [
        "/admin/slabs",
        "/admin/offers",
        "/admin/exports",
        "/admin/communications",
        "/admin/enquiries",
        "/admin/reports",
        "/admin/audit-logs",
        "/admin/settings",
      ],
    },
  ]
  return (
    <div className="grid gap-5">
      {groups.map((group) => {
        const items = links.filter((link) => group.hrefs.includes(link.href))
        if (items.length === 0) return null
        return (
          <div key={group.label}>
            <p className="px-4 text-[0.65rem] tracking-[0.18em] text-gold/80 uppercase">{group.label}</p>
            <ul className="mt-2 grid gap-1 px-2">
              {items.map((link) => {
                const active = link.href === "/admin" ? pathname === "/admin" : pathname === link.href || pathname.startsWith(`${link.href}/`)
                const icon = iconByHref[link.href] ?? "dashboard"
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                        active
                          ? "bg-white/10 text-gold shadow-[inset_3px_0_0_0_rgb(198_163_107)]"
                          : "text-ivory/70 hover:bg-white/5 hover:text-ivory"
                      }`}
                    >
                      <NavGlyph name={icon} />
                      <span>{link.label}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </div>
  )
}
