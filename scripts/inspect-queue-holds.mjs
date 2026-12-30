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
  const seats = await client.query(
    `select id, name, quantity_limit, public.registration_seats_held(id) as held
     from registration_slabs
     where status = 'published'
     order by sort_order`,
  )
  const holds = await client.query(
    `select status, count(*)::int as n
     from registration_form_holds
     group by status
     order by status`,
  )
  const active = await client.query(
    `select status, admitted_at, expires_at, updated_at, created_at
     from registration_form_holds
     where status in ('waiting', 'admitted')
     order by created_at`,
  )
  console.log(
    JSON.stringify(
      {
        slabs: seats.rows,
        holdCounts: holds.rows,
        activeHolds: active.rows,
      },
      null,
      2,
    ),
  )
} finally {
  await client.end()
}
