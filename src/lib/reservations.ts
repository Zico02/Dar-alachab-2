import type { SupabaseClient } from "@supabase/supabase-js";
import { DISHES, MENU_PRICE, VISIT } from "../config";

/** a reservation as it is stored (supabase/migrations/0001_reservations.sql) */
export type Reservation = {
  id: string;
  created_at: string;
  date: string; // yyyy-mm-dd
  time: string; // hh:mm
  name: string;
  /** a guest who walked in may have left none */
  phone: string | null;
  email: string | null;
  persons: number;
  /** before one fish per person: the table's one fish */
  fish: string | null;
  /** how many of each fish, { "Loup (bar)": 2, "Dorade": 1 } (0002_fish_per_person.sql) */
  fishes: Fishes | null;
  message: string | null;
  status: Status;
  price_per_person: number;
  /** where it came from (0004_manual_reservations.sql); missing before that */
  source?: Source;
};

/** the website form, a guest who walked in, or a booking taken by phone */
export type Source = "site" | "sur_place" | "telephone";
export const SOURCE_LABEL: Record<Source, string> = { site: "Site", sur_place: "Sur place", telephone: "Téléphone" };

export type Fishes = Record<string, number>;

export type Status = "en_attente" | "confirme" | "arrive";
export const STATUSES: Status[] = ["en_attente", "confirme", "arrive"];
export const STATUS_LABEL: Record<Status, string> = { en_attente: "En attente", confirme: "Confirmé", arrive: "Arrivé" };
/** the button that moves a reservation to this status */
export const STATUS_ACTION: Record<Status, string> = { en_attente: "En attente", confirme: "Confirmer", arrive: "Arrivé" };

/** the fish a guest can choose, as they are stored */
export const FISH = DISHES.filter((d) => d.choice).map((d) => d.name[0].replace(/,\s*$/, ""));

export const MAX_PERSONS = VISIT.maxGuests;

/** the fish of a reservation, whichever way it was stored */
export function fishesOf(r: Pick<Reservation, "fish" | "fishes" | "persons">): Fishes {
  if (r.fishes && Object.keys(r.fishes).length) return r.fishes;
  return r.fish ? { [r.fish]: r.persons } : {};
}

/** the fish of a reservation in words: "2 Loup (bar) · 1 Dorade" */
export function fishesText(r: Pick<Reservation, "fish" | "fishes" | "persons">) {
  const f = fishesOf(r);
  return FISH.filter((k) => f[k]).map((k) => `${f[k]} ${k}`).join(" · ");
}

/** what a reservation brought in: only once the guests have come */
export const amountOf = (r: Pick<Reservation, "status" | "persons" | "price_per_person">) =>
  r.status === "arrive" ? r.persons * (r.price_per_person || MENU_PRICE) : 0;

/** today in Rabat, as yyyy-mm-dd */
export function todayInRabat(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Casablanca", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export const dateOf = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export type NewReservation = {
  date: string;
  time: string;
  name: string;
  phone: string;
  email: string | null;
  persons: number;
  fishes: Fishes | null;
  message: string | null;
};

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/**
 * Checks a booking sent by the form. Returns the cleaned reservation, or
 * the first problem, in words a guest can read.
 */
export function checkReservation(body: unknown): { ok: true; value: NewReservation } | { ok: false; error: string } {
  const b = (body ?? {}) as Record<string, unknown>;
  const date = text(b.date, 10);
  const time = text(b.time, 5);
  const name = text(b.name, 80);
  const phone = text(b.phone, 30);
  const email = text(b.email, 120) || null;
  const message = text(b.message, 500) || null;
  const persons = Number(b.persons);
  // how many of each fish; an old form may still send one fish for the table
  const raw = b.fishes && typeof b.fishes === "object" && !Array.isArray(b.fishes)
    ? (b.fishes as Record<string, unknown>)
    : typeof b.fish === "string" && b.fish ? { [b.fish]: persons } : {};
  const fishes: Fishes = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!FISH.includes(k)) return { ok: false, error: "Ce poisson n'est pas au menu." };
    const n = Number(v);
    if (!Number.isInteger(n) || n < 0 || n > MAX_PERSONS) return { ok: false, error: "Le nombre de poissons n'est pas valide." };
    if (n > 0) fishes[k] = n;
  }
  const plates = Object.values(fishes).reduce((a, n) => a + n, 0);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, error: "Choisissez un jour." };
  const today = todayInRabat();
  if (date < today) return { ok: false, error: "Ce jour est déjà passé : choisissez une autre date." };
  if (VISIT.closedDays.includes(dateOf(date).getDay())) return { ok: false, error: VISIT.closedNote };
  if (!VISIT.times.includes(time)) return { ok: false, error: "Choisissez une heure." };
  if (!name) return { ok: false, error: "Indiquez votre nom." };
  if (phone.replace(/\D/g, "").length < 8) return { ok: false, error: "Indiquez un numéro de téléphone valide." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Cet email ne semble pas valide." };
  if (!Number.isInteger(persons) || persons < 1) return { ok: false, error: "Indiquez le nombre de personnes." };
  if (persons > MAX_PERSONS) return { ok: false, error: `À partir de ${MAX_PERSONS + 1} personnes, merci de nous appeler.` };
  if (plates > persons) return { ok: false, error: "Un poisson par personne : retirez un poisson ou ajoutez une personne." };

  return { ok: true, value: { date, time, name, phone, email, persons, fishes: plates ? fishes : null, message } };
}

/* ── the fish of the day (supabase/migrations/0003_fish_availability.sql) ── */

export type FishAvailability = { name: string; available: boolean; updated_at: string };

/** the fish switched off by the admin; none if the table is not there yet */
export async function unavailableFish(supabase: SupabaseClient): Promise<string[]> {
  const { data, error } = await supabase.from("fish_availability").select("name").eq("available", false);
  if (error) return [];
  return (data ?? []).map((r: { name: string }) => r.name).filter((n) => FISH.includes(n));
}
