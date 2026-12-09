import { createClient } from "@supabase/supabase-js"
import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"
import pg from "pg"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
for (const line of fs.readFileSync(path.join(root, ".env.local"), "utf8").split(/\r?\n/)) {
  const trimmed = line.trim()
  if (!trimmed || trimmed.startsWith("#")) continue
  const eq = trimmed.indexOf("=")
  if (eq < 0) continue
  const key = trimmed.slice(0, eq).trim()
  let value = trimmed.slice(eq + 1).trim()
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1)
  if (!process.env[key]) process.env[key] = value
}

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
})

const { data: rows, error } = await sb
  .from("registrations")
  .select("id, reference, email, created_at")
  .eq("slab_name_snapshot", "Pre Early Bird")
  .order("created_at")
if (error) throw error

for (let i = 0; i < rows.length; i += 1) {
  const ref = `SS27-${String(i + 1).padStart(5, "0")}`
  const { error: upErr } = await sb.from("registrations").update({ reference: ref }).eq("id", rows[i].id)
  if (upErr) console.log("ref_err", rows[i].email, upErr.message)
  else console.log("fixed", ref, rows[i].email)
}

if (process.env.DATABASE_URL) {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } })
  await client.connect()
  await client.query("alter table public.registrations add column if not exists is_test boolean not null default false")
  // Keep sequence ahead of imported refs
  await client.query("select setval('public.registration_reference_seq', greatest(8, (select coalesce(max(nullif(regexp_replace(reference, '\\D', '', 'g'), '')::bigint), 0) from public.registrations where reference ~ '^SS27-[0-9]+$')))")
  console.log("is_test_and_seq_ok")
  await client.end()
} else {
  console.log("no_database_url")
}
