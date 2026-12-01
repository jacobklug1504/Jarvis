"use client";

import { authHeaders } from "@/lib/cloud/supabase";
import type { VoiceCallbacks, VoiceProvider } from "./types";

// Moteur OpenAI Realtime : conversation voix-à-voix en direct (WebRTC),
// la même technologie que le mode vocal de ChatGPT.

type RealtimeEvent = {
  type: string;
  transcript?: string;
  error?: { message?: string };
  response?: { output?: { type: string; name?: string; call_id?: string; arguments?: string }[] };
};

export const SERVER_UNREACHABLE =
  "Impossible de joindre le serveur de l'appli. Vérifiez que « npm run dev » tourne toujours dans le Terminal, puis rechargez la page.";

/** Messages compréhensibles pour les erreurs de micro les plus courantes. */
function micErrorMessage(e: Error): string {
  if (e.name === "NotAllowedError") return "Accès au micro refusé. Autorisez le micro dans les réglages du navigateur.";
  if (e.name === "NotFoundError") return "Aucun micro détecté sur cet appareil.";
  if (e.name === "NotReadableError") return "Le micro est déjà utilisé par une autre application.";
  if (e instanceof TypeError && /fetch/i.test(e.message)) return SERVER_UNREACHABLE;
  return e.message;
}

export class OpenAIRealtimeProvider implements VoiceProvider {
  readonly id = "openai" as const;
  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;
  private mic: MediaStream | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private cb!: VoiceCallbacks;
  private stopped = false;

  async start(cb: VoiceCallbacks) {
    this.cb = cb;
    this.stopped = false;
    cb.onStatus("connecting");
    try {
      const pc = new RTCPeerConnection();
      this.pc = pc;

      // Voix de l'assistant
      this.audioEl = new Audio();
      this.audioEl.autoplay = true;
      pc.ontrack = (e) => {
        if (this.audioEl) this.audioEl.srcObject = e.streams[0];
      };

      // Micro de l'utilisateur
      const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (this.stopped) return mic.getTracks().forEach((t) => t.stop());
      this.mic = mic;
      this.mic.getTracks().forEach((t) => pc.addTrack(t, this.mic!));

      // Canal d'événements (transcriptions, appels d'outils…)
      const dc = pc.createDataChannel("oai-events");
      this.dc = dc;
      dc.onopen = () => {
        // Transcription de ce que dit l'utilisateur (pour l'historique à l'écran).
        this.send({
          type: "session.update",
          session: {
            type: "realtime",
            audio: { input: { transcription: { model: "gpt-4o-mini-transcribe", language: "fr" } } },
          },
        });
        cb.onStatus("listening");
      };
      dc.onmessage = (e) => this.onEvent(JSON.parse(e.data) as RealtimeEvent);

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const r = await fetch("/api/realtime/session", {
        method: "POST",
        headers: { "Content-Type": "application/sdp", ...(await authHeaders()) },
        body: offer.sdp,
      });
      if (this.stopped) return;
      if (!r.ok) throw new Error(await r.text());
      await pc.setRemoteDescription({ type: "answer", sdp: await r.text() });
    } catch (e) {
      if (this.stopped) return;
      cb.onStatus("error", micErrorMessage(e as Error));
      this.stop(false);
    }
  }

  private send(event: unknown) {
    if (this.dc?.readyState === "open") this.dc.send(JSON.stringify(event));
  }

  private onEvent(ev: RealtimeEvent) {
    switch (ev.type) {
      case "input_audio_buffer.speech_started":
        this.cb.onStatus("listening");
        break;
      case "input_audio_buffer.speech_stopped":
        this.cb.onStatus("thinking");
        break;
      case "conversation.item.input_audio_transcription.completed":
        if (ev.transcript?.trim()) this.cb.onTranscript({ role: "user", text: ev.transcript.trim() });
        break;
      case "response.output_audio.delta":
      case "response.audio.delta":
      case "output_audio_buffer.started":
        this.cb.onStatus("speaking");
        break;
      case "response.output_audio_transcript.done": // nom actuel
      case "response.audio_transcript.done": // ancien nom (bêta)
        if (ev.transcript?.trim()) this.cb.onTranscript({ role: "assistant", text: ev.transcript.trim() });
        break;
      case "output_audio_buffer.stopped":
        this.cb.onStatus("listening");
        break;
      case "response.done":
        void this.handleFunctionCalls(ev);
        break;
      case "error":
        this.cb.onStatus("error", ev.error?.message ?? "Erreur OpenAI");
        break;
    }
  }

  /** Exécute les outils demandés par le modèle, renvoie les résultats, puis relance la réponse. */
  private async handleFunctionCalls(ev: RealtimeEvent) {
    const calls = (ev.response?.output ?? []).filter((o) => o.type === "function_call");
    if (!calls.length) return;
    for (const call of calls) {
      let args: Record<string, unknown> = {};
      try {
        args = JSON.parse(call.arguments || "{}");
      } catch {
        /* arguments invalides : on passe un objet vide */
      }
      const output = await this.cb.runTool(call.name!, args);
      this.cb.onTranscript({ role: "tool", text: `${call.name} → ${output.slice(0, 120)}` });
      this.send({
        type: "conversation.item.create",
        item: { type: "function_call_output", call_id: call.call_id, output },
      });
    }
    this.send({ type: "response.create" });
  }

  stop(notify = true) {
    this.stopped = true;
    this.dc?.close();
    this.pc?.close();
    this.mic?.getTracks().forEach((t) => t.stop());
    if (this.audioEl) this.audioEl.srcObject = null;
    this.pc = this.dc = this.mic = this.audioEl = null;
    if (notify) this.cb?.onStatus("idle");
  }
}
