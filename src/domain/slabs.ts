import type { RegistrationSlab } from "@/domain/types"

export function isSlabPurchasable(slab: RegistrationSlab, now: Date): boolean {
  if (slab.status !== "published") return false
  const start = new Date(slab.startsAt).getTime()
  const time = now.getTime()
  if (Number.isNaN(start) || time < start) return false
  if (slab.endsAt) {
    const end = new Date(slab.endsAt).getTime()
    if (Number.isNaN(end) || time > end) return false
  }
  if (slab.quantityLimit !== null && slab.quantitySold >= slab.quantityLimit) return false
  return true
}

/** Prefer the single open published slab (server source of truth for Early Bird). */
export function currentOpenSlab(slabs: readonly RegistrationSlab[], now: Date): RegistrationSlab | null {
  return activeSlabs(slabs, now)[0] ?? null
}

export function firstRegistrationSlab<T extends { sortOrder: number; pricePaise: number }>(slabs: readonly T[]): T | null {
  return slabs.slice().sort((left, right) => left.sortOrder - right.sortOrder || left.pricePaise - right.pricePaise)[0] ?? null
}

export function activeSlabs(slabs: readonly RegistrationSlab[], now: Date): RegistrationSlab[] {
  return slabs
    .filter((slab) => isSlabPurchasable(slab, now))
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder || a.pricePaise - b.pricePaise)
}

export function quoteSlab(slab: RegistrationSlab, now: Date): { amountPaise: number } | { error: "slab_unavailable" } {
  if (!isSlabPurchasable(slab, now)) return { error: "slab_unavailable" }
  return { amountPaise: slab.pricePaise }
}

export function isPreEarlyBirdSlab(slab: { name: string }): boolean {
  return /pre[\s-]*early[\s-]*bird/i.test(slab.name)
}

export function isEarlyBirdSlab(slab: { name: string }): boolean {
  if (isPreEarlyBirdSlab(slab)) return false
  return /early bird/i.test(slab.name)
}

export type PublicRegistrationCta = {
  accepting: boolean
  label: string
}

/** Homepage / nav CTA based on admin open flag + live slab capacity. */
export function registrationCta(args: {
  registrationOpen: boolean
  slabs: readonly {
    id: string
    name: string
    description: string
    benefits: string[]
    pricePaise: number
    startsAt: string
    endsAt: string | null
    quantityLimit: number | null
    quantitySold: number
    sortOrder: number
  }[]
  now?: Date
}): PublicRegistrationCta {
  if (!args.registrationOpen) {
    return { accepting: false, label: "Registration opening soon" }
  }
  const open = activeSlabs(
    args.slabs.map((slab) => ({ ...slab, status: "published" as const })),
    args.now ?? new Date(),
  )
  if (open.length > 0) return { accepting: true, label: "Register now" }
  return { accepting: false, label: "Next slab opening soon" }
}

export type PublicSlabCardState = "open" | "closed" | "soon"

/** Fees timeline / Early Bird tile state for the public homepage. */
export function publicSlabCardState(
  slab: {
    startsAt: string
    endsAt: string | null
    quantityLimit: number | null
    quantitySold: number
  },
  args: { registrationOpen: boolean; now?: Date },
): PublicSlabCardState {
  const now = args.now ?? new Date()
  if (
    isSlabPurchasable(
      {
        id: "card",
        name: "card",
        description: "",
        benefits: [],
        pricePaise: 0,
        startsAt: slab.startsAt,
        endsAt: slab.endsAt,
        quantityLimit: slab.quantityLimit,
        quantitySold: slab.quantitySold,
        sortOrder: 0,
        status: "published",
      },
      now,
    ) &&
    args.registrationOpen
  ) {
    return "open"
  }
  if (slab.quantityLimit !== null && slab.quantitySold >= slab.quantityLimit) return "closed"
  const start = new Date(slab.startsAt).getTime()
  if (!Number.isNaN(start) && now.getTime() < start) return "soon"
  return "closed"
}
