/**
 * Replace public.district_members from a district website members export CSV.
 *
 * Usage:
 *   node --env-file=.env.local scripts/import-district-members-csv.mjs "C:\Users\Hobbit\Downloads\members-export-….csv"
 */
import { createClient } from "@supabase/supabase-js"
import { readFileSync } from "node:fs"
import path from "node:path"

const csvPath = process.argv[2]
if (!csvPath) {
  console.error("Usage: node --env-file=.env.local scripts/import-district-members-csv.mjs <members.csv>")
  process.exit(1)
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY")
  process.exit(1)
}

const CLUB_ALIASES = {
  "Rotaract Club of Symbiosis Law Viman Nagar": "Rotaract Club of Symboisis Law Viman Nagar",
  "Rotaract Club of Udyognagri Drishti": "Rotaract Club of Udyognagari Drishti",
  "Rotaract Club of Vishwakarma Institute of Technology, Pune": "Rotaract Club of Vishwakarma Institute of Technology Pune",
  "Rotaract Club of Roar NIBM": "Rotaract Club of ROAR NIBM",
  "Rotaract Club of Nigdi Pune": "Rotaract Club of Nigdi-Pune",
  "Rotaract Club of Nigdi-Pune": "Rotaract Club of Nigdi-Pune",
}

const VALID_STATUS = new Set(["ACTIVE", "ALUMNI", "INACTIVE", "PROSPECTIVE"])

function parseCsv(text) {
  const rows = []
  let row = []
  let field = ""
  let inQuotes = false
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    const next = text[i + 1]
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"'
        i += 1
      } else if (ch === '"') {
        inQuotes = false
      } else {
        field += ch
      }
      continue
    }
    if (ch === '"') {
      inQuotes = true
      continue
    }
    if (ch === ",") {
      row.push(field)
      field = ""
      continue
    }
    if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && next === "\n") i += 1
      row.push(field)
      if (row.some((value) => value.length > 0)) rows.push(row)
      row = []
      field = ""
      continue
    }
    field += ch
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field)
    if (row.some((value) => value.length > 0)) rows.push(row)
  }
  return rows
}

function normalizeRotaryId(value) {
  return String(value ?? "")
    .trim()
    .replace(/\s+/g, "")
}

function isUsableRotaryId(value) {
  const id = normalizeRotaryId(value)
  if (id.length < 6 || id.length > 40) return false
  if (!/^[A-Za-z0-9-]+$/.test(id)) return false
  if (id.includes("@")) return false
  if (/^\+?\d{10,}$/.test(id) && id.length >= 10 && id.length <= 13) {
    // Likely a phone number mistakenly stored as RI ID.
    if (id.startsWith("91") || id.startsWith("+91") || id.length === 10) return false
  }
  return true
}

function cleanFullName(value) {
  return String(value ?? "")
    .trim()
    .replace(/^(?:PHF\.\s*)?(?:IPDRR\.\s*|PDRR\.\s*|DRRE\.\s*|DRR\.\s*)?(?:Adv\.\s*)?(?:Rtr\.\s*)+/i, "")
    .replace(/\s+/g, " ")
    .trim()
}

function mapClub(raw) {
  const trimmed = String(raw ?? "").trim()
  if (!trimmed) return ""
  if (/district council/i.test(trimmed)) return trimmed
  return CLUB_ALIASES[trimmed] ?? trimmed
}

function zoneForClub(club, clubZoneMap) {
  if (/district council/i.test(club)) return "District"
  return clubZoneMap.get(club) || clubZoneMap.get(CLUB_ALIASES[club]) || ""
}

const raw = readFileSync(path.resolve(csvPath), "utf8")
const table = parseCsv(raw)
if (table.length < 2) {
  console.error("CSV has no data rows")
  process.exit(1)
}

const header = table[0].map((h) => h.trim())
const idx = Object.fromEntries(header.map((name, i) => [name, i]))
for (const required of ["name", "club", "riId", "status"]) {
  if (idx[required] == null) {
    console.error(`CSV missing column: ${required}`)
    process.exit(1)
  }
}

const admin = createClient(url, key, { auth: { persistSession: false } })

const { data: existing, error: existingError } = await admin.from("district_members").select("club, zone")
if (existingError) {
  console.error(existingError.message)
  process.exit(1)
}

const clubZoneMap = new Map()
for (const row of existing ?? []) {
  const club = String(row.club ?? "").trim()
  const zone = String(row.zone ?? "").trim()
  if (!club || !zone || zone === "District") continue
  if (!clubZoneMap.has(club)) clubZoneMap.set(club, zone)
}

const byRotaryId = new Map()
let skippedNoId = 0
let skippedBadId = 0
let skippedNoName = 0

for (const cells of table.slice(1)) {
  const name = cleanFullName(cells[idx.name])
  const club = mapClub(cells[idx.club])
  const statusRaw = String(cells[idx.status] ?? "ACTIVE").trim().toUpperCase()
  const status = VALID_STATUS.has(statusRaw) ? statusRaw : "ACTIVE"
  const rotaryId = normalizeRotaryId(cells[idx.riId])

  if (!rotaryId) {
    skippedNoId += 1
    continue
  }
  if (!isUsableRotaryId(rotaryId)) {
    skippedBadId += 1
    continue
  }
  if (!name) {
    skippedNoName += 1
    continue
  }

  // Prefer ACTIVE rows when the same RI ID appears more than once.
  const next = {
    full_name: name,
    rotary_id: rotaryId,
    club: club || "Unknown club",
    zone: zoneForClub(club, clubZoneMap) || "",
    status,
  }
  const prev = byRotaryId.get(rotaryId)
  if (!prev || (prev.status !== "ACTIVE" && next.status === "ACTIVE")) {
    byRotaryId.set(rotaryId, next)
  }
}

const rows = [...byRotaryId.values()]
console.log(
  JSON.stringify(
    {
      csv: path.resolve(csvPath),
      parsedRows: table.length - 1,
      importableWithRotaryId: rows.length,
      skippedNoId,
      skippedBadId,
      skippedNoName,
    },
    null,
    2,
  ),
)

const { error: deleteError } = await admin.from("district_members").delete().neq("id", "00000000-0000-0000-0000-000000000000")
if (deleteError) {
  console.error("delete failed:", deleteError.message)
  process.exit(1)
}

const chunkSize = 200
let inserted = 0
for (let i = 0; i < rows.length; i += chunkSize) {
  const chunk = rows.slice(i, i + chunkSize)
  const { error } = await admin.from("district_members").insert(chunk)
  if (error) {
    console.error("insert failed at", i, error.message)
    process.exit(1)
  }
  inserted += chunk.length
}

const sampleId = rows.find((row) => row.rotary_id)?.rotary_id
let sample = null
if (sampleId) {
  const { data } = await admin
    .from("district_members")
    .select("full_name, rotary_id, club, zone, status")
    .eq("rotary_id", sampleId)
    .maybeSingle()
  sample = data
}

console.log(JSON.stringify({ ok: true, inserted, sample }, null, 2))
