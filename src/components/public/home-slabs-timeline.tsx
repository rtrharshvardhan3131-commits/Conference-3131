import { connection } from "next/server"
import type { PublicSlab } from "@/domain/public-site"
import { formatInrFromPaise } from "@/domain/money"
import {
  findDrrDesignateSlab,
  findOpeningSlab,
  isOpeningSlab,
} from "@/domain/registration-offer"
import { isEarlyBirdSlab, isPreEarlyBirdSlab, publicSlabCardState } from "@/domain/slabs"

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
  const earlyBird = slabs.find((slab) => isEarlyBirdSlab(slab))
  const opening = findOpeningSlab(slabs)
  const drr = findDrrDesignateSlab(slabs)

  const cards: Array<{
    key: string
    name: string
    pricePaise: number
    state: "closed" | "open" | "soon"
    note?: string
  }> = [
    {
      key: preEarly.id,
      name: preEarly.name,
      pricePaise: preEarly.pricePaise,
      state: "closed",
    },
  ]

  if (earlyBird) {
    cards.push({
      key: earlyBird.id,
      name: earlyBird.name,
      pricePaise: earlyBird.pricePaise,
      state: "closed",
    })
  }

  if (opening) {
    cards.push({
      key: opening.id,
      name: opening.name,
      pricePaise: opening.pricePaise,
      state: publicSlabCardState(opening, { registrationOpen, now }),
      note: "Rotaractors and Rotarians until 100 places. Host clubs and council open when the committee announces.",
    })
  }

  if (drr) {
    cards.push({
      key: drr.id,
      name: drr.name,
      pricePaise: drr.pricePaise,
      state: publicSlabCardState(drr, { registrationOpen, now }),
      note: "For DRR Designates only.",
    })
  }

  const openingState = opening ? publicSlabCardState(opening, { registrationOpen, now }) : null
  const summary =
    openingState === "open"
      ? "Early Bird has closed. First Slab is open now — your fee depends on role and club."
      : openingState === "closed"
        ? "First Slab is closed. Watch this page for the next registration window."
        : "Early Bird has closed. First Slab and DRR Designate fees appear next."

  return (
    <section className="gateway-pad py-14 md:py-20">
      <p className="eyebrow">Fees</p>
      <h2 className="section-title mt-2">Registration windows</h2>
      <div className="section-rule" aria-hidden="true" />
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ivory/80">{summary}</p>
      <ol className="mt-8 grid gap-4 md:grid-cols-2">
        {cards.map((card) => {
          const isOpen = card.state === "open"
          return (
            <li
              key={card.key}
              className={`panel surface-lift p-5 ${isOpen ? "border-cranberry-bright/70 bg-[rgb(210_33_99_/_.16)]" : ""}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-ivory">{card.name}</p>
                  <p className="mt-3 font-serif text-3xl text-ivory">{formatInrFromPaise(card.pricePaise)}</p>
                  {card.note ? <p className="mt-3 text-xs leading-relaxed text-ivory/70">{card.note}</p> : null}
                  {isOpeningSlab(card) && card.state === "open" ? (
                    <p className="mt-2 text-xs text-ivory/70">Rotaractors · Rotarians · host clubs · council</p>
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
