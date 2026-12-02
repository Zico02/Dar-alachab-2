import type { SupabaseClient } from "@supabase/supabase-js";
import { VISIT } from "../config";

/**
 * The days the restaurant is closed: every Friday, and the closing periods
 * kept in the database (supabase/migrations/0006_closed_periods.sql), above
 * all Ramadan, whose dates the admin sets each year.
 */
export type ClosedPeriod = { id: string; starts: string; ends: string; label: string };

const dateOf = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const isFriday = (iso: string) => VISIT.closedDays.includes(dateOf(iso).getDay());

/** the closing period a day falls in, if any */
export const periodOf = (iso: string, periods: ClosedPeriod[]) => periods.find((p) => iso >= p.starts && iso <= p.ends) ?? null;

export const isClosed = (iso: string, periods: ClosedPeriod[]) => !!iso && (isFriday(iso) || !!periodOf(iso, periods));

/** the closing periods from today on; none if the table is not there yet */
export async function closedPeriods(supabase: SupabaseClient, from?: string): Promise<ClosedPeriod[]> {
  let q = supabase.from("closed_periods").select("id, starts, ends, label").order("starts");
  if (from) q = q.gte("ends", from);
  const { data, error } = await q;
  return error ? [] : (data as ClosedPeriod[]);
}
