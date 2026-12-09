-- Open Early Bird at ₹1,499. Hide later slabs (keep rows). Enforce eligibility.
-- Welcome emails enqueue inside payment-confirm transactions via email_outbox.

-- ---------------------------------------------------------------------------
-- Settings + registration columns
-- ---------------------------------------------------------------------------

alter table public.event_settings
  add column if not exists test_email_allowlist text not null default '',
  add column if not exists host_club_name text,
  add column if not exists host_club_logo_url text,
  add column if not exists support_mailbox text,
  add column if not exists early_bird_ineligible_message text not null default
    'Early Bird registration is not available for this category. Registration for DRR Designates and council members will open separately.';

alter table public.registrations
  add column if not exists is_test boolean not null default false,
  add column if not exists idempotency_key text;

create unique index if not exists registrations_idempotency_key_uidx
  on public.registrations (idempotency_key)
  where idempotency_key is not null;

create index if not exists registrations_is_test_idx
  on public.registrations (is_test)
  where is_test = true;

-- ---------------------------------------------------------------------------
-- Slab windows: allow open-ended ends_at
-- ---------------------------------------------------------------------------

alter table public.registration_slabs
  drop constraint if exists slab_window;

alter table public.registration_slabs
  alter column ends_at drop not null;

alter table public.registration_slabs
  add constraint slab_window check (ends_at is null or ends_at > starts_at);

update public.registration_slabs
set
  price_paise = 149900,
  starts_at = pg_catalog.now(),
  ends_at = null,
  quantity_limit = null,
  status = 'published',
  description = 'Early Bird registration for Rotaractors and Rotarians.',
  updated_at = pg_catalog.now()
where id = '10000000-0000-4000-8000-000000000001';

update public.registration_slabs
set status = 'draft', updated_at = pg_catalog.now()
where id in (
  '10000000-0000-4000-8000-000000000002',
  '10000000-0000-4000-8000-000000000003',
  '10000000-0000-4000-8000-000000000004'
);

update public.event_settings
set
  registration_open = true,
  early_bird_ineligible_message = 'Early Bird registration is not available for this category. Registration for DRR Designates and council members will open separately.',
  updated_at = pg_catalog.now()
where id = 1;

-- ---------------------------------------------------------------------------
-- email_outbox (service role only)
-- ---------------------------------------------------------------------------

create table if not exists public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registrations (id) on delete cascade,
  type text not null check (type in ('welcome')),
  to_email text not null,
  status text not null default 'queued'
    check (status in ('queued', 'sending', 'sent', 'failed')),
  attempts integer not null default 0 check (attempts >= 0),
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default pg_catalog.now(),
  unique (registration_id, type)
);

create index if not exists email_outbox_status_created_idx
  on public.email_outbox (status, created_at);

alter table public.email_outbox enable row level security;

revoke all on table public.email_outbox from public, anon, authenticated;
grant all on table public.email_outbox to service_role;

-- ---------------------------------------------------------------------------
-- Eligibility helpers
-- ---------------------------------------------------------------------------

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

create or replace function public.enforce_early_bird_eligibility()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  slab public.registration_slabs%rowtype;
begin
  if new.slab_id is null then
    return new;
  end if;
  select * into slab from public.registration_slabs where id = new.slab_id;
  if not found then
    return new;
  end if;
  if lower(slab.name) like '%early bird%'
    and public.early_bird_role_blocked(new.participant_role, new.council_member) then
    raise exception 'APP:early_bird_ineligible';
  end if;
  return new;
end;
$$;

drop trigger if exists registrations_early_bird_eligibility on public.registrations;
create trigger registrations_early_bird_eligibility
  before insert or update of participant_role, council_member, slab_id
  on public.registrations
  for each row
  execute function public.enforce_early_bird_eligibility();

-- ---------------------------------------------------------------------------
-- create_pending_registration: server picks open slab; no council first-slab lock
-- ---------------------------------------------------------------------------

drop function if exists public.create_pending_registration(
  uuid, text, text, text, text, text, text, text, text, text, text, uuid, text, text, text, boolean, text, text
);

create or replace function public.create_pending_registration(
  p_user_id uuid,
  p_full_name text,
  p_email text,
  p_phone text,
  p_club text,
  p_designation text,
  p_district_zone text,
  p_emergency_name text,
  p_emergency_phone text,
  p_dietary text,
  p_accommodation text,
  p_slab_id uuid,
  p_policy_version text,
  p_provider text,
  p_manual_reference text,
  p_council_member boolean,
  p_council_position text,
  p_coupon_code text,
  p_participant_role text default 'rotaractor',
  p_idempotency_key text default null,
  p_is_test boolean default false
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  settings public.event_settings%rowtype;
  operations public.event_operations%rowtype;
  slab public.registration_slabs%rowtype;
  coupon public.coupons%rowtype;
  used_seats integer;
  slab_used integer;
  new_id uuid;
  new_reference text;
  payment_id uuid;
  council_position text;
  normalized_code text;
  discount integer := 0;
  payable integer;
  participant_role text;
  idempotency text;
  existing public.registrations%rowtype;
  email_norm text;
  allowlist text;
  allowlisted boolean := false;
  registration_open boolean;
begin
  if p_policy_version is null or length(trim(p_policy_version)) = 0 then
    raise exception 'APP:consent_required';
  end if;

  participant_role := lower(trim(coalesce(p_participant_role, 'rotaractor')));
  if participant_role not in ('rotaractor', 'rotarian', 'drr_designate') then
    raise exception 'APP:participant_role_required';
  end if;

  council_position := trim(coalesce(p_council_position, ''));
  if p_council_member is true and length(council_position) = 0 then
    raise exception 'APP:council_position_required';
  end if;
  if p_council_member is not true then
    council_position := '';
  end if;

  if public.early_bird_role_blocked(participant_role, p_council_member) then
    raise exception 'APP:early_bird_ineligible';
  end if;

  normalized_code := upper(trim(coalesce(p_coupon_code, '')));
  email_norm := lower(trim(p_email));
  idempotency := nullif(trim(coalesce(p_idempotency_key, '')), '');

  if idempotency is not null then
    select * into existing from public.registrations where idempotency_key = idempotency;
    if found then
      select id into payment_id
      from public.payments
      where registration_id = existing.id
      order by created_at desc
      limit 1;
      return jsonb_build_object(
        'registration_id', existing.id,
        'reference', existing.reference,
        'amount_paise', existing.amount_paise,
        'currency', 'INR',
        'slab_name', existing.slab_name_snapshot,
        'payment_id', payment_id,
        'idempotent', true
      );
    end if;
  end if;

  select * into settings from public.event_settings where id = 1 for update;
  if not found then
    raise exception 'APP:registration_closed';
  end if;
  select * into operations from public.event_operations where id = 1 for update;
  if not found then
    raise exception 'APP:registration_closed';
  end if;

  registration_open := settings.registration_open is true;
  allowlist := lower(coalesce(settings.test_email_allowlist, ''));
  if length(allowlist) > 0 then
    allowlisted := exists (
      select 1
      from unnest(string_to_array(allowlist, ',')) as entry(raw)
      where length(trim(raw)) > 0
        and (
          email_norm = trim(raw)
          or (position('@' in trim(raw)) = 1 and email_norm like '%' || trim(raw))
          or (position('@' in trim(raw)) > 1 and email_norm = trim(raw))
          or (position('@' in trim(raw)) = 0 and email_norm like '%@' || trim(raw))
        )
    );
  end if;

  if not registration_open and not allowlisted then
    raise exception 'APP:registration_closed';
  end if;

  update public.registrations
  set status = 'cancelled', updated_at = pg_catalog.now()
  where status = 'pending_payment'
    and created_at < pg_catalog.now() - make_interval(mins => operations.pending_hold_minutes)
    and not exists (
      select 1 from public.payments payment
      where payment.registration_id = registrations.id
        and payment.provider = 'manual'
        and payment.status in ('pending', 'created')
    )
    and not exists (
      select 1 from public.payments payment
      where payment.registration_id = registrations.id
        and payment.status in ('captured', 'authorized')
    );

  if exists (
    select 1 from public.registrations
    where lower(email) = email_norm
      and status in ('pending_payment', 'confirmed', 'refund_pending')
  ) then
    raise exception 'APP:duplicate_registration';
  end if;

  select count(*) into used_seats
  from public.registrations
  where status in ('pending_payment', 'confirmed', 'refund_pending')
    and is_test is not true;

  if operations.registration_limit is not null and used_seats >= operations.registration_limit then
    raise exception 'APP:capacity_reached';
  end if;

  -- Server chooses the open published slab; client slab id must match if provided.
  select * into slab
  from public.registration_slabs
  where status = 'published'
    and public.registration_slab_is_open(registration_slabs)
  order by sort_order asc, price_paise asc
  limit 1
  for update;

  if not found then
    raise exception 'APP:slab_unavailable';
  end if;

  if p_slab_id is not null and p_slab_id <> slab.id then
    raise exception 'APP:slab_unavailable';
  end if;

  if public.early_bird_role_blocked(participant_role, p_council_member)
    and lower(slab.name) like '%early bird%' then
    raise exception 'APP:early_bird_ineligible';
  end if;

  select count(*) into slab_used
  from public.registrations
  where slab_id = slab.id
    and status in ('pending_payment', 'confirmed', 'refund_pending')
    and is_test is not true;

  if slab.quantity_limit is not null and slab_used >= slab.quantity_limit then
    raise exception 'APP:slab_unavailable';
  end if;

  payable := slab.price_paise;
  if length(normalized_code) > 0 then
    if normalized_code !~ '^[A-Z0-9-]{3,32}$' then
      raise exception 'APP:coupon_invalid';
    end if;
    select * into coupon from public.coupons where code = normalized_code for update;
    if not found
      or coupon.status <> 'published'
      or (coupon.starts_at is not null and pg_catalog.now() < coupon.starts_at)
      or (coupon.ends_at is not null and pg_catalog.now() > coupon.ends_at)
      or (coupon.quantity_limit is not null and coupon.quantity_used >= coupon.quantity_limit) then
      raise exception 'APP:coupon_invalid';
    end if;
    if coupon.kind = 'percent' then
      discount := ((slab.price_paise::bigint * coupon.percent) / 100)::integer;
    elsif coupon.kind = 'amount' then
      discount := coupon.value_paise;
    else
      raise exception 'APP:coupon_invalid';
    end if;
    if discount <= 0 or discount >= slab.price_paise then
      raise exception 'APP:coupon_invalid';
    end if;
    payable := slab.price_paise - discount;
    update public.coupons set quantity_used = quantity_used + 1 where id = coupon.id;
  end if;

  new_reference := 'SS27-' || lpad(nextval('public.registration_reference_seq')::text, 5, '0');
  insert into public.registrations (
    reference, user_id, full_name, email, phone, club, designation, district_zone,
    emergency_contact_name, emergency_contact_phone, dietary_preference, accommodation_preference,
    slab_id, slab_name_snapshot, amount_paise, status, policy_version, policy_accepted_at,
    council_member, council_position, coupon_code, discount_paise, participant_role,
    is_test, idempotency_key
  ) values (
    new_reference, p_user_id, trim(p_full_name), email_norm, trim(p_phone), trim(p_club),
    coalesce(p_designation, ''), coalesce(p_district_zone, ''), coalesce(p_emergency_name, ''),
    coalesce(p_emergency_phone, ''), coalesce(p_dietary, ''), coalesce(p_accommodation, ''),
    slab.id, slab.name, payable, 'pending_payment', p_policy_version, pg_catalog.now(),
    p_council_member is true, council_position, case when discount > 0 then normalized_code else '' end, discount,
    participant_role,
    coalesce(p_is_test, false) or allowlisted,
    idempotency
  ) returning id into new_id;

  insert into public.payments (
    registration_id, provider, amount_paise, status, reconciliation_status, manual_reference
  ) values (
    new_id,
    p_provider,
    payable,
    case when p_provider = 'manual' then 'pending'::public.payment_status else 'created'::public.payment_status end,
    'unreconciled',
    nullif(trim(coalesce(p_manual_reference, '')), '')
  ) returning id into payment_id;

  return jsonb_build_object(
    'registration_id', new_id,
    'reference', new_reference,
    'amount_paise', payable,
    'currency', 'INR',
    'slab_name', slab.name,
    'payment_id', payment_id,
    'idempotent', false
  );
end;
$$;

revoke all on function public.create_pending_registration(
  uuid, text, text, text, text, text, text, text, text, text, text, uuid, text, text, text, boolean, text, text, text, text, boolean
) from public, anon, authenticated;
grant execute on function public.create_pending_registration(
  uuid, text, text, text, text, text, text, text, text, text, text, uuid, text, text, text, boolean, text, text, text, text, boolean
) to service_role;

-- ---------------------------------------------------------------------------
-- Enqueue welcome on confirm (same transaction)
-- ---------------------------------------------------------------------------

create or replace function public.enqueue_welcome_email(p_registration_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  reg public.registrations%rowtype;
begin
  select * into reg from public.registrations where id = p_registration_id;
  if not found then
    return;
  end if;
  insert into public.email_outbox (registration_id, type, to_email, status)
  values (reg.id, 'welcome', reg.email, 'queued')
  on conflict (registration_id, type) do nothing;
end;
$$;

revoke all on function public.enqueue_welcome_email(uuid) from public, anon, authenticated;
grant execute on function public.enqueue_welcome_email(uuid) to service_role;

create or replace function public.apply_verified_payment(
  p_payment_id uuid,
  p_provider_order_id text,
  p_provider_payment_id text,
  p_amount_paise integer,
  p_method text,
  p_reconciliation public.reconciliation_status
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  payment public.payments%rowtype;
  registration public.registrations%rowtype;
begin
  select * into payment from public.payments where id = p_payment_id for update;
  if not found then
    raise exception 'APP:not_found';
  end if;
  select * into registration from public.registrations where id = payment.registration_id for update;

  if payment.amount_paise <> p_amount_paise then
    update public.payments
    set reconciliation_status = 'exception', updated_at = pg_catalog.now()
    where id = payment.id;
    raise exception 'APP:amount_mismatch';
  end if;

  if payment.status = 'captured' and registration.status = 'confirmed' then
    perform public.enqueue_welcome_email(registration.id);
    return jsonb_build_object('idempotent', true, 'reference', registration.reference, 'registration_id', registration.id);
  end if;

  if registration.status not in ('pending_payment', 'payment_failed') then
    raise exception 'APP:registration_not_payable';
  end if;

  update public.payments
  set status = 'captured',
      provider_order_id = coalesce(p_provider_order_id, provider_order_id),
      provider_payment_id = coalesce(p_provider_payment_id, provider_payment_id),
      method = coalesce(p_method, method),
      reconciliation_status = p_reconciliation,
      verified_at = pg_catalog.now(),
      updated_at = pg_catalog.now()
  where id = payment.id;

  update public.registrations
  set status = 'confirmed', updated_at = pg_catalog.now()
  where id = registration.id;

  perform public.enqueue_welcome_email(registration.id);

  return jsonb_build_object('idempotent', false, 'reference', registration.reference, 'registration_id', registration.id);
end;
$$;

revoke all on function public.apply_verified_payment(uuid, text, text, integer, text, public.reconciliation_status)
  from public, anon, authenticated;
grant execute on function public.apply_verified_payment(uuid, text, text, integer, text, public.reconciliation_status)
  to service_role;

create or replace function public.confirm_gateway_payment(
  p_txnid text,
  p_easepayid text,
  p_payload jsonb
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  attempt public.payment_attempts%rowtype;
  payment public.payments%rowtype;
  registration public.registrations%rowtype;
  payload_amount text;
  payload_paise integer;
begin
  if p_txnid is null or length(trim(p_txnid)) = 0 then
    raise exception 'APP:not_found';
  end if;

  select * into attempt
  from public.payment_attempts
  where txnid = trim(p_txnid)
  for update;

  if not found then
    raise exception 'APP:not_found';
  end if;

  if attempt.status = 'success' then
    select * into registration from public.registrations where id = attempt.registration_id;
    perform public.enqueue_welcome_email(attempt.registration_id);
    return jsonb_build_object(
      'idempotent', true,
      'state', 'confirmed',
      'reference', registration.reference,
      'registration_id', attempt.registration_id,
      'attempt_id', attempt.id
    );
  end if;

  payload_amount := coalesce(p_payload ->> 'amount', '');
  if payload_amount !~ '^[0-9]+(\.[0-9]{1,2})?$' then
    update public.payment_attempts
    set status = 'invalid',
        raw_response = coalesce(p_payload, '{}'::jsonb),
        updated_at = pg_catalog.now()
    where id = attempt.id;
    raise exception 'APP:amount_mismatch';
  end if;

  payload_paise := round(payload_amount::numeric * 100)::integer;
  if payload_paise <> attempt.amount_paise then
    update public.payment_attempts
    set status = 'invalid',
        raw_response = coalesce(p_payload, '{}'::jsonb),
        updated_at = pg_catalog.now()
    where id = attempt.id;
    raise exception 'APP:amount_mismatch';
  end if;

  update public.payment_attempts
  set status = 'success',
      easepayid = nullif(trim(coalesce(p_easepayid, '')), ''),
      bank_ref_num = nullif(trim(coalesce(p_payload ->> 'bank_ref_num', '')), ''),
      mode = nullif(trim(coalesce(p_payload ->> 'mode', '')), ''),
      raw_response = coalesce(p_payload, '{}'::jsonb),
      updated_at = pg_catalog.now()
  where id = attempt.id;

  select * into payment
  from public.payments
  where registration_id = attempt.registration_id
  order by created_at desc
  limit 1
  for update;

  if not found then
    raise exception 'APP:not_found';
  end if;

  select * into registration
  from public.registrations
  where id = attempt.registration_id
  for update;

  if payment.status = 'captured' and registration.status = 'confirmed' then
    perform public.enqueue_welcome_email(registration.id);
    return jsonb_build_object(
      'idempotent', true,
      'state', 'confirmed',
      'reference', registration.reference,
      'registration_id', registration.id,
      'attempt_id', attempt.id
    );
  end if;

  if registration.status not in ('pending_payment', 'payment_failed') then
    raise exception 'APP:registration_not_payable';
  end if;

  if payment.amount_paise <> attempt.amount_paise then
    update public.payments
    set reconciliation_status = 'exception', updated_at = pg_catalog.now()
    where id = payment.id;
    raise exception 'APP:amount_mismatch';
  end if;

  update public.payments
  set status = 'captured',
      provider = 'easebuzz',
      payment_method = 'gateway',
      provider_order_id = attempt.txnid,
      provider_payment_id = nullif(trim(coalesce(p_easepayid, '')), ''),
      method = nullif(trim(coalesce(p_payload ->> 'mode', '')), ''),
      reconciliation_status = 'matched',
      verified_at = pg_catalog.now(),
      updated_at = pg_catalog.now()
  where id = payment.id;

  update public.registrations
  set status = 'confirmed',
      payment_method = 'gateway',
      updated_at = pg_catalog.now()
  where id = registration.id;

  perform public.enqueue_welcome_email(registration.id);

  return jsonb_build_object(
    'idempotent', false,
    'state', 'confirmed',
    'reference', registration.reference,
    'registration_id', registration.id,
    'attempt_id', attempt.id,
    'payment_id', payment.id
  );
end;
$$;

revoke all on function public.confirm_gateway_payment(text, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.confirm_gateway_payment(text, text, jsonb)
  to service_role;
