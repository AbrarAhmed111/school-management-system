import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/^'|'$/g, "") || "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.replace(/^'|'$/g, "") || "";

export const isSupabaseConfigured = Boolean(url && anonKey);

let client: SupabaseClient | null = null;

/**
 * Browser Supabase client. Returns null until credentials are provided in .env:
 *   NEXT_PUBLIC_SUPABASE_URL=...
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
 *   NEXT_PUBLIC_DATA_SOURCE=supabase
 */
export function getSupabase() {
  if (!isSupabaseConfigured) return null;
  client ??= createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true } });
  return client;
}
