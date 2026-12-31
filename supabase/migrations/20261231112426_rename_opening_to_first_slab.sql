-- Public name: Opening → First Slab (same row / id; RPCs already select by id).

update public.registration_slabs
set
  name = 'First Slab',
  description = 'First Slab registration for Rotaractors and Rotarians until 100 places are taken. Host clubs and district council members open when the organising committee announces.',
  updated_at = pg_catalog.now()
where id = '10000000-0000-4000-8000-000000000002'
  and lower(name) = 'opening';
