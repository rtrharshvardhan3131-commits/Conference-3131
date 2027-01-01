/** Published slab fees used when a registration/payment amount is missing or inconsistent. */
export function catalogPricePaiseForSlabName(name: string | null | undefined): number | null {
  const key = (name ?? "").trim().toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ")
  if (/pre\s*early\s*bird/.test(key)) return 119900
  if (/early\s*bird/.test(key)) return 149900
  if (/first\s*slab/.test(key) || /^opening$/.test(key)) return 199900
  if (/drr\s*designate/.test(key)) return 450000
  return null
}

/**
 * Welcome emails must show the fee for the slab the delegate registered in.
 * Prefer captured payment, then registration quote, then the published slab catalogue.
 */
export function resolveWelcomeAmountPaise(input: {
  paymentAmountPaise?: number | null
  registrationAmountPaise?: number | null
  slabName?: string | null
}): number {
  if (Number.isInteger(input.paymentAmountPaise) && (input.paymentAmountPaise as number) > 0) {
    return input.paymentAmountPaise as number
  }
  if (Number.isInteger(input.registrationAmountPaise) && (input.registrationAmountPaise as number) > 0) {
    return input.registrationAmountPaise as number
  }
  const catalog = catalogPricePaiseForSlabName(input.slabName)
  if (catalog) return catalog
  throw new Error("amount_unavailable")
}
