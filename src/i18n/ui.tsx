"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { LANGS, applyLang, setLang, tr, useLang, type Lang } from ".";

/**
 * The page in the chosen language. The texts are switched before the
 * page draws, and the page is drawn again from the top (the key), so
 * every part of it speaks the new language. Arabic reads right to left.
 */
export function LangRoot({ children }: { children: ReactNode }) {
  const lang = useLang();
  applyLang(lang);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);
  return <main key={lang}>{children}</main>;
}

/** the language button in the top bar */
export function LangSwitch() {
  const lang = useLang();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const current = LANGS.find((l) => l.id === lang)!;

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <div className="tv-lang" ref={root}>
      <button type="button" aria-haspopup="listbox" aria-expanded={open} aria-label={`${tr("Langue")} : ${current.label}`} onClick={() => setOpen((o) => !o)}>
        <Flag lang={lang} />
        <span>{current.short}</span>
      </button>
      {open && (
        <ul role="listbox" aria-label={tr("Langue")}>
          {LANGS.map((l) => (
            <li key={l.id}>
              <button
                type="button" role="option" aria-selected={l.id === lang} lang={l.id} dir={l.id === "ar" ? "rtl" : "ltr"}
                onClick={() => { setOpen(false); if (l.id !== lang) setLang(l.id); }}
              >
                <Flag lang={l.id} />{l.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * The flags, drawn here because Windows shows flag emoji as two letters.
 * Arabic is shown with the flag of Morocco.
 */
const FLAGS: Record<Lang, ReactNode> = {
  fr: (<><rect width="30" height="20" fill="#fff" /><rect width="10" height="20" fill="#002395" /><rect x="20" width="10" height="20" fill="#ed2939" /></>),
  en: (
    <>
      <rect width="30" height="20" fill="#012169" />
      <path d="M0 0l30 20M30 0L0 20" stroke="#fff" strokeWidth="4" />
      <path d="M0 0l30 20M30 0L0 20" stroke="#c8102e" strokeWidth="1.6" />
      <path d="M15 0v20M0 10h30" stroke="#fff" strokeWidth="6" />
      <path d="M15 0v20M0 10h30" stroke="#c8102e" strokeWidth="3.4" />
    </>
  ),
  ar: (
    <>
      <rect width="30" height="20" fill="#c1272d" />
      <path d="M15 5.2l1.13 3.47h3.65l-2.95 2.15 1.13 3.47L15 12.15l-2.96 2.14 1.13-3.47-2.95-2.15h3.65z" fill="none" stroke="#006233" strokeWidth="0.9" strokeLinejoin="round" />
    </>
  ),
  es: (<><rect width="30" height="20" fill="#aa151b" /><rect y="5" width="30" height="10" fill="#f1bf00" /></>),
  it: (<><rect width="30" height="20" fill="#fff" /><rect width="10" height="20" fill="#009246" /><rect x="20" width="10" height="20" fill="#ce2b37" /></>),
};

function Flag({ lang }: { lang: Lang }) {
  return <svg className="tv-flag" viewBox="0 0 30 20" aria-hidden="true">{FLAGS[lang]}</svg>;
}
