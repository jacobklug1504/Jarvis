// Synthèse vocale pour le moteur Claude (étape 3 de la chaîne).
// Utilise l'API TTS d'OpenAI si OPENAI_API_KEY est définie ; sinon le navigateur
// se rabat sur sa voix intégrée (gratuite, moins naturelle).

import { requireUser } from "@/lib/cloud/auth-server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const denied = await requireUser(req);
  if (denied) return denied;
  const key = process.env.OPENAI_API_KEY;
  if (!key) return new Response("TTS indisponible", { status: 501 });
  const { text } = (await req.json()) as { text: string };

  const r = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_TTS_MODEL || "gpt-4o-mini-tts",
      voice: process.env.OPENAI_VOICE || "marin",
      input: text,
      instructions: "Parle en français, sur un ton naturel, chaleureux et assez rapide.",
      response_format: "mp3",
    }),
  });
  if (!r.ok || !r.body) return new Response(await r.text(), { status: r.status });
  return new Response(r.body, { headers: { "Content-Type": "audio/mpeg" } });
}
