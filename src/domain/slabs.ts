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
