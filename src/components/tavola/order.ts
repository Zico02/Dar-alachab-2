"use client";

import { useSyncExternalStore } from "react";
import { DISHES, MENU_PRICE, VISIT } from "../../config";
import { tr } from "../../i18n";

/**
 * The order, shared by the turning table, the menu and the reservation.
 * There is one menu at one price per person, and each person has their
 * own fish: `plates` holds one fish (its position in DISHES) per person
 * who has chosen, in the order they were added. `guests` is how many
 * people come; it is never fewer than the fish chosen, and those who
 * have not chosen yet choose on the day. The total is guests × MENU_PRICE.
 */
export type Order = { plates: number[]; guests: number };

const start: Order = { plates: [], guests: 2 };
let order: Order = start;
const listeners = new Set<() => void>();
const set = (next: Partial<Order>) => { order = { ...order, ...next }; listeners.forEach((l) => l()); };

export const MAX_GUESTS = VISIT.maxGuests;

/** one more plate of this fish: a new person at the table if everyone has already chosen */
export function addFish(fish: number) {
  if (order.plates.length >= MAX_GUESTS || isSoldOut(fish)) return false;
  const plates = [...order.plates, fish];
  set({ plates, guests: Math.max(order.guests, plates.length) });
  return true;
}

/** one plate of this fish fewer (the last one added); the person stays, to choose again */
export function removeFish(fish: number) {
  const at = order.plates.lastIndexOf(fish);
  if (at >= 0) set({ plates: order.plates.filter((_, i) => i !== at) });
}

/** the plate at this place at the table */
export const removePlate = (at: number) => set({ plates: order.plates.filter((_, i) => i !== at) });

export const clearFish = () => set({ plates: [] });

/** fewer people than plates: the last plates go */
export function setGuests(n: number) {
  const guests = Math.min(MAX_GUESTS, Math.max(1, n));
  set({ guests, plates: order.plates.slice(0, guests) });
}

export function useOrder() {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l); }; },
    () => order,
    () => start,
  );
}

/** the fish alone, without the words after it, in the current language: "Loup (bar)", "Sole" */
export const fishName = (i: number) => DISHES[i].name[0].replace(/[,،]\s*$/, "");

// the names as the reservations store them, in French whatever the language of the page
const STORED = DISHES.map((d) => d.name[0].replace(/,\s*$/, ""));

export const countOf = (o: Order, fish: number) => o.plates.filter((p) => p === fish).length;

/** each fish chosen and how many, in the menu's order */
export const fishCounts = (o: Order) =>
  DISHES.map((_, i) => ({ fish: i, count: countOf(o, i) })).filter((c) => c.count > 0);

/** "2 Loup (bar), 1 Dorade", for people to read */
export const fishSummary = (o: Order) => fishCounts(o).map((c) => `${c.count} ${fishName(c.fish)}`).join(", ");

/** { "Loup (bar)": 2, "Dorade": 1 }, as the reservation stores it */
export const fishRecord = (o: Order) => Object.fromEntries(fishCounts(o).map((c) => [STORED[c.fish], c.count]));

export const orderTotal = (o: Order) => o.guests * MENU_PRICE;
export const people = (n: number) => tr(n === 1 ? "{n} personne" : "{n} personnes", { n });

/* ── the fish sold out today, switched off by the admin (/api/fish) ── */

let soldOut: string[] = [];
let asked = false;
const soldListeners = new Set<() => void>();
const NONE: string[] = [];

/** the fish the admin has switched off: they leave the table and cannot be added */
export function setSoldOut(names: string[]) {
  soldOut = names;
  const plates = order.plates.filter((p) => !names.includes(STORED[p]));
  if (plates.length !== order.plates.length) set({ plates });
  soldListeners.forEach((l) => l());
}

export const isSoldOut = (fish: number) => soldOut.includes(STORED[fish]);

/** a fish's name as the reservations (and the admin) store it, in French */
export const STORED_NAME = (fish: number) => STORED[fish];

/** the sold-out fish, asked for once when the page first needs them */
export function useSoldOut() {
  return useSyncExternalStore(
    (l) => {
      soldListeners.add(l);
      if (!asked) {
        asked = true;
        fetch("/api/fish", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : { unavailable: [] }))
          .then((d: { unavailable?: string[] }) => setSoldOut(d.unavailable ?? []))
          .catch(() => {});
      }
      return () => { soldListeners.delete(l); };
    },
    () => soldOut,
    () => NONE,
  );
}
