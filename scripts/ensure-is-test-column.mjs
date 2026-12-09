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

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
})
await client.connect()
await client.query("alter table public.registrations add column if not exists is_test boolean not null default false")
await client.query("select setval('public.registration_reference_seq', 8, true)")
const { rows } = await client.query(
  "select reference, email, slab_name_snapshot, status from public.registrations where slab_name_snapshot = 'Pre Early Bird' order by reference",
)
console.log(JSON.stringify(rows, null, 2))
await client.end()
