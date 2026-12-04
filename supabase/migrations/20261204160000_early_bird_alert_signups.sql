-- Early-bird alert capture: extend interest_signups for pre-registration.
-- Report this migration; do not apply to production from the agent.

alter table public.interest_signups
  drop constraint if exists interest_signups_topic_check;

alter table public.interest_signups
  add constraint interest_signups_topic_check
  check (topic in ('speakers', 'sponsors', 'venue', 'early_bird'));

alter table public.interest_signups
  add column if not exists full_name text,
  add column if not exists phone text,
  add column if not exists club text;
