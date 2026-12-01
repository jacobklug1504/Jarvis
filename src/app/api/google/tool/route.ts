import { getUser } from "@/lib/cloud/auth-server";
import { googleConfigured, NotConnected, runGoogleTool } from "@/lib/google/server";

export const runtime = "nodejs";

// Exécute un outil Gmail / Agenda demandé par l'assistant. Renvoie toujours du texte pour l'IA.
export async function POST(req: Request) {
  const r = await getUser(req);
  if ("response" in r) return r.response;
  if (!googleConfigured()) return Response.json({ result: "Google n'est pas configuré sur ce serveur." });
  const { name, args } = (await req.json()) as { name: string; args: Record<string, unknown> };
  try {
    const result = await runGoogleTool(r.user.id, name, args ?? {});
    return Response.json({ result: typeof result === "string" ? result : JSON.stringify(result) });
  } catch (e) {
    const msg = e instanceof NotConnected ? e.message : `Erreur Google : ${(e as Error).message}`;
    return Response.json({ result: msg });
  }
}
