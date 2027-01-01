import { isHostClub } from "@/domain/host-clubs"
import { formatInrFromPaise } from "@/domain/money"
import { isSlabPurchasable } from "@/domain/slabs"
import type { RegistrationSlab } from "@/domain/types"

export const FIRST_SLAB_NAME = "First Slab"
export const OPENING_SLAB_PRICE_PAISE = 199900
export const FIRST_SLAB_PRICE_PAISE = OPENING_SLAB_PRICE_PAISE
export const DRR_DESIGNATE_SLAB_PRICE_PAISE = 450000
export const OPENING_SLAB_QUANTITY_LIMIT = 100
export const FIRST_SLAB_QUANTITY_LIMIT = OPENING_SLAB_QUANTITY_LIMIT

export const DEFAULT_HOST_COUNCIL_CLOSED_MESSAGE =
  "Your registration slab is closed for now. Wait for the next slab."

export const DEFAULT_OPENING_FULL_MESSAGE =
  "First Slab registration is full. The 100 places are taken."

export const DEFAULT_FIRST_SLAB_FULL_MESSAGE = DEFAULT_OPENING_FULL_MESSAGE

export const DEFAULT_DRR_CLOSED_MESSAGE =
  "The DRR Designate registration window is not open right now."

/** True while the committee switch is on and any optional closes-at timestamp is still in the future. */
export function isHostCouncilWindowOpen(input: {
  hostCouncilRegistrationOpen?: boolean | null
  hostCouncilOpensUntil?: string | Date | null
  now: Date
}): boolean {
  if (input.hostCouncilRegistrationOpen !== true) return false
  if (input.hostCouncilOpensUntil == null || input.hostCouncilOpensUntil === "") return true
  const until = input.hostCouncilOpensUntil instanceof Date
    ? input.hostCouncilOpensUntil
    : new Date(input.hostCouncilOpensUntil)
  if (Number.isNaN(until.getTime())) return false
  return input.now.getTime() < until.getTime()
}

/** True for the current First Slab row, and legacy "Opening" snapshots. */
export function isFirstSlab(slab: { name: string }): boolean {
  const name = slab.name.trim()
  return /^opening$/i.test(name) || /^first[\s-]*slab$/i.test(name)
}

/** @deprecated Prefer isFirstSlab — kept for older call sites. */
export function isOpeningSlab(slab: { name: string }): boolean {
  return isFirstSlab(slab)
}

export function isDrrDesignateSlab(slab: { name: string }): boolean {
  return /drr[\s-]*designate/i.test(slab.name)
}

export function findFirstSlab<T extends { name: string }>(slabs: readonly T[]): T | null {
  return slabs.find((slab) => isFirstSlab(slab)) ?? null
}

/** @deprecated Prefer findFirstSlab — kept for older call sites. */
export function findOpeningSlab<T extends { name: string }>(slabs: readonly T[]): T | null {
  return findFirstSlab(slabs)
}

export function findDrrDesignateSlab<T extends { name: string }>(slabs: readonly T[]): T | null {
  return slabs.find((slab) => isDrrDesignateSlab(slab)) ?? null
}

export type RegistrationOfferInput = {
  slabs: readonly RegistrationSlab[]
  now: Date
  participantRole?: string | null
  councilMember?: boolean | null
  club?: string | null
  /** Manual committee switch: host clubs + council may use First Slab only while true. */
  hostCouncilRegistrationOpen?: boolean
  /** Optional hard stop for the host/council window (ISO timestamp). */
  hostCouncilOpensUntil?: string | Date | null
}

export type RegistrationOffer =
  | {
      ok: true
      slab: RegistrationSlab
      label: string
      hostCouncilWindow: boolean
    }
  | {
      ok: false
      /** Target slab kept for form display when the window exists but this person cannot use it. */
      slab: RegistrationSlab | null
      label: string
      message: string
      hostCouncilWindow: boolean
    }

function firstSlabLabel(slab: RegistrationSlab | null): string {
  if (slab) return `${slab.name}: ${formatInrFromPaise(slab.pricePaise)}`
  return `${FIRST_SLAB_NAME}: ${formatInrFromPaise(FIRST_SLAB_PRICE_PAISE)}`
}

/** Resolve which published slab (and price) this registrant should see. */
export function resolveRegistrationOffer(input: RegistrationOfferInput): RegistrationOffer {
  const role = (input.participantRole ?? "").trim().toLowerCase()
  const council = input.councilMember === true
  const host = isHostClub(input.club)
  const preferHostCouncil = council || host
  const hostWindow = isHostCouncilWindowOpen({
    hostCouncilRegistrationOpen: input.hostCouncilRegistrationOpen,
    hostCouncilOpensUntil: input.hostCouncilOpensUntil,
    now: input.now,
  })

  const first = findFirstSlab(input.slabs)
  const drr = findDrrDesignateSlab(input.slabs)

  if (role === "drr_designate") {
    if (drr && isSlabPurchasable(drr, input.now)) {
      return {
        ok: true,
        slab: drr,
        label: `${drr.name}: ${formatInrFromPaise(drr.pricePaise)}`,
        hostCouncilWindow: hostWindow,
      }
    }
    return {
      ok: false,
      slab: drr,
      label: drr ? `${drr.name}: ${formatInrFromPaise(drr.pricePaise)}` : `DRR Designate: ${formatInrFromPaise(DRR_DESIGNATE_SLAB_PRICE_PAISE)}`,
      message: DEFAULT_DRR_CLOSED_MESSAGE,
      hostCouncilWindow: hostWindow,
    }
  }

  if (!first) {
    return {
      ok: false,
      slab: null,
      label: firstSlabLabel(null),
      message: "First Slab registration is not available yet.",
      hostCouncilWindow: hostWindow,
    }
  }

  const firstPurchasable = isSlabPurchasable(first, input.now)
  const firstFull =
    first.quantityLimit !== null && first.quantitySold >= first.quantityLimit

  if (preferHostCouncil) {
    if (!hostWindow) {
      return {
        ok: false,
        // Keep First Slab visible so the form does not jump to "opening soon".
        slab: first,
        label: firstSlabLabel(first),
        message: DEFAULT_HOST_COUNCIL_CLOSED_MESSAGE,
        hostCouncilWindow: false,
      }
    }
    if (!firstPurchasable) {
      return {
        ok: false,
        slab: first,
        label: firstSlabLabel(first),
        message: firstFull ? DEFAULT_FIRST_SLAB_FULL_MESSAGE : "First Slab registration is not open right now.",
        hostCouncilWindow: hostWindow,
      }
    }
    return {
      ok: true,
      slab: first,
      label: firstSlabLabel(first),
      hostCouncilWindow: true,
    }
  }

  // Rotaractors / Rotarians (non-host, non-council): open until 100 places are taken.
  if (!firstPurchasable) {
    return {
      ok: false,
      slab: first,
      label: firstSlabLabel(first),
      message: firstFull ? DEFAULT_FIRST_SLAB_FULL_MESSAGE : "First Slab registration is not open right now.",
      hostCouncilWindow: hostWindow,
    }
  }

  return {
    ok: true,
    slab: first,
    label: firstSlabLabel(first),
    hostCouncilWindow: hostWindow,
  }
}
