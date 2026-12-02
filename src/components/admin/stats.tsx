"use client";

import { useMemo, useState } from "react";
import { MENU_PRICE, VISIT, money } from "@/config";
import { FISH, SOURCE_LABEL, amountOf, dateOf, fishesOf, todayInRabat, type Reservation, type Source } from "@/lib/reservations";
import { Bars, Columns, type Datum } from "./charts";

/**
 * The restaurant's figures, from the reservations. Takings and plates
 * served count only the tables marked "arrivé"; demand (days, hours)
 * counts every reservation.
 */

type Period = "30d" | "month" | "lastMonth" | "12m" | "all";
const PERIODS: { id: Period; label: string }[] = [
  { id: "30d", label: "30 derniers jours" },
  { id: "month", label: "Ce mois-ci" },
  { id: "lastMonth", label: "Mois dernier" },
  { id: "12m", label: "12 derniers mois" },
  { id: "all", label: "Tout" },
];

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const monthKey = (s: string) => s.slice(0, 7);
const monthName = (key: string, style: "long" | "short" = "long") =>
  new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1).toLocaleDateString("fr-FR", { month: style, year: style === "long" ? "numeric" : "2-digit" });

/** [from, to] (inclusive, yyyy-mm-dd) of a period, and of the one just before it */
function range(p: Period, today: string, first: string): { from: string; to: string; prev: { from: string; to: string } | null } {
  const t = dateOf(today);
  if (p === "30d") {
    const from = new Date(t); from.setDate(t.getDate() - 29);
    const pf = new Date(from); pf.setDate(from.getDate() - 30);
    const pt = new Date(from); pt.setDate(from.getDate() - 1);
    return { from: iso(from), to: today, prev: { from: iso(pf), to: iso(pt) } };
  }
  if (p === "month" || p === "lastMonth") {
    const back = p === "month" ? 0 : 1;
    const from = new Date(t.getFullYear(), t.getMonth() - back, 1);
    const to = new Date(t.getFullYear(), t.getMonth() - back + 1, 0);
    const pf = new Date(t.getFullYear(), t.getMonth() - back - 1, 1);
    const pt = new Date(t.getFullYear(), t.getMonth() - back, 0);
    return { from: iso(from), to: p === "month" ? today : iso(to), prev: { from: iso(pf), to: iso(pt) } };
  }
  if (p === "12m") {
    const from = new Date(t.getFullYear(), t.getMonth() - 11, 1);
    const pf = new Date(t.getFullYear(), t.getMonth() - 23, 1);
    const pt = new Date(t.getFullYear(), t.getMonth() - 11, 0);
    return { from: iso(from), to: today, prev: { from: iso(pf), to: iso(pt) } };
  }
  return { from: first, to: today, prev: null };
}

const sum = (rs: Reservation[], f: (r: Reservation) => number) => rs.reduce((n, r) => n + f(r), 0);
const WEEK = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const WEEK_LONG = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];

export function Stats({ rows, loading }: { rows: Reservation[]; loading: boolean }) {
  const [period, setPeriod] = useState<Period>("30d");
  const today = todayInRabat();

  const s = useMemo(() => {
    const arrived = rows.filter((r) => r.status === "arrive");
    const thisMonth = monthKey(today);
    const t = dateOf(today);
    const lastMonth = monthKey(iso(new Date(t.getFullYear(), t.getMonth() - 1, 1)));
    const takings = (key: string) => sum(arrived.filter((r) => monthKey(r.date) === key), amountOf);

    const first = rows.reduce((m, r) => (r.date < m ? r.date : m), today);
    const { from, to, prev } = range(period, today, first);
    const inP = rows.filter((r) => r.date >= from && r.date <= to);
    const inPrev = prev ? rows.filter((r) => r.date >= prev.from && r.date <= prev.to) : [];
    const arrivedP = inP.filter((r) => r.status === "arrive");
    const pastP = inP.filter((r) => r.date < today);

    // takings along the period: by day up to two months, by month beyond
    const byDay = (dateOf(to).getTime() - dateOf(from).getTime()) / 864e5 <= 62;
    const over: Datum[] = [];
    if (byDay) {
      for (let d = dateOf(from); iso(d) <= to; d.setDate(d.getDate() + 1)) {
        const k = iso(d);
        over.push({
          key: k, label: String(d.getDate()),
          tip: d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }),
          value: sum(arrivedP.filter((r) => r.date === k), amountOf),
        });
      }
    } else {
      const start = dateOf(from);
      for (let d = new Date(start.getFullYear(), start.getMonth(), 1); iso(d) <= to; d.setMonth(d.getMonth() + 1)) {
        const k = monthKey(iso(d));
        over.push({ key: k, label: monthName(k, "short"), tip: monthName(k), value: sum(arrivedP.filter((r) => monthKey(r.date) === k), amountOf) });
      }
    }

    // the fish: one plate per person; those who chose on the day are "non précisé"
    const plates = (r: Reservation, f: string) => {
      const counts = fishesOf(r);
      if (f !== "Non précisé") return counts[f] ?? 0;
      return Math.max(0, r.persons - Object.values(counts).reduce((n, c) => n + c, 0));
    };
    const fish: Datum[] = [...FISH, "Non précisé"].map((f) => ({
      key: f, label: f, value: sum(arrivedP, (r) => plates(r, f)),
    })).filter((d) => d.value > 0 || d.key !== "Non précisé").sort((a, b) => b.value - a.value);

    // demand, from every reservation: the guests by day of the week and by hour
    const weekday: Datum[] = WEEK.map((w, i) => ({
      key: w, label: w, tip: WEEK_LONG[i],
      value: sum(inP.filter((r) => (dateOf(r.date).getDay() + 6) % 7 === i), (r) => r.persons),
    })).filter((d, i) => !(i === 4 && d.value === 0 && VISIT.closedDays.includes(5)));
    const hours: Datum[] = VISIT.times.map((h) => ({ key: h, label: h, value: sum(inP.filter((r) => r.time === h), (r) => r.persons) }));

    // where the tables came from: the website, walk-ins, phone bookings (older rows have no source: the website)
    const origin = (r: Reservation): Source => r.source ?? "site";
    const sources: Datum[] = (["site", "sur_place", "telephone"] as Source[]).map((k) => ({
      key: k, label: SOURCE_LABEL[k], value: inP.filter((r) => origin(r) === k).length,
    }));
    const walkIn = inP.filter((r) => origin(r) === "sur_place");
    const walkInTakings = sum(walkIn.filter((r) => r.status === "arrive"), amountOf);

    const revenue = sum(arrivedP, amountOf);
    const prevRevenue = prev ? sum(inPrev.filter((r) => r.status === "arrive"), amountOf) : null;
    const covers = sum(arrivedP, (r) => r.persons);
    const showRate = pastP.length ? arrivedP.filter((r) => r.date < today).length / pastP.length : null;

    return {
      thisMonth: { key: thisMonth, value: takings(thisMonth) },
      lastMonth: { key: lastMonth, value: takings(lastMonth), before: takings(monthKey(iso(new Date(t.getFullYear(), t.getMonth() - 2, 1)))) },
      byDay, over, fish, weekday, hours, sources, walkIn: walkIn.length, walkInTakings,
      revenue, prevRevenue, covers, bookings: inP.length, prevBookings: prev ? inPrev.length : null,
      showRate, avgTable: arrivedP.length ? covers / arrivedP.length : null,
      topFish: fish.find((f) => f.key !== "Non précisé" && f.value > 0) ?? null,
    };
  }, [rows, period, today]);

  const dh = (n: number) => money(Math.round(n));
  const plates = (n: number) => `${n} ${n > 1 ? "assiettes" : "assiette"}`;
  const guests = (n: number) => `${n} ${n > 1 ? "personnes" : "personne"}`;
  const tables = (n: number) => `${n} ${n > 1 ? "tables" : "table"}`;

  return (
    <div className={loading && rows.length ? "ad-stats is-loading" : "ad-stats"}>
      <div className="ad-head">
        <div>
          <h1>Statistiques</h1>
          <p className="ad-muted">Le chiffre d&apos;affaires compte les tables marquées « arrivé », au prix payé par chaque table ({money(MENU_PRICE)} par personne aujourd&apos;hui).</p>
        </div>
      </div>

      {/* the two months everyone asks about, whatever the period below */}
      <section className="ad-hero">
        <Hero label={`Ce mois-ci · ${monthName(s.thisMonth.key)}`} value={dh(s.thisMonth.value)} note="jusqu'à aujourd'hui" />
        <Hero label={`Mois dernier · ${monthName(s.lastMonth.key)}`} value={dh(s.lastMonth.value)} delta={delta(s.lastMonth.value, s.lastMonth.before)} note={`par rapport à ${monthName(monthKey(iso(new Date(dateOf(today).getFullYear(), dateOf(today).getMonth() - 2, 1))))}`} />
      </section>

      <div className="ad-seg ad-periods" role="group" aria-label="Période">
        {PERIODS.map((p) => <button key={p.id} type="button" aria-pressed={period === p.id} onClick={() => setPeriod(p.id)}>{p.label}</button>)}
      </div>

      <section className="ad-tiles ad-tiles-kpi">
        <Kpi label="Chiffre d'affaires" value={dh(s.revenue)} delta={s.prevRevenue === null ? null : delta(s.revenue, s.prevRevenue)} />
        <Kpi label="Assiettes servies" value={String(s.covers)} note={s.avgTable ? `${s.avgTable.toFixed(1).replace(".", ",")} personnes par table` : undefined} />
        <Kpi label="Réservations" value={String(s.bookings)} delta={s.prevBookings === null ? null : delta(s.bookings, s.prevBookings)} />
        <Kpi label="Taux de venue" value={s.showRate === null ? "—" : `${Math.round(s.showRate * 100)} %`} note="des tables passées marquées arrivées" />
      </section>

      <section className="ad-charts">
        <div className="ad-card ad-chart-card ad-chart-wide">
          <h2>Chiffre d&apos;affaires {s.byDay ? "par jour" : "par mois"}</h2>
          <p className="ad-muted">Tables arrivées, en dirhams.</p>
          <Columns data={s.over} format={dh} unit="Chiffre d'affaires" label={`Chiffre d'affaires ${s.byDay ? "par jour" : "par mois"}`} />
        </div>

        <div className="ad-card ad-chart-card">
          <h2>Poissons les plus servis</h2>
          <p className="ad-muted">{s.topFish ? <>En tête : <b>{s.topFish.label}</b>.</> : "Aucune table arrivée sur la période."} Une assiette par personne.</p>
          <Bars data={s.fish} format={plates} unit="Assiettes" label="Poissons servis" />
        </div>

        <div className="ad-card ad-chart-card">
          <h2>D&apos;où viennent les tables</h2>
          <p className="ad-muted">
            {s.bookings
              ? <>Sur place : <b>{Math.round((s.walkIn / s.bookings) * 100)} %</b> des tables{s.walkInTakings ? <>, {dh(s.walkInTakings)} encaissés</> : null}.</>
              : "Aucune table sur la période."}
          </p>
          <Bars data={s.sources} format={tables} unit="Tables" label="Tables par origine" />
        </div>

        <div className="ad-card ad-chart-card ad-chart-wide">
          <h2>Les jours les plus demandés</h2>
          <p className="ad-muted">Personnes réservées, toutes réservations.</p>
          <Columns data={s.weekday} format={guests} unit="Personnes" label="Personnes réservées par jour de la semaine" />
        </div>

        <div className="ad-card ad-chart-card ad-chart-wide">
          <h2>Les heures les plus demandées</h2>
          <p className="ad-muted">Personnes réservées par créneau.</p>
          <Columns data={s.hours} format={guests} unit="Personnes" label="Personnes réservées par heure" />
        </div>
      </section>
    </div>
  );
}

/** a change against the period before, as a signed share */
function delta(now: number, before: number) {
  if (!before) return now ? { text: "nouveau", up: true } : null;
  const d = (now - before) / before;
  return { text: `${d >= 0 ? "+" : "−"}${Math.abs(Math.round(d * 100))} %`, up: d >= 0 };
}

function Hero({ label, value, note, delta }: { label: string; value: string; note?: string; delta?: { text: string; up: boolean } | null }) {
  return (
    <div className="ad-card ad-hero-card">
      <span>{label}</span>
      <b>{value}</b>
      <small>{delta && <em className={delta.up ? "is-up" : "is-down"}>{delta.up ? "▲" : "▼"} {delta.text}</em>} {note}</small>
    </div>
  );
}

function Kpi({ label, value, note, delta }: { label: string; value: string; note?: string; delta?: { text: string; up: boolean } | null }) {
  return (
    <div className="ad-card ad-tile ad-kpi">
      <span>{label}</span>
      <b>{value}</b>
      {(delta || note) && <small>{delta && <em className={delta.up ? "is-up" : "is-down"}>{delta.up ? "▲" : "▼"} {delta.text}</em>}{delta ? " vs période précédente" : note}</small>}
    </div>
  );
}
