import "server-only"
import { isFirstSlabRegistration } from "@/domain/first-slab-monitor"
import { isHostClub } from "@/domain/host-clubs"
import { genderLabel } from "@/domain/gender"
import { participantRoleLabel } from "@/domain/participant-role"
import { isSupabaseConfigured } from "@/lib/env"
import { createServerSupabase } from "@/lib/supabase/server"

export type InsightRange = {
  from: string | null
  to: string | null
}

export type InsightRegistration = {
  id: string
  reference: string
  fullName: string
  email: string
  phone: string
  club: string
  status: string
  slabName: string
  amountPaise: number
  createdAt: string
  checkedInAt: string | null
  districtZone: string
  designation: string
  tshirtSize: string
  gender: string
  councilMember: boolean
  councilPosition: string
  participantRole: string
  rotaryId: string
  dietary: string
  governmentIdOnFile: boolean
  photographOnFile: boolean
  paymentProofOnFile: boolean
  isTest: boolean
}

export type CountRow = {
  key: string
  label: string
  total: number
  confirmed: number
  pending: number
}

function startOfDayIso(value: string): string {
  return new Date(`${value}T00:00:00.000`).toISOString()
}

function endOfDayIso(value: string): string {
  return new Date(`${value}T23:59:59.999`).toISOString()
}

export function parseInsightRange(searchParams: { from?: string; to?: string }): InsightRange {
  const from = typeof searchParams.from === "string" && /^\d{4}-\d{2}-\d{2}$/.test(searchParams.from) ? searchParams.from : null
  const to = typeof searchParams.to === "string" && /^\d{4}-\d{2}-\d{2}$/.test(searchParams.to) ? searchParams.to : null
  return { from, to }
}

export async function loadInsightRegistrations(range: InsightRange = { from: null, to: null }): Promise<{
  rows: InsightRegistration[]
  collectedPaise: number
}> {
  if (!isSupabaseConfigured()) return { rows: [], collectedPaise: 0 }
  const supabase = await createServerSupabase()
  let registrationQuery = supabase
    .from("registrations")
    .select(
      "id, reference, full_name, email, phone, club, status, slab_name_snapshot, amount_paise, created_at, checked_in_at, district_zone, designation, tshirt_size, gender, council_member, council_position, participant_role, rotary_id, dietary_preference, government_id_path, photograph_path, is_test",
    )
    .neq("is_test", true)
    .order("created_at", { ascending: false })
    .limit(5000)
  if (range.from) registrationQuery = registrationQuery.gte("created_at", startOfDayIso(range.from))
  if (range.to) registrationQuery = registrationQuery.lte("created_at", endOfDayIso(range.to))

  const [{ data }, { data: payments }] = await Promise.all([
    registrationQuery,
    supabase.from("payments").select("registration_id, status, amount_paise, provider, proof_path, reconciliation_status"),
  ])

  const visibleIds = new Set((data ?? []).map((row) => row.id))
  const proofByRegistration = new Map<string, boolean>()
  let collectedPaise = 0
  for (const payment of payments ?? []) {
    if (!visibleIds.has(payment.registration_id)) continue
    if (payment.proof_path) proofByRegistration.set(payment.registration_id, true)
    if (
      payment.status === "captured" &&
      payment.provider !== "simulation" &&
      payment.reconciliation_status !== "simulated"
    ) {
      collectedPaise += payment.amount_paise
    }
  }

  const rows: InsightRegistration[] = (data ?? []).map((row) => ({
    id: row.id,
    reference: row.reference,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone ?? "",
    club: row.club ?? "",
    status: row.status,
    slabName: row.slab_name_snapshot ?? "",
    amountPaise: row.amount_paise,
    createdAt: row.created_at,
    checkedInAt: row.checked_in_at,
    districtZone: row.district_zone ?? "",
    designation: row.designation ?? "",
    tshirtSize: row.tshirt_size ?? "",
    gender: row.gender ?? "",
    councilMember: row.council_member === true,
    councilPosition: row.council_position ?? "",
    participantRole: row.participant_role ?? "",
    rotaryId: row.rotary_id ?? "",
    dietary: row.dietary_preference ?? "",
    governmentIdOnFile: Boolean(row.government_id_path),
    photographOnFile: Boolean(row.photograph_path),
    paymentProofOnFile: proofByRegistration.get(row.id) === true,
    isTest: row.is_test === true,
  }))

  return { rows, collectedPaise }
}

function bump(map: Map<string, CountRow>, key: string, label: string, status: string) {
  const row = map.get(key) ?? { key, label, total: 0, confirmed: 0, pending: 0 }
  row.total += 1
  if (status === "confirmed") row.confirmed += 1
  if (status === "pending_payment" || status === "payment_submitted") row.pending += 1
  map.set(key, row)
}

export function sortCountRows(rows: CountRow[]): CountRow[] {
  return [...rows].sort((left, right) => right.total - left.total || left.label.localeCompare(right.label))
}

export function countByClub(rows: InsightRegistration[]): CountRow[] {
  const map = new Map<string, CountRow>()
  for (const row of rows) bump(map, row.club || "no-club", row.club || "No club entered", row.status)
  return sortCountRows([...map.values()])
}

export function countByZone(rows: InsightRegistration[]): CountRow[] {
  const map = new Map<string, CountRow>()
  for (const row of rows) bump(map, row.districtZone || "no-zone", row.districtZone || "No zone", row.status)
  return sortCountRows([...map.values()])
}

export function countByTshirt(rows: InsightRegistration[]): CountRow[] {
  const map = new Map<string, CountRow>()
  for (const row of rows) bump(map, row.tshirtSize || "unset", row.tshirtSize || "Not set", row.status)
  return sortCountRows([...map.values()])
}

export function countBySlab(rows: InsightRegistration[]): CountRow[] {
  const map = new Map<string, CountRow>()
  for (const row of rows) bump(map, row.slabName || "no-slab", row.slabName || "No slab", row.status)
  return sortCountRows([...map.values()])
}

export function countByRole(rows: InsightRegistration[]): CountRow[] {
  const map = new Map<string, CountRow>()
  for (const row of rows) {
    const key = row.participantRole || "unset"
    bump(map, key, participantRoleLabel(key) || "Not set", row.status)
  }
  return sortCountRows([...map.values()])
}

export function countByGender(rows: InsightRegistration[]): CountRow[] {
  const map = new Map<string, CountRow>()
  for (const row of rows) {
    const key = row.gender || "unset"
    bump(map, key, genderLabel(key) || "Not set", row.status)
  }
  return sortCountRows([...map.values()])
}

export function countByDay(rows: InsightRegistration[]): { day: string; total: number; confirmed: number }[] {
  const map = new Map<string, { day: string; total: number; confirmed: number }>()
  for (const row of rows) {
    const day = row.createdAt.slice(0, 10)
    const entry = map.get(day) ?? { day, total: 0, confirmed: 0 }
    entry.total += 1
    if (row.status === "confirmed") entry.confirmed += 1
    map.set(day, entry)
  }
  return [...map.values()].sort((left, right) => right.day.localeCompare(left.day))
}

export function councilRows(rows: InsightRegistration[]): InsightRegistration[] {
  return rows
    .filter((row) => row.councilMember)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
}

export function hostClubRows(rows: InsightRegistration[]): InsightRegistration[] {
  return rows
    .filter((row) => isHostClub(row.club))
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
}

export function documentGaps(rows: InsightRegistration[]): InsightRegistration[] {
  return rows
    .filter((row) => !row.governmentIdOnFile || !row.photographOnFile || !row.paymentProofOnFile)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
}

export function duplicateGroups(rows: InsightRegistration[]): {
  kind: "email" | "rotary" | "phone"
  value: string
  members: InsightRegistration[]
}[] {
  const groups: { kind: "email" | "rotary" | "phone"; value: string; members: InsightRegistration[] }[] = []
  for (const kind of ["email", "rotary", "phone"] as const) {
    const map = new Map<string, InsightRegistration[]>()
    for (const row of rows) {
      const value =
        kind === "email"
          ? row.email.trim().toLowerCase()
          : kind === "rotary"
            ? row.rotaryId.trim().toUpperCase()
            : row.phone.trim()
      if (!value) continue
      const list = map.get(value) ?? []
      list.push(row)
      map.set(value, list)
    }
    for (const [value, members] of map) {
      if (members.length < 2) continue
      groups.push({ kind, value, members: members.sort((a, b) => b.createdAt.localeCompare(a.createdAt)) })
    }
  }
  return groups.sort((left, right) => right.members.length - left.members.length || left.value.localeCompare(right.value))
}

export function alertItems(rows: InsightRegistration[], openingLimit = 100): {
  id: string
  tone: "warn" | "info"
  title: string
  detail: string
  href?: string
}[] {
  const pendingProof = rows.filter(
    (row) =>
      (row.status === "pending_payment" || row.status === "payment_submitted") &&
      row.paymentProofOnFile,
  ).length
  const missingDocs = documentGaps(rows).length
  const openingUsed = rows.filter((row) => isFirstSlabRegistration(row)).length
  const duplicates = duplicateGroups(rows).length
  const items: {
    id: string
    tone: "warn" | "info"
    title: string
    detail: string
    href?: string
  }[] = []
  if (pendingProof > 0) {
    items.push({
      id: "pending-proof",
      tone: "warn",
      title: "Payments awaiting finance review",
      detail: `${pendingProof} registration${pendingProof === 1 ? "" : "s"} have a screenshot waiting for verification.`,
      href: "/admin/payments",
    })
  }
  if (missingDocs > 0) {
    items.push({
      id: "missing-docs",
      tone: "warn",
      title: "Missing documents",
      detail: `${missingDocs} registration${missingDocs === 1 ? "" : "s"} are missing a government ID, photograph, or payment screenshot.`,
      href: "/admin/documents",
    })
  }
  if (duplicates > 0) {
    items.push({
      id: "duplicates",
      tone: "warn",
      title: "Possible duplicates",
      detail: `${duplicates} shared email, Rotary ID, or phone group${duplicates === 1 ? "" : "s"} need a look.`,
      href: "/admin/duplicates",
    })
  }
  if (openingUsed >= Math.floor(openingLimit * 0.8)) {
    items.push({
      id: "opening-capacity",
      tone: openingUsed >= openingLimit ? "warn" : "info",
      title: "First Slab capacity",
      detail: `${openingUsed} of ${openingLimit} First Slab places are taken.`,
      href: "/admin/first-slab",
    })
  }
  return items
}

export function searchInsightRows(rows: InsightRegistration[], query: string): InsightRegistration[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return rows.slice(0, 50)
  return rows
    .filter((row) =>
      [row.fullName, row.email, row.phone, row.reference, row.club, row.rotaryId, row.councilPosition]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    )
    .slice(0, 100)
}
