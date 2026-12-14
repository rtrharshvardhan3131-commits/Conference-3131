-- Disable the late-window form queue again so Early Bird can stay open.
-- Capacity remains enforced under slab locks in create_pending_registration.
-- Checkout-hold RPCs become no-ops; payment freeze returns with the queue.

-- Clear active holds so nobody stays stuck behind stale queue rows.
update public.registration_form_holds
set
  status = 'released',
  access_token = null,
  updated_at = now()
where status in ('waiting', 'admitted', 'checkout');

create or replace function public.claim_registration_access(
  p_session_key uuid,
  p_slab_id uuid default null,
  p_heartbeat boolean default false
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  settings public.event_settings%rowtype;
  slab public.registration_slabs%rowtype;
  seats_held integer;
  remaining integer;
begin
  -- Kept for API compatibility while the queue is disabled.
  perform p_heartbeat;

  if p_session_key is null then
    raise exception 'APP:forbidden';
  end if;

  select * into settings from public.event_settings where id = 1 for update;
  if not found or settings.registration_open is not true then
    return jsonb_build_object('mode', 'closed', 'message', 'Registration is not open.');
  end if;

  if p_slab_id is null then
    select * into slab
    from public.registration_slabs
    where status = 'published'
      and public.registration_slab_is_open(registration_slabs)
    order by sort_order asc, price_paise asc
    limit 1
    for update;
  else
    select * into slab
    from public.registration_slabs
    where id = p_slab_id
    for update;
  end if;

  if not found then
    return jsonb_build_object('mode', 'closed', 'message', 'No registration window is open.');
  end if;

  if slab.status <> 'published' or not public.registration_slab_is_open(slab) then
    return jsonb_build_object('mode', 'closed', 'slab_id', slab.id, 'message', 'That registration slab is not open.');
  end if;

  perform public.expire_registration_form_holds(slab.id);

  -- Drop any leftover hold for this session; queue is disabled.
  update public.registration_form_holds
  set status = 'released', updated_at = now(), access_token = null
  where slab_id = slab.id
    and session_key = p_session_key
    and status in ('waiting', 'admitted', 'checkout');

  seats_held := public.registration_seats_held(slab.id);

  if slab.quantity_limit is null then
    return jsonb_build_object(
      'mode', 'open',
      'slab_id', slab.id,
      'slab_name', slab.name,
      'quantity_limit', null,
      'seats_held', seats_held,
      'remaining', null,
      'requires_token', false
    );
  end if;

  remaining := greatest(0, slab.quantity_limit - seats_held);
  if remaining <= 0 then
    return jsonb_build_object(
      'mode', 'full',
      'slab_id', slab.id,
      'slab_name', slab.name,
      'quantity_limit', slab.quantity_limit,
      'seats_held', seats_held,
      'remaining', 0,
      'requires_token', false,
      'message', 'Early Bird is full. The 25 registration places are taken.'
    );
  end if;

  return jsonb_build_object(
    'mode', 'open',
    'slab_id', slab.id,
    'slab_name', slab.name,
    'quantity_limit', slab.quantity_limit,
    'seats_held', seats_held,
    'remaining', remaining,
    'requires_token', false
  );
end;
$$;

revoke all on function public.claim_registration_access(uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.claim_registration_access(uuid, uuid, boolean) to service_role;

-- Checkout hold depends on admitted queue tokens; disable until the queue returns.
create or replace function public.begin_registration_checkout(
  p_session_key uuid,
  p_access_token uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  return public.claim_registration_access(p_session_key, null, true);
end;
$$;

revoke all on function public.begin_registration_checkout(uuid, uuid) from public, anon, authenticated;
grant execute on function public.begin_registration_checkout(uuid, uuid) to service_role;

create or replace function public.leave_registration_checkout(
  p_session_key uuid,
  p_access_token uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  return public.claim_registration_access(p_session_key, null, true);
end;
$$;

revoke all on function public.leave_registration_checkout(uuid, uuid) from public, anon, authenticated;
grant execute on function public.leave_registration_checkout(uuid, uuid) to service_role;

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
  p_is_test boolean default false,
  p_access_token uuid default null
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

  -- Kept for API compatibility; queue tokens are no longer required.
  perform p_access_token;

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

  perform public.expire_registration_form_holds(slab.id);

  select count(*) into slab_used
  from public.registrations
  where slab_id = slab.id
    and status in ('pending_payment', 'confirmed', 'refund_pending')
    and is_test is not true;

  if slab.quantity_limit is not null and slab_used >= slab.quantity_limit then
    raise exception 'APP:capacity_reached';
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

  -- Final seat check under slab lock before insert.
  select count(*) into slab_used
  from public.registrations
  where slab_id = slab.id
    and status in ('pending_payment', 'confirmed', 'refund_pending')
    and is_test is not true;
  if slab.quantity_limit is not null and slab_used >= slab.quantity_limit then
    raise exception 'APP:capacity_reached';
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
  uuid, text, text, text, text, text, text, text, text, text, text, uuid, text, text, text, boolean, text, text, text, text, boolean, uuid
) from public, anon, authenticated;
grant execute on function public.create_pending_registration(
  uuid, text, text, text, text, text, text, text, text, text, text, uuid, text, text, text, boolean, text, text, text, text, boolean, uuid
) to service_role;
