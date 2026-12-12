import pg from "pg"

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
})

await client.connect()
await client.query("begin")

try {
  await client.query(`
    alter table public.event_settings
      add column if not exists test_email_allowlist text not null default '',
      add column if not exists host_club_name text,
      add column if not exists host_club_logo_url text,
      add column if not exists support_mailbox text,
      add column if not exists early_bird_ineligible_message text not null default
        'This Early Bird slab is not for DRR Designates or council members. Your registration will open separately.';
  `)

  await client.query(`
    alter table public.registrations
      add column if not exists is_test boolean not null default false,
      add column if not exists idempotency_key text;
  `)

  await client.query(`
    create unique index if not exists registrations_idempotency_key_uidx
      on public.registrations (idempotency_key)
      where idempotency_key is not null;
  `)

  await client.query(`
    create index if not exists registrations_is_test_idx
      on public.registrations (is_test)
      where is_test = true;
  `)

  await client.query(`
    create or replace function public.early_bird_role_blocked(
      p_participant_role text,
      p_council_member boolean
    ) returns boolean
    language sql
    immutable
    set search_path = ''
    as $$
      select (coalesce(p_council_member, false) is true)
          or (lower(trim(coalesce(p_participant_role, ''))) = 'drr_designate');
    $$;
  `)
  await client.query(`revoke all on function public.early_bird_role_blocked(text, boolean) from public`)
  await client.query(
    `grant execute on function public.early_bird_role_blocked(text, boolean) to anon, authenticated, service_role`,
  )

  await client.query(`
    create or replace function public.registration_slab_is_open(
      p_slab public.registration_slabs,
      p_now timestamptz default pg_catalog.now()
    ) returns boolean
    language sql
    stable
    set search_path = ''
    as $$
      select p_slab.status = 'published'
        and p_now >= p_slab.starts_at
        and (p_slab.ends_at is null or p_now <= p_slab.ends_at);
    $$;
  `)

  await client.query(`
    update public.event_settings
    set
      registration_open = true,
      field_requirements = jsonb_build_object(
        'designation', true,
        'districtZone', true,
        'emergencyContact', true,
        'dietary', true,
        'accommodation', false
      ),
      early_bird_ineligible_message = coalesce(
        nullif(trim(early_bird_ineligible_message), ''),
        'This Early Bird slab is not for DRR Designates or council members. Your registration will open separately.'
      ),
      updated_at = now()
    where id = 1
  `)

  await client.query(`
    update public.registration_slabs
    set status = 'archived', updated_at = now()
    where id = '10000000-0000-4000-8000-000000000000'
  `)

  const email = `earlybird-dryrun-${Date.now()}@example.com`
  const idempotency = crypto.randomUUID()
  const created = await client.query(
    `
    select public.create_pending_registration(
      null,
      'Dry Run Tester',
      $1,
      '+919876543210',
      'Rotaract Club of Pune Baner',
      'Member',
      'Zone 6',
      'Test Contact',
      '+919988776655',
      'Veg',
      '',
      '10000000-0000-4000-8000-000000000001'::uuid,
      '2026-10-14',
      'manual',
      '',
      false,
      '',
      '',
      'rotaractor',
      $2,
      true,
      null
    ) as result
  `,
    [email, idempotency],
  )
  console.log(JSON.stringify(created.rows[0].result, null, 2))

  const registrationId = created.rows[0].result.registration_id
  await client.query(`delete from public.payments where registration_id = $1`, [registrationId])
  await client.query(`delete from public.registrations where id = $1`, [registrationId])
  console.log("cleaned", registrationId)

  await client.query("commit")
  console.log("ok")
} catch (error) {
  await client.query("rollback")
  console.error(error)
  process.exitCode = 1
} finally {
  await client.end()
}
