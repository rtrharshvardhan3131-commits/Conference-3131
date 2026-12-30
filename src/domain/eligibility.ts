import type { ParticipantRole } from "@/domain/participant-role"

export const EARLY_BIRD_INELIGIBLE_CODE = "APP:early_bird_ineligible" as const

export const DEFAULT_EARLY_BIRD_INELIGIBLE_MESSAGE =
  "This registration category is not available for your role or club right now."

/**
 * @deprecated Early Bird-era blanket ban. Prefer `resolveRegistrationOffer`.
 * Kept for older copy/tests that still mention Early Bird.
 */
export function isEarlyBirdIneligible(input: {
  participantRole?: string | null
  councilMember?: boolean | null
}): boolean {
  if (input.councilMember === true) return true
  return input.participantRole === "drr_designate"
}

export function earlyBirdEligibleRole(role: ParticipantRole | string): boolean {
  return role === "rotaractor" || role === "rotarian"
}

export function emailMatchesAllowlist(email: string, allowlist: string): boolean {
  const normalized = email.trim().toLowerCase()
  if (!normalized || !allowlist.trim()) return false
  return allowlist
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
    .some((entry) => {
      if (entry.startsWith("@")) return normalized.endsWith(entry) || normalized.endsWith(entry.slice(1))
      if (entry.includes("@")) return normalized === entry
      return normalized.endsWith(`@${entry}`)
    })
}
