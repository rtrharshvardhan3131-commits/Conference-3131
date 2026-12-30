import pg from "pg"

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
})

await client.connect()

for (const table of ["event_settings", "event_operations", "registration_slabs", "registration_form_holds"]) {
  const cols = await client.query(
    `
    select column_name, data_type
    from information_schema.columns
    where table_schema = 'public' and table_name = $1
    order by ordinal_position
  `,
    [table],
  )
  console.log("\n==", table, "==")
  console.log(cols.rows.map((row) => row.column_name).join(", ") || "(missing table)")
}

await client.end()
