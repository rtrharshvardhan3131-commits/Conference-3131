import pg from "pg"

const connectionString = (process.env.DATABASE_URL || "").replace(
  /([?&])sslmode=[^&]*/g,
  "$1sslmode=no-verify",
)

const client = new pg.Client({
  connectionString,
  ssl: { rejectUnauthorized: false },
})

await client.connect()
try {
  const { rows } = await client.query(
    `select pg_get_functiondef(p.oid) as def
     from pg_proc p
     join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.proname = 'create_pending_registration'`,
  )
  for (const row of rows) {
    console.log(row.def)
    console.log("\n----\n")
  }
} finally {
  await client.end()
}
