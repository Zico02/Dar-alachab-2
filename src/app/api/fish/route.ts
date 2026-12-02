import { unavailableFish } from "@/lib/reservations";
import { supabaseServer } from "@/lib/supabase";

/**
 * GET /api/fish: the fish that are not available today (set by the admin),
 * as they are named in the reservations: { unavailable: ["Sole"] }.
 * Always fresh, so a fish switched off in the admin is shown at once.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = supabaseServer();
  const unavailable = supabase ? await unavailableFish(supabase) : [];
  return Response.json({ unavailable }, { headers: { "Cache-Control": "no-store" } });
}
