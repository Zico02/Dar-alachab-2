import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * The Supabase project, from .env.local (see .env.example). The key is the
 * project's public "anon" / "publishable" key: what it may do is limited by
 * the row level security in supabase/migrations.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
// newer dashboards hand out the key under the "publishable" name
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(url && key);

let browser: SupabaseClient | null = null;

/** one client for the browser, which keeps the admin's session */
export function supabaseBrowser(): SupabaseClient | null {
  if (!supabaseConfigured) return null;
  browser ??= createClient(url!, key!, { auth: { persistSession: true, storageKey: "dar-al-achab-admin" } });
  return browser;
}

/** a client for one request on the server: no session, it books as a visitor */
export function supabaseServer(): SupabaseClient | null {
  if (!supabaseConfigured) return null;
  return createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } });
}
