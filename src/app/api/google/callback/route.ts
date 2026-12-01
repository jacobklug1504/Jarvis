import { handleCallback, readState } from "@/lib/google/server";

export const runtime = "nodejs";

// Google revient ici après votre accord ; on enregistre l'accès puis on retourne à l'appli.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const back = (result: string) => Response.redirect(`${url.origin}/?google=${encodeURIComponent(result)}`, 302);
  if (url.searchParams.get("error")) return back("refuse");
  const userId = readState(url.searchParams.get("state") || "");
  const code = url.searchParams.get("code");
  if (!userId || !code) return back("erreur");
  try {
    await handleCallback(url.origin, code, userId);
    return back("ok");
  } catch (e) {
    console.error("Connexion Google :", e);
    return back("erreur");
  }
}
