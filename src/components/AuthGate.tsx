"use client";

import type { Session } from "@supabase/supabase-js";
import { LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { cloudEnabled, supabase } from "@/lib/cloud/supabase";
import { CloudSync, type SyncStatus } from "@/lib/cloud/sync";
import { localPersistence } from "@/lib/gtd/store";
import NotebookApp from "./NotebookApp";

// Point d'entrée : en mode cloud, demande la connexion puis synchronise le carnet.
// Sans configuration Supabase, l'appli fonctionne en local comme avant.

export default function AuthGate() {
  if (!cloudEnabled) return <NotebookApp />;
  return <CloudApp />;
}

function CloudApp() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [status, setStatus] = useState<SyncStatus>("loading");
  const [syncError, setSyncError] = useState<string>();

  useEffect(() => {
    const sb = supabase();
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    const sync = new CloudSync(supabase(), userId, (s, detail) => {
      setStatus(s);
      setSyncError(s === "error" ? detail : undefined);
    });
    sync.start().catch((e: Error) => {
      setStatus("error");
      setSyncError(e.message);
    });
    return () => sync.stop();
  }, [userId]);

  if (session === undefined) return <Splash text="Chargement…" />;
  if (!session) return <LoginScreen />;
  if (status === "loading") return <Splash text="Synchronisation de votre carnet…" />;

  return (
    <NotebookApp
      account={{
        email: session.user.email ?? "",
        status,
        error: syncError,
        onSignOut: async () => {
          await supabase().auth.signOut();
          localPersistence.clear(); // ne laisse pas le carnet sur un appareil déconnecté
          location.reload();
        },
      }}
    />
  );
}

function Splash({ text }: { text: string }) {
  return (
    <div className="flex h-dvh flex-col items-center justify-center gap-4 bg-bg text-muted">
      <div className="bg-brand flex h-14 w-14 items-center justify-center rounded-3xl text-2xl font-bold text-white shadow-soft">
        J
      </div>
      <div className="flex items-center gap-2 text-sm">
        <LoaderCircle size={16} className="animate-spin" /> {text}
      </div>
    </div>
  );
}

const ERRORS: [RegExp, string][] = [
  [/invalid login credentials/i, "Email ou mot de passe incorrect."],
  [/email not confirmed/i, "Confirmez d'abord votre adresse avec le lien reçu par mail."],
  [/user already registered/i, "Un compte existe déjà avec cet email : connectez-vous."],
  [/password should be at least/i, "Le mot de passe doit contenir au moins 6 caractères."],
  [/signups not allowed/i, "Les inscriptions sont fermées sur cette appli."],
  [/rate limit/i, "Trop de tentatives, réessayez dans quelques minutes."],
];
const frError = (m: string) => ERRORS.find(([re]) => re.test(m))?.[1] ?? m;

function LoginScreen() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "info"; text: string }>();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(undefined);
    const auth = supabase().auth;
    if (mode === "login") {
      const { error } = await auth.signInWithPassword({ email, password });
      if (error) setMsg({ kind: "error", text: frError(error.message) });
    } else {
      const { data, error } = await auth.signUp({
        email,
        password,
        options: { emailRedirectTo: location.origin },
      });
      if (error) setMsg({ kind: "error", text: frError(error.message) });
      else if (!data.session) {
        setMsg({ kind: "info", text: "Compte créé ! Cliquez sur le lien reçu par mail, puis connectez-vous ici." });
        setMode("login");
      }
    }
    setBusy(false);
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-bg px-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-3xl border border-line bg-surface p-7 shadow-soft">
        <div className="bg-brand mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-3xl text-2xl font-bold text-white">
          J
        </div>
        <h1 className="text-center text-2xl font-bold tracking-tight">
          {mode === "login" ? "Bon retour !" : "Créer mon compte"}
        </h1>
        <p className="mt-1 mb-6 text-center text-sm text-muted">Votre carnet GTD, synchronisé partout.</p>

        <label className="mb-1 block text-sm font-medium">Email</label>
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mb-4 w-full rounded-xl border border-line bg-surface-2 px-3 py-2.5 outline-none focus:border-accent"
        />
        <label className="mb-1 block text-sm font-medium">Mot de passe</label>
        <input
          type="password"
          required
          minLength={6}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mb-5 w-full rounded-xl border border-line bg-surface-2 px-3 py-2.5 outline-none focus:border-accent"
        />

        {msg && (
          <div
            className={`mb-4 rounded-xl px-3 py-2 text-sm ${
              msg.kind === "error" ? "bg-red-500/10 text-red-500" : "bg-accent-soft text-accent-text"
            }`}
          >
            {msg.text}
          </div>
        )}

        <button
          disabled={busy}
          className="bg-brand flex w-full items-center justify-center gap-2 rounded-xl py-2.5 font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
        >
          {busy && <LoaderCircle size={16} className="animate-spin" />}
          {mode === "login" ? "Se connecter" : "Créer le compte"}
        </button>
        <button
          type="button"
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            setMsg(undefined);
          }}
          className="mt-4 w-full text-center text-sm text-muted hover:text-ink"
        >
          {mode === "login" ? "Première fois ? Créer mon compte" : "J'ai déjà un compte"}
        </button>
      </form>
    </div>
  );
}
