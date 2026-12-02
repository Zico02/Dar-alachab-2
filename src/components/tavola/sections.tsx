"use client";

import { Fragment, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ASSETS, DISHES, DISH_DIR, FIND, FOOTER, INGREDIENTS, KITCHEN, ingSrc, MARKET, MENU, MENU_PRICE, NAV, REVIEWS, VISIT, money } from "../../config";
import { locale, tr } from "../../i18n";
import { periodOf } from "../../lib/closed";
import { useClosedPeriods } from "./closed";
import { MAX_GUESTS, addFish, clearFish, countOf, fishName, fishRecord, fishSummary, orderTotal, people, removeFish, removePlate, setGuests, setSoldOut, STORED_NAME, useOrder, useSoldOut } from "./order";
import { showDish } from "./front";

/**
 * Everything below the table: the house, the menu with a table of
 * your own, the reviews, a reservation and the footer. The words come
 * from config.ts; the classes all start with tx- (see globals.css).
 */

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const rad = (d: number) => (d * Math.PI) / 180;

/** "*words*" in config text are set in italic */
function stars(text: string): ReactNode {
  return text.split(/\*([^*]+)\*/).map((part, i) => (i % 2 ? <em key={i}>{part}</em> : <Fragment key={i}>{part}</Fragment>));
}

/** a picture from /dishes; with no file, or until it loads, a plain bowl with the first letter */
function Plate({ file, name }: { file: string; name: string }) {
  const [broken, setBroken] = useState(false);
  if (broken || !file) return <span className="tx-bowl" aria-hidden>{name[0]}</span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`${DISH_DIR}/${file}`} alt="" draggable={false} onError={() => setBroken(true)} />;
}

/** a sum that runs to its new value instead of jumping */
function Rolling({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    if (start === value) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { from.current = value; setShown(value); return; }
    const t0 = performance.now();
    let raf = requestAnimationFrame(function tick(now) {
      const k = Math.min(1, (now - t0) / 300);
      const v = Math.round(start + (value - start) * (1 - Math.pow(1 - k, 3)));
      from.current = v;
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{money(shown)}</>;
}

/* ── the kitchen ──────────────────────────────────────────────────── */

function Kitchen() {
  const ref = useRef<HTMLElement>(null);
  // --p runs 0 → 1 as the section crosses the screen; the cut-outs drift with it
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const b = el.getBoundingClientRect();
      const H = window.innerHeight;
      el.style.setProperty("--p", String(clamp((H - b.top) / (H + b.height), 0, 1)));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, []);


  return (
    <section id={KITCHEN.id} className="tx-kitchen" ref={ref} style={{ ["--p" as string]: 0 }}>
      {/* the words, with the cut-outs drifting round them: kept in this box, so they never reach the photos */}
      <div className="tx-kitchen-top">
      {KITCHEN.cutouts.map((ing, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={i} className={`tx-drift tx-drift-${i + 1}`} src={ingSrc(ing)} alt="" aria-hidden="true" draggable={false} />
      ))}
      <div className="tx-wrap">
        {/* the fish of the day, just above the title, rising to the right; each tells its name, its good and its dish */}
        <div className="tx-sea">
          <p className="tx-eyebrow tx-sea-title"><i />{KITCHEN.fishTitle}</p>
          {KITCHEN.fish.map((f, i) => (
            <span key={f.key} className={`tx-fish tx-fish-${i + 1}`} tabIndex={0} aria-describedby={`tx-fish-card-${i}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ingSrc(f.key)} alt={f.name} draggable={false} />
              <span className="tx-fish-card" id={`tx-fish-card-${i}`} role="tooltip">
                <b>{f.name}</b>
                <span><em>{tr("Bienfaits")}</em>{f.benefits}</span>
                <span><em>{tr("Au menu")}</em>{f.recipe}</span>
              </span>
            </span>
          ))}
        </div>
        <p className="tx-eyebrow" data-rv><i />{KITCHEN.eyebrow}</p>
        <h2 className="tx-statement" data-rv>{stars(KITCHEN.title)}</h2>
        <div className="tx-kitchen-foot">
          <p className="tx-text" data-rv>{KITCHEN.text}</p>
          <dl className="tx-facts" data-rv>
            {KITCHEN.facts.map((f) => <div key={f.label}><dd>{f.n}</dd><dt>{f.label}</dt></div>)}
          </dl>
        </div>
      </div>
      </div>
      <div className="tx-wrap">
        <div className="tx-gallery">
          {KITCHEN.gallery.map((g, i) => (
            <figure key={g.file} className={`tx-photo tx-photo-${i + 1}`} data-rv>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/maison/${g.file}`} alt={g.alt} width={g.w} height={g.h} loading="lazy" draggable={false} />
              <figcaption>{g.caption}</figcaption>
            </figure>
          ))}
        </div>
      </div>
      <div className="tx-market" aria-label={MARKET.title}>
        <p className="tx-market-title">{MARKET.title}</p>
        <div className="tx-market-run">
          <ul>
            {/* twice over, so the strip runs without a seam */}
            {[...MARKET.items, ...MARKET.items].map((m, i) => (
              <li key={i} aria-hidden={i >= MARKET.items.length ? true : undefined}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${MARKET.dir}/${m.file}`} alt="" draggable={false} />
                <b>{m.name}</b><span>{m.from}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ── the menu and your table ──────────────────────────────────────── */

/**
 * Where the plates sit on your table, for 1 to 15 different things on it.
 * Sizes and distances are shares of the cloth's width: a plate in the
 * middle (or not), then rings of [plates, distance from the middle, angle of the first].
 */
const SEATING: { size: number; middle: boolean; rings: [number, number, number][] }[] = [
  { size: 0.56, middle: true, rings: [] },
  { size: 0.42, middle: false, rings: [[2, 0.24, -90]] },
  { size: 0.39, middle: false, rings: [[3, 0.255, -90]] },
  { size: 0.35, middle: false, rings: [[4, 0.275, -90]] },
  { size: 0.31, middle: false, rings: [[5, 0.2822, -90]] },
  { size: 0.28, middle: false, rings: [[6, 0.2936, -90]] },
  { size: 0.27, middle: true, rings: [[6, 0.33, -90]] },
  { size: 0.25, middle: true, rings: [[7, 0.34, -90]] },
  { size: 0.22, middle: true, rings: [[8, 0.355, -90]] },
  { size: 0.2, middle: true, rings: [[9, 0.365, -90]] },
  { size: 0.19, middle: true, rings: [[10, 0.37, -90]] },
  { size: 0.18, middle: false, rings: [[4, 0.15, -45], [8, 0.385, -90]] },
  { size: 0.18, middle: false, rings: [[4, 0.15, -45], [9, 0.385, -90]] },
  { size: 0.18, middle: false, rings: [[5, 0.17, -45], [9, 0.385, -90]] },
  { size: 0.18, middle: false, rings: [[5, 0.17, -45], [10, 0.385, -90]] },
];

function seating(n: number, top: number) {
  const s = SEATING[clamp(n, 1, SEATING.length) - 1];
  const spots: { left: string; top: string }[] = [];
  const at = (r: number, a: number) => ({
    left: `${+(50 + 100 * top * r * Math.cos(rad(a))).toFixed(4)}%`,
    top: `${+(50 + 100 * top * r * Math.sin(rad(a))).toFixed(4)}%`,
  });
  if (s.middle) spots.push(at(0, 0));
  for (const [count, r, start] of s.rings) for (let i = 0; i < count; i++) spots.push(at(r, start + (360 / count) * i));
  return { size: `${+(100 * top * s.size).toFixed(4)}%`, spots };
}

/** the courses of the menu, in the order they come: every dish of the menu, grouped */
const courses = () => {
  const out: { course: string; choice: boolean; items: { key: string; dish: number; name: string; line: string; choice: boolean; file: string }[] }[] = [];
  DISHES.forEach((d, i) => {
    let c = out.find((x) => x.course === d.course);
    if (!c) out.push((c = { course: d.course, choice: !!d.choice, items: [] }));
    c.items.push({ key: `d${i}`, dish: i, name: d.name.join(" "), line: d.line, choice: !!d.choice, file: d.file });
  });
  return out;
};

/** a table number */
const orderNumber = () => 10 + Math.floor(Math.random() * 90);

/** a person more or fewer: shared by your table and the reservation */
function Guests({ label }: { label: string }) {
  const { guests } = useOrder();
  return (
    <div className="tx-step" role="group" aria-label={label}>
      <button type="button" aria-label={tr("Une personne de moins")} disabled={guests <= 1} onClick={() => setGuests(guests - 1)}>−</button>
      <output>{guests}</output>
      <button type="button" aria-label={tr("Une personne de plus")} disabled={guests >= MAX_GUESTS} onClick={() => setGuests(guests + 1)}>+</button>
    </div>
  );
}

function Menu() {
  const order = useOrder();
  const { plates: chosen, guests } = order;
  const soldOut = useSoldOut();
  const [featured, setFeatured] = useState(0);
  const [photo, setPhoto] = useState(true);
  const [sent, setSent] = useState<{ no: number; text: string } | null>(null);
  const [veil, setVeil] = useState(false);
  const table = useRef<HTMLDivElement>(null);
  const flight = useRef<DOMRect | null>(null);
  const t = MENU.table;
  const top = photo ? t.top : 1;
  // a place for each person once a fish is chosen: their fish, or an empty plate for those still choosing
  const plates = chosen.length ? guests : 0;
  const waiting = guests - chosen.length;
  const { size, spots } = seating(plates, top);
  const total = orderTotal(order);
  const dish = DISHES[featured];

  // if the photograph of the table is missing, a plain round cloth is drawn
  useEffect(() => {
    const img = new Image();
    img.onerror = () => setPhoto(false);
    img.src = `${ASSETS}/${t.image}`;
  }, [t.image]);

  const pick = (dishIndex: number, from: HTMLElement) => {
    setFeatured(dishIndex);
    showDish(dishIndex);
    // a course that comes with the menu is only shown on the table; a fish is one more plate of it
    if (!DISHES[dishIndex].choice) return;
    const rect = from.getBoundingClientRect();
    if (addFish(dishIndex)) flight.current = rect;
  };

  // the fish just added flies from the menu onto its place at the table
  useLayoutEffect(() => {
    const from = flight.current;
    flight.current = null;
    if (!from || !table.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seat = table.current.querySelectorAll<HTMLElement>(".tx-seat")[chosen.length - 1];
    if (!seat) return;
    seat.getAnimations().forEach((a) => { if (a.id === "fly") a.cancel(); });
    const to = seat.getBoundingClientRect();
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const s0 = from.width / to.width;
    const a = seat.animate([
      { offset: 0, transform: `translate(${dx}px, ${dy}px) scale(${s0}) rotate(-200deg)` },
      { offset: 0.55, transform: `translate(${dx * 0.42}px, ${dy * 0.42 - 70}px) scale(${Math.pow(s0, 0.185)}) rotate(-70deg)` },
      { offset: 0.86, transform: "translate(0px, 0px) scale(1.06) rotate(6deg)" },
      { offset: 1, transform: "none" },
    ], { duration: 820, easing: "cubic-bezier(0.3, 0.7, 0.3, 1)", fill: "backwards" });
    a.id = "fly";
  }, [chosen.length]);

  const send = () => {
    if (!chosen.length) return;
    const rest = waiting ? tr(", {n} à choisir sur place", { n: waiting }) : "";
    setSent({ no: orderNumber(), text: tr("{people} : {fish}{rest}. {total}.", { people: people(guests), fish: fishSummary(order), rest, total: money(total) }) });
    setVeil(true);
  };

  useEffect(() => {
    if (!veil) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setVeil(false); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [veil]);

  return (
    <>
      <section id={MENU.id} className="tx-menu" style={{ ["--floor" as string]: dish.floor, ["--accent" as string]: dish.accent }}>
        <div className="tx-wrap tx-menu-grid">
          <div className="tx-menu-head">
            <p className="tx-eyebrow" data-rv><i />{MENU.eyebrow}</p>
            <h2 className="tx-title" data-rv>{MENU.title}</h2>
            <p className="tx-text tx-menu-lead" data-rv>{MENU.lead}</p>
          </div>

          <div className="tx-menu-side">
            <div className="tx-yours">
              <div
                ref={table}
                className={`tx-table${plates ? "" : " is-empty"}${photo ? " has-photo" : ""}`}
                style={{ ["--size" as string]: size, ["--photo" as string]: `url(${ASSETS}/${t.image})`, ["--top" as string]: `${top * 100}%` }}
              >
                <div className="tx-table-cloth">
                  <svg viewBox="0 0 200 200" aria-hidden="true">
                    <defs><path id="tx-ring" d="M100 100 m-78 0 a78 78 0 1 1 156 0 a78 78 0 1 1 -156 0" /></defs>
                    <text><textPath href="#tx-ring" textLength="486">{t.ring}</textPath></text>
                  </svg>
                </div>
                <p className="tx-table-hint">{t.empty}</p>
                {spots.slice(0, plates).map((spot, i) => {
                  const f = chosen[i];
                  if (f === undefined) {
                    return <span key={`wait${i}`} className="tx-seat is-waiting" style={spot} title={tr("Poisson à choisir")}><i aria-hidden="true">?</i></span>;
                  }
                  return (
                    <button key={`${i}-${f}`} type="button" className="tx-seat" aria-label={tr("Retirer ce {fish} de votre table", { fish: fishName(f) })} style={spot} onClick={() => removePlate(i)}>
                      <Plate file={DISHES[f].file} name={fishName(f)} />
                    </button>
                  );
                })}
              </div>

              <div className="tx-slip" aria-label={tr("Votre table")}>
                <p className="tx-slip-head">
                  <b>{t.title}</b><span>{chosen.length ? fishSummary(order) : t.none}</span>
                  {chosen.length > 0 && <button type="button" className="tx-clear" onClick={clearFish}>{t.clear}</button>}
                </p>
                <div className="tx-slip-guests">
                  <span>{tr("Personnes")}</span>
                  <Guests label={tr("Nombre de personnes")} />
                  <i>× {money(MENU_PRICE)}</i>
                </div>
                {chosen.length > 0 && waiting > 0 && <p className="tx-slip-wait">{waiting === 1 ? tr("1 personne n'a pas encore son poisson : ajoutez-le ci-contre, ou choisissez sur place.") : tr("{n} personnes n'ont pas encore leur poisson : ajoutez-les ci-contre, ou choisissez sur place.", { n: waiting })}</p>}
                <p className="tx-slip-total"><span>{tr("Total")}</span><b><Rolling value={total} /></b></p>
                <button type="button" className="tx-send" disabled={!chosen.length} onClick={send}>{t.send} <i aria-hidden="true">→</i></button>
              </div>
            </div>
          </div>

          <div className="tx-menu-list">
            {courses().map((c) => (
              <div className="tx-course" data-rv key={c.course}>
                <h3>{c.course}{c.choice && <span className="tx-pick">{MENU.pick}</span>}</h3>
                <ul>
                  {c.items.map((it) => {
                    const count = it.choice ? countOf(order, it.dish) : 0;
                    const full = chosen.length >= MAX_GUESTS;
                    // the admin has switched this fish off today
                    const out = it.choice && soldOut.includes(STORED_NAME(it.dish));
                    return (
                      <li key={it.key} className={out ? "is-out" : count ? "has-count" : undefined}>
                        <button
                          type="button"
                          className={it.dish === featured ? "is-on" : ""}
                          aria-label={out ? tr("{fish} : épuisé aujourd'hui", { fish: fishName(it.dish) }) : it.choice ? tr("Ajouter un {fish} à votre table", { fish: fishName(it.dish) }) + (count ? tr(" ({n} déjà)", { n: count }) : "") : tr("{name}, compris dans le menu", { name: it.name })}
                          onClick={(e) => pick(it.dish, e.currentTarget.querySelector(".tx-thumb") as HTMLElement)}
                        >
                          <span className="tx-thumb"><Plate file={it.file} name={it.name} />{count > 0 && <b key={count}>{count}</b>}</span>
                          <span className="tx-dish"><b>{it.name}</b><span>{it.line}</span></span>
                          <span className="tx-dots" aria-hidden="true" />
                          <span className="tx-price">{out ? tr("Épuisé") : !it.choice ? MENU.included : count ? MENU.chosen : MENU.choose}</span>
                          <span className={`tx-plus${!it.choice ? " is-included" : out ? " is-out" : ""}`} aria-hidden="true">{!it.choice ? "✓" : out ? "×" : "+"}</span>
                        </button>
                        {out && <p className="tx-out-note">{tr("Pas de {fish} aujourd'hui : il n'était pas au marché. Choisissez un autre poisson.", { fish: fishName(it.dish) })}</p>}
                        {count > 0 && !out && (
                          <div className="tx-count" role="group" aria-label={tr("{fish} à votre table", { fish: fishName(it.dish) })}>
                            <button type="button" aria-label={tr("Un {fish} de moins", { fish: fishName(it.dish) })} onClick={() => removeFish(it.dish)}>−</button>
                            <output aria-live="polite">{count}</output>
                            <button
                              type="button" aria-label={tr("Un {fish} de plus", { fish: fishName(it.dish) })} disabled={full}
                              onClick={(e) => pick(it.dish, e.currentTarget.closest("li")?.querySelector(".tx-thumb") as HTMLElement)}
                            >+</button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            <p className="tx-note">{MENU.note}</p>
            <figure className="tx-card" data-rv>
              <a href={MENU.card.image} target="_blank" rel="noopener noreferrer" aria-label={tr("Voir la carte en grand")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={MENU.card.image} alt={tr("La carte du menu Dar Al Achab, 220 DH par personne")} width={MENU.card.w} height={MENU.card.h} loading="lazy" />
              </a>
              <figcaption>{MENU.card.caption}</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <div className={`tx-veil${veil ? " is-on" : ""}`} aria-hidden={!veil} onClick={(e) => { if (e.target === e.currentTarget) setVeil(false); }}>
        <div className="tx-sent" role="dialog" aria-modal="true" aria-label={tr("Votre table")}>
          <p className="tx-sent-eye">Table n° {sent?.no ?? 0}</p>
          <h2>{tr("Votre table est")} <em>{tr("prête.")}</em></h2>
          <p>{sent?.text} {t.sent}</p>
          <div>
            <a className="tx-send" href={`#${VISIT.id}`} tabIndex={veil ? 0 : -1} onClick={() => setVeil(false)}>{tr("Réserver une table")}</a>
            <button type="button" className="tx-link" tabIndex={veil ? 0 : -1} onClick={() => setVeil(false)}>{tr("Fermer")}</button>
          </div>
        </div>
      </div>
    </>
  );
}

/* ── the reviews ──────────────────────────────────────────────────── */

function Reviews() {
  return (
    <section id={REVIEWS.id} className="tx-wine">
      <div className="tx-wrap">
        <div className="tx-wine-head">
          <div>
            <p className="tx-eyebrow" data-rv><i />{REVIEWS.eyebrow}</p>
            <h2 className="tx-statement tx-statement-s" data-rv>{stars(REVIEWS.title)}</h2>
          </div>
          <p className="tx-text" data-rv>{REVIEWS.text}</p>
        </div>
        <ul className="tx-wine-table tx-reviews" aria-label={tr("Avis de nos clients")}>
          {REVIEWS.list.map((r) => {
            const d = DISHES[r.with];
            return (
              <li className="tx-wine-row tx-review" data-rv key={r.name}>
                <span className="tx-wine-name"><b>{r.name}</b><span aria-label={tr("{n} étoiles sur 5", { n: r.stars })}>{"★".repeat(r.stars)}</span></span>
                <span className="tx-wine-with">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`${DISH_DIR}/${d.file}`} alt="" draggable={false} />
                  <q>{r.text}</q>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ── a table ──────────────────────────────────────────────────────── */

const WORDS = ["un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze"];
const noSubscribe = () => () => {};
const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function Visit() {
  const order = useOrder();
  const { guests, plates: chosen } = order;
  const waiting = guests - chosen.length;
  const [time, setTime] = useState(VISIT.times[Math.floor(VISIT.times.length / 2)]);
  // today is only known in the browser
  const today = useSyncExternalStore(noSubscribe, () => isoDay(new Date()), () => "");
  const [picked, setDay] = useState("");
  const day = picked || today;
  const [held, setHeld] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", email: "", message: "" });
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const field = (k: keyof typeof form) => ({ value: form[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value })) });
  const dateOf = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
  // closed on Fridays, and during the closing periods set in the admin (Ramadan above all)
  const periods = useClosedPeriods();
  const friday = day !== "" && VISIT.closedDays.includes(dateOf(day).getDay());
  const closing = day ? periodOf(day, periods) : null;
  const closed = friday || !!closing;
  const closedNote = friday ? VISIT.closedNote
    : closing?.label === "Ramadan" ? tr("Le restaurant est fermé pendant le Ramadan : choisissez un autre jour.")
    : tr("Le restaurant est fermé ce jour-là : choisissez un autre jour.");

  // the booking goes to /api/reservations, which saves it for the admin page
  const hold = async (e: React.FormEvent) => {
    e.preventDefault();
    if (closed || sending) return;
    setSending(true);
    setProblem(null);
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: day, time, persons: guests, fishes: fishRecord(order), ...form }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409 && Array.isArray(data.unavailable)) setSoldOut(data.unavailable);
      if (!res.ok) { setProblem(tr(data.error ?? "La réservation n'a pas pu être envoyée. Réessayez ou appelez-nous.")); return; }
      const when = dateOf(day).toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" });
      const menu = chosen.length ? tr(" ({fish}{rest})", { fish: fishSummary(order), rest: waiting ? tr(", {n} à choisir sur place", { n: waiting }) : "" }) : "";
      setHeld(`${tr("{people}{menu}, {when} à {time}. Total : {total}.", { people: people(guests), menu, when, time, total: money(orderTotal(order)) })} ${VISIT.text.split(".")[0]}.`);
      setForm({ name: "", phone: "", email: "", message: "" });
    } catch {
      setProblem(tr("Pas de connexion. Réessayez ou appelez-nous au 05 37 20 20 37."));
    } finally {
      setSending(false);
    }
  };

  const plate = DISHES[VISIT.plate];
  return (
    <section id={VISIT.id} className="tx-visit">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="tx-visit-plate" src={`${DISH_DIR}/${plate.file}`} alt="" aria-hidden="true" draggable={false} />
      <div className="tx-wrap tx-visit-grid">
        <div>
          <p className="tx-eyebrow" data-rv><i />{VISIT.eyebrow}</p>
          <h2 className="tx-statement tx-statement-s" data-rv>{VISIT.title} <em>{WORDS[guests - 1] ? tr(WORDS[guests - 1]) : guests}.</em></h2>
          {held ? (
            <div className="tx-held" role="status">
              <p className="tx-held-big">{tr("Noté.")}</p>
              <p>{held}</p>
              <button type="button" className="tx-link" onClick={() => setHeld(null)}>{tr("Modifier")}</button>
            </div>
          ) : (
            <form className="tx-form" data-rv onSubmit={hold}>
              <div className="tx-field">
                <span id="tx-guests">{tr("Personnes")}</span>
                <Guests label={tr("Personnes")} />
              </div>
              <label className="tx-field">
                <span>{tr("Jour")}</span>
                <input type="date" required value={day} min={today || undefined} aria-invalid={closed} onChange={(e) => setDay(e.target.value)} />
                {closed && <em className="tx-closed" role="alert">{closedNote}</em>}
              </label>
              <div className="tx-field tx-field-wide">
                <span id="tx-time">{tr("Heure")}</span>
                <div className="tx-times" role="group" aria-labelledby="tx-time">
                  {VISIT.times.map((t) => <button key={t} type="button" aria-pressed={t === time} onClick={() => setTime(t)}>{t}</button>)}
                </div>
              </div>
              <label className="tx-field"><span>{tr("Nom")}</span><input type="text" required maxLength={80} autoComplete="name" placeholder={tr("Votre nom")} {...field("name")} /></label>
              <label className="tx-field"><span>{tr("Téléphone")}</span><input type="tel" required maxLength={30} autoComplete="tel" placeholder="06 00 00 00 00" {...field("phone")} /></label>
              <label className="tx-field"><span>{tr("Email")} <small>{tr("(facultatif)")}</small></span><input type="email" maxLength={120} autoComplete="email" placeholder={tr("vous@exemple.com")} {...field("email")} /></label>
              <label className="tx-field"><span>{tr("Message")} <small>{tr("(facultatif)")}</small></span><textarea rows={1} maxLength={500} placeholder={tr("Allergies, occasion…")} {...field("message")} /></label>
              <div className="tx-field-wide tx-bill" aria-live="polite">
                <span>
                  {chosen.length === 0
                    ? <>{tr("Menu à {price} par personne", { price: money(MENU_PRICE) })} · <a href={`#${MENU.id}`}>{tr("choisissez vos poissons")}</a></>
                    : <>{fishSummary(order)}{waiting > 0 && <> · <a href={`#${MENU.id}`}>{tr("{n} à choisir", { n: waiting })}</a></>} · {people(guests)} × {money(MENU_PRICE)}</>}
                </span>
                <b>{money(orderTotal(order))}</b>
              </div>
              <div className="tx-field-wide tx-form-foot">
                <button type="submit" className="tx-go" disabled={closed || sending}>{sending ? tr("Envoi…") : <>{tr("Réserver ma table")} <i aria-hidden="true">→</i></>}</button>
                {problem ? <p className="tx-problem" role="alert">{problem}</p> : <p>{VISIT.text}</p>}
              </div>
            </form>
          )}
        </div>
        <div className="tx-find" data-rv>
          <h3>{tr("Horaires")}</h3>
          <ul>{VISIT.hours.map((h) => <li key={h.days}><span>{h.days}</span><span>{h.open}</span></li>)}</ul>
          <h3>{tr("Par téléphone")}</h3>
          <address>
            {VISIT.phones.map((p) => <a key={p} href={`tel:${p.replace(/\s/g, "")}`}>{p}</a>)}
            <a href={`#${FIND.id}`}>{VISIT.address.join(" ")}</a>
          </address>
        </div>
      </div>
    </section>
  );
}

/* ── where we are ─────────────────────────────────────────────────── */

function Find() {
  return (
    <section id={FIND.id} className="tx-where">
      <div className="tx-wrap tx-where-grid">
        <div className="tx-where-text">
          <p className="tx-eyebrow" data-rv><i />{FIND.eyebrow}</p>
          <h2 className="tx-statement tx-statement-s" data-rv>{stars(FIND.title)}</h2>
          <p className="tx-text" data-rv>{FIND.text}</p>
          <address className="tx-where-info" data-rv>
            <div>
              <h3>{tr("Adresse")}</h3>
              {VISIT.address.map((a) => <span key={a}>{a}</span>)}
            </div>
            <div>
              <h3>{tr("Téléphone")}</h3>
              {VISIT.phones.map((p) => <a key={p} href={`tel:${p.replace(/\s/g, "")}`}>{p}</a>)}
            </div>
            <div>
              <h3>{tr("Horaires")}</h3>
              {VISIT.hours.map((h) => <span key={h.days}>{h.days} · {h.open}</span>)}
            </div>
          </address>
          <a className="tx-go" href={VISIT.map} target="_blank" rel="noopener noreferrer" data-rv>{FIND.directions} <i aria-hidden="true">↗</i></a>
        </div>
        <div className="tx-where-map" data-rv>
          <iframe
            title={tr("Dar Al Achab sur la carte")} src={VISIT.embed}
            loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen
          />
        </div>
      </div>
    </section>
  );
}

/* ── footer ───────────────────────────────────────────────────────── */

/** the marks of the places we are found, drawn on a 24 × 24 grid */
const ICONS: Record<(typeof FOOTER.links)[number]["icon"], ReactNode> = {
  instagram: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="17.4" cy="6.6" r="1.3" />
    </>
  ),
  facebook: <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4a21 21 0 0 0-2.3-.1c-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21z" />,
  tiktok: <path d="M16.6 3h-3.1v12.3a2.7 2.7 0 1 1-2.7-2.7c.3 0 .5 0 .8.1V9.5a5.9 5.9 0 1 0 5 5.8V9.1a7.4 7.4 0 0 0 4.3 1.4V7.4a4.4 4.4 0 0 1-4.3-4.4z" />,
  map: <path d="M12 2.5a7 7 0 0 0-7 7c0 5.2 7 12 7 12s7-6.8 7-12a7 7 0 0 0-7-7zm0 9.6a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2z" />,
};

function Footer() {
  return (
    <footer className="tx-foot">
      <div className="tx-wrap">
        <div className="tx-foot-row">
          <nav aria-label={tr("Sections")}>{NAV.map((n) => <a key={n.id} href={`#${n.id}`}>{n.label}</a>)}</nav>
          <nav aria-label={tr("Ailleurs")} className="tx-social">
            {FOOTER.links.map((l) => (
              <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" aria-label={l.label} title={l.label}>
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{ICONS[l.icon]}</svg>
              </a>
            ))}
          </nav>
        </div>
        <div className="tx-foot-brand" aria-hidden="true">
          <p className="tx-foot-mark" lang="ar" dir="rtl">{FOOTER.mark}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="tx-foot-logo" src={FOOTER.logo} alt="" width={360} height={359} draggable={false} />
        </div>
        <div className="tx-foot-row tx-foot-small"><span>{FOOTER.small}</span><span>{VISIT.address.join(" ")}</span></div>
      </div>
    </footer>
  );
}

/* ── all of it, revealed as it scrolls into view ──────────────────── */

export function Sections() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    }, { threshold: 0.12 });
    const watch = (n: ParentNode) => n.querySelectorAll("[data-rv]:not(.is-in)").forEach((x) => io.observe(x));
    watch(el);
    // parts that come back later (the reservation form after "Modifier") are revealed too
    const mo = new MutationObserver((ms) => {
      for (const m of ms) m.addedNodes.forEach((n) => {
        if (!(n instanceof Element)) return;
        if (n.matches("[data-rv]:not(.is-in)")) io.observe(n);
        watch(n);
      });
    });
    mo.observe(el, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, []);

  return (
    <div className="tx" ref={root}>
      <Kitchen />
      <Menu />
      <Reviews />
      <Visit />
      <Find />
      <Footer />
    </div>
  );
}
