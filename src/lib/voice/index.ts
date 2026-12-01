"use client";

import { ClaudePipelineProvider } from "./claude-pipeline";
import { OpenAIRealtimeProvider } from "./openai-realtime";
import type { VoiceProvider, VoiceProviderId } from "./types";

// Point unique de sélection du moteur vocal.
// Par défaut : NEXT_PUBLIC_VOICE_PROVIDER (openai | claude), modifiable dans les réglages de l'appli.

export const VOICE_PROVIDERS: { id: VoiceProviderId; label: string; hint: string }[] = [
  { id: "openai", label: "OpenAI Realtime", hint: "Conversation la plus fluide (comme ChatGPT)" },
  { id: "claude", label: "Claude (3 étapes)", hint: "Raisonnement plus poussé, ~1 s de latence" },
];

export const DEFAULT_PROVIDER: VoiceProviderId =
  process.env.NEXT_PUBLIC_VOICE_PROVIDER === "claude" ? "claude" : "openai";

export function createVoiceProvider(id: VoiceProviderId): VoiceProvider {
  return id === "claude" ? new ClaudePipelineProvider() : new OpenAIRealtimeProvider();
}

export * from "./types";
