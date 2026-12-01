"use client";

import { ChevronLeft, Cloud, CloudAlert, Ellipsis, FileText, LoaderCircle, LogOut, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import type { SyncStatus } from "@/lib/cloud/sync";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { notebookStore, pagesOf, sortedSections, useNotebook } from "@/lib/gtd/store";
import { htmlToText } from "@/lib/gtd/text";
import type { Section } from "@/lib/gtd/types";
import { runTool } from "@/lib/voice/executor";
import {
  createVoiceProvider,
  DEFAULT_PROVIDER,
  type TranscriptEntry,
  type VoiceProvider,
  type VoiceProviderId,
  type VoiceStatus,
} from "@/lib/voice";
import GoogleConnect from "./GoogleConnect";
import { SECTION_ICONS } from "./icons";
import PageEditor from "./PageEditor";
import VoicePanel, { VoiceOrb } from "./VoicePanel";

type MobileView = "sections" | "pages" | "page";
const PROVIDER_KEY = "gtd-vocal:provider";

const PALETTE = ["#ef4444", "#f97316", "#d97706", "#22c55e", "#10b981", "#06b6d4", "#3b82f6", "#6366f1", "#8b5cf6", "#ec4899", "#64748b"];

/** Fond teinté à partir de la couleur de la section. */
const tint = (color: string, pct = 14) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;

function relativeDate(iso: string) {
  const d = new Date(iso);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "à l'instant";
  if (diff < 3600) return `il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `il y a ${Math.floor(diff / 3600)} h`;
  if (diff < 7 * 86400) return d.toLocaleDateString("fr-FR", { weekday: "long" });
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

function SectionIcon({ section, size = 16 }: { section: Section; size?: number }) {
  const Icon = SECTION_ICONS[section.kind] ?? SECTION_ICONS.custom;
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-lg"
      style={{ background: tint(section.color), color: section.color, width: size + 14, height: size + 14 }}
    >
      <Icon size={size} strokeWidth={2.2} />
    </span>
  );
}

type Account = { email: string; status: SyncStatus; error?: string; onSignOut: () => void };

export default function NotebookApp({ account }: { account?: Account }) {
  const nb = useNotebook();
  const sections = useMemo(() => sortedSections(nb), [nb]);

  const [sectionId, setSectionId] = useState<string | null>(null);
  const [pageId, setPageId] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<MobileView>("sections");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<string | null>(null);

  // Sélection initiale : première section, première page.
  useEffect(() => {
    if ((!sectionId || !sections.some((s) => s.id === sectionId)) && sections.length) setSectionId(sections[0].id);
  }, [sections, sectionId]);
  const pages = useMemo(() => (sectionId ? pagesOf(nb, sectionId) : []), [nb, sectionId]);
  useEffect(() => {
    if (sectionId && (!pageId || !nb.pages.some((p) => p.id === pageId && p.sectionId === sectionId))) {
      setPageId(pages[0]?.id ?? null);
    }
  }, [sectionId, pages, pageId, nb.pages]);

  const page = nb.pages.find((p) => p.id === pageId) ?? null;
  const section = sections.find((s) => s.id === sectionId);

  const openPage = useCallback((id: string) => {
    const p = notebookStore.get().pages.find((x) => x.id === id);
    if (!p) return;
    setSectionId(p.sectionId);
    setPageId(p.id);
    setMobileView("page");
    setQuery("");
  }, []);

  // ---------- Conversation vocale ----------
  const [provider, setProvider] = useState<VoiceProviderId>(DEFAULT_PROVIDER);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [voiceError, setVoiceError] = useState<string>();
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const engine = useRef<VoiceProvider | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(PROVIDER_KEY);
      if (saved === "openai" || saved === "claude") setProvider(saved);
    } catch {
      /* ignore */
    }
  }, []);

  const changeProvider = (id: VoiceProviderId) => {
    setProvider(id);
    try {
      localStorage.setItem(PROVIDER_KEY, id);
    } catch {
      /* ignore */
    }
  };

  const voiceActive = status !== "idle" && status !== "error";

  const stopVoice = () => {
    engine.current?.stop();
    engine.current = null;
  };

  const toggleVoice = async () => {
    if (engine.current) return stopVoice();
    setVoiceOpen(true);
    setVoiceError(undefined);
    const e = createVoiceProvider(provider);
    engine.current = e;
    await e.start({
      onStatus: (s, detail) => {
        setStatus(s);
        if (s === "error") {
          setVoiceError(detail);
          engine.current = null;
        }
      },
      onTranscript: (t) => setTranscript((prev) => [...prev, t]),
      runTool: (name, args) => runTool(name, args, { openPage }),
    });
  };

  useEffect(() => () => engine.current?.stop(), []);

  // ---------- Recherche ----------
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return nb.pages
      .map((p) => {
        const text = htmlToText(p.content);
        const line = text.split("\n").find((l) => l.toLowerCase().includes(q));
        return p.title.toLowerCase().includes(q) || line ? { page: p, line } : null;
      })
      .filter((x): x is NonNullable<typeof x> => !!x);
  }, [query, nb.pages]);

  // ---------- Actions ----------
  const addSection = () => {
    const s = notebookStore.addSection("Nouvelle section", PALETTE[nb.sections.length % PALETTE.length]);
    setSectionId(s.id);
    setEditing(s.id);
  };
  const addPage = () => {
    if (!sectionId) return;
    const p = notebookStore.addPage(sectionId, "");
    openPage(p.id);
  };
  const deleteSection = (id: string, name: string) => {
    if (confirm(`Supprimer la section « ${name} » et toutes ses pages ?`)) {
      notebookStore.deleteSection(id);
      setSectionId(null);
    }
  };
  const deletePage = (id: string, title: string) => {
    if (confirm(`Supprimer la page « ${title || "Sans titre"} » ?`)) notebookStore.deletePage(id);
  };

  const countOf = (id: string) => nb.pages.filter((p) => p.sectionId === id).length;

  return (
    <div className="flex h-dvh bg-bg text-ink">
      {/* ---------- Barre latérale : sections ---------- */}
      <aside className={`${mobileView === "sections" ? "flex" : "hidden"} w-full flex-col md:flex md:w-72 md:shrink-0`}>
        <div className="flex items-center gap-3 px-5 pt-5 pb-4">
          <div className="bg-brand flex h-10 w-10 items-center justify-center rounded-2xl text-lg font-bold text-white shadow-soft">
            J
          </div>
          <div>
            <div className="text-lg leading-tight font-bold tracking-tight">Jarvis</div>
            <div className="text-xs text-muted">Getting Things Done</div>
          </div>
        </div>

        <div className="px-4 pb-3">
          <label className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-sm focus-within:border-accent">
            <Search size={16} className="shrink-0 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher…"
              className="flex-1 bg-transparent outline-none placeholder:text-muted"
            />
            {query && (
              <button onClick={() => setQuery("")} className="text-muted hover:text-ink" aria-label="Effacer">
                <X size={14} />
              </button>
            )}
          </label>
        </div>

        <div className="scroll-thin flex-1 overflow-y-auto px-3 pb-3">
          {query ? (
            <>
              <div className="px-2 pt-1 pb-2 text-xs font-semibold tracking-wider text-muted uppercase">
                {results.length} résultat{results.length > 1 ? "s" : ""}
              </div>
              {results.map(({ page: p, line }) => (
                <button key={p.id} onClick={() => openPage(p.id)} className="mb-1 block w-full rounded-xl px-3 py-2 text-left hover:bg-hover">
                  <div className="truncate text-sm font-medium">{p.title || "Sans titre"}</div>
                  {line && <div className="truncate text-xs text-muted">{line}</div>}
                </button>
              ))}
            </>
          ) : (
            <>
              <div className="px-2 pt-1 pb-2 text-xs font-semibold tracking-wider text-muted uppercase">Sections</div>
              {sections.map((s) => (
                <ItemRow
                  key={s.id}
                  active={s.id === sectionId}
                  editing={editing === s.id}
                  label={s.name}
                  leading={<SectionIcon section={s} />}
                  trailing={<span className="text-xs text-muted tabular-nums">{countOf(s.id) || ""}</span>}
                  onSelect={() => {
                    setSectionId(s.id);
                    setPageId(null);
                    setMobileView("pages");
                  }}
                  onRename={(name) => {
                    notebookStore.updateSection(s.id, { name });
                    setEditing(null);
                  }}
                  onStartEdit={() => setEditing(s.id)}
                  onDelete={() => deleteSection(s.id, s.name)}
                  onColor={(color) => notebookStore.updateSection(s.id, { color })}
                />
              ))}
            </>
          )}
        </div>

        <div className="px-3 pb-4">
          <button
            onClick={addSection}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-muted transition hover:bg-hover hover:text-ink"
          >
            <Plus size={18} /> Nouvelle section
          </button>
          {account && <GoogleConnect />}
          {account && <AccountBar account={account} />}
        </div>
      </aside>

      {/* ---------- Liste des pages ---------- */}
      <section
        className={`${mobileView === "pages" ? "flex" : "hidden"} w-full flex-col border-line bg-surface md:my-3 md:flex md:w-80 md:shrink-0 md:rounded-l-3xl md:border md:border-r-0`}
      >
        <div className="flex items-center gap-3 px-5 pt-5 pb-3">
          <button
            onClick={() => setMobileView("sections")}
            className="-ml-2 flex h-8 w-8 items-center justify-center rounded-full hover:bg-hover md:hidden"
            aria-label="Retour"
          >
            <ChevronLeft size={20} />
          </button>
          {section && <SectionIcon section={section} size={18} />}
          <div className="min-w-0 flex-1">
            <div className="truncate text-lg leading-tight font-bold tracking-tight">{section?.name}</div>
            <div className="text-xs text-muted">
              {pages.length} page{pages.length > 1 ? "s" : ""}
            </div>
          </div>
          <button
            onClick={addPage}
            title="Nouvelle page"
            aria-label="Nouvelle page"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-accent-soft text-accent-text transition hover:scale-105"
          >
            <Plus size={18} />
          </button>
        </div>

        <div className="scroll-thin flex-1 space-y-1.5 overflow-y-auto px-3 pb-24 md:pb-4">
          {pages.map((p) => {
            const preview = htmlToText(p.content)
              .split("\n")
              .map((l) => l.replace(/^- (\[[ x]\] )?/, ""))
              .filter(Boolean)
              .slice(0, 2)
              .join(" · ");
            const active = p.id === pageId;
            return (
              <ItemRow
                key={p.id}
                card
                active={active}
                editing={editing === p.id}
                label={p.title || "Sans titre"}
                sub={
                  <>
                    <span className="line-clamp-2 text-xs text-muted">{preview || "Page vide"}</span>
                    <span className="mt-1 block text-[11px] text-muted/80">{relativeDate(p.updatedAt)}</span>
                  </>
                }
                onSelect={() => openPage(p.id)}
                onRename={(title) => {
                  notebookStore.updatePage(p.id, { title });
                  setEditing(null);
                }}
                onStartEdit={() => setEditing(p.id)}
                onDelete={() => deletePage(p.id, p.title)}
              />
            );
          })}
          {!pages.length && (
            <div className="flex flex-col items-center px-6 py-12 text-center text-sm text-muted">
              <FileText size={32} className="mb-3 opacity-40" />
              Aucune page ici pour l&apos;instant.
              <button onClick={addPage} className="mt-3 font-medium text-accent-text hover:underline">
                Créer une page
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ---------- Page ---------- */}
      <main
        className={`${mobileView === "page" ? "block" : "hidden"} scroll-thin min-w-0 flex-1 overflow-y-auto bg-bg md:my-3 md:mr-3 md:block md:rounded-r-3xl md:border md:border-line`}
      >
        <div className="px-3 pt-3 md:hidden">
          <button
            onClick={() => setMobileView("pages")}
            className="flex items-center gap-1 rounded-full px-2 py-1 text-sm font-medium text-muted hover:bg-hover"
          >
            <ChevronLeft size={18} /> {section?.name}
          </button>
        </div>
        {page ? (
          <PageEditor key={page.id} page={page} sectionName={section?.name} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center p-10 text-center text-muted">
            <div className="bg-brand mb-4 flex h-14 w-14 items-center justify-center rounded-3xl text-white opacity-80">
              <FileText size={26} />
            </div>
            <p className="font-medium text-ink">Aucune page sélectionnée</p>
            <p className="mt-1 text-sm">Choisissez une page, ou demandez à Jarvis d&apos;en créer une.</p>
          </div>
        )}
      </main>

      {voiceOpen ? (
        <VoicePanel
          status={status}
          error={voiceError}
          transcript={transcript}
          provider={provider}
          onProviderChange={changeProvider}
          onToggle={toggleVoice}
          active={voiceActive}
          onClose={() => {
            stopVoice();
            setVoiceOpen(false);
          }}
        />
      ) : (
        <div className="fixed right-5 bottom-5 z-30 md:right-8 md:bottom-8">
          <VoiceOrb status={status} active={voiceActive} onClick={toggleVoice} size={60} />
        </div>
      )}
    </div>
  );
}

/** Compte connecté + état de la synchronisation. */
function AccountBar({ account }: { account: Account }) {
  const s = account.status;
  const label = s === "saving" ? "Enregistrement…" : s === "error" ? "Hors ligne, nouvel essai…" : "Synchronisé";
  return (
    <div className="mt-2 flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-xs">
      <span className={s === "error" ? "text-amber-500" : "text-accent-text"} title={account.error}>
        {s === "saving" ? (
          <LoaderCircle size={15} className="animate-spin" />
        ) : s === "error" ? (
          <CloudAlert size={15} />
        ) : (
          <Cloud size={15} />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{account.email}</div>
        <div className="text-muted">{label}</div>
      </div>
      <button
        onClick={account.onSignOut}
        title="Se déconnecter"
        aria-label="Se déconnecter"
        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted hover:bg-hover hover:text-ink"
      >
        <LogOut size={15} />
      </button>
    </div>
  );
}

/** Ligne de liste (section ou page) avec renommage, menu, couleur. */
function ItemRow(p: {
  active: boolean;
  label: string;
  editing: boolean;
  card?: boolean;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  sub?: React.ReactNode;
  onSelect: () => void;
  onRename: (v: string) => void;
  onStartEdit: () => void;
  onDelete: () => void;
  onColor?: (c: string) => void;
}) {
  const [menu, setMenu] = useState(false);
  const base = p.card
    ? `rounded-2xl border px-3 py-2.5 ${p.active ? "border-accent/40 bg-accent-soft" : "border-transparent hover:bg-hover"}`
    : `rounded-xl px-2 py-1.5 ${p.active ? "bg-surface shadow-soft" : "hover:bg-hover"}`;
  return (
    <div className={`group relative mb-0.5 flex items-center gap-2.5 transition ${base}`}>
      {p.leading}
      {p.editing ? (
        <input
          autoFocus
          defaultValue={p.label}
          onBlur={(e) => p.onRename(e.target.value.trim() || p.label)}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            if (e.key === "Escape") p.onRename(p.label);
          }}
          className="min-w-0 flex-1 rounded-lg border border-accent bg-surface px-2 py-1 text-sm outline-none"
        />
      ) : (
        <button onClick={p.onSelect} onDoubleClick={p.onStartEdit} className="min-w-0 flex-1 text-left">
          <span className={`block truncate text-sm ${p.active ? "font-semibold" : "font-medium"}`}>{p.label}</span>
          {p.sub}
        </button>
      )}
      {!menu && p.trailing && <span className="group-hover:hidden">{p.trailing}</span>}
      <button
        onClick={() => setMenu((v) => !v)}
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink ${
          menu ? "" : "md:hidden md:group-hover:flex"
        }`}
        title="Options"
        aria-label="Options"
      >
        <Ellipsis size={16} />
      </button>
      {menu && (
        <div
          className="absolute top-full right-1 z-20 mt-1 w-52 rounded-2xl border border-line bg-surface p-1.5 text-sm shadow-soft"
          onMouseLeave={() => setMenu(false)}
        >
          <button
            className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left hover:bg-hover"
            onClick={() => {
              setMenu(false);
              p.onStartEdit();
            }}
          >
            <Pencil size={15} /> Renommer
          </button>
          {p.onColor && (
            <div className="grid grid-cols-6 gap-1.5 px-2.5 py-2">
              {PALETTE.map((c) => (
                <button
                  key={c}
                  className="h-5 w-5 rounded-full ring-offset-2 ring-offset-surface transition hover:scale-110 hover:ring-2"
                  style={{ background: c, ["--tw-ring-color" as string]: c }}
                  onClick={() => {
                    p.onColor!(c);
                    setMenu(false);
                  }}
                  title="Couleur"
                  aria-label="Couleur"
                />
              ))}
            </div>
          )}
          <button
            className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-red-500 hover:bg-red-500/10"
            onClick={() => {
              setMenu(false);
              p.onDelete();
            }}
          >
            <Trash2 size={15} /> Supprimer
          </button>
        </div>
      )}
    </div>
  );
}
