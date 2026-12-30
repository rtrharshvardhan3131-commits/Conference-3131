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
  const { rows } = await client.query(`
    select
      p.proname,
      position('queue_trigger' in pg_get_functiondef(p.oid)) > 0 as has_queue,
      position('p_access_token' in pg_get_functiondef(p.oid)) > 0 as has_token,
      position('APP:registration_queue' in pg_get_functiondef(p.oid)) > 0 as raises_queue
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('create_pending_registration', 'claim_registration_access')
    order by p.proname
  `)
  console.log(JSON.stringify(rows, null, 2))
} finally {
  await client.end()
}
