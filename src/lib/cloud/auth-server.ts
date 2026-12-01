import { createClient } from "@supabase/supabase-js";

// Protège les routes /api : une fois l'appli en ligne, seules les personnes connectées
// (et, si ALLOWED_EMAILS est défini, seulement ces adresses) peuvent utiliser vos clés API.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function requireUser(req: Request): Promise<Response | null> {
  if (!url || !key) return null; // mode local : pas de connexion requise

  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return new Response("Connexion requise", { status: 401 });

  const { data, error } = await createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).auth.getUser(token);
  if (error || !data.user) return new Response("Session invalide, reconnectez-vous", { status: 401 });

  const allowed = (process.env.ALLOWED_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (allowed.length && !allowed.includes((data.user.email || "").toLowerCase())) {
    return new Response("Accès non autorisé", { status: 403 });
  }
  return null;
}
