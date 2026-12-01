import { requireUser } from "@/lib/cloud/auth-server";
import { ASSISTANT_INSTRUCTIONS } from "@/lib/voice/prompt";
import { GTD_TOOLS, toOpenAITools } from "@/lib/voice/tools";

// Démarre une conversation vocale OpenAI Realtime (WebRTC).
// Le navigateur envoie son offre SDP ici ; le serveur la relaie à OpenAI avec la clé API
// (qui ne quitte donc jamais le serveur) et renvoie la réponse SDP.
// Approche reprise de l'exemple officiel openai/openai-realtime-console.

export const runtime = "nodejs";

export async function POST(req: Request) {
  const denied = await requireUser(req);
  if (denied) return denied;
  const key = process.env.OPENAI_API_KEY;
  if (!key) return new Response("OPENAI_API_KEY manquante dans .env.local", { status: 500 });

  const sdp = await req.text();
  const today = new Date().toLocaleString("fr-FR", {
    timeZone: process.env.TIMEZONE || "Europe/London",
    dateStyle: "full",
    timeStyle: "short",
  });

  const session = {
    type: "realtime",
    model: process.env.OPENAI_REALTIME_MODEL || "gpt-realtime",
    instructions: `${ASSISTANT_INSTRUCTIONS}\n\nNous sommes le ${today} (heure locale de l'utilisateur).`,
    audio: { output: { voice: process.env.OPENAI_VOICE || "marin" } },
    tools: toOpenAITools(GTD_TOOLS),
    tool_choice: "auto",
  };

  const form = new FormData();
  form.set("sdp", sdp);
  form.set("session", JSON.stringify(session));

  const r = await fetch("https://api.openai.com/v1/realtime/calls", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
    body: form,
  });
  const answer = await r.text();
  if (!r.ok) return new Response(answer, { status: r.status });
  return new Response(answer, { headers: { "Content-Type": "application/sdp" } });
}
