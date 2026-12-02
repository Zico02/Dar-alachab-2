-- Dar Al Achab: fish of the day
-- Run this once, after 0001 and 0002, in the SQL Editor (New query → paste → Run).
--
-- The admin can mark a fish as not available (not bought at the market,
-- sold out). The website then shows it as sold out and a booking cannot
-- ask for it, until the admin switches it back on.

create table if not exists public.fish_availability (
  name        text primary key check (name in ('Loup (bar)', 'Dorade', 'Sole', 'Saint-Pierre')),
  available   boolean not null default true,
  updated_at  timestamptz not null default now()
);

insert into public.fish_availability (name) values ('Loup (bar)'), ('Dorade'), ('Sole'), ('Saint-Pierre')
on conflict (name) do nothing;

alter table public.fish_availability enable row level security;

-- everyone may read it (the website shows it); only admins may change it
grant select on public.fish_availability to anon, authenticated;
grant update on public.fish_availability to authenticated;

drop policy if exists "everyone reads the fish of the day" on public.fish_availability;
create policy "everyone reads the fish of the day" on public.fish_availability
  for select to anon, authenticated using (true);

drop policy if exists "admins change the fish of the day" on public.fish_availability;
create policy "admins change the fish of the day" on public.fish_availability
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- true when none of the fish asked for is marked unavailable
create or replace function public.fishes_available(f jsonb)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select not exists (
    select 1
    from jsonb_each(case when jsonb_typeof(f) = 'object' then f else '{}'::jsonb end) e
    join public.fish_availability a on a.name = e.key
    where not a.available
  )
$$;
grant execute on function public.fishes_available(jsonb) to anon, authenticated;

-- visitors: as before, and only fish that are available today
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
    and public.fishes_available(fishes)
  );
