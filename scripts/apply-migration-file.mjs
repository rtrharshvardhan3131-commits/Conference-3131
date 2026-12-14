import fs from "node:fs"
import { Client } from "pg"

const file = process.argv[2]
if (!file) {
  console.error("Usage: node scripts/apply-migration-file.mjs <path.sql>")
  process.exit(1)
}

const sql = fs.readFileSync(file, "utf8")
const connectionString = (process.env.DATABASE_URL || "").replace(
  /([?&])sslmode=[^&]*/g,
  "$1sslmode=no-verify",
)
const client = new Client({
  connectionString,
  ssl: { rejectUnauthorized: false },
})

await client.connect()
try {
  await client.query(sql)
  const { rows } = await client.query(
    "select name, quantity_limit from registration_slabs where lower(name) like '%early bird%' order by sort_order",
  )
  console.log(JSON.stringify({ ok: true, earlyBirdSlabs: rows }, null, 2))
} finally {
  await client.end()
}
