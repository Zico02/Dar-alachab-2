"use client";

import { useSyncExternalStore } from "react";
import { BRAND, DISHES, FIND, KITCHEN, MARKET, MENU, NAV, REVIEWS, VISIT } from "../config";
import { DICT } from "./dict";

/**
 * The site's languages. The words are written in French in config.ts and
 * in the components; DICT gives each French text in the other languages,
 * and anything missing from it simply stays in French.
 */
export type Lang = "fr" | "en" | "ar" | "es" | "it";

export const LANGS: { id: Lang; label: string; short: string; locale: string }[] = [
  { id: "fr", label: "Français", short: "FR", locale: "fr-FR" },
  { id: "en", label: "English", short: "EN", locale: "en-GB" },
  { id: "ar", label: "العربية", short: "ع", locale: "ar-MA" },
  { id: "es", label: "Español", short: "ES", locale: "es-ES" },
  { id: "it", label: "Italiano", short: "IT", locale: "it-IT" },
];

const COLUMN: Record<Exclude<Lang, "fr">, number> = { en: 0, ar: 1, es: 2, it: 3 };
const KEY = "dar-al-achab-lang";

let current: Lang = "fr";

/** a French text in the current language; {name} marks are filled from `params` */
export function tr(fr: string, params?: Record<string, string | number>) {
  let out = current === "fr" ? fr : (DICT[fr]?.[COLUMN[current]] ?? fr);
  if (params) out = out.replace(/\{(\w+)\}/g, (_, k: string) => String(params[k] ?? ""));
  return out;
}

export const locale = () => LANGS.find((l) => l.id === current)!.locale;

/* ── the chosen language, remembered in the browser ── */

const listeners = new Set<() => void>();
const saved = (): Lang => {
  try {
    const v = localStorage.getItem(KEY);
    return LANGS.some((l) => l.id === v) ? (v as Lang) : "fr";
  } catch {
    return "fr";
  }
};
let chosen: Lang | null = null;

export function setLang(lang: Lang) {
  chosen = lang;
  try { localStorage.setItem(KEY, lang); } catch { /* private window: this visit only */ }
  listeners.forEach((l) => l());
}

export function useLang(): Lang {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l); }; },
    () => (chosen ??= saved()),
    () => "fr",
  );
}

/* ── the words of config.ts, put into the language ── */

// config.ts as written, in French, so that it can be put back
const SOURCES = { BRAND, NAV, DISHES, KITCHEN, MARKET, MENU, REVIEWS, VISIT, FIND };
const FRENCH = JSON.parse(JSON.stringify(SOURCES)) as typeof SOURCES;

function walk(target: unknown, fr: unknown) {
  if (!target || typeof target !== "object" || !fr || typeof fr !== "object") return;
  const t = target as Record<string, unknown>, f = fr as Record<string, unknown>;
  for (const k of Object.keys(f)) {
    if (typeof f[k] === "string") t[k] = tr(f[k] as string);
    else walk(t[k], f[k]);
  }
}

/**
 * Switches the whole site to `lang`: the texts of config.ts are rewritten
 * in place (from the French kept above), and tr() answers in that language.
 * Called while the page renders; the page is then drawn again from the top.
 */
export function applyLang(lang: Lang) {
  if (lang === current && lang !== "fr") return;
  current = lang;
  walk(SOURCES, FRENCH);
}
