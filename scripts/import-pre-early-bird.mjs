/**
 * One-shot import: Google Form "SURPRISE Pre Early Bird" → Pre Early Bird slab @ ₹1,199.
 * Source: docs.google.com/spreadsheets/d/1Jo0577px2Ngw4rEKKfOqayn5h_wCUUfDFwsdVM3NWD4 (gid 556649561)
 */
import { createClient } from "@supabase/supabase-js"
import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, "..")

function loadEnvLocal() {
  const file = path.join(root, ".env.local")
  if (!fs.existsSync(file)) return
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith("#")) continue
    const eq = trimmed.indexOf("=")
    if (eq < 0) continue
    const key = trimmed.slice(0, eq).trim()
    let value = trimmed.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (!process.env[key]) process.env[key] = value
  }
}

loadEnvLocal()

const PRE_EARLY_BIRD_SLAB_ID = "10000000-0000-4000-8000-000000000000"
const AMOUNT_PAISE = 119900
const POLICY_VERSION = "2026-10-14"

const ROWS = [
  {
    timestamp: "2026-10-25T15:30:53.000Z",
    email: "sohamshinde2210@gmail.com",
    rotaryId: "12630682",
    fullName: "Rtr. Soham shinde",
    phone: "9284279291",
    club: "Rotaract Club of Rajarshi Shahu College of Engineering- Tathawade",
    designation: "Secretary",
    zone: "Zone 3",
    tshirt: "M",
    emergencyPhone: "9284279291",
    dietary: "Non-Vegetarian",
    governmentId: "https://drive.google.com/open?id=1rhJLrl2M7wPht0QegWpk0OqEcZny8dUk",
    photograph: "https://drive.google.com/open?id=1-XAOm9DUBwq0Ov-YIk75MZ2A3mSJZuX_",
    paymentProof: "https://drive.google.com/open?id=1dyBrFFLrBvaSJAeXscGAPApGaQhaJo8o",
  },
  {
    timestamp: "2026-10-25T15:31:38.000Z",
    email: "man.schamber03@gmail.com",
    rotaryId: "11818621",
    fullName: "Manaswi Baikar",
    phone: "7058792134",
    club: "Rotaract Club of Panvel Industrial Town",
    designation: "President",
    zone: "Zone 1",
    tshirt: "XS",
    emergencyPhone: "8956478383",
    dietary: "Non-Vegetarian",
    governmentId: "https://drive.google.com/open?id=1Bd6sizXdpgsLmSlaR3SMHjJ3wMvOsrnb",
    photograph: "https://drive.google.com/open?id=1iF_iYK9UEBHPPGUhVLQFswcOBPZHFrW4",
    paymentProof: "https://drive.google.com/open?id=17KXcFdmILLyp9lrLLLUCraflEJ22ctsm",
  },
  {
    timestamp: "2026-10-25T15:31:44.000Z",
    email: "shrishailc1010@gmail.com",
    rotaryId: "12179934",
    fullName: "Rtr. Shrishail Shivprasad Chavan",
    phone: "9766818300",
    club: "Rotaract Club of Rajarshi Shahu College of Engineering- Tathawade",
    designation: "President",
    zone: "Zone 3",
    tshirt: "L",
    emergencyPhone: "",
    dietary: "Non-Vegetarian",
    governmentId: "https://drive.google.com/open?id=1eSBDT-F6YWbQspQzhCRhaRatUpnqsK1P",
    photograph: "https://drive.google.com/open?id=16NYf907i6gupBXw4lUFq7NTfO8qpnpcr",
    paymentProof: "https://drive.google.com/open?id=1bZ17esa-3X2jhMwPFpZEhfJwWWU1Fxga",
  },
  {
    timestamp: "2026-10-25T15:32:29.000Z",
    email: "rvrrajput5@gmail.com",
    rotaryId: "11812968",
    fullName: "Rajveer Suryawanshi",
    phone: "9011009598",
    club: "Rotaract Club of Pune Aurora",
    designation: "President",
    zone: "Zone 2",
    tshirt: "XL",
    emergencyPhone: "9850609598",
    dietary: "Non-Vegetarian",
    governmentId: "https://drive.google.com/open?id=11JJHvJ6UoiDw60qJnn7Rx7zAxzseAAVW",
    photograph: "https://drive.google.com/open?id=10zA0JVvyRrbwX5tjC5FjNbuNVaxytTzj",
    paymentProof: "https://drive.google.com/open?id=15iIQRMhfBMmMPdwKwqu4z2Vcil7mBagP",
  },
  {
    timestamp: "2026-10-25T15:33:48.000Z",
    email: "ayushgaurkar345@gmail.com",
    rotaryId: "12461279",
    fullName: "Ayush Gaurkar",
    phone: "9960077878",
    club: "Rotaract Club of Rajarshi Shahu College of Engineering- Tathawade",
    designation: "PRO",
    zone: "Zone 3",
    tshirt: "S",
    emergencyPhone: "9881752527",
    dietary: "Non-Vegetarian",
    governmentId: "https://drive.google.com/open?id=1PV3Mzm6EWdsidFMfMF15ndbC7B2GAI9B",
    photograph: "https://drive.google.com/open?id=1_VUQNMCSFe8BuAUGplrwvDEqpJ1yHcC-",
    paymentProof: "https://drive.google.com/open?id=1g6ezOSDCPlvBIe-zW29cB_8UH8ixy7c_",
  },
  {
    timestamp: "2026-10-25T15:34:04.000Z",
    email: "razashaikh18009@gmail.com",
    rotaryId: "11597207",
    fullName: "Rtr Raza Shaikh",
    phone: "8669662832",
    club: "Rotaract Club of Aundh Smartcity",
    designation: "Club Service Director",
    zone: "Zone 3",
    tshirt: "L",
    emergencyPhone: "",
    dietary: "Non-Vegetarian",
    governmentId: "https://drive.google.com/open?id=1IAT2kWDrdjpHG8q9ipWpetcA4MVXNENH",
    photograph: "https://drive.google.com/open?id=1rXjKysT6FwwEQqszAG9pM2lJStkp8_PS",
    paymentProof: "https://drive.google.com/open?id=1WYjDwG27_dc1_R00518f5rydqzQhDWyI",
  },
  {
    timestamp: "2026-10-25T15:49:41.000Z",
    email: "samikshabpatil098@gmail.com",
    rotaryId: "12708916",
    fullName: "Samiksha bhagavan patil",
    phone: "7796831010",
    club: "Rotaract Club of Pune Shaniwarwada",
    designation: "CSD editor",
    zone: "Zone 5",
    tshirt: "XL",
    emergencyPhone: "",
    dietary: "Non-Vegetarian",
    governmentId: "https://drive.google.com/open?id=1u4pnCZaEbEJwFISjUNnRvzzACebaGtys",
    photograph: "https://drive.google.com/open?id=1Gs-rfKukLiO0Uv6mJBhQeNKefuVdEC1V",
    paymentProof: "https://drive.google.com/open?id=1OYzx7wpMHZwukxs8IScv1c-Brl54yz1U",
  },
  {
    timestamp: "2026-10-25T16:02:19.000Z",
    email: "mjroggers456@gmail.com",
    rotaryId: "11943151",
    fullName: "Manas Jade",
    phone: "9130984553",
    club: "Rotaract Club of Pune Warje",
    designation: "President",
    zone: "Zone 6",
    tshirt: "M",
    emergencyPhone: "9822259567",
    dietary: "Non-Vegetarian",
    governmentId: "https://drive.google.com/open?id=1QvZT8PEd59AYFpWvMTWd--Jtcnxh1heY",
    photograph: "https://drive.google.com/open?id=1reCBmFAxVagOozc3xbYcY1wxsi-HHO0J",
    paymentProof: "https://drive.google.com/open?id=1zkF8jhVUbhlWraXJ0lUKbvG8AQs2hnk0",
  },
]

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error("Missing Supabase URL or secret key")
  process.exit(1)
}

const sb = createClient(url, key, { auth: { persistSession: false } })

async function nextReference() {
  const { data } = await sb.from("registrations").select("reference").like("reference", "SS27-%")
  let max = 0
  for (const row of data ?? []) {
    const match = /^SS27-(\d+)$/.exec(row.reference ?? "")
    if (match) max = Math.max(max, Number(match[1]))
  }
  return `SS27-${String(max + 1).padStart(5, "0")}`
}

async function ensureSlab() {
  const { data: existing } = await sb.from("registration_slabs").select("id").eq("id", PRE_EARLY_BIRD_SLAB_ID).maybeSingle()
  if (existing) {
    const { error } = await sb
      .from("registration_slabs")
      .update({
        name: "Pre Early Bird",
        description: "SURPRISE Pre Early Bird from the Google Form (₹1,199). Closed — historical import only.",
        benefits: ["Imported from Google Form", "Bank transfer verified by committee"],
        price_paise: AMOUNT_PAISE,
        starts_at: "2026-10-01T00:00:00+05:30",
        ends_at: "2026-10-26T23:59:59+05:30",
        quantity_limit: null,
        status: "draft",
        sort_order: 0,
        updated_at: new Date().toISOString(),
      })
      .eq("id", PRE_EARLY_BIRD_SLAB_ID)
    if (error) throw error
    return
  }
  const { error } = await sb.from("registration_slabs").insert({
    id: PRE_EARLY_BIRD_SLAB_ID,
    name: "Pre Early Bird",
    description: "SURPRISE Pre Early Bird from the Google Form (₹1,199). Closed — historical import only.",
    benefits: ["Imported from Google Form", "Bank transfer verified by committee"],
    price_paise: AMOUNT_PAISE,
    starts_at: "2026-10-01T00:00:00+05:30",
    ends_at: "2026-10-26T23:59:59+05:30",
    quantity_limit: null,
    status: "draft",
    sort_order: 0,
  })
  if (error) throw error
}

async function importRow(row, index) {
  const email = row.email.trim().toLowerCase()
  const { data: dup } = await sb
    .from("registrations")
    .select("id, reference, status, slab_name_snapshot")
    .ilike("email", email)
    .in("status", ["pending_payment", "confirmed", "refund_pending"])
    .maybeSingle()
  if (dup) {
    return { skipped: true, email, reference: dup.reference, reason: "duplicate_active" }
  }

  let reference = await nextReference()
  // bump if collision
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const payload = {
      reference,
      full_name: row.fullName.trim(),
      email,
      phone: row.phone.trim(),
      club: row.club.trim(),
      designation: row.designation.trim(),
      district_zone: row.zone.trim(),
      emergency_contact_name: "",
      emergency_contact_phone: row.emergencyPhone.trim(),
      dietary_preference: row.dietary.trim(),
      accommodation_preference: "",
      slab_id: PRE_EARLY_BIRD_SLAB_ID,
      slab_name_snapshot: "Pre Early Bird",
      amount_paise: AMOUNT_PAISE,
      currency: "INR",
      status: "confirmed",
      policy_version: POLICY_VERSION,
      policy_accepted_at: row.timestamp,
      created_at: row.timestamp,
      updated_at: row.timestamp,
      rotary_id: row.rotaryId.trim(),
      tshirt_size: row.tshirt.trim(),
      participant_role: "rotaractor",
      council_member: false,
      council_position: "",
      government_id_path: row.governmentId,
      photograph_path: row.photograph,
    }
    const { data: created, error } = await sb.from("registrations").insert(payload).select("id, reference").single()
    if (error) {
      if (error.message?.includes("duplicate") || error.code === "23505") {
        reference = `SS27-${String(Number(reference.replace(/\D/g, "")) + 1).padStart(5, "0")}`
        continue
      }
      throw new Error(`${email}: ${error.message}`)
    }

    const { error: payErr } = await sb.from("payments").insert({
      registration_id: created.id,
      provider: "manual",
      amount_paise: AMOUNT_PAISE,
      status: "captured",
      reconciliation_status: "manually_verified",
      manual_reference: `GOOGLE-FORM-PRE-EARLY-BIRD-${index + 1}`,
      proof_path: row.paymentProof,
      created_at: row.timestamp,
      updated_at: row.timestamp,
    })
    if (payErr) throw new Error(`${email} payment: ${payErr.message}`)
    return { skipped: false, email, reference: created.reference }
  }
  throw new Error(`${email}: could not allocate reference`)
}

const results = []
await ensureSlab()
console.log("slab_ready Pre Early Bird")
for (let i = 0; i < ROWS.length; i += 1) {
  const result = await importRow(ROWS[i], i)
  results.push(result)
  console.log(result)
}

const { data: bySlab } = await sb
  .from("registrations")
  .select("slab_name_snapshot, status")
  .eq("slab_name_snapshot", "Pre Early Bird")
console.log(
  JSON.stringify(
    {
      imported: results.filter((r) => !r.skipped).length,
      skipped: results.filter((r) => r.skipped).length,
      inDb: bySlab?.length ?? 0,
      confirmed: bySlab?.filter((r) => r.status === "confirmed").length ?? 0,
    },
    null,
    2,
  ),
)
