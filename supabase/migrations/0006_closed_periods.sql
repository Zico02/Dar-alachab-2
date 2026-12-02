-- Dar Al Achab: closed during Ramadan (and any other closing)
-- Run this once, after 0001 to 0005, in the SQL Editor (New query → paste → Run).
--
-- The restaurant is closed on Fridays and for the whole of Ramadan. Ramadan
-- moves every year with the moon, and in Morocco its first day is only known
-- a day or two before, so the dates live in this table: the admin page can
-- correct them, and add any other closing (holidays, works).
--
-- The Ramadan dates below are the expected ones for Morocco, from the eve of
-- the first day of fasting to Eid al-Fitr included. Check them each year.

create table if not exists public.closed_periods (
  id          uuid primary key default gen_random_uuid(),
  starts      date not null,
  ends        date not null,
  label       text not null default 'Ramadan' check (char_length(label) between 1 and 60),
  created_at  timestamptz not null default now(),
  constraint closed_periods_order check (ends >= starts)
);

insert into public.closed_periods (starts, ends, label)
select v.starts::date, v.ends::date, 'Ramadan'
from (values
  ('2027-02-07', '2027-03-10'),
  ('2028-01-27', '2028-02-27'),
  ('2029-01-15', '2029-02-15'),
  ('2030-01-04', '2030-02-05')
) as v(starts, ends)
where not exists (select 1 from public.closed_periods);

alter table public.closed_periods enable row level security;
grant select on public.closed_periods to anon, authenticated;
grant insert, update, delete on public.closed_periods to authenticated;

drop policy if exists "everyone reads the closings" on public.closed_periods;
create policy "everyone reads the closings" on public.closed_periods
  for select to anon, authenticated using (true);

drop policy if exists "admins change the closings" on public.closed_periods;
create policy "admins change the closings" on public.closed_periods
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- true on a day the restaurant is closed: a Friday, or inside a closing period
create or replace function public.is_closed(d date)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select extract(isodow from d) = 5
      or exists (select 1 from public.closed_periods p where d between p.starts and p.ends)
$$;
grant execute on function public.is_closed(date) to anon, authenticated;

-- the website: as before, and never on a closed day
drop policy if exists "visitors can book" on public.reservations;
create policy "visitors can book" on public.reservations
  for insert to anon, authenticated
  with check (
    source = 'site'
    and phone is not null
    and status = 'en_attente'
    and persons between 1 and 8
    and price_per_person = 200
    and date >= (now() at time zone 'Africa/Casablanca')::date
    and date <= (now() at time zone 'Africa/Casablanca')::date + 180
    and not public.is_closed(date)
    and time in ('12:30', '13:00', '13:30', '14:00', '19:00', '19:30', '20:00', '20:30', '21:00')
    and fish is null
    and public.fishes_ok(fishes)
    and public.fishes_count(fishes) <= persons
    and public.fishes_available(fishes)
  );

-- the admin: no table added on, or moved to, a closed day
drop policy if exists "admins add" on public.reservations;
create policy "admins add" on public.reservations
  for insert to authenticated
  with check (public.is_admin() and public.fishes_ok(fishes) and not public.is_closed(date));

drop policy if exists "admins change" on public.reservations;
create policy "admins change" on public.reservations
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin() and not public.is_closed(date));
