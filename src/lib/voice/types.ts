// Interface commune des moteurs vocaux. Ajouter un moteur = implémenter cette interface.

export type VoiceStatus = "idle" | "connecting" | "listening" | "thinking" | "speaking" | "error";

export interface TranscriptEntry {
  role: "user" | "assistant" | "tool";
  text: string;
}

export interface VoiceCallbacks {
  onStatus(status: VoiceStatus, detail?: string): void;
  onTranscript(entry: TranscriptEntry): void;
  /** Exécute un outil GTD et renvoie le résultat (texte) à donner au modèle. */
  runTool(name: string, args: Record<string, unknown>): Promise<string>;
}

export interface VoiceProvider {
  readonly id: VoiceProviderId;
  start(cb: VoiceCallbacks): Promise<void>;
  stop(): void;
}

export type VoiceProviderId = "openai" | "claude";
