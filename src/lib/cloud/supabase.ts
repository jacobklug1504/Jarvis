"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Client Supabase côté navigateur. Si les variables ne sont pas définies,
// l'appli fonctionne en mode local (données dans le navigateur, sans connexion).

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const cloudEnabled = Boolean(url && key);

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient {
  if (!cloudEnabled) throw new Error("Supabase non configuré");
  client ??= createClient(url!, key!, { auth: { persistSession: true, autoRefreshToken: true } });
  return client;
}

/** En-têtes à joindre aux appels des routes /api (preuve que c'est bien vous). */
export async function authHeaders(): Promise<Record<string, string>> {
  if (!cloudEnabled) return {};
  const { data } = await supabase().auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}
