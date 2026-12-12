-- Repair Early Bird checkout schema drift on live DBs where create_pending_registration
-- was deployed without its supporting columns/helpers.

alter table public.event_settings
  add column if not exists test_email_allowlist text not null default '',
  add column if not exists host_club_name text,
  add column if not exists host_club_logo_url text,
  add column if not exists support_mailbox text,
  add column if not exists early_bird_ineligible_message text not null default
    'This Early Bird slab is not for DRR Designates or council members. Your registration will open separately.';

alter table public.registrations
  add column if not exists is_test boolean not null default false,
  add column if not exists idempotency_key text;

create unique index if not exists registrations_idempotency_key_uidx
  on public.registrations (idempotency_key)
  where idempotency_key is not null;

create index if not exists registrations_is_test_idx
  on public.registrations (is_test)
  where is_test = true;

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

revoke all on function public.early_bird_role_blocked(text, boolean) from public;
grant execute on function public.early_bird_role_blocked(text, boolean) to anon, authenticated, service_role;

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

update public.event_settings
set
  field_requirements = coalesce(field_requirements, '{}'::jsonb) || jsonb_build_object('accommodation', false),
  updated_at = pg_catalog.now()
where id = 1;
