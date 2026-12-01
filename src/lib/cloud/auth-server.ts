import { createClient, type User } from "@supabase/supabase-js";

// Protège les routes /api : une fois l'appli en ligne, seules les personnes connectées
// (et, si ALLOWED_EMAILS est défini, seulement ces adresses) peuvent utiliser vos clés API.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const cloudConfigured = Boolean(url && key);

/** Identifie l'utilisateur à partir du jeton envoyé par le navigateur. */
export async function getUser(req: Request): Promise<{ user: User } | { response: Response }> {
  if (!url || !key) return { response: new Response("Fonction disponible uniquement en ligne", { status: 501 }) };

  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return { response: new Response("Connexion requise", { status: 401 }) };

  const { data, error } = await createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).auth.getUser(token);
  if (error || !data.user) return { response: new Response("Session invalide, reconnectez-vous", { status: 401 }) };

  const allowed = (process.env.ALLOWED_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (allowed.length && !allowed.includes((data.user.email || "").toLowerCase())) {
    return { response: new Response("Accès non autorisé", { status: 403 }) };
  }
  return { user: data.user };
}

/** Variante : en mode local (sans Supabase), laisse passer. */
export async function requireUser(req: Request): Promise<Response | null> {
  if (!cloudConfigured) return null;
  const r = await getUser(req);
  return "response" in r ? r.response : null;
}
