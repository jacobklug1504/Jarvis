"use client";

import { authHeaders } from "@/lib/cloud/supabase";
import { SERVER_UNREACHABLE } from "./openai-realtime";
import type { VoiceCallbacks, VoiceProvider } from "./types";

// Moteur « chaîne en 3 étapes » :
//   1. Reconnaissance vocale : Web Speech API du navigateur (gratuite)
//   2. Claude (route /api/claude/turn) avec les outils GTD
//   3. Synthèse vocale : /api/tts (OpenAI TTS) ou, à défaut, la voix du navigateur

// Types minimaux de la Web Speech API (non inclus dans lib.dom de TypeScript).
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start(): void;
  stop(): void;
}

type Block = { type: string; text?: string; id?: string; name?: string; input?: unknown };
type Msg = { role: "user" | "assistant"; content: string | Block[] | unknown[] };

export class ClaudePipelineProvider implements VoiceProvider {
  readonly id = "claude" as const;
  private recognition: SpeechRecognitionLike | null = null;
  private messages: Msg[] = [];
  private active = false;
  private busy = false;
  private audio: HTMLAudioElement | null = null;
  private cb!: VoiceCallbacks;

  async start(cb: VoiceCallbacks) {
    this.cb = cb;
    const W = window as unknown as Record<string, new () => SpeechRecognitionLike>;
    const Ctor = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!Ctor) {
      cb.onStatus("error", "La reconnaissance vocale n'est pas disponible dans ce navigateur (utilisez Chrome, Edge ou Safari).");
      return;
    }
    this.active = true;
    const rec = new Ctor();
    rec.lang = "fr-FR";
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (e) => {
      const text = Array.from(e.results)
        .filter((r) => r.isFinal)
        .map((r) => r[0].transcript)
        .join(" ")
        .trim();
      if (text) void this.handleUserText(text);
    };
    rec.onend = () => this.listen(); // relance l'écoute après chaque phrase
    rec.onerror = (e) => {
      if (e.error === "not-allowed") {
        this.cb.onStatus("error", "Accès au micro refusé.");
        this.stop();
      }
    };
    this.recognition = rec;
    this.listen();
  }

  private listen() {
    if (!this.active || this.busy || !this.recognition) return;
    try {
      this.recognition.start();
      this.cb.onStatus("listening");
    } catch {
      /* déjà démarrée */
    }
  }

  private async handleUserText(text: string) {
    this.busy = true;
    this.recognition?.stop();
    this.cb.onTranscript({ role: "user", text });
    this.cb.onStatus("thinking");
    this.messages.push({ role: "user", content: text });

    try {
      let spoken = "";
      // Boucle d'outils : Claude répond, on exécute ses outils localement, on renvoie les résultats.
      for (let i = 0; i < 10 && this.active; i++) {
        const r = await fetch("/api/claude/turn", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(await authHeaders()) },
          body: JSON.stringify({ messages: this.messages }),
        });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || `Erreur ${r.status}`);

        const content = data.content as Block[];
        // On renvoie le contenu tel quel (y compris les blocs de réflexion) au tour suivant.
        this.messages.push({ role: "assistant", content });
        const text = content.filter((b) => b.type === "text").map((b) => b.text).join(" ").trim();
        if (text) spoken += (spoken ? " " : "") + text;

        if (data.stop_reason === "refusal") {
          spoken ||= "Désolé, je ne peux pas répondre à cette demande.";
          break;
        }
        const toolUses = content.filter((b) => b.type === "tool_use");
        if (data.stop_reason !== "tool_use" || !toolUses.length) break;

        const results = await Promise.all(
          toolUses.map(async (b) => {
            const output = await this.cb.runTool(b.name!, (b.input ?? {}) as Record<string, unknown>);
            this.cb.onTranscript({ role: "tool", text: `${b.name} → ${output.slice(0, 120)}` });
            return { type: "tool_result", tool_use_id: b.id, content: output };
          }),
        );
        this.messages.push({ role: "user", content: results });
      }

      if (spoken && this.active) {
        this.cb.onTranscript({ role: "assistant", text: spoken });
        await this.speak(spoken);
      }
    } catch (e) {
      const err = e as Error;
      this.cb.onStatus("error", err instanceof TypeError && /fetch/i.test(err.message) ? SERVER_UNREACHABLE : err.message);
      // On retire le dernier message utilisateur pour garder un historique valide.
      this.messages = this.messages.slice(0, this.lastUserTextIndex());
    } finally {
      this.busy = false;
      this.listen();
    }
  }

  private lastUserTextIndex() {
    for (let i = this.messages.length - 1; i >= 0; i--) {
      if (typeof this.messages[i].content === "string") return i;
    }
    return 0;
  }

  private async speak(text: string) {
    this.cb.onStatus("speaking");
    try {
      const r = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await authHeaders()) },
        body: JSON.stringify({ text }),
      });
      if (!r.ok) throw new Error("tts");
      const url = URL.createObjectURL(await r.blob());
      await new Promise<void>((resolve) => {
        this.audio = new Audio(url);
        this.audio.onended = this.audio.onerror = () => resolve();
        this.audio.play().catch(() => resolve());
      });
      URL.revokeObjectURL(url);
    } catch {
      // Repli : voix intégrée du navigateur.
      await new Promise<void>((resolve) => {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = "fr-FR";
        u.onend = u.onerror = () => resolve();
        speechSynthesis.speak(u);
      });
    }
  }

  stop() {
    this.active = false;
    this.recognition?.stop();
    this.recognition = null;
    this.audio?.pause();
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    this.cb?.onStatus("idle");
  }
}
