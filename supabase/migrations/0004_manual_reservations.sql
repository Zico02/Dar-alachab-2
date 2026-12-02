-- Dar Al Achab: reservations added by hand in the admin
-- Run this once, after 0001 to 0003, in the SQL Editor (New query → paste → Run).
--
-- Guests who walk in without booking, or who book by phone, are added from
-- /admin so every table is counted. Each reservation says where it came from
-- in `source`: 'site' (the website form), 'sur_place' (walked in) or
-- 'telephone' (booked by phone). A walk-in may leave no phone number.

alter table public.reservations add column if not exists source text not null default 'site';
alter table public.reservations drop constraint if exists reservations_source_check;
alter table public.reservations add constraint reservations_source_check check (source in ('site', 'sur_place', 'telephone'));

alter table public.reservations alter column phone drop not null;
alter table public.reservations drop constraint if exists reservations_phone_check;
alter table public.reservations add constraint reservations_phone_check check (phone is null or char_length(phone) between 6 and 30);

-- admins may add a reservation of any kind (any day, any status); visitors keep
-- the strict rules of "visitors can book", which also requires source = 'site'
drop policy if exists "admins add" on public.reservations;
create policy "admins add" on public.reservations
  for insert to authenticated
  with check (public.is_admin() and public.fishes_ok(fishes));

-- the website can only ever create 'site' bookings with a phone number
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
    and extract(isodow from date) <> 5  -- closed on Friday
    and time in ('12:30', '13:00', '13:30', '14:00', '19:00', '19:30', '20:00', '20:30', '21:00')
    and fish is null
    and public.fishes_ok(fishes)
    and public.fishes_count(fishes) <= persons
    and public.fishes_available(fishes)
  );
