"use client";

import { useSyncExternalStore } from "react";
import type { ClosedPeriod } from "../../lib/closed";

/** the closing periods (Ramadan, holidays), asked for once from /api/closed */
let periods: ClosedPeriod[] = [];
let asked = false;
const listeners = new Set<() => void>();
const NONE: ClosedPeriod[] = [];

export function useClosedPeriods() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      if (!asked) {
        asked = true;
        fetch("/api/closed", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : { periods: [] }))
          .then((d: { periods?: ClosedPeriod[] }) => { periods = d.periods ?? []; listeners.forEach((f) => f()); })
          .catch(() => {});
      }
      return () => { listeners.delete(l); };
    },
    () => periods,
    () => NONE,
  );
}
