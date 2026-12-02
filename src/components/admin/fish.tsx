"use client";

import { useCallback, useEffect, useState } from "react";
import { ingSrc, type IngredientKey } from "@/config";
import { FISH, fishesOf, todayInRabat, type FishAvailability, type Reservation } from "@/lib/reservations";
import { supabaseBrowser } from "@/lib/supabase";

/** each fish's drawing, by the name the reservations use */
const DRAWING: Record<string, IngredientKey> = { "Loup (bar)": "loup", Dorade: "dorade", Sole: "sole", "Saint-Pierre": "saintPierre" };

/**
 * The fish of the day: one switch per fish. A fish switched off is shown
 * as sold out on the website and cannot be booked until it is switched
 * back on. Beside each, how many plates of it the coming bookings ask for.
 */
export function FishOfDay({ rows }: { rows: Reservation[] }) {
  const supabase = supabaseBrowser()!;
  const [list, setList] = useState<FishAvailability[] | null>(null);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("fish_availability").select("*");
    if (error) { setMissing(true); return; }
    setMissing(false);
    setList(data as FishAvailability[]);
  }, [supabase]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const toggle = async (name: string, available: boolean) => {
    setError(null);
    setList((l) => l?.map((f) => (f.name === name ? { ...f, available } : f)) ?? l);
    const { error } = await supabase.from("fish_availability").update({ available, updated_at: new Date().toISOString() }).eq("name", name);
    if (error) { setError(`Le changement n'a pas été enregistré : ${error.message}`); load(); }
  };

  // the plates of each fish asked for from today on, by bookings not yet arrived
  const today = todayInRabat();
  const coming: Record<string, number> = {};
  for (const r of rows) {
    if (r.date < today || r.status === "arrive") continue;
    for (const [k, n] of Object.entries(fishesOf(r))) coming[k] = (coming[k] ?? 0) + n;
  }

  if (missing) {
    return (
      <section className="ad-card ad-fishday" aria-label="Poissons du jour">
        <div className="ad-fishday-head"><h3>Poissons du jour</h3></div>
        <p className="ad-muted" style={{ margin: 0 }}>
          Pour activer ce réglage, exécutez <code>supabase/migrations/0003_fish_availability.sql</code> dans l&apos;éditeur SQL de Supabase.
        </p>
      </section>
    );
  }

  const byName = new Map(list?.map((f) => [f.name, f]));
  const out = FISH.filter((f) => byName.get(f)?.available === false);
  return (
    <section className="ad-card ad-fishday" aria-label="Poissons du jour">
      <div className="ad-fishday-head">
        <h3>Poissons du jour</h3>
        <p className="ad-muted">
          {out.length
            ? <>{out.join(", ")} {out.length > 1 ? "sont affichés épuisés" : "est affiché épuisé"} sur le site et ne peut plus être réservé.</>
            : "Tous les poissons sont disponibles sur le site. Éteignez celui que vous n'avez pas aujourd'hui."}
        </p>
      </div>
      {error && <p className="ad-error" role="alert">{error}</p>}
      <ul className="ad-fishday-list">
        {FISH.map((name) => {
          const f = byName.get(name);
          const on = f ? f.available : true;
          return (
            <li key={name} className={on ? "" : "is-out"}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ingSrc(DRAWING[name])} alt="" />
              <span className="ad-fishday-name">
                <b>{name}</b>
                <small>{coming[name] ? `${coming[name]} ${coming[name] > 1 ? "assiettes réservées" : "assiette réservée"} à venir` : "Aucune réservation à venir"}</small>
              </span>
              <button
                type="button" role="switch" aria-checked={on} disabled={!list}
                aria-label={`${name} : ${on ? "disponible" : "épuisé"}`}
                className="ad-switch" onClick={() => toggle(name, !on)}
              >
                <i aria-hidden="true" />
                <span>{on ? "Disponible" : "Épuisé"}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
