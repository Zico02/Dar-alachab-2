import { MENU_PRICE } from "@/config";
import { closedPeriods, periodOf } from "@/lib/closed";
import { checkReservation, unavailableFish } from "@/lib/reservations";
import { supabaseServer } from "@/lib/supabase";

/**
 * POST /api/reservations: a guest books a table from the website.
 * The booking is checked here (with readable errors) and again by the
 * database's row level security, then saved as "en attente".
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Requête invalide." }, { status: 400 });
  }

  const checked = checkReservation(body);
  if (!checked.ok) return Response.json({ error: checked.error }, { status: 422 });

  const supabase = supabaseServer();
  if (!supabase) {
    return Response.json(
      { error: "Les réservations en ligne ne sont pas encore ouvertes : appelez-nous au 05 37 20 20 37." },
      { status: 503 },
    );
  }

  // a closing period (Ramadan, holidays) set in the admin
  const closing = periodOf(checked.value.date, await closedPeriods(supabase));
  if (closing) {
    return Response.json({ error: closing.label === "Ramadan" ? "Le restaurant est fermé pendant le Ramadan : choisissez un autre jour." : "Le restaurant est fermé ce jour-là : choisissez un autre jour." }, { status: 422 });
  }

  // a fish the admin has switched off today cannot be booked
  const out = await unavailableFish(supabase);
  const asked = Object.keys(checked.value.fishes ?? {}).filter((f) => out.includes(f));
  if (asked.length) {
    return Response.json({ error: "Ce poisson n'est plus disponible aujourd'hui : retirez-le de votre table ou choisissez-en un autre.", unavailable: out }, { status: 409 });
  }

  const { error } = await supabase.from("reservations").insert({ ...checked.value, status: "en_attente", price_per_person: MENU_PRICE });
  if (error) {
    console.error("reservation insert failed:", error.message);
    return Response.json({ error: "La réservation n'a pas pu être enregistrée. Réessayez ou appelez-nous." }, { status: 500 });
  }
  return Response.json({ ok: true }, { status: 201 });
}
