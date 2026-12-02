"use client";

import { useCallback, useEffect, useState } from "react";
import type { ClosedPeriod } from "@/lib/closed";
import { dateOf, todayInRabat } from "@/lib/reservations";
import { supabaseBrowser } from "@/lib/supabase";

const day = (iso: string) => dateOf(iso).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
const days = (p: ClosedPeriod) => Math.round((dateOf(p.ends).getTime() - dateOf(p.starts).getTime()) / 864e5) + 1;

/**
 * The days the restaurant is closed besides Fridays: Ramadan, whose dates
 * are only known a day or two ahead in Morocco, holidays, works. Nobody can
 * book on them, from the site or here.
 */
export function Closings() {
  const supabase = supabaseBrowser()!;
  const [list, setList] = useState<ClosedPeriod[] | null>(null);
  const [missing, setMissing] = useState(false);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ starts: "", ends: "", label: "Ramadan" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("closed_periods").select("id, starts, ends, label").order("starts");
    if (error) { setMissing(true); return; }
    setMissing(false);
    setList(data as ClosedPeriod[]);
  }, [supabase]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.starts || !form.ends) { setError("Indiquez le premier et le dernier jour."); return; }
    if (form.ends < form.starts) { setError("Le dernier jour est avant le premier."); return; }
    setBusy(true);
    setError(null);
    const { error } = await supabase.from("closed_periods").insert({ starts: form.starts, ends: form.ends, label: form.label.trim() || "Fermeture" });
    setBusy(false);
    if (error) { setError(`La fermeture n'a pas été enregistrée : ${error.message}`); return; }
    setForm({ starts: "", ends: "", label: "Ramadan" });
    setOpen(false);
    load();
  };

  const remove = async (p: ClosedPeriod) => {
    if (!window.confirm(`Rouvrir les réservations du ${day(p.starts)} au ${day(p.ends)} (${p.label}) ?`)) return;
    const { error } = await supabase.from("closed_periods").delete().eq("id", p.id);
    if (error) setError(`La suppression a échoué : ${error.message}`); else load();
  };

  const today = todayInRabat();
  const coming = (list ?? []).filter((p) => p.ends >= today);
  const now = coming.find((p) => p.starts <= today);

  return (
    <section className="ad-card ad-closings" aria-label="Fermetures">
      <div className="ad-fishday-head">
        <h3>Fermetures</h3>
        <p className="ad-muted">
          {missing
            ? <>Pour activer ce réglage, exécutez <code>supabase/migrations/0006_closed_periods.sql</code> dans Supabase.</>
            : now ? <>Fermé aujourd&apos;hui : <b>{now.label}</b>, jusqu&apos;au {day(now.ends)} inclus.</>
            : "Fermé tous les vendredis, et pendant les périodes ci-dessous : personne ne peut réserver ces jours-là."}
        </p>
        {!missing && <button type="button" className="ad-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open}>{open ? "Annuler" : "+ Ajouter une fermeture"}</button>}
      </div>

      {open && (
        <form className="ad-closings-form" onSubmit={add}>
          <label className="ad-field"><span>Premier jour</span><input type="date" required value={form.starts} onChange={(e) => setForm((f) => ({ ...f, starts: e.target.value }))} /></label>
          <label className="ad-field"><span>Dernier jour <small>(inclus)</small></span><input type="date" required value={form.ends} min={form.starts || undefined} onChange={(e) => setForm((f) => ({ ...f, ends: e.target.value }))} /></label>
          <label className="ad-field"><span>Raison</span><input type="text" maxLength={60} value={form.label} placeholder="Ramadan, vacances, travaux…" onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))} /></label>
          <button type="submit" className="ad-btn ad-btn-primary" disabled={busy}>{busy ? "Enregistrement…" : "Enregistrer"}</button>
        </form>
      )}
      {error && <p className="ad-error" role="alert">{error}</p>}

      {!missing && (
        coming.length ? (
          <ul className="ad-closings-list">
            {coming.map((p) => (
              <li key={p.id} className={p === now ? "is-now" : ""}>
                <b>{p.label}</b>
                <span>du {day(p.starts)} au {day(p.ends)} · {days(p)} jours</span>
                <button type="button" className="ad-icon-btn" aria-label={`Supprimer la fermeture ${p.label}`} title="Supprimer" onClick={() => remove(p)}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>
                </button>
              </li>
            ))}
          </ul>
        ) : list && <p className="ad-muted" style={{ margin: 0 }}>Aucune fermeture à venir. Pensez à ajouter le prochain Ramadan.</p>
      )}
      <p className="ad-muted ad-closings-note">Les dates du Ramadan sont estimées à l&apos;avance : corrigez-les dès que le début est annoncé.</p>
    </section>
  );
}
