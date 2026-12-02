-- Dar Al Achab: one fish per person
-- Run this once, after 0001, in the SQL Editor (New query → paste → Run).
--
-- A table of four can now take 2 Loup (bar), 1 Dorade and 1 Sole: the
-- reservation keeps how many of each fish in `fishes`, for example
--   {"Loup (bar)": 2, "Dorade": 1, "Sole": 1}
-- Those who have not chosen yet choose on the day, so the fish can add up
-- to fewer than the persons, never more. The old `fish` column stays for
-- reservations made before this change.

alter table public.reservations add column if not exists fishes jsonb;

-- the shape: known fish only, each a whole number from 1 to 40
create or replace function public.fishes_ok(f jsonb)
returns boolean
language sql
immutable
set search_path = public
as $$
  select case
    when f is null then true
    when jsonb_typeof(f) <> 'object' then false
    else not exists (
      select 1 from jsonb_each(f) e
      where e.key not in ('Loup (bar)', 'Dorade', 'Sole', 'Saint-Pierre')
         or case when jsonb_typeof(e.value) = 'number'
                 then (e.value)::numeric < 1 or (e.value)::numeric > 40 or (e.value)::numeric <> trunc((e.value)::numeric)
                 else true end
    )
  end
$$;

-- how many plates of fish in all
create or replace function public.fishes_count(f jsonb)
returns integer
language sql
immutable
set search_path = public
as $$
  select coalesce(sum(case when jsonb_typeof(e.value) = 'number' then (e.value)::numeric else 0 end), 0)::int
  from jsonb_each(case when jsonb_typeof(f) = 'object' then f else '{}'::jsonb end) e
$$;

alter table public.reservations drop constraint if exists reservations_fishes_check;
alter table public.reservations add constraint reservations_fishes_check check (public.fishes_ok(fishes));

-- visitors: as before, and the fish chosen are at most one per person
drop policy if exists "visitors can book" on public.reservations;
create policy "visitors can book" on public.reservations
  for insert to anon, authenticated
  with check (
    status = 'en_attente'
    and persons between 1 and 8
    and price_per_person = 200
    and date >= (now() at time zone 'Africa/Casablanca')::date
    and date <= (now() at time zone 'Africa/Casablanca')::date + 180
    and extract(isodow from date) <> 5  -- closed on Friday
    and time in ('12:30', '13:00', '13:30', '14:00', '19:00', '19:30', '20:00', '20:30', '21:00')
    and fish is null
    and public.fishes_ok(fishes)
    and public.fishes_count(fishes) <= persons
  );

grant execute on function public.fishes_ok(jsonb) to anon, authenticated;
grant execute on function public.fishes_count(jsonb) to anon, authenticated;
