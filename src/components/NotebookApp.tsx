"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { notebookStore, pagesOf, sortedSections, useNotebook } from "@/lib/gtd/store";
import { htmlToText } from "@/lib/gtd/text";
import { executeTool } from "@/lib/voice/executor";
import {
  createVoiceProvider,
  DEFAULT_PROVIDER,
  type TranscriptEntry,
  type VoiceProvider,
  type VoiceProviderId,
  type VoiceStatus,
} from "@/lib/voice";
import PageEditor from "./PageEditor";
import Ribbon, { MicIcon } from "./Ribbon";
import VoicePanel from "./VoicePanel";

type MobileView = "sections" | "pages" | "page";
const PROVIDER_KEY = "gtd-vocal:provider";

export default function NotebookApp() {
  const nb = useNotebook();
  const sections = useMemo(() => sortedSections(nb), [nb]);

  const [sectionId, setSectionId] = useState<string | null>(null);
  const [pageId, setPageId] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<MobileView>("sections");
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<{ kind: "section" | "page"; id: string } | null>(null);

  // Sélection initiale : première section, première page.
  useEffect(() => {
    if (!sectionId && sections.length) setSectionId(sections[0].id);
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
    setSearching(false);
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
      runTool: (name, args) => executeTool(name, args, { openPage }),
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
    const s = notebookStore.addSection("Nouvelle section");
    setSectionId(s.id);
    setEditing({ kind: "section", id: s.id });
  };
  const addPage = () => {
    if (!sectionId) return;
    const p = notebookStore.addPage(sectionId, "Sans titre");
    openPage(p.id);
  };
  const deleteSection = (id: string, name: string) => {
    if (confirm(`Supprimer la section « ${name} » et toutes ses pages ?`)) {
      notebookStore.deleteSection(id);
      setSectionId(null);
    }
  };
  const deletePage = (id: string, title: string) => {
    if (confirm(`Supprimer la page « ${title} » ?`)) notebookStore.deletePage(id);
  };

  return (
    <div className="flex h-dvh flex-col bg-white text-neutral-900">
      <Ribbon voiceActive={voiceActive} onToggleVoice={toggleVoice} />

      <div className="flex min-h-0 flex-1">
        {/* Rail d'icônes */}
        <nav className="hidden w-14 flex-col items-center gap-4 border-r border-neutral-200 bg-neutral-50 py-4 md:flex">
          <RailButton title="Carnet" active={!searching} onClick={() => setSearching(false)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M4 3h3v18H4zM9 3h3v18H9zm5.2.6 2.9-.8 4.7 17.4-2.9.8z" /></svg>
          </RailButton>
          <RailButton title="Rechercher" active={searching} onClick={() => setSearching((v) => !v)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
          </RailButton>
        </nav>

        {/* Colonne sections */}
        <aside
          className={`${mobileView === "sections" ? "flex" : "hidden"} w-full flex-col border-r border-neutral-200 md:flex md:w-64`}
        >
          <div className="flex items-center gap-2 px-4 py-3 text-sm font-semibold">
            <span className="inline-block h-4 w-3 rounded-sm bg-[#1c5aa6]" /> JK
            <button className="ml-auto md:hidden" onClick={() => setSearching((v) => !v)} title="Rechercher">🔍</button>
          </div>
          {searching ? (
            <div className="flex min-h-0 flex-1 flex-col px-3">
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher dans le carnet…"
                className="mb-2 rounded border border-neutral-300 px-2 py-1.5 text-sm outline-none focus:border-[var(--accent)]"
              />
              <div className="flex-1 overflow-y-auto">
                {results.map(({ page: p, line }) => (
                  <button key={p.id} onClick={() => openPage(p.id)} className="block w-full rounded px-2 py-2 text-left hover:bg-neutral-100">
                    <div className="text-sm font-medium">{p.title}</div>
                    {line && <div className="truncate text-xs text-neutral-500">{line}</div>}
                  </button>
                ))}
                {query && !results.length && <p className="px-2 text-sm text-neutral-400">Aucun résultat</p>}
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto pb-2">
              {sections.map((s) => (
                <Row
                  key={s.id}
                  active={s.id === sectionId}
                  color={s.color}
                  label={s.name}
                  editing={editing?.kind === "section" && editing.id === s.id}
                  onSelect={() => {
                    setSectionId(s.id);
                    setPageId(null);
                    setMobileView("pages");
                  }}
                  onRename={(name) => {
                    notebookStore.updateSection(s.id, { name });
                    setEditing(null);
                  }}
                  onStartEdit={() => setEditing({ kind: "section", id: s.id })}
                  onDelete={() => deleteSection(s.id, s.name)}
                  onColor={(color) => notebookStore.updateSection(s.id, { color })}
                />
              ))}
            </div>
          )}
          <button onClick={addSection} className="border-t border-neutral-200 px-4 py-3 text-left text-sm font-semibold text-[var(--accent)] hover:bg-neutral-50">
            + Ajouter une section
          </button>
        </aside>

        {/* Colonne pages */}
        <aside
          className={`${mobileView === "pages" ? "flex" : "hidden"} w-full flex-col border-r border-neutral-200 bg-neutral-50/60 md:flex md:w-64`}
        >
          <div className="flex items-center gap-2 px-4 py-3 text-sm font-semibold md:hidden">
            <button onClick={() => setMobileView("sections")}>‹ Sections</button>
            <span className="ml-2 truncate">{section?.name}</span>
          </div>
          <div className="flex-1 overflow-y-auto py-1">
            {pages.map((p) => (
              <Row
                key={p.id}
                active={p.id === pageId}
                label={p.title || "Sans titre"}
                editing={editing?.kind === "page" && editing.id === p.id}
                onSelect={() => openPage(p.id)}
                onRename={(title) => {
                  notebookStore.updatePage(p.id, { title });
                  setEditing(null);
                }}
                onStartEdit={() => setEditing({ kind: "page", id: p.id })}
                onDelete={() => deletePage(p.id, p.title)}
              />
            ))}
            {!pages.length && <p className="px-4 py-2 text-sm text-neutral-400">Aucune page</p>}
          </div>
          <button onClick={addPage} className="border-t border-neutral-200 px-4 py-3 text-left text-sm font-semibold text-[var(--accent)] hover:bg-neutral-100">
            + Ajouter une page
          </button>
        </aside>

        {/* Page */}
        <main className={`${mobileView === "page" ? "block" : "hidden"} min-w-0 flex-1 overflow-y-auto md:block`}>
          <div className="px-4 pt-3 text-sm font-semibold md:hidden">
            <button onClick={() => setMobileView("pages")}>‹ {section?.name}</button>
          </div>
          {page ? <PageEditor key={page.id} page={page} /> : (
            <div className="p-10 text-neutral-400">Sélectionnez ou créez une page.</div>
          )}
        </main>
      </div>

      {voiceOpen ? (
        <VoicePanel
          status={status}
          error={voiceError}
          transcript={transcript}
          provider={provider}
          onProviderChange={changeProvider}
          active={voiceActive}
          onClose={() => {
            stopVoice();
            setVoiceOpen(false);
          }}
        />
      ) : (
        <button
          onClick={toggleVoice}
          title="Démarrer la conversation"
          className="fixed right-5 bottom-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent)] text-white shadow-xl md:hidden"
        >
          <MicIcon />
        </button>
      )}
    </div>
  );
}

function RailButton(p: { title: string; active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      title={p.title}
      onClick={p.onClick}
      className={`flex h-10 w-10 items-center justify-center rounded ${p.active ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "text-neutral-600 hover:bg-neutral-200"}`}
    >
      {p.children}
    </button>
  );
}

const PALETTE = ["#e03131", "#82c91e", "#ae3ec9", "#15aabf", "#fd7e14", "#e64980", "#1c7ed6", "#6741d9", "#2b8a3e", "#c9a27a", "#868e96"];

function Row(p: {
  active: boolean;
  label: string;
  color?: string;
  editing: boolean;
  onSelect: () => void;
  onRename: (v: string) => void;
  onStartEdit: () => void;
  onDelete: () => void;
  onColor?: (c: string) => void;
}) {
  const [menu, setMenu] = useState(false);
  return (
    <div
      className={`group relative mx-1 flex items-center rounded-sm border ${
        p.active ? "border-[var(--accent)] bg-neutral-200/70" : "border-transparent hover:bg-neutral-100"
      }`}
    >
      {p.color && <span className="ml-3 h-6 w-1.5 shrink-0 rounded-sm" style={{ background: p.color }} />}
      {p.editing ? (
        <input
          autoFocus
          defaultValue={p.label}
          onBlur={(e) => p.onRename(e.target.value.trim() || p.label)}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            if (e.key === "Escape") p.onRename(p.label);
          }}
          className="m-1 flex-1 rounded border border-[var(--accent)] px-2 py-1.5 text-[15px] outline-none"
        />
      ) : (
        <button onClick={p.onSelect} onDoubleClick={p.onStartEdit} className="flex-1 truncate px-3 py-2.5 text-left text-[15px]">
          {p.label}
        </button>
      )}
      <button
        onClick={() => setMenu((v) => !v)}
        className="mr-1 px-1.5 text-neutral-400 opacity-100 hover:text-neutral-800 md:opacity-0 md:group-hover:opacity-100"
        title="Options"
      >
        ⋯
      </button>
      {menu && (
        <div className="absolute top-full right-1 z-20 w-48 rounded-md border border-neutral-200 bg-white p-1 text-sm shadow-lg" onMouseLeave={() => setMenu(false)}>
          <button className="block w-full rounded px-2 py-1.5 text-left hover:bg-neutral-100" onClick={() => { setMenu(false); p.onStartEdit(); }}>
            Renommer
          </button>
          {p.onColor && (
            <div className="flex flex-wrap gap-1 px-2 py-1.5">
              {PALETTE.map((c) => (
                <button key={c} className="h-5 w-5 rounded-sm" style={{ background: c }} onClick={() => { p.onColor!(c); setMenu(false); }} title="Couleur" />
              ))}
            </div>
          )}
          <button className="block w-full rounded px-2 py-1.5 text-left text-red-600 hover:bg-red-50" onClick={() => { setMenu(false); p.onDelete(); }}>
            Supprimer
          </button>
        </div>
      )}
    </div>
  );
}
