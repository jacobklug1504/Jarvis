"use client";

import { useSyncExternalStore } from "react";
import { createDefaultNotebook, DEFAULT_SECTIONS } from "./defaults";
import type { Notebook, Page, Section } from "./types";

// Magasin unique du carnet. Toutes les modifications (clavier ou voix) passent ici.
// Persistance actuelle : localStorage. L'interface `Persistence` permet de brancher
// la synchronisation cloud (Supabase) sans toucher au reste de l'application.

export interface Persistence {
  load(): Notebook | null;
  save(nb: Notebook): void;
  clear(): void;
}

const STORAGE_KEY = "gtd-vocal:notebook";

export const localPersistence: Persistence = {
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Notebook) : null;
    } catch {
      return null;
    }
  },
  save(nb) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nb));
    } catch {
      /* stockage indisponible : on garde l'état en mémoire */
    }
  },
  clear() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  },
};

// Identifiant unique au format UUID (exigé par la base de données).
export const newId = (): string => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (Number(c) ^ (Math.random() * 16) >> (Number(c) / 4)).toString(16),
  );
};

// Anciens noms/couleurs (version « OneNote ») -> nouveau style. Le contenu n'est pas touché.
const LEGACY: Record<string, string> = {
  INBOX: "Inbox", "NEXT ACTIONS": "Next Actions", PROJECTS: "Projects", "WAITING FOR": "Waiting For",
  CALENDAR: "Calendar", SOMEDAY: "Someday", "AREA OF FOCUS": "Areas of Focus",
  "GOAL AND OBJECTIVES": "Goals & Objectives", VISION: "Vision",
  "PURPOSE AND PRINCIPLES": "Purpose & Principles", METHOD: "Method",
  PHONE: "Phone", COMPUTER: "Computer", "IN PERSON": "In person",
};

function migrate(nb: Notebook): Notebook {
  const colors = new Map(DEFAULT_SECTIONS.map((s) => [s.kind, s.color]));
  return {
    ...nb,
    sections: nb.sections.map((s) =>
      LEGACY[s.name] ? { ...s, name: LEGACY[s.name], color: colors.get(s.kind) ?? s.color } : s,
    ),
    pages: nb.pages.map((p) => (LEGACY[p.title] ? { ...p, title: LEGACY[p.title] } : p)),
  };
}

type Listener = () => void;
/** Appelé à chaque modification locale (pour l'envoyer au cloud). */
export type SyncHook = (prev: Notebook, next: Notebook) => void;

class NotebookStore {
  private state: Notebook | null = null;
  private listeners = new Set<Listener>();
  private syncHook: SyncHook | null = null;
  constructor(private persistence: Persistence) {}

  setSyncHook(hook: SyncHook | null) {
    this.syncHook = hook;
  }

  /** Applique un état venu du cloud, sans le renvoyer au cloud. */
  applyRemote(next: Notebook) {
    this.state = next;
    this.persistence.save(next);
    this.listeners.forEach((l) => l());
  }

  get(): Notebook {
    if (!this.state) {
      const saved = typeof window !== "undefined" ? this.persistence.load() : null;
      this.state = saved ? migrate(saved) : createDefaultNotebook(newId);
    }
    return this.state;
  }

  subscribe = (l: Listener) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };

  private commit(next: Notebook) {
    const prev = this.get();
    this.syncHook?.(prev, next);
    this.state = next;
    this.persistence.save(next);
    this.listeners.forEach((l) => l());
  }

  // ---------- Sections ----------
  addSection(name: string, color = "#868e96"): Section {
    const nb = this.get();
    const section: Section = {
      id: newId(),
      name,
      kind: "custom",
      color,
      order: Math.max(-1, ...nb.sections.map((s) => s.order)) + 1,
    };
    this.commit({ ...nb, sections: [...nb.sections, section] });
    return section;
  }

  updateSection(id: string, patch: Partial<Omit<Section, "id">>) {
    const nb = this.get();
    this.commit({
      ...nb,
      sections: nb.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  }

  deleteSection(id: string) {
    const nb = this.get();
    this.commit({
      ...nb,
      sections: nb.sections.filter((s) => s.id !== id),
      pages: nb.pages.filter((p) => p.sectionId !== id),
    });
  }

  // ---------- Pages ----------
  addPage(sectionId: string, title: string, content = ""): Page {
    const nb = this.get();
    const now = new Date().toISOString();
    const siblings = nb.pages.filter((p) => p.sectionId === sectionId);
    const page: Page = {
      id: newId(),
      sectionId,
      title,
      content,
      order: Math.max(-1, ...siblings.map((p) => p.order)) + 1,
      createdAt: now,
      updatedAt: now,
    };
    this.commit({ ...nb, pages: [...nb.pages, page] });
    return page;
  }

  updatePage(id: string, patch: Partial<Pick<Page, "title" | "content" | "sectionId">>) {
    const nb = this.get();
    const now = new Date().toISOString();
    this.commit({
      ...nb,
      pages: nb.pages.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: now } : p)),
    });
  }

  deletePage(id: string) {
    const nb = this.get();
    this.commit({ ...nb, pages: nb.pages.filter((p) => p.id !== id) });
  }

  replaceAll(nb: Notebook) {
    this.commit(nb);
  }
}

export const notebookStore = new NotebookStore(localPersistence);

// Le serveur n'a pas accès au localStorage : il rend un carnet vide, le client hydrate.
const EMPTY: Notebook = { version: 1, sections: [], pages: [] };

export function useNotebook(): Notebook {
  return useSyncExternalStore(
    notebookStore.subscribe,
    () => notebookStore.get(),
    () => EMPTY,
  );
}

export const sortedSections = (nb: Notebook) =>
  [...nb.sections].sort((a, b) => a.order - b.order);

export const pagesOf = (nb: Notebook, sectionId: string) =>
  nb.pages.filter((p) => p.sectionId === sectionId).sort((a, b) => a.order - b.order);
