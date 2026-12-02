"use client";

import { useMemo, useState } from "react";
import { VISIT, money } from "@/config";
import { FishOfDay } from "./fish";
import { Closings } from "./closings";
import { AddReservation, type NewRow } from "./add";
import { FISH, SOURCE_LABEL, STATUSES, STATUS_ACTION, STATUS_LABEL, amountOf, dateOf, fishesOf, fishesText, todayInRabat, type Reservation, type Status } from "@/lib/reservations";

/**
 * The reservations, as in the old admin: search, date filters, counts,
 * persons edited in place, status moved between "en attente", "confirmé"
 * and "arrivé", the takings of the arrived tables, and an export of them.
 */

type DateFilter = "all" | "today" | "tomorrow" | "future";
const FILTERS: { id: DateFilter; label: string }[] = [
  { id: "all", label: "Toutes" },
  { id: "today", label: "Aujourd'hui" },
  { id: "tomorrow", label: "Demain" },
  { id: "future", label: "Futures" },
];

const addDays = (iso: string, n: number) => {
  const d = dateOf(iso);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const formatDate = (iso: string) =>
  dateOf(iso).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

type Props = {
  rows: Reservation[];
  loading: boolean;
  onRefresh: () => void;
  onUpdate: (id: string, patch: Partial<Reservation>) => void;
  onDelete: (id: string) => void;
  /** adds a reservation by hand; answers the problem in words, or null */
  onAdd: (row: NewRow) => Promise<string | null>;
};

export function Reservations({ rows, loading, onRefresh, onUpdate, onDelete, onAdd }: Props) {
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<DateFilter>("all");
  const [exportOpen, setExportOpen] = useState(false);
  const today = todayInRabat();
  const tomorrow = addDays(today, 1);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      const dateOk = filter === "all" || (filter === "today" && r.date === today) || (filter === "tomorrow" && r.date === tomorrow) || (filter === "future" && r.date >= today);
      const textOk = !q || [r.name, r.phone ?? "", r.email ?? ""].some((v) => v.toLowerCase().includes(q));
      return dateOk && textOk;
    });
  }, [rows, search, filter, today, tomorrow]);

  const counts = {
    total: rows.length,
    today: rows.filter((r) => r.date === today).length,
    future: rows.filter((r) => r.date >= today).length,
    shown: shown.length,
  };
  const totalAmount = shown.reduce((n, r) => n + amountOf(r), 0);

  const exportRows = (format: "csv" | "pdf") => {
    setExportOpen(false);
    const arrived = shown.filter((r) => r.status === "arrive");
    if (!arrived.length) { window.alert("Aucune réservation « arrivée » à exporter pour ce filtre."); return; }
    if (format === "csv") exportCsv(arrived); else exportPdf(arrived);
  };

  return (
    <>
      <div className="ad-head">
        <div>
          <h1>Réservations</h1>
          <p className="ad-muted">Les tables réservées depuis le site, les plus récentes en premier.</p>
        </div>
      </div>

      <Today rows={rows} today={today} />
      <FishOfDay rows={rows} />
      <Closings />

      <section className="ad-card ad-toolbar" aria-label="Filtres">
        <label className="ad-search">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input type="search" placeholder="Rechercher par nom, téléphone ou email…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <div className="ad-seg" role="group" aria-label="Filtrer par date">
          {FILTERS.map((f) => <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}</button>)}
        </div>
        <div className="ad-toolbar-actions">
          <button type="button" className="ad-btn ad-btn-primary" onClick={() => setAdding(true)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
            Nouvelle réservation
          </button>
          <button type="button" className="ad-btn" onClick={onRefresh} disabled={loading}>
            <svg viewBox="0 0 24 24" aria-hidden="true" className={loading ? "ad-spin" : ""}><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" /></svg>
            Actualiser
          </button>
          <div className="ad-menu">
            <button type="button" className="ad-btn" aria-expanded={exportOpen} onClick={() => setExportOpen((o) => !o)}>Exporter ▾</button>
            {exportOpen && (
              <div className="ad-menu-list" role="menu">
                <button type="button" role="menuitem" onClick={() => exportRows("pdf")}>Exporter en PDF</button>
                <button type="button" role="menuitem" onClick={() => exportRows("csv")}>Exporter en CSV</button>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="ad-tiles" aria-label="Compteurs">
        <Tile label="Total" value={counts.total} />
        <Tile label="Aujourd'hui" value={counts.today} />
        <Tile label="Futures" value={counts.future} />
        <Tile label="Affichées" value={counts.shown} />
      </section>

      <section className="ad-card ad-table-card">
        {shown.length === 0 ? (
          <p className="ad-empty">{loading ? "Chargement…" : rows.length ? "Aucune réservation pour ce filtre." : "Aucune réservation pour l'instant."}</p>
        ) : (
          <table className="ad-table">
            <thead>
              <tr>
                <th>Date</th><th>Heure</th><th>Client</th><th>Pers.</th><th>Poissons</th><th>Message</th><th>Statut</th><th className="ad-num">Montant</th><th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => <Row key={r.id} r={r} today={today} onUpdate={onUpdate} onDelete={onDelete} />)}
            </tbody>
            <tfoot>
              <tr><td colSpan={7}>Total des tables arrivées</td><td className="ad-num"><b>{money(totalAmount)}</b></td><td /></tr>
            </tfoot>
          </table>
        )}
      </section>
      {adding && <AddReservation onAdd={onAdd} onClose={() => setAdding(false)} />}
    </>
  );
}

/** the time in Rabat, hh:mm */
const nowInRabat = () =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: "Africa/Casablanca", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());

/**
 * Today's service at a glance: how many tables and guests, who comes
 * next, one dot per guest on each time slot, and the fish the kitchen
 * needs for the day.
 */
function Today({ rows, today }: { rows: Reservation[]; today: string }) {
  const todays = rows.filter((r) => r.date === today);
  const now = nowInRabat();
  const guests = todays.reduce((n, r) => n + r.persons, 0);
  const arrived = todays.filter((r) => r.status === "arrive").reduce((n, r) => n + r.persons, 0);
  const next = todays.filter((r) => r.status !== "arrive" && r.time >= now).sort((a, b) => a.time.localeCompare(b.time))[0];
  const nowSlot = VISIT.times.find((t) => t >= now);

  // the fish to have ready: every reservation of the day, one plate per person
  const catchOf: Record<string, number> = {};
  let unknown = 0;
  for (const r of todays) {
    const f = fishesOf(r);
    let n = 0;
    for (const [k, c] of Object.entries(f)) { catchOf[k] = (catchOf[k] ?? 0) + c; n += c; }
    unknown += Math.max(0, r.persons - n);
  }

  const label = dateOf(today).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  return (
    <section className="ad-card ad-today" aria-label="Le service d'aujourd'hui">
      <div className="ad-today-sum">
        <span>Aujourd&apos;hui · {label}</span>
        <h2>
          {todays.length
            ? <>{todays.length} {todays.length > 1 ? "tables" : "table"}, {guests} {guests > 1 ? "couverts" : "couvert"}</>
            : "Pas encore de réservation aujourd'hui"}
        </h2>
        {todays.length > 0 && <p><b>{arrived}</b> {arrived > 1 ? "personnes déjà arrivées" : "personne déjà arrivée"} sur {guests}.</p>}
        <p className="ad-today-next">
          {next
            ? <>Prochaine table : <b>{next.time}</b> · {next.name}, {next.persons} pers.</>
            : todays.length ? "Plus d'arrivée prévue aujourd'hui." : "Les réservations du site apparaîtront ici."}
        </p>
      </div>

      <div className="ad-today-main">
        <h3>Le service, créneau par créneau</h3>
        <div className="ad-slots" style={{ ["--n" as string]: VISIT.times.length }}>
          {VISIT.times.map((t) => {
            const here = todays.filter((r) => r.time === t);
            const n = here.reduce((a, r) => a + r.persons, 0);
            let i = 0;
            return (
              <div key={t} className={`ad-slot${t === nowSlot ? " is-now" : ""}${n ? "" : " is-empty"}`} title={here.map((r) => `${r.name} (${r.persons})`).join(", ") || "Libre"}>
                <em>{t}</em>
                <b>{n || "·"}</b>
                <span className="ad-slot-dots" aria-label={`${t} : ${n} ${n > 1 ? "personnes" : "personne"}`}>
                  {here.flatMap((r) => Array.from({ length: Math.min(r.persons, 40) }, () => (
                    <i key={i} className={r.status === "arrive" ? "is-in" : r.status === "en_attente" ? "is-wait" : ""} style={{ ["--i" as string]: i++ }} />
                  )))}
                </span>
              </div>
            );
          })}
        </div>
        <p className="ad-legend">
          <span><i className="is-wait" /> En attente</span>
          <span><i /> Confirmé</span>
          <span><i className="is-in" /> Arrivé</span>
        </p>

        <h3>Poissons à prévoir aujourd&apos;hui</h3>
        {todays.length ? (
          <ul className="ad-catch">
            {FISH.filter((f) => catchOf[f]).map((f) => <li key={f}><b>{catchOf[f]}</b>{f}</li>)}
            {unknown > 0 && <li className="is-unknown"><b>{unknown}</b>à choisir sur place</li>}
          </ul>
        ) : <p className="ad-muted" style={{ margin: 0 }}>Rien pour l&apos;instant.</p>}
      </div>
    </section>
  );
}

function Tile({ label, value }: { label: string; value: number }) {
  return <div className="ad-card ad-tile"><span>{label}</span><b>{value}</b></div>;
}

function Row({ r, today, onUpdate, onDelete }: { r: Reservation; today: string; onUpdate: Props["onUpdate"]; onDelete: Props["onDelete"] }) {
  const [persons, setPersons] = useState(String(r.persons));
  const [seen, setSeen] = useState(r.persons);
  // a refresh brings a new count: show it
  if (seen !== r.persons) { setSeen(r.persons); setPersons(String(r.persons)); }

  const commit = () => {
    const n = Number(persons);
    if (!Number.isInteger(n) || n < 1 || n > 40) { setPersons(String(r.persons)); return; }
    if (n !== r.persons) onUpdate(r.id, { persons: n });
  };

  const amount = amountOf(r);
  return (
    <tr className={`ad-row ad-row-${r.status}${r.date < today ? " ad-row-past" : ""}`}>
      <td data-label="Date"><b>{formatDate(r.date)}</b></td>
      <td data-label="Heure">{r.time}</td>
      <td data-label="Client" className="ad-client">
        <b>{r.name}{r.source && r.source !== "site" && <span className={`ad-src ad-src-${r.source}`}>{SOURCE_LABEL[r.source]}</span>}</b>
        {r.phone && <a href={`tel:${r.phone.replace(/\s/g, "")}`}>{r.phone}</a>}
        {r.email && <a href={`mailto:${r.email}`} className="ad-email">{r.email}</a>}
      </td>
      <td data-label="Personnes">
        <input
          className="ad-persons" type="number" min={1} max={40} inputMode="numeric" aria-label={`Personnes pour ${r.name}`}
          value={persons} onChange={(e) => setPersons(e.target.value)} onBlur={commit}
          onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
        />
      </td>
      <td data-label="Poissons" className="ad-fish">{fishesText(r) || <span className="ad-muted">À choisir</span>}</td>
      <td data-label="Message" className="ad-message">{r.message ? <span title={r.message}>{r.message}</span> : <span className="ad-muted">—</span>}</td>
      <td data-label="Statut"><span className={`ad-pill ad-pill-${r.status}`}><i aria-hidden="true" />{STATUS_LABEL[r.status]}</span></td>
      <td data-label="Montant" className="ad-num">{amount ? money(amount) : <span className="ad-muted">—</span>}</td>
      <td className="ad-actions-cell">
        <div className="ad-actions">
          {STATUSES.filter((s) => s !== r.status).map((s: Status) => (
            <button key={s} type="button" className={`ad-chip ad-chip-${s}`} onClick={() => onUpdate(r.id, { status: s })}>{STATUS_ACTION[s]}</button>
          ))}
          <button
            type="button" className="ad-icon-btn" aria-label={`Supprimer la réservation de ${r.name}`} title="Supprimer"
            onClick={() => { if (window.confirm(`Supprimer définitivement la réservation de ${r.name} (${formatDate(r.date)} à ${r.time}) ? Cette action est irréversible.`)) onDelete(r.id); }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>
          </button>
  </div>
      </td>
    </tr>
  );
}

/* ── exports of the arrived tables ─────────────────────────────────── */

const HEAD = ["Date", "Heure", "Nom", "Téléphone", "Email", "Personnes", "Poissons", "Montant (DH)"];
const cells = (r: Reservation) => [r.date, r.time, r.name, r.phone ?? "", r.email ?? "", String(r.persons), fishesText(r), String(amountOf(r))];

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function exportCsv(rows: Reservation[]) {
  const q = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const total = rows.reduce((n, r) => n + amountOf(r), 0);
  const lines = [HEAD, ...rows.map(cells), ["", "", "", "", "", "", "Total", String(total)]].map((l) => l.map(q).join(";"));
  // the BOM lets Excel read the accents
  download(`reservations-dar-al-achab-${todayInRabat()}.csv`, "﻿" + lines.join("\r\n"), "text/csv;charset=utf-8");
}

function exportPdf(rows: Reservation[]) {
  const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
  const total = rows.reduce((n, r) => n + amountOf(r), 0);
  const win = window.open("", "_blank");
  if (!win) { window.alert("Autorisez les fenêtres pour exporter en PDF."); return; }
  win.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Réservations – Dar Al Achab</title>
<style>body{font-family:system-ui,sans-serif;color:#2b1410;margin:32px}h1{font-size:20px;margin:0 0 4px}p{color:#7a6a5f;margin:0 0 20px;font-size:13px}
table{width:100%;border-collapse:collapse;font-size:12px}th,td{padding:8px 10px;border-bottom:1px solid #eadfce;text-align:left}th{background:#f6f1e9;font-size:11px;text-transform:uppercase;letter-spacing:.06em}
td:last-child,th:last-child{text-align:right}tfoot td{font-weight:700;border-bottom:0}</style></head><body>
<h1>Réservations arrivées – Dar Al Achab</h1><p>Exporté le ${esc(new Date().toLocaleString("fr-FR"))} · ${rows.length} table(s)</p>
<table><thead><tr>${HEAD.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>
${rows.map((r) => `<tr>${cells(r).map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}
</tbody><tfoot><tr><td colspan="7">Total</td><td>${total} DH</td></tr></tfoot></table></body></html>`);
  win.document.close();
  win.focus();
  win.print();
}
