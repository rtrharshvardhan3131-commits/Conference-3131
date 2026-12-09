-- Seat counts are for committee dashboards only — revoke public execute.
revoke all on function public.published_slab_seat_counts() from public, anon, authenticated;
grant execute on function public.published_slab_seat_counts() to service_role;
