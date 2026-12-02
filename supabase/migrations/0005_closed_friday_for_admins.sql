-- Dar Al Achab: no table on Friday, even added by hand
-- Run this once, after 0004, in the SQL Editor (New query → paste → Run).
--
-- The restaurant is closed on Friday. The website already refuses Fridays;
-- this makes the database refuse a Friday added from /admin too.

drop policy if exists "admins add" on public.reservations;
create policy "admins add" on public.reservations
  for insert to authenticated
  with check (
    public.is_admin()
    and public.fishes_ok(fishes)
    and extract(isodow from date) <> 5  -- closed on Friday
  );

-- an admin also cannot move a reservation onto a Friday
drop policy if exists "admins change" on public.reservations;
create policy "admins change" on public.reservations
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin() and extract(isodow from date) <> 5);
