"use client";

import { useSyncExternalStore } from "react";
import { DISHES, MENU_PRICE, VISIT } from "../../config";

/**
 * The order, shared by the turning table, the menu and the reservation.
 * There is one menu at one price per person: the guest picks one fish
 * (its position in DISHES) and says how many people come. The total is
 * people × MENU_PRICE.
 */
export type Order = { fish: number | null; guests: number };

let order: Order = { fish: null, guests: 2 };
const listeners = new Set<() => void>();
const set = (next: Partial<Order>) => { order = { ...order, ...next }; listeners.forEach((l) => l()); };
const start: Order = { fish: null, guests: 2 };

export const MAX_GUESTS = VISIT.maxGuests;

export const chooseFish = (fish: number) => set({ fish });
export const clearFish = () => set({ fish: null });
export const setGuests = (guests: number) => set({ guests: Math.min(MAX_GUESTS, Math.max(1, guests)) });

export function useOrder() {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l); }; },
    () => order,
    () => start,
  );
}

/** the fish alone, without the words after it: "Loup (bar)", "Sole" */
export const fishName = (i: number) => DISHES[i].name[0].replace(/,\s*$/, "");

export const orderTotal = (o: Order) => o.guests * MENU_PRICE;
export const people = (n: number) => `${n} ${n === 1 ? "personne" : "personnes"}`;
