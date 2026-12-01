"use client";

import { useEffect, useRef } from "react";
import { VOICE_PROVIDERS, type TranscriptEntry, type VoiceProviderId, type VoiceStatus } from "@/lib/voice";

const STATUS_LABEL: Record<VoiceStatus, string> = {
  idle: "En pause",
  connecting: "Connexion…",
  listening: "Je vous écoute…",
  thinking: "Je réfléchis…",
  speaking: "Je parle…",
  error: "Erreur",
};

type Props = {
  status: VoiceStatus;
  error?: string;
  transcript: TranscriptEntry[];
  provider: VoiceProviderId;
  onProviderChange: (id: VoiceProviderId) => void;
  onClose: () => void;
  active: boolean;
};

export default function VoicePanel(p: Props) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [p.transcript.length]);

  return (
    <div className="fixed inset-x-3 bottom-3 z-40 flex max-h-[60vh] flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl md:inset-x-auto md:right-5 md:bottom-5 md:w-96">
      <div className="flex items-center gap-3 border-b border-neutral-100 px-4 py-3">
        <span
          className={`h-3 w-3 rounded-full ${
            p.status === "error"
              ? "bg-red-500"
              : p.status === "speaking"
                ? "animate-pulse bg-[var(--accent)]"
                : p.status === "listening"
                  ? "animate-pulse bg-green-500"
                  : p.status === "idle"
                    ? "bg-neutral-300"
                    : "animate-pulse bg-amber-400"
          }`}
        />
        <span className="text-sm font-medium">{STATUS_LABEL[p.status]}</span>
        <select
          value={p.provider}
          disabled={p.active}
          onChange={(e) => p.onProviderChange(e.target.value as VoiceProviderId)}
          title={p.active ? "Arrêtez la conversation pour changer de moteur" : "Moteur vocal"}
          className="ml-auto rounded border border-neutral-200 px-1.5 py-1 text-xs disabled:opacity-50"
        >
          {VOICE_PROVIDERS.map((v) => (
            <option key={v.id} value={v.id} title={v.hint}>
              {v.label}
            </option>
          ))}
        </select>
        <button onClick={p.onClose} className="text-neutral-400 hover:text-neutral-700" title="Fermer">
          ✕
        </button>
      </div>
      {p.error && <div className="bg-red-50 px-4 py-2 text-xs text-red-700">{p.error}</div>}
      <div className="flex-1 space-y-2 overflow-y-auto px-4 py-3 text-sm">
        {p.transcript.length === 0 && (
          <p className="text-neutral-400">
            Parlez naturellement. Par exemple : « Ajoute à mon inbox : appeler Agathe et envoyer le loyer », ou
            « Aide-moi à vider mon inbox ».
          </p>
        )}
        {p.transcript.map((t, i) =>
          t.role === "tool" ? (
            <div key={i} className="truncate text-xs text-neutral-400">⚙ {t.text}</div>
          ) : (
            <div
              key={i}
              className={`max-w-[85%] rounded-2xl px-3 py-2 ${
                t.role === "user" ? "ml-auto bg-[var(--accent)] text-white" : "bg-neutral-100"
              }`}
            >
              {t.text}
            </div>
          ),
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
}
