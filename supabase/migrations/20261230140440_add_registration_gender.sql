-- Optional gender collected on the registration form.
alter table public.registrations
  add column if not exists gender text not null default '';

alter table public.registrations
  drop constraint if exists registrations_gender_check;

alter table public.registrations
  add constraint registrations_gender_check
  check (gender in ('', 'male', 'female', 'prefer_not_to_say'));
