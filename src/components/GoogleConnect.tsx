"use client";

import { CheckCircle2, LoaderCircle, Mail, Unplug } from "lucide-react";
import { useEffect, useState } from "react";
import { authHeaders } from "@/lib/cloud/supabase";

// Bouton « Connecter Google » (Gmail + Agenda) et état de la connexion.

type Status = { configured: boolean; connected: boolean; email?: string | null };

const RESULT: Record<string, { ok: boolean; text: string }> = {
  ok: { ok: true, text: "Google est connecté : Jarvis peut lire vos mails et votre agenda." },
  refuse: { ok: false, text: "Connexion Google annulée." },
  erreur: { ok: false, text: "La connexion Google a échoué. Réessayez." },
};

export default function GoogleConnect() {
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const refresh = async () => {
    const r = await fetch("/api/google/status", { headers: await authHeaders() });
    if (r.ok) setStatus(await r.json());
  };

  useEffect(() => {
    void refresh();
    // Retour de la page Google : on affiche le résultat puis on nettoie l'adresse.
    const params = new URLSearchParams(location.search);
    const g = params.get("google");
    if (g) {
      setNotice(RESULT[g] ?? RESULT.erreur);
      params.delete("google");
      history.replaceState(null, "", location.pathname + (params.size ? `?${params}` : ""));
      setTimeout(() => setNotice(null), 6000);
    }
  }, []);

  const connect = async () => {
    setBusy(true);
    const r = await fetch("/api/google/auth-url", { method: "POST", headers: await authHeaders() });
    const data = await r.json().catch(() => ({}));
    if (r.ok && data.url) {
      location.href = data.url;
      return;
    }
    setNotice({ ok: false, text: data.error || "Impossible de démarrer la connexion Google." });
    setBusy(false);
  };

  const disconnect = async () => {
    if (!confirm("Déconnecter Google ? Jarvis n'aura plus accès à vos mails ni à votre agenda.")) return;
    setBusy(true);
    await fetch("/api/google/disconnect", { method: "POST", headers: await authHeaders() });
    await refresh();
    setBusy(false);
  };

  if (!status) return null;

  return (
    <>
      {notice && (
        <div
          className={`fixed top-4 left-1/2 z-50 -translate-x-1/2 rounded-2xl px-4 py-2.5 text-sm shadow-soft ${
            notice.ok ? "bg-emerald-500 text-white" : "bg-red-500 text-white"
          }`}
        >
          {notice.text}
        </div>
      )}
      {status.connected ? (
        <div className="mt-2 flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-xs">
          <CheckCircle2 size={15} className="shrink-0 text-emerald-500" />
          <div className="min-w-0 flex-1">
            <div className="font-medium">Gmail & Agenda</div>
            <div className="truncate text-muted">{status.email}</div>
          </div>
          <button
            onClick={disconnect}
            disabled={busy}
            title="Déconnecter Google"
            aria-label="Déconnecter Google"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-muted hover:bg-hover hover:text-ink"
          >
            <Unplug size={15} />
          </button>
        </div>
      ) : (
        <button
          onClick={connect}
          disabled={busy || !status.configured}
          title={status.configured ? "Autoriser Jarvis à lire vos mails et votre agenda" : "Google n'est pas encore configuré sur le serveur"}
          className="mt-2 flex w-full items-center gap-2 rounded-xl border border-dashed border-line px-3 py-2.5 text-left text-xs font-medium text-muted transition hover:border-accent hover:text-accent-text disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? <LoaderCircle size={15} className="animate-spin" /> : <Mail size={15} />}
          {status.configured ? "Connecter Google (Gmail + Agenda)" : "Google : configuration requise"}
        </button>
      )}
    </>
  );
}
