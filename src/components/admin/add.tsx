"use client";

import { useEffect, useRef, useState } from "react";
import { MENU_PRICE, VISIT, money } from "@/config";
import { closedPeriods, isFriday, periodOf, type ClosedPeriod } from "@/lib/closed";
import { supabaseBrowser } from "@/lib/supabase";
import { FISH, STATUSES, STATUS_LABEL, todayInRabat, type Fishes, type Reservation, type Source, type Status } from "@/lib/reservations";

/** what the admin adds: a reservation without its id and creation time */
export type NewRow = Omit<Reservation, "id" | "created_at">;

/** the time slot nearest to now in Rabat, for a guest who has just walked in */
function slotNow() {
  const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Casablanca", hour: "2-digit", minute: "2-digit", hour12: false })
    .format(new Date()).split(":").map(Number);
  const now = h * 60 + m;
  const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  return VISIT.times.reduce((best, t) => (Math.abs(mins(t) - now) < Math.abs(mins(best) - now) ? t : best), VISIT.times[0]);
}

const KINDS: { id: Exclude<Source, "site">; label: string; hint: string }[] = [
  { id: "sur_place", label: "Sur place", hint: "Un client entré sans réservation" },
  { id: "telephone", label: "Par téléphone", hint: "Une réservation prise au téléphone" },
];

/**
 * Adding a reservation by hand: a guest who walked in without booking, or a
 * booking taken by phone, so that every table is in the figures.
 */
export function AddReservation({ onAdd, onClose }: { onAdd: (row: NewRow) => Promise<string | null>; onClose: () => void }) {
  const [kind, setKind] = useState<Exclude<Source, "site">>("sur_place");
  const [date, setDate] = useState(todayInRabat());
  const [time, setTime] = useState(slotNow());
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [persons, setPersons] = useState(2);
  const [fish, setFish] = useState<Fishes>({});
  const [status, setStatus] = useState<Status>("arrive");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const first = useRef<HTMLButtonElement>(null);
  // the closing periods (Ramadan, holidays): no table can be added on them
  const [periods, setPeriods] = useState<ClosedPeriod[]>([]);
  useEffect(() => {
    const supabase = supabaseBrowser();
    if (supabase) closedPeriods(supabase).then(setPeriods);
  }, []);

  useEffect(() => {
    first.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  const plates = Object.values(fish).reduce((a, n) => a + n, 0);
  // the restaurant is closed on Fridays and during the closing periods: no table can be added then
  const closing = date ? periodOf(date, periods) : null;
  const closed = !!date && (isFriday(date) || !!closing);
  const closedNote = date && isFriday(date) ? "Fermé le vendredi : choisissez un autre jour."
    : closing ? `Fermé : ${closing.label}, du ${closing.starts.split("-").reverse().join("/")} au ${closing.ends.split("-").reverse().join("/")}.` : "";
  const setCount = (f: string, n: number) => setFish((x) => {
    const next = { ...x, [f]: Math.max(0, n) };
    if (!next[f]) delete next[f];
    return next;
  });
  const pickKind = (k: Exclude<Source, "site">) => {
    setKind(k);
    // a walk-in is at the table now; a phone booking is confirmed for later
    setStatus(k === "sur_place" ? "arrive" : "confirme");
    if (k === "sur_place") { setDate(todayInRabat()); setTime(slotNow()); }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (closed) { setError(closedNote); return; }
    if (plates > persons) { setError("Plus de poissons que de personnes : ajoutez une personne ou retirez un poisson."); return; }
    if (kind === "telephone" && phone.replace(/\D/g, "").length < 8) { setError("Indiquez le numéro de téléphone du client."); return; }
    if (phone && phone.replace(/\D/g, "").length < 6) { setError("Ce numéro de téléphone est trop court."); return; }
    setBusy(true);
    setError(null);
    const problem = await onAdd({
      date, time,
      name: name.trim() || (kind === "sur_place" ? "Client sur place" : "Client"),
      phone: phone.trim() || null,
      email: null,
      persons,
      fish: null,
      fishes: plates ? fish : null,
      message: message.trim() || null,
      status,
      price_per_person: MENU_PRICE,
      source: kind,
    });
    setBusy(false);
    if (problem) setError(problem); else onClose();
  };

  return (
    <div className="ad-veil" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form className="ad-card ad-add" role="dialog" aria-modal="true" aria-labelledby="ad-add-title" onSubmit={submit}>
        <div className="ad-add-head">
          <h2 id="ad-add-title">Nouvelle réservation</h2>
          <button type="button" className="ad-icon-btn" aria-label="Fermer" onClick={onClose}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>

        <div className="ad-seg ad-add-kind" role="group" aria-label="Type">
          {KINDS.map((k, i) => (
            <button key={k.id} ref={i === 0 ? first : undefined} type="button" aria-pressed={kind === k.id} onClick={() => pickKind(k.id)}>{k.label}</button>
          ))}
        </div>
        <p className="ad-muted ad-add-hint">{KINDS.find((k) => k.id === kind)!.hint}</p>

        <div className="ad-add-grid">
          <label className="ad-field"><span>Date</span>
            <input type="date" required value={date} aria-invalid={closed} onChange={(e) => { setDate(e.target.value); setError(null); }} />
            {closed && <em className="ad-field-error" role="alert">{closedNote}</em>}
          </label>
          <label className="ad-field"><span>Heure</span>
            <select value={time} onChange={(e) => setTime(e.target.value)}>{VISIT.times.map((t) => <option key={t}>{t}</option>)}</select>
          </label>
          <label className="ad-field"><span>Nom <small>{kind === "sur_place" ? "(facultatif)" : ""}</small></span>
            <input type="text" maxLength={80} value={name} placeholder={kind === "sur_place" ? "Client sur place" : "Nom du client"} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="ad-field"><span>Téléphone <small>{kind === "sur_place" ? "(facultatif)" : ""}</small></span>
            <input type="tel" maxLength={30} value={phone} placeholder="06 00 00 00 00" onChange={(e) => setPhone(e.target.value)} />
          </label>
        </div>

        <div className="ad-add-row">
          <span className="ad-add-label">Personnes</span>
          <div className="ad-stepper">
            <button type="button" aria-label="Une personne de moins" disabled={persons <= 1} onClick={() => setPersons((n) => n - 1)}>−</button>
            <output>{persons}</output>
            <button type="button" aria-label="Une personne de plus" disabled={persons >= 40} onClick={() => setPersons((n) => n + 1)}>+</button>
          </div>
          <span className="ad-muted">{money(persons * MENU_PRICE)}</span>
        </div>

        <div className="ad-add-fish">
          <span className="ad-add-label">Poissons <small className="ad-muted">{plates}/{persons}, les autres choisissent sur place</small></span>
          <ul>
            {FISH.map((f) => (
              <li key={f}>
                <span>{f}</span>
                <div className="ad-stepper ad-stepper-s">
                  <button type="button" aria-label={`Un ${f} de moins`} disabled={!fish[f]} onClick={() => setCount(f, (fish[f] ?? 0) - 1)}>−</button>
                  <output>{fish[f] ?? 0}</output>
                  <button type="button" aria-label={`Un ${f} de plus`} disabled={plates >= persons} onClick={() => setCount(f, (fish[f] ?? 0) + 1)}>+</button>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="ad-add-row">
          <span className="ad-add-label">Statut</span>
          <div className="ad-seg" role="group" aria-label="Statut">
            {STATUSES.map((s) => <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)}>{STATUS_LABEL[s]}</button>)}
          </div>
        </div>

        <label className="ad-field"><span>Note <small>(facultatif)</small></span>
          <input type="text" maxLength={500} value={message} placeholder="Anniversaire, allergie…" onChange={(e) => setMessage(e.target.value)} />
        </label>

        {error && <p className="ad-error" role="alert">{error}</p>}
        <div className="ad-add-foot">
          <button type="button" className="ad-btn" onClick={onClose}>Annuler</button>
          <button type="submit" className="ad-btn ad-btn-primary" disabled={busy || closed}>{busy ? "Enregistrement…" : "Ajouter la réservation"}</button>
        </div>
      </form>
    </div>
  );
}
