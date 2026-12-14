/** Seats left at which the form queue starts (Early Bird late window). */
export const REGISTRATION_QUEUE_TRIGGER_REMAINING = 3

/** How long an admitted form session may keep the form (no renew on poll). */
export const REGISTRATION_HOLD_MINUTES = 5

/** Drop waiting/admitted rows if no visible-tab heartbeat arrives within this window. */
export const REGISTRATION_HEARTBEAT_STALE_SECONDS = 45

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
  const trigger = args.queueTriggerRemaining ?? REGISTRATION_QUEUE_TRIGGER_REMAINING
  if (remaining <= trigger) return "queue"
  return "open"
}

/** Max concurrent admitted form holds while the queue is active. */
export function maxConcurrentFormHolds(remaining: number): number {
  return Math.max(0, remaining)
}
