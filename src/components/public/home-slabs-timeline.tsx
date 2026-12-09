import { connection } from "next/server"
import type { PublicSlab } from "@/domain/public-site"
import { formatInrFromPaise } from "@/domain/money"
import { activeSlabs, isEarlyBirdSlab } from "@/domain/slabs"

function showPriceOnHome() {
  return process.env.NEXT_PUBLIC_SHOW_PRICE_ON_HOME === "true"
}

export async function HomeSlabsTimeline({
  slabs,
  registrationOpen,
}: {
  slabs: PublicSlab[]
  registrationOpen: boolean
}) {
  await connection()
  const now = new Date()
  const open = registrationOpen
    ? activeSlabs(
        slabs.map((slab) => ({ ...slab, status: "published" as const })),
        now,
      )[0]
    : null
  const earlyBird = slabs.find((slab) => isEarlyBirdSlab(slab)) ?? open
  const visible = open ? [open] : earlyBird ? [earlyBird] : []
  const showPrice = showPriceOnHome()

  return (
    <section className="gateway-pad py-11 md:py-14">
      <p className="eyebrow">Fees</p>
      <h2 className="section-title mt-2">Early Bird registration</h2>
      <div className="section-rule" aria-hidden="true" />
      <p className="mt-3 max-w-2xl text-sm text-ivory/80">
        {registrationOpen && open
          ? "Early Bird is open now. Complete registration to secure your seat."
          : "Early Bird opens first. Prices appear when registration is open."}
      </p>
      <ol className="mt-8 grid gap-3 md:grid-cols-2">
        {visible.map((slab) => {
          const isOpen = open?.id === slab.id
          return (
            <li
              key={slab.id}
              className={`panel p-4 ${isOpen ? "border-cranberry-bright bg-[rgb(210_33_99_/_.14)]" : ""}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-ivory">{slab.name}</p>
                  {showPrice ? (
                    <p className="mt-2 font-serif text-2xl text-ivory">{formatInrFromPaise(slab.pricePaise)}</p>
                  ) : null}
                </div>
                {isOpen ? <span className="status-pill status-pill-soon">Open now</span> : null}
                {!registrationOpen ? <span className="status-pill status-pill-soon">Opening soon</span> : null}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
