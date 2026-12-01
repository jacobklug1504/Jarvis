"use client";

import { AudioLines, Mic, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { VOICE_PROVIDERS, type TranscriptEntry, type VoiceProviderId, type VoiceStatus } from "@/lib/voice";

const TOOL_LABELS: Record<string, string> = {
  search_emails: "Mails consultés",
  read_email: "Mail lu",
  create_email_draft: "Brouillon préparé dans Gmail",
  send_email_draft: "Envoi du mail",
  list_calendar_events: "Agenda consulté",
  create_calendar_event: "Événement ajouté à l'agenda",
  get_overview: "Carnet consulté",
  read_page: "Page lue",
  search: "Recherche dans le carnet",
};
/** Texte court pour les actions de l'assistant (« outil → résultat »). */
function toolLabel(text: string) {
  const [name, ...rest] = text.split(" → ");
  if (name === "send_email_draft") return rest.join(" → ").includes("refusé") ? "Envoi annulé" : "Mail envoyé";
  return TOOL_LABELS[name] ?? (rest.join(" → ") || name);
}

const STATUS_LABEL: Record<VoiceStatus, string> = {
  idle: "Appuyez pour parler",
  connecting: "Connexion…",
  listening: "Je vous écoute…",
  thinking: "Je réfléchis…",
  speaking: "Je parle…",
  error: "Oups, un problème",
};

/** Orbe animé : bouton principal de la conversation. */
export function VoiceOrb(p: { status: VoiceStatus; active: boolean; onClick: () => void; size?: number }) {
  const size = p.size ?? 56;
  return (
    <button
      onClick={p.onClick}
      data-status={p.status}
      title={p.active ? "Arrêter la conversation" : "Parler à Jarvis"}
      aria-label={p.active ? "Arrêter la conversation" : "Parler à Jarvis"}
      className="orb flex shrink-0 items-center justify-center rounded-full text-white"
      style={{ width: size, height: size }}
    >
      {p.active ? <AudioLines size={size * 0.42} /> : <Mic size={size * 0.42} />}
    </button>
  );
}

type Props = {
  status: VoiceStatus;
  error?: string;
  transcript: TranscriptEntry[];
  provider: VoiceProviderId;
  onProviderChange: (id: VoiceProviderId) => void;
  onToggle: () => void;
  onClose: () => void;
  active: boolean;
};

export default function VoicePanel(p: Props) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [p.transcript.length]);

  return (
    <div className="fixed inset-x-3 bottom-3 z-40 flex max-h-[70vh] flex-col overflow-hidden rounded-3xl border border-line bg-surface/95 shadow-soft backdrop-blur-xl md:inset-x-auto md:right-6 md:bottom-6 md:w-[400px]">
      <div className="flex items-center gap-2 px-4 pt-3">
        <div className="flex rounded-full bg-surface-2 p-0.5 text-xs">
          {VOICE_PROVIDERS.map((v) => (
            <button
              key={v.id}
              disabled={p.active}
              onClick={() => p.onProviderChange(v.id)}
              title={p.active ? "Arrêtez la conversation pour changer de moteur" : v.hint}
              className={`rounded-full px-3 py-1 font-medium transition disabled:cursor-not-allowed ${
                p.provider === v.id ? "bg-surface text-ink shadow-soft" : "text-muted hover:text-ink"
              }`}
            >
              {v.id === "openai" ? "OpenAI" : "Claude"}
            </button>
          ))}
        </div>
        <button
          onClick={p.onClose}
          className="ml-auto flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-hover hover:text-ink"
          title="Fermer"
          aria-label="Fermer"
        >
          <X size={18} />
        </button>
      </div>

      <div className="scroll-thin min-h-24 flex-1 space-y-2 overflow-y-auto px-4 py-3 text-[15px]">
        {p.transcript.length === 0 && (
          <div className="py-4 text-center text-sm text-muted">
            <p className="mb-3 font-medium text-ink">Parlez naturellement à Jarvis</p>
            <div className="flex flex-col gap-2">
              {["« Ajoute à mon inbox : appeler Agathe »", "« Aide-moi à vider mon inbox »", "« On fait la revue de la semaine ? »"].map((s) => (
                <span key={s} className="rounded-full bg-surface-2 px-3 py-1.5">{s}</span>
              ))}
            </div>
          </div>
        )}
        {p.transcript.map((t, i) =>
          t.role === "tool" ? (
            <div key={i} className="flex justify-center">
              <span className="max-w-full truncate rounded-full bg-accent-soft px-2.5 py-0.5 text-xs text-accent-text">
                ✓ {toolLabel(t.text)}
              </span>
            </div>
          ) : (
            <div
              key={i}
              className={`w-fit max-w-[85%] rounded-2xl px-3.5 py-2 ${
                t.role === "user" ? "ml-auto rounded-br-md bg-brand text-white" : "rounded-bl-md bg-surface-2"
              }`}
            >
              {t.text}
            </div>
          ),
        )}
        <div ref={endRef} />
      </div>

      {p.error && <div className="mx-4 mb-2 rounded-xl bg-red-500/10 px-3 py-2 text-xs text-red-500">{p.error}</div>}

      <div className="flex flex-col items-center gap-2 border-t border-line px-4 pt-4 pb-5">
        <VoiceOrb status={p.status} active={p.active} onClick={p.onToggle} size={64} />
        <span className="text-sm text-muted">{STATUS_LABEL[p.status]}</span>
      </div>
    </div>
  );
}
