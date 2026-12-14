/** Queue trigger kept for reference; late-window form queue is disabled. */
export const REGISTRATION_QUEUE_TRIGGER_REMAINING = 3

/** How long an admitted form session may keep the form before the hold expires. */
export const REGISTRATION_HOLD_MINUTES = 12

export type RegistrationAccessMode = "open" | "queue" | "full"

export function seatsRemaining(quantityLimit: number | null, seatsHeld: number): number | null {
  if (quantityLimit === null) return null
  return Math.max(0, quantityLimit - seatsHeld)
}

export function registrationAccessMode(args: {
  quantityLimit: number | null
  seatsHeld: number
  queueTriggerRemaining?: number
}): RegistrationAccessMode {
  const remaining = seatsRemaining(args.quantityLimit, args.seatsHeld)
  if (remaining === null) return "open"
  if (remaining <= 0) return "full"
  // Form queue disabled: abandoned waiting holds were blocking the last seats.
  // Capacity is still hard-enforced at checkout under slab row locks.
  return "open"
}

/** Max concurrent admitted form holds while the queue is active. */
export function maxConcurrentFormHolds(remaining: number): number {
  return Math.max(0, remaining)
}
