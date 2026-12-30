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
  const withBeat = await client.query(
    `select public.claim_registration_access($1::uuid, null, true) as result`,
    [sessionKey],
  )
  const flags = await client.query(`
    select
      p.proname,
      pg_get_function_identity_arguments(p.oid) as args,
      position('last_heartbeat_at' in pg_get_functiondef(p.oid)) > 0 as has_heartbeat,
      position('make_interval(mins => 5)' in pg_get_functiondef(p.oid)) > 0 as hold_5m
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'claim_registration_access'
  `)
  const seats = await client.query(
    `select name, quantity_limit, public.registration_seats_held(id) as held
     from registration_slabs where status = 'published' order by sort_order`,
  )
  console.log(
    JSON.stringify(
      {
        claim: withBeat.rows[0].result,
        flags: flags.rows,
        slabs: seats.rows,
      },
      null,
      2,
    ),
  )
} finally {
  await client.end()
}
