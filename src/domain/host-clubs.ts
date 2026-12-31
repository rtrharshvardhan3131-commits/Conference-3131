import { hostClubs } from "@/content/host-clubs"

/** Exact club names that count as Summit host clubs for First Slab eligibility. */
export const HOST_CLUB_NAMES = hostClubs.map((club) => club.name)

export function normalizeClubName(club: string): string {
  return club.trim().toLowerCase().replace(/\s+/g, " ")
}

export function isHostClub(club: string | null | undefined): boolean {
  const needle = normalizeClubName(club ?? "")
  if (!needle) return false
  return HOST_CLUB_NAMES.some((name) => normalizeClubName(name) === needle)
}
