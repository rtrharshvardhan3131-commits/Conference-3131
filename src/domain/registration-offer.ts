import { isHostClub } from "@/domain/host-clubs"
import { formatInrFromPaise } from "@/domain/money"
import { isSlabPurchasable } from "@/domain/slabs"
import type { RegistrationSlab } from "@/domain/types"

export const OPENING_SLAB_PRICE_PAISE = 199900
export const DRR_DESIGNATE_SLAB_PRICE_PAISE = 450000
export const OPENING_SLAB_QUANTITY_LIMIT = 100

export const DEFAULT_HOST_COUNCIL_CLOSED_MESSAGE =
  "Opening registration for host clubs and district council members is closed right now. Other Rotaractors can still register while Opening places remain. Host clubs and council will open when the organising committee announces it."

export const DEFAULT_OPENING_FULL_MESSAGE =
  "Opening registration is full. The 100 places are taken."

export const DEFAULT_DRR_CLOSED_MESSAGE =
  "The DRR Designate registration window is not open right now."

export function isOpeningSlab(slab: { name: string }): boolean {
  return /^opening$/i.test(slab.name.trim())
}

export function isDrrDesignateSlab(slab: { name: string }): boolean {
  return /drr[\s-]*designate/i.test(slab.name)
}

export function findOpeningSlab<T extends { name: string }>(slabs: readonly T[]): T | null {
  return slabs.find((slab) => isOpeningSlab(slab)) ?? null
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
  /** Manual committee switch: host clubs + council may use Opening only while true. */
  hostCouncilRegistrationOpen?: boolean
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

function openingLabel(opening: RegistrationSlab | null): string {
  if (opening) return `${opening.name}: ${formatInrFromPaise(opening.pricePaise)}`
  return `Opening: ${formatInrFromPaise(OPENING_SLAB_PRICE_PAISE)}`
}

/** Resolve which published slab (and price) this registrant should see. */
export function resolveRegistrationOffer(input: RegistrationOfferInput): RegistrationOffer {
  const role = (input.participantRole ?? "").trim().toLowerCase()
  const council = input.councilMember === true
  const host = isHostClub(input.club)
  const preferHostCouncil = council || host
  const hostWindow = input.hostCouncilRegistrationOpen === true

  const opening = findOpeningSlab(input.slabs)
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

  if (!opening) {
    return {
      ok: false,
      slab: null,
      label: openingLabel(null),
      message: "Opening registration is not available yet.",
      hostCouncilWindow: hostWindow,
    }
  }

  const openingPurchasable = isSlabPurchasable(opening, input.now)
  const openingFull =
    opening.quantityLimit !== null && opening.quantitySold >= opening.quantityLimit

  if (preferHostCouncil) {
    if (!hostWindow) {
      return {
        ok: false,
        // Keep Opening visible so the form does not jump to "opening soon".
        slab: opening,
        label: openingLabel(opening),
        message: DEFAULT_HOST_COUNCIL_CLOSED_MESSAGE,
        hostCouncilWindow: false,
      }
    }
    if (!openingPurchasable) {
      return {
        ok: false,
        slab: opening,
        label: openingLabel(opening),
        message: openingFull ? DEFAULT_OPENING_FULL_MESSAGE : "Opening registration is not open right now.",
        hostCouncilWindow: hostWindow,
      }
    }
    return {
      ok: true,
      slab: opening,
      label: openingLabel(opening),
      hostCouncilWindow: true,
    }
  }

  // Rotaractors / Rotarians (non-host, non-council): open until 100 places are taken.
  if (!openingPurchasable) {
    return {
      ok: false,
      slab: opening,
      label: openingLabel(opening),
      message: openingFull ? DEFAULT_OPENING_FULL_MESSAGE : "Opening registration is not open right now.",
      hostCouncilWindow: hostWindow,
    }
  }

  return {
    ok: true,
    slab: opening,
    label: openingLabel(opening),
    hostCouncilWindow: hostWindow,
  }
}
