"use client";

/**
 * Lets the menu below turn the table at the top: when a dish is added
 * from the menu, the table brings that dish to the front.
 */
type Listener = (dish: number) => void;
const listeners = new Set<Listener>();

export function onShowDish(l: Listener) {
  listeners.add(l);
  return () => { listeners.delete(l); };
}

export function showDish(dish: number) {
  listeners.forEach((l) => l(dish));
}
