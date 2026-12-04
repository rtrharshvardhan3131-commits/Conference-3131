import type { PublicSlab } from "@/domain/public-site"
import { activeSlabs } from "@/domain/slabs"

function slabStatus(
  slab: PublicSlab,
  registrationOpen: boolean,
  openId: string | null,
): "open" | "opening_soon" | "scheduled" {
  if (registrationOpen && openId === slab.id) return "open"
  if (!registrationOpen && /early bird/i.test(slab.name)) return "opening_soon"
  return "scheduled"
}

export function HomeSlabsTimeline({
  slabs,
  registrationOpen,
}: {
  slabs: PublicSlab[]
  registrationOpen: boolean
}) {
  const open = registrationOpen
    ? activeSlabs(
        slabs.map((slab) => ({ ...slab, status: "published" as const })),
        new Date(),
      )[0]
    : null
  const openId = open?.id ?? null

  return (
    <section className="gateway-pad py-11 md:py-14">
      <p className="eyebrow">Fees</p>
      <h2 className="section-title mt-2">Registration slabs</h2>
      <div className="section-rule" aria-hidden="true" />
      <p className="mt-3 max-w-2xl text-sm text-ivory/70">
        {registrationOpen
          ? "Names only. The open fee is confirmed on the registration form."
          : "No slab is open yet. Early Bird opens first, then Slab 1, Slab 2, and Final."}
      </p>
      <ol className="relative mt-8 grid gap-5 md:grid-cols-4 md:gap-0">
        <div className="pointer-events-none absolute top-3 right-0 left-0 hidden h-px bg-[rgb(198_163_107_/_.35)] md:block" aria-hidden="true" />
        {slabs.map((slab) => {
          const status = slabStatus(slab, registrationOpen, openId)
          return (
            <li key={slab.id} className="relative flex flex-col items-start md:items-center md:px-3">
              <span
                className={`relative z-10 inline-block h-3 w-3 border-2 ${
                  status === "scheduled" ? "border-gold bg-navy" : "border-cranberry bg-cranberry"
                }`}
                aria-hidden="true"
              />
              <p className="mt-3 text-sm font-semibold text-ivory">{slab.name}</p>
              {status === "open" ? (
                <span className="status-pill status-pill-soon mt-2">Open now</span>
              ) : status === "opening_soon" ? (
                <span className="status-pill status-pill-soon mt-2">Opening soon</span>
              ) : (
                <span className="status-pill mt-2">Scheduled</span>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
