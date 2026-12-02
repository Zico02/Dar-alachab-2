-- Dar Al Achab: a last table at 21:30
-- Run this once, after 0006, in the SQL Editor (New query → paste → Run).
--
-- The website can now be booked at 21:30 too. (Tables added from /admin
-- could already take any time.)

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
    and time in ('12:30', '13:00', '13:30', '14:00', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30')
    and fish is null
    and public.fishes_ok(fishes)
    and public.fishes_count(fishes) <= persons
    and public.fishes_available(fishes)
  );
