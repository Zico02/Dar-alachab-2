-- Dar Al Achab: reservations
-- Run this once in the Supabase dashboard (SQL Editor → New query → paste → Run).
--
-- Who can do what (row level security):
--   visitors (anon)      can only ADD a reservation, and only a sensible one
--   admins               can read, change and delete every reservation
--   anyone else signed in sees nothing
-- An admin is a Supabase Auth user whose id is in public.admins (see the end of this file).

create extension if not exists pgcrypto;

create table if not exists public.reservations (
  id                uuid primary key default gen_random_uuid(),
  created_at        timestamptz not null default now(),
  date              date not null,
  time              text not null,
  name              text not null,
  phone             text not null,
  email             text,
  persons           integer not null,
  fish              text,
  message           text,
  status            text not null default 'en_attente',
  -- the menu price when the table was booked, so past takings stay right if the price changes
  price_per_person  integer not null default 200,

  constraint reservations_status_check  check (status in ('en_attente', 'confirme', 'arrive')),
  constraint reservations_persons_check check (persons between 1 and 40),
  constraint reservations_name_check    check (char_length(name) between 1 and 80),
  constraint reservations_phone_check   check (char_length(phone) between 6 and 30),
  constraint reservations_email_check   check (email is null or char_length(email) <= 120),
  constraint reservations_message_check check (message is null or char_length(message) <= 500),
  constraint reservations_fish_check    check (fish is null or fish in ('Loup (bar)', 'Dorade', 'Sole', 'Saint-Pierre'))
);

create index if not exists reservations_date_idx on public.reservations (date);
create index if not exists reservations_created_idx on public.reservations (created_at desc);

-- the people allowed into /admin
create table if not exists public.admins (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

alter table public.reservations enable row level security;
alter table public.admins enable row level security;

-- what the API may touch at all (new projects no longer grant this by default);
-- the policies below then decide which rows
grant usage on schema public to anon, authenticated;
grant insert on public.reservations to anon;
grant select, insert, update, delete on public.reservations to authenticated;
grant select on public.admins to authenticated;
grant execute on function public.is_admin() to authenticated;

-- visitors: a new reservation only, for an open day from today on, waiting to be confirmed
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
  );

drop policy if exists "admins read" on public.reservations;
create policy "admins read" on public.reservations
  for select to authenticated using (public.is_admin());

drop policy if exists "admins change" on public.reservations;
create policy "admins change" on public.reservations
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins delete" on public.reservations;
create policy "admins delete" on public.reservations
  for delete to authenticated using (public.is_admin());

-- an admin can see that they are one (the admin page checks this after signing in)
drop policy if exists "admins see themselves" on public.admins;
create policy "admins see themselves" on public.admins
  for select to authenticated using (user_id = auth.uid());

-- To make someone an admin:
--   1. Authentication → Users → Add user → Create new user (email + password, "Auto Confirm User")
--   2. Run, with that email:
--        insert into public.admins (user_id)
--        select id from auth.users where email = 'you@example.com';
