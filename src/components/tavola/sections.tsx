"use client";

import { Fragment, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ASSETS, DISHES, DISH_DIR, FOOTER, INGREDIENTS, KITCHEN, MARKET, MENU, NAV, REVIEWS, VISIT, money } from "../../config";
import { MAX_EACH, addToOrder, clearOrder, lineInfo, orderCount, orderTotal, takeFromOrder, useOrder } from "./order";
import { showDish } from "./front";

/**
 * Everything below the table: the house, the menu with a table of
 * your own, the reviews, a reservation and the footer. The words come
 * from config.ts; the classes all start with tx- (see globals.css).
 */

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const rad = (d: number) => (d * Math.PI) / 180;
const items = (n: number) => `${n} ${n === 1 ? "menu" : "menus"}`;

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

  const market = MARKET.items.map((m) => ({ ...INGREDIENTS[m.ing], from: m.from }));
  return (
    <section id={KITCHEN.id} className="tx-kitchen" ref={ref} style={{ ["--p" as string]: 0 }}>
      {KITCHEN.cutouts.map((ing, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={i} className={`tx-drift tx-drift-${i + 1}`} src={`${ASSETS}/ing/${INGREDIENTS[ing].file}`} alt="" aria-hidden="true" draggable={false} />
      ))}
      <div className="tx-wrap">
        <p className="tx-eyebrow" data-rv><i />{KITCHEN.eyebrow}</p>
        <h2 className="tx-statement" data-rv>{stars(KITCHEN.title)}</h2>
        <div className="tx-kitchen-foot">
          <p className="tx-text" data-rv>{KITCHEN.text}</p>
          <dl className="tx-facts" data-rv>
            {KITCHEN.facts.map((f) => <div key={f.label}><dd>{f.n}</dd><dt>{f.label}</dt></div>)}
          </dl>
        </div>
      </div>
      <div className="tx-market" aria-label={MARKET.title}>
        <p className="tx-market-title">{MARKET.title}</p>
        <div className="tx-market-run">
          <ul>
            {/* twice over, so the strip runs without a seam */}
            {[...market, ...market].map((m, i) => (
              <li key={i} aria-hidden={i >= market.length ? true : undefined}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${ASSETS}/ing/${m.file}`} alt="" draggable={false} />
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

/** the courses: the dishes grouped as they come, then the sides and drinks */
const COURSES = (() => {
  const out: { course: string; items: { key: string; dish?: number; name: string; line: string; price: number; file: string }[] }[] = [];
  const group = (course: string) => {
    let c = out.find((x) => x.course === course);
    if (!c) out.push((c = { course, items: [] }));
    return c;
  };
  DISHES.forEach((d, i) => {
    group(d.course).items.push({ key: `d${i}`, dish: i, name: d.name.join(" "), line: d.line, price: d.price, file: d.file });
  });
  let j = 0;
  for (const g of MENU.more) group(g.course).items.push(...g.items.map((s) => ({ key: `s${j++}`, name: s.name, line: s.line, price: s.price, file: s.file })));
  return out;
})();

/** a table number */
const orderNumber = () => 10 + Math.floor(Math.random() * 90);

function Menu() {
  const lines = useOrder();
  const [featured, setFeatured] = useState(0);
  const [photo, setPhoto] = useState(true);
  const [sent, setSent] = useState<{ no: number; count: number; total: number } | null>(null);
  const [veil, setVeil] = useState(false);
  const table = useRef<HTMLDivElement>(null);
  const flight = useRef<{ key: string; from: DOMRect } | null>(null);
  const t = MENU.table;
  const top = photo ? t.top : 1;
  const { size, spots } = seating(lines.length, top);
  const qtyOf = (key: string) => lines.find((l) => l.key === key)?.qty ?? 0;
  const count = orderCount(lines);
  const total = orderTotal(lines);
  const dish = DISHES[featured];

  // if the photograph of the table is missing, a plain round cloth is drawn
  useEffect(() => {
    const img = new Image();
    img.onerror = () => setPhoto(false);
    img.src = `${ASSETS}/${t.image}`;
  }, [t.image]);

  const add = (key: string, dishIndex: number | undefined, from: HTMLElement) => {
    // a course that comes with the menu is only shown on the table, not ordered
    if (dishIndex !== undefined && DISHES[dishIndex].price === 0) { setFeatured(dishIndex); showDish(dishIndex); return; }
    flight.current = { key, from: from.getBoundingClientRect() };
    addToOrder(key);
    if (dishIndex !== undefined) { setFeatured(dishIndex); showDish(dishIndex); }
  };

  // the plate flies from the menu onto its place on the table
  useLayoutEffect(() => {
    const f = flight.current;
    flight.current = null;
    if (!f || !table.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seat = table.current.querySelector<HTMLElement>(`[data-key="${f.key}"]`);
    if (!seat) return;
    seat.getAnimations().forEach((a) => { if (a.id === "fly") a.cancel(); });
    const to = seat.getBoundingClientRect();
    const dx = f.from.left + f.from.width / 2 - (to.left + to.width / 2);
    const dy = f.from.top + f.from.height / 2 - (to.top + to.height / 2);
    const s0 = f.from.width / to.width;
    const a = seat.animate([
      { offset: 0, transform: `translate(${dx}px, ${dy}px) scale(${s0}) rotate(-200deg)` },
      { offset: 0.55, transform: `translate(${dx * 0.42}px, ${dy * 0.42 - 70}px) scale(${Math.pow(s0, 0.185)}) rotate(-70deg)` },
      { offset: 0.86, transform: "translate(0px, 0px) scale(1.06) rotate(6deg)" },
      { offset: 1, transform: "none" },
    ], { duration: 820, easing: "cubic-bezier(0.3, 0.7, 0.3, 1)", fill: "backwards" });
    a.id = "fly";
  }, [lines]);

  const send = () => {
    setSent({ no: orderNumber(), count, total });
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
          </div>

          <div className="tx-menu-side">
            <div className="tx-yours">
              <div
                ref={table}
                className={`tx-table${lines.length ? "" : " is-empty"}${photo ? " has-photo" : ""}`}
                style={{ ["--size" as string]: size, ["--photo" as string]: `url(${ASSETS}/${t.image})`, ["--top" as string]: `${top * 100}%` }}
              >
                <div className="tx-table-cloth">
                  <svg viewBox="0 0 200 200" aria-hidden="true">
                    <defs><path id="tx-ring" d="M100 100 m-78 0 a78 78 0 1 1 156 0 a78 78 0 1 1 -156 0" /></defs>
                    <text><textPath href="#tx-ring" textLength="486">{t.ring}</textPath></text>
                  </svg>
                </div>
                <p className="tx-table-hint">{t.empty}</p>
                {lines.map((l, i) => {
                  const info = lineInfo(l.key);
                  return (
                    <button
                      key={l.key} type="button" className="tx-seat" data-key={l.key}
                      aria-label={`Retirer un ${info.name} de votre table`}
                      style={spots[i]}
                      onClick={() => takeFromOrder(l.key)}
                    >
                      <Plate file={info.file} name={info.name} />
                      {l.qty > 1 && <b>×{l.qty}</b>}
                    </button>
                  );
                })}
              </div>

              <div className="tx-slip" aria-label="Votre table">
                <p className="tx-slip-head">
                  <b>{t.title}</b><span>{items(count)}</span>
                  {lines.length > 0 && <button type="button" className="tx-clear" onClick={clearOrder}>{t.clear}</button>}
                </p>
                {lines.length ? (
                  <ul className="tx-slip-lines">
                    {lines.map((l) => {
                      const info = lineInfo(l.key);
                      return (
                        <li key={l.key}>
                          <span>{info.name}{l.qty > 1 && <i> ×{l.qty}</i>}</span>
                          <button type="button" aria-label={`Un ${info.name} de moins`} onClick={() => takeFromOrder(l.key)}>−</button>
                          <b>{money(info.price * l.qty)}</b>
                        </li>
                      );
                    })}
                  </ul>
                ) : <p className="tx-slip-empty">{t.none}</p>}
                <p className="tx-slip-total"><span>Total</span><b><Rolling value={total} /></b></p>
                <button type="button" className="tx-send" disabled={!lines.length} onClick={send}>{t.send} <i aria-hidden="true">→</i></button>
              </div>
            </div>
          </div>

          <div className="tx-menu-list">
            {COURSES.map((c) => (
              <div className="tx-course" data-rv key={c.course}>
                <h3>{c.course}</h3>
                <ul>
                  {c.items.map((it) => {
                    const q = qtyOf(it.key);
                    const inc = it.price === 0;
                    return (
                      <li key={it.key}>
                        <button
                          type="button"
                          className={it.dish === undefined ? undefined : it.dish === featured ? "is-on" : ""}
                          aria-label={inc ? `${it.name}, ${MENU.included.toLowerCase()} dans le menu` : `Ajouter un menu ${it.name} à votre table, ${money(it.price)}`}
                          disabled={q >= MAX_EACH}
                          onClick={(e) => add(it.key, it.dish, e.currentTarget.querySelector(".tx-thumb") as HTMLElement)}
                        >
                          <span className="tx-thumb"><Plate file={it.file} name={it.name} />{q > 0 && <b>{q}</b>}</span>
                          <span className="tx-dish"><b>{it.name}</b><span>{it.line}</span></span>
                          <span className="tx-dots" aria-hidden="true" />
                          <span className="tx-price">{inc ? MENU.included : money(it.price)}</span>
                          <span className={`tx-plus${inc ? " is-included" : ""}`} aria-hidden="true">{inc ? "✓" : "+"}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            <p className="tx-note">{MENU.note}</p>
          </div>
        </div>
      </section>

      <div className={`tx-veil${veil ? " is-on" : ""}`} aria-hidden={!veil} onClick={(e) => { if (e.target === e.currentTarget) setVeil(false); }}>
        <div className="tx-sent" role="dialog" aria-modal="true" aria-label="Votre table">
          <p className="tx-sent-eye">Table n° {sent?.no ?? 0}</p>
          <h2>Votre table est <em>prête.</em></h2>
          <p>{items(sent?.count ?? 0)}, {money(sent?.total ?? 0)}. {t.sent}</p>
          <div>
            <a className="tx-send" href={`#${VISIT.id}`} tabIndex={veil ? 0 : -1} onClick={() => setVeil(false)}>Réserver une table</a>
            <button type="button" className="tx-link" tabIndex={veil ? 0 : -1} onClick={() => setVeil(false)}>Fermer</button>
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
        <ul className="tx-wine-table tx-reviews" aria-label="Avis de nos clients">
          {REVIEWS.list.map((r) => {
            const d = DISHES[r.with];
            return (
              <li className="tx-wine-row tx-review" data-rv key={r.name}>
                <span className="tx-wine-name"><b>{r.name}</b><span aria-label={`${r.stars} étoiles sur 5`}>{"★".repeat(r.stars)}</span></span>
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
  const [guests, setGuests] = useState(2);
  const [time, setTime] = useState(VISIT.times[Math.floor(VISIT.times.length / 2)]);
  // today is only known in the browser
  const today = useSyncExternalStore(noSubscribe, () => isoDay(new Date()), () => "");
  const [picked, setDay] = useState("");
  const day = picked || today;
  const [held, setHeld] = useState<string | null>(null);
  const dateOf = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
  const closed = day !== "" && VISIT.closedDays.includes(dateOf(day).getDay());

  const hold = (e: React.FormEvent) => {
    e.preventDefault();
    if (closed) return;
    const when = dateOf(day).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
    setHeld(`${guests} ${guests === 1 ? "personne" : "personnes"}, ${when} à ${time.replace(":", " h ")}. ${VISIT.text.split(".")[0]}.`);
  };

  const plate = DISHES[VISIT.plate];
  return (
    <section id={VISIT.id} className="tx-visit">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="tx-visit-plate" src={`${DISH_DIR}/${plate.file}`} alt="" aria-hidden="true" draggable={false} />
      <div className="tx-wrap tx-visit-grid">
        <div>
          <p className="tx-eyebrow" data-rv><i />{VISIT.eyebrow}</p>
          <h2 className="tx-statement tx-statement-s" data-rv>{VISIT.title} <em>{WORDS[guests - 1] ?? guests}.</em></h2>
          {held ? (
            <div className="tx-held" role="status">
              <p className="tx-held-big">Noté.</p>
              <p>{held}</p>
              <button type="button" className="tx-link" onClick={() => setHeld(null)}>Modifier</button>
            </div>
          ) : (
            <form className="tx-form" data-rv onSubmit={hold}>
              <div className="tx-field">
                <span id="tx-guests">Personnes</span>
                <div className="tx-step" role="group" aria-labelledby="tx-guests">
                  <button type="button" aria-label="Une de moins" disabled={guests <= 1} onClick={() => setGuests((g) => Math.max(1, g - 1))}>−</button>
                  <output>{guests}</output>
                  <button type="button" aria-label="Une de plus" disabled={guests >= VISIT.maxGuests} onClick={() => setGuests((g) => Math.min(VISIT.maxGuests, g + 1))}>+</button>
                </div>
              </div>
              <label className="tx-field">
                <span>Jour</span>
                <input type="date" required value={day} min={today || undefined} aria-invalid={closed} onChange={(e) => setDay(e.target.value)} />
                {closed && <em className="tx-closed" role="alert">{VISIT.closedNote}</em>}
              </label>
              <div className="tx-field tx-field-wide">
                <span id="tx-time">Heure</span>
                <div className="tx-times" role="group" aria-labelledby="tx-time">
                  {VISIT.times.map((t) => <button key={t} type="button" aria-pressed={t === time} onClick={() => setTime(t)}>{t}</button>)}
                </div>
              </div>
              <label className="tx-field"><span>Nom</span><input type="text" required autoComplete="name" placeholder="Votre nom" /></label>
              <label className="tx-field"><span>Téléphone</span><input type="tel" required autoComplete="tel" placeholder="06 00 00 00 00" /></label>
              <div className="tx-field-wide tx-form-foot">
                <button type="submit" className="tx-go" disabled={closed}>Réserver ma table <i aria-hidden="true">→</i></button>
                <p>{VISIT.text}</p>
              </div>
            </form>
          )}
        </div>
        <div className="tx-find" data-rv>
          <h3>Horaires</h3>
          <ul>{VISIT.hours.map((h) => <li key={h.days}><span>{h.days}</span><span>{h.open}</span></li>)}</ul>
          <h3>Nous trouver</h3>
          <address>
            <a href={VISIT.map} target="_blank" rel="noopener noreferrer">{VISIT.address.map((a) => <span key={a}>{a}</span>)}</a>
            {VISIT.phones.map((p) => <a key={p} href={`tel:${p.replace(/\s/g, "")}`}>{p}</a>)}
          </address>
        </div>
      </div>
    </section>
  );
}

/* ── footer ───────────────────────────────────────────────────────── */

function Footer() {
  return (
    <footer className="tx-foot">
      <div className="tx-wrap">
        <div className="tx-foot-row">
          <nav aria-label="Sections">{NAV.map((n) => <a key={n.id} href={`#${n.id}`}>{n.label}</a>)}</nav>
          <nav aria-label="Ailleurs">{FOOTER.links.map((l) => <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer">{l.label}</a>)}</nav>
        </div>
        <p className="tx-foot-mark" aria-hidden="true">{FOOTER.mark}</p>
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
      <Footer />
    </div>
  );
}
