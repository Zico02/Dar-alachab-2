"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabaseBrowser, supabaseConfigured } from "@/lib/supabase";
import type { Reservation } from "@/lib/reservations";
import { Reservations } from "./reservations";
import type { NewRow } from "./add";
import { Stats } from "./stats";

/**
 * /admin: sign in with a Supabase account listed in public.admins, then
 * the reservations and the restaurant's figures. Every read and write
 * goes through Supabase with the admin's session, so the database's
 * row level security decides what is allowed, not this page.
 */
export function AdminApp() {
  const supabase = supabaseBrowser();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!supabase);
  // whether the signed-in account is an admin, remembered for that account only
  const [check, setCheck] = useState<{ uid: string; ok: boolean } | null>(null);
  const isAdmin = session && check?.uid === session.user.id ? check.ok : null;

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  // a signed-in account is only let in if it is in public.admins
  useEffect(() => {
    if (!supabase || !session) return;
    const uid = session.user.id;
    supabase.from("admins").select("user_id").eq("user_id", uid).maybeSingle()
      .then(({ data, error }) => setCheck({ uid, ok: !error && !!data }));
  }, [supabase, session]);

  if (!supabaseConfigured) return <Shell><NotConfigured /></Shell>;
  if (!ready) return <Shell><p className="ad-muted ad-center">Chargement…</p></Shell>;
  if (!session) return <Shell><Login /></Shell>;
  if (isAdmin === null) return <Shell><p className="ad-muted ad-center">Vérification du compte…</p></Shell>;
  if (!isAdmin) {
    return (
      <Shell>
        <div className="ad-card ad-login">
          <Seal />
          <h1>Accès refusé</h1>
          <p className="ad-muted">Le compte {session.user.email} n&apos;est pas administrateur.</p>
          <button type="button" className="ad-btn" onClick={() => supabase?.auth.signOut()}>Se déconnecter</button>
        </div>
      </Shell>
    );
  }
  return <Dashboard email={session.user.email ?? ""} />;
}

/** the pages before the dashboard: the old admin's gold, the logo in a turning seal */
function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="ad ad-auth">
      <div className="ad-page">{children}</div>
    </div>
  );
}

function Seal() {
  return (
    <>
      <div className="ad-seal" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <span><img src="/logo-mark.webp" alt="" width={104} height={104} /></span>
      </div>
      <p className="ad-auth-title"><b>Dar Al Achab</b><small>Administration</small></p>
    </>
  );
}

/** "Bonjour" or "Bonsoir", by the hour in Rabat */
function hello() {
  const h = Number(new Intl.DateTimeFormat("fr-FR", { timeZone: "Africa/Casablanca", hour: "numeric", hour12: false }).format(new Date()));
  return h >= 5 && h < 18 ? "Bonjour" : "Bonsoir";
}

function Brand() {
  return (
    <Link href="/" className="ad-brand" title="Voir le site">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-mark.webp" alt="" width={44} height={44} />
      <span><b>Dar Al Achab</b><small>Administration</small></span>
    </Link>
  );
}

function NotConfigured() {
  return (
    <div className="ad-card ad-login">
      <Seal />
      <h1>Supabase n&apos;est pas configuré</h1>
      <p className="ad-muted">
        Ajoutez <code>NEXT_PUBLIC_SUPABASE_URL</code> et <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> dans <code>.env.local</code>{" "}
        (voir <code>.env.example</code>), puis redémarrez le serveur.
      </p>
    </div>
  );
}

function Login() {
  const supabase = supabaseBrowser();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) setError(error.message === "Invalid login credentials" ? "Email ou mot de passe incorrect." : error.message);
  };

  return (
    <form className="ad-card ad-login" onSubmit={submit}>
      <Seal />
      <p className="ad-auth-hello">{hello()}, connectez-vous pour voir les réservations.</p>
      <label className="ad-field"><span>Email</span><input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="ad-field"><span>Mot de passe</span><input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      {error && <p className="ad-error" role="alert">{error}</p>}
      <button type="submit" className="ad-btn ad-btn-primary ad-btn-block" disabled={busy}>{busy ? "Connexion…" : "Se connecter"}</button>
    </form>
  );
}

type Tab = "reservations" | "stats";

function Dashboard({ email }: { email: string }) {
  const supabase = supabaseBrowser()!;
  const [tab, setTab] = useState<Tab>("reservations");
  const [rows, setRows] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from("reservations").select("*").order("created_at", { ascending: false }).limit(5000);
    setLoading(false);
    if (error) { setError(error.message); return; }
    setError(null);
    setRows((data ?? []) as Reservation[]);
  }, [supabase]);

  // first load, then every minute and whenever the tab comes back into view
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    const t = window.setInterval(load, 60_000);
    const onFocus = () => { if (document.visibilityState === "visible") load(); };
    document.addEventListener("visibilitychange", onFocus);
    return () => { window.clearInterval(t); document.removeEventListener("visibilitychange", onFocus); };
  }, [load]);

  /** a change saved in the database, then mirrored in the list */
  const update = async (id: string, patch: Partial<Reservation>) => {
    const before = rows;
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    const { error } = await supabase.from("reservations").update(patch).eq("id", id);
    if (error) { setRows(before); setError(`La modification n'a pas été enregistrée : ${error.message}`); }
  };

  /** a reservation added by hand: saved, then shown at the top of the list */
  const add = async (row: NewRow): Promise<string | null> => {
    const { data, error } = await supabase.from("reservations").insert(row).select().single();
    if (error) {
      if (/source|phone|row-level security/i.test(error.message)) return "La base de données n'accepte pas encore les ajouts : exécutez supabase/migrations/0004_manual_reservations.sql dans Supabase.";
      return `La réservation n'a pas été enregistrée : ${error.message}`;
    }
    setRows((rs) => [data as Reservation, ...rs]);
    return null;
  };

  const remove = async (id: string) => {
    const before = rows;
    setRows((rs) => rs.filter((r) => r.id !== id));
    const { error } = await supabase.from("reservations").delete().eq("id", id);
    if (error) { setRows(before); setError(`La suppression a échoué : ${error.message}`); }
  };

  return (
    <div className="ad">
      <header className="ad-top">
        <div className="ad-page ad-top-in">
          <Brand />
          <nav className="ad-tabs" aria-label="Sections">
            <button type="button" aria-pressed={tab === "reservations"} onClick={() => setTab("reservations")}>Réservations</button>
            <button type="button" aria-pressed={tab === "stats"} onClick={() => setTab("stats")}>Statistiques</button>
          </nav>
          <div className="ad-user">
            <span className="ad-muted" title={email}>{email}</span>
            <button type="button" className="ad-btn" onClick={() => supabase.auth.signOut()}>Déconnexion</button>
          </div>
        </div>
      </header>
      <main className="ad-page">
        {error && <p className="ad-error ad-banner" role="alert">{error} <button type="button" className="ad-link" onClick={() => setError(null)}>Fermer</button></p>}
        {tab === "reservations"
          ? <Reservations rows={rows} loading={loading} onRefresh={load} onUpdate={update} onDelete={remove} onAdd={add} />
          : <Stats rows={rows} loading={loading} />}
      </main>
    </div>
  );
}
