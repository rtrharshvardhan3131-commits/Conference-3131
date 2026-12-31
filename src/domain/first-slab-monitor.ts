import { isHostClub } from "@/domain/host-clubs"
import { FIRST_SLAB_QUANTITY_LIMIT, isFirstSlab } from "@/domain/registration-offer"

export type FirstSlabMonitorRow = {
  slabName: string
  club: string
  councilMember: boolean
  status: string
  createdAt: string
}

export type FirstSlabBucketStats = {
  total: number
  confirmed: number
  pending: number
}

export type FirstSlabMonitorSummary = {
  limit: number
  remaining: number
  total: FirstSlabBucketStats
  /** First Slab council members. */
  council: FirstSlabBucketStats
  /** First Slab host-club delegates (includes host-club council members). */
  hostClubs: FirstSlabBucketStats
  /** First Slab Rotaractors/Rotarians who are neither host club nor council. */
  normal: FirstSlabBucketStats
}

function pendingStatus(status: string): boolean {
  return status === "pending_payment" || status === "payment_submitted"
}

function bucketStats(rows: readonly { status: string }[]): FirstSlabBucketStats {
  let confirmed = 0
  let pending = 0
  for (const row of rows) {
    if (row.status === "confirmed") confirmed += 1
    if (pendingStatus(row.status)) pending += 1
  }
  return { total: rows.length, confirmed, pending }
}

export function isFirstSlabRegistration(row: { slabName: string }): boolean {
  return isFirstSlab({ name: row.slabName })
}

export function firstSlabRows<T extends FirstSlabMonitorRow>(rows: readonly T[]): T[] {
  return rows
    .filter((row) => isFirstSlabRegistration(row))
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
}

export function firstSlabCouncilRows<T extends FirstSlabMonitorRow>(rows: readonly T[]): T[] {
  return firstSlabRows(rows).filter((row) => row.councilMember)
}

/** All First Slab host-club registrations, including council members from host clubs. */
export function firstSlabHostClubRows<T extends FirstSlabMonitorRow>(rows: readonly T[]): T[] {
  return firstSlabRows(rows).filter((row) => isHostClub(row.club))
}

/** First Slab registrations that are neither council nor host club. */
export function firstSlabNormalRows<T extends FirstSlabMonitorRow>(rows: readonly T[]): T[] {
  return firstSlabRows(rows).filter((row) => !row.councilMember && !isHostClub(row.club))
}

/**
 * First Slab release counters. `total` is the capacity figure (of `limit`).
 * Council and host-club buckets can overlap when a host-club delegate is also council;
 * `normal` is everyone else. Prefer `total` for the /100 place count.
 */
export function firstSlabMonitorSummary(
  rows: readonly FirstSlabMonitorRow[],
  limit = FIRST_SLAB_QUANTITY_LIMIT,
): FirstSlabMonitorSummary {
  const all = firstSlabRows(rows)
  return {
    limit,
    remaining: Math.max(0, limit - all.length),
    total: bucketStats(all),
    council: bucketStats(all.filter((row) => row.councilMember)),
    hostClubs: bucketStats(all.filter((row) => isHostClub(row.club))),
    normal: bucketStats(all.filter((row) => !row.councilMember && !isHostClub(row.club))),
  }
}
