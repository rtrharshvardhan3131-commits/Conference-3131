import type { PublicSlab } from "@/domain/public-site"
import { activeSlabs } from "@/domain/slabs"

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
      <p className="mt-3 max-w-2xl text-sm text-ivory/80">
        {registrationOpen
          ? "The open slab is marked below. Complete registration to secure your seat."
          : "No slab is open yet. Early Bird opens first, then Slab 1, Slab 2, and Final. Prices will be shown when registration opens."}
      </p>
      <ol className="mt-8 grid gap-3 md:grid-cols-2">
        {slabs.map((slab) => {
          const isOpen = openId === slab.id
          return (
            <li
              key={slab.id}
              className={`panel p-4 ${isOpen ? "border-cranberry-bright bg-[rgb(210_33_99_/_.14)]" : ""}`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-ivory">{slab.name}</p>
                {isOpen ? <span className="status-pill status-pill-soon">Open now</span> : null}
                {!registrationOpen && /early bird/i.test(slab.name) ? (
                  <span className="status-pill status-pill-soon">Opening soon</span>
                ) : null}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
