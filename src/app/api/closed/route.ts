import { closedPeriods } from "@/lib/closed";
import { todayInRabat } from "@/lib/reservations";
import { supabaseServer } from "@/lib/supabase";

/**
 * GET /api/closed: the closing periods from today on (Ramadan, holidays),
 * so the booking form can say at once that a day is closed.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = supabaseServer();
  const periods = supabase ? await closedPeriods(supabase, todayInRabat()) : [];
  return Response.json({ periods }, { headers: { "Cache-Control": "no-store" } });
}
