-- Live DB was missing registration_slab_is_open; claim_registration_access depends on it.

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

revoke all on function public.registration_slab_is_open(public.registration_slabs, timestamptz) from public;
grant execute on function public.registration_slab_is_open(public.registration_slabs, timestamptz) to anon, authenticated, service_role;

-- Drop legacy create_pending_registration overload without participant_role / access token.
drop function if exists public.create_pending_registration(
  uuid, text, text, text, text, text, text, text, text, text, text, uuid, text, text, text, boolean, text, text
);
