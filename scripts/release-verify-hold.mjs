import pg from "pg"

const connectionString = (process.env.DATABASE_URL || "").replace(
  /([?&])sslmode=[^&]*/g,
  "$1sslmode=no-verify",
)

const token = process.argv[2]
if (!token) {
  console.error("Usage: node scripts/release-verify-hold.mjs <access_token>")
  process.exit(1)
}

const client = new pg.Client({
  connectionString,
  ssl: { rejectUnauthorized: false },
})

await client.connect()
try {
  const { rows } = await client.query(
    `update registration_form_holds
     set status = 'released', access_token = null, updated_at = now()
     where access_token = $1::uuid
     returning id, status`,
    [token],
  )
  console.log(JSON.stringify({ released: rows }, null, 2))
} finally {
  await client.end()
}
