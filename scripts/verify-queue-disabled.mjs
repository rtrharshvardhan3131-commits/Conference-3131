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
  const sessionKey = crypto.randomUUID()
  const claimed = await client.query(
    `select public.claim_registration_access($1::uuid, null) as result`,
    [sessionKey],
  )
  const flags = await client.query(`
    select
      p.proname,
      position('APP:registration_queue' in pg_get_functiondef(p.oid)) > 0 as raises_queue,
      position('''queued''' in pg_get_functiondef(p.oid)) > 0 as returns_queued
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('create_pending_registration', 'claim_registration_access')
    order by p.proname
  `)
  const holds = await client.query(`
    select status, count(*)::int as n
    from registration_form_holds
    group by status
    order by status
  `)
  console.log(
    JSON.stringify(
      {
        claim: claimed.rows[0].result,
        flags: flags.rows,
        holdCounts: holds.rows,
      },
      null,
      2,
    ),
  )
} finally {
  await client.end()
}
