-- No slab is open yet. Restore hierarchy: Early Bird → Slab 1 → Slab 2 → Final.
-- Windows start in the future so calendar logic cannot treat Slab 1 as current.

update public.event_settings
set registration_open = false
where id = 1;

update public.registration_slabs
set
  starts_at = '2027-01-05T00:00:00+05:30',
  ends_at = '2027-01-20T23:59:59+05:30'
where id = '10000000-0000-4000-8000-000000000001';

update public.registration_slabs
set
  starts_at = '2027-01-21T00:00:00+05:30',
  ends_at = '2027-01-31T23:59:59+05:30'
where id = '10000000-0000-4000-8000-000000000002';

update public.registration_slabs
set
  starts_at = '2027-02-01T00:00:00+05:30',
  ends_at = '2027-02-07T23:59:59+05:30'
where id = '10000000-0000-4000-8000-000000000003';

update public.registration_slabs
set
  starts_at = '2027-02-08T00:00:00+05:30',
  ends_at = '2027-02-12T23:59:59+05:30'
where id = '10000000-0000-4000-8000-000000000004';
