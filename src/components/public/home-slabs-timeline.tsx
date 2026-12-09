import { connection } from "next/server"
import type { PublicSlab } from "@/domain/public-site"
import { formatInrFromPaise } from "@/domain/money"
import { activeSlabs, isEarlyBirdSlab, isPreEarlyBirdSlab } from "@/domain/slabs"

const PRE_EARLY_FALLBACK = {
  id: "pre-early-bird-fallback",
  name: "Pre Early Bird",
  pricePaise: 119900,
} as const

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
  const preEarly =
    slabs.find((slab) => isPreEarlyBirdSlab(slab)) ??
    ({
      id: PRE_EARLY_FALLBACK.id,
      name: PRE_EARLY_FALLBACK.name,
      description: "",
      benefits: [],
      pricePaise: PRE_EARLY_FALLBACK.pricePaise,
      startsAt: "",
      endsAt: null,
      quantityLimit: null,
      quantitySold: 0,
      sortOrder: 0,
    } satisfies PublicSlab)
  const earlyBird = slabs.find((slab) => isEarlyBirdSlab(slab)) ?? open

  const cards: Array<{
    key: string
    name: string
    pricePaise: number
    state: "closed" | "open" | "soon"
  }> = [
    {
      key: preEarly.id,
      name: preEarly.name,
      pricePaise: preEarly.pricePaise,
      state: "closed",
    },
  ]

  if (earlyBird) {
    const earlyOpen = open?.id === earlyBird.id
    cards.push({
      key: earlyBird.id,
      name: earlyBird.name,
      pricePaise: earlyBird.pricePaise,
      state: earlyOpen ? "open" : registrationOpen ? "soon" : "soon",
    })
  }

  return (
    <section className="gateway-pad py-11 md:py-14">
      <p className="eyebrow">Fees</p>
      <h2 className="section-title mt-2">Registration windows</h2>
      <div className="section-rule" aria-hidden="true" />
      <p className="mt-3 max-w-2xl text-sm text-ivory/80">
        {registrationOpen && open
          ? "Pre Early Bird has closed. Early Bird is open now — register to secure your seat."
          : "Pre Early Bird has closed. Early Bird opens next."}
      </p>
      <ol className="mt-8 grid gap-3 md:grid-cols-2">
        {cards.map((card) => {
          const isOpen = card.state === "open"
          return (
            <li
              key={card.key}
              className={`panel p-4 ${isOpen ? "border-cranberry-bright bg-[rgb(210_33_99_/_.14)]" : ""}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-ivory">{card.name}</p>
                  <p className="mt-2 font-serif text-2xl text-ivory">{formatInrFromPaise(card.pricePaise)}</p>
                  {card.key === earlyBird?.id && earlyBird.quantityLimit != null ? (
                    <p className="mt-1 text-sm text-ivory/70">
                      {Math.max(0, earlyBird.quantityLimit - earlyBird.quantitySold)} of {earlyBird.quantityLimit} places left
                    </p>
                  ) : null}
                </div>
                {card.state === "closed" ? <span className="status-pill status-pill-soon">Closed</span> : null}
                {card.state === "open" ? <span className="status-pill status-pill-soon">Open now</span> : null}
                {card.state === "soon" ? <span className="status-pill status-pill-soon">Opening soon</span> : null}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
