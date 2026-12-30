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
    select proname, pg_get_function_identity_arguments(oid) as args
    from pg_proc
    where pronamespace = 'public'::regnamespace
      and proname in (
        'begin_registration_checkout',
        'leave_registration_checkout',
        'claim_registration_access',
        'expire_registration_form_holds'
      )
    order by 1, 2
  `)
  const status = await client.query(`
    select pg_get_constraintdef(oid) as def
    from pg_constraint
    where conname = 'registration_form_holds_status_check'
  `)
  console.log(JSON.stringify({ functions: rows, statusCheck: status.rows }, null, 2))
} finally {
  await client.end()
}
