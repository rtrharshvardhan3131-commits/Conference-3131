-- Restore welcome-email outbox used after payment verification.
-- Production was missing public.email_outbox and enqueue_welcome_email,
-- so Mark verified confirmed seats but never queued portal welcome mail.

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
