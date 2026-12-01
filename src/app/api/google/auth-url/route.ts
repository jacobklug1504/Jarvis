import { getUser } from "@/lib/cloud/auth-server";
import { authUrl, googleConfigured } from "@/lib/google/server";

export const runtime = "nodejs";

// Renvoie l'adresse de la page de connexion Google.
export async function POST(req: Request) {
  const r = await getUser(req);
  if ("response" in r) return r.response;
  if (!googleConfigured()) {
    return Response.json(
      { error: "Google n'est pas encore configuré (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, SUPABASE_SERVICE_ROLE_KEY)." },
      { status: 501 },
    );
  }
  return Response.json({ url: authUrl(new URL(req.url).origin, r.user.id) });
}
