import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/cloud/auth-server";
import { ASSISTANT_INSTRUCTIONS } from "@/lib/voice/prompt";
import { GTD_TOOLS, toClaudeTools } from "@/lib/voice/tools";

// Un « tour » de Claude : reçoit l'historique, renvoie la réponse (texte et/ou appels d'outils).
// Les outils s'exécutent côté navigateur (là où vit le carnet), puis le client rappelle cette route.

export const runtime = "nodejs";

const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";
// Effort bas = réponses plus rapides, adapté à une conversation vocale.
const EFFORT = (process.env.CLAUDE_EFFORT || "low") as "low" | "medium" | "high";

const client = new Anthropic(); // lit ANTHROPIC_API_KEY

export async function POST(req: Request) {
  const denied = await requireUser(req);
  if (denied) return denied;
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "ANTHROPIC_API_KEY manquante dans .env.local" }, { status: 500 });
  }
  const { messages } = (await req.json()) as { messages: Anthropic.Beta.BetaMessageParam[] };
  const today = new Date().toLocaleString("fr-FR", {
    timeZone: process.env.TIMEZONE || "Europe/London",
    dateStyle: "full",
    timeStyle: "short",
  });

  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default", // si le modèle refuse, l'API bascule automatiquement sur un autre modèle
      output_config: { effort: EFFORT },
      cache_control: { type: "ephemeral" },
      system: [
        { type: "text", text: ASSISTANT_INSTRUCTIONS, cache_control: { type: "ephemeral" } },
        { type: "text", text: `Nous sommes le ${today} (heure locale de l'utilisateur).` },
      ],
      tools: toClaudeTools(GTD_TOOLS),
      messages,
    });
    return NextResponse.json({ content: response.content, stop_reason: response.stop_reason });
  } catch (error) {
    if (error instanceof Anthropic.APIError) {
      return NextResponse.json({ error: error.message }, { status: error.status ?? 500 });
    }
    throw error;
  }
}
