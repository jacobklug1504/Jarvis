"use client";

import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import { notebookStore } from "@/lib/gtd/store";
import type { Notebook, Page, Section, SectionKind } from "@/lib/gtd/types";

// Synchronisation du carnet avec Supabase :
//  - au démarrage : charge le carnet du cloud (ou y envoie le carnet local la première fois) ;
//  - à chaque modification locale : envoie seulement ce qui a changé (texte : avec un petit délai) ;
//  - en temps réel : reçoit les modifications faites sur les autres appareils.

export type SyncStatus = "loading" | "synced" | "saving" | "error";

type SectionRow = {
  id: string;
  user_id?: string;
  name: string;
  kind: string;
  color: string;
  sort_order: number;
  updated_at?: string;
};
type PageRow = {
  id: string;
  user_id?: string;
  section_id: string;
  title: string;
  content: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

const toSection = (r: SectionRow): Section => ({
  id: r.id,
  name: r.name,
  kind: r.kind as SectionKind,
  color: r.color,
  order: r.sort_order,
});
const toPage = (r: PageRow): Page => ({
  id: r.id,
  sectionId: r.section_id,
  title: r.title,
  content: r.content,
  order: r.sort_order,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const PAGE_DELAY = 800; // ms : regroupe les frappes au clavier
const RETRY_DELAY = 5000;

export class CloudSync {
  private channel: RealtimeChannel | null = null;
  private pendingPages = new Map<string, Page>();
  private pendingSections = new Map<string, Section>();
  private pendingDeletes: { table: "sections" | "pages"; id: string }[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private flushing = false;
  private stopped = false;

  constructor(
    private sb: SupabaseClient,
    private userId: string,
    private onStatus: (s: SyncStatus, detail?: string) => void,
  ) {}

  private sectionRow = (s: Section): SectionRow => ({
    id: s.id,
    user_id: this.userId,
    name: s.name,
    kind: s.kind,
    color: s.color,
    sort_order: s.order,
    updated_at: new Date().toISOString(),
  });
  private pageRow = (p: Page): PageRow => ({
    id: p.id,
    user_id: this.userId,
    section_id: p.sectionId,
    title: p.title,
    content: p.content,
    sort_order: p.order,
    created_at: p.createdAt,
    updated_at: p.updatedAt,
  });

  async start() {
    this.onStatus("loading");
    const [secs, pgs] = await Promise.all([
      this.sb.from("sections").select("*"),
      this.sb.from("pages").select("*"),
    ]);
    if (secs.error) throw secs.error;
    if (pgs.error) throw pgs.error;
    if (this.stopped) return;

    if (!secs.data.length) {
      // Premier lancement : on envoie le carnet de cet appareil dans le cloud.
      const local = notebookStore.get();
      const up1 = await this.sb.from("sections").upsert(local.sections.map(this.sectionRow));
      if (up1.error) throw up1.error;
      if (local.pages.length) {
        const up2 = await this.sb.from("pages").upsert(local.pages.map(this.pageRow));
        if (up2.error) throw up2.error;
      }
    } else {
      notebookStore.applyRemote({
        version: 1,
        sections: (secs.data as SectionRow[]).map(toSection),
        pages: (pgs.data as PageRow[]).map(toPage),
      });
    }

    notebookStore.setSyncHook(this.onLocalChange);
    this.subscribe();
    window.addEventListener("beforeunload", this.flushNow);
    document.addEventListener("visibilitychange", this.onVisibility);
    this.onStatus("synced");
  }

  stop() {
    this.stopped = true;
    void this.flushNow();
    notebookStore.setSyncHook(null);
    if (this.channel) void this.sb.removeChannel(this.channel);
    this.channel = null;
    window.removeEventListener("beforeunload", this.flushNow);
    document.removeEventListener("visibilitychange", this.onVisibility);
  }

  private onVisibility = () => {
    if (document.visibilityState === "hidden") void this.flushNow();
  };

  // ---------- Local -> cloud ----------
  private onLocalChange = (prev: Notebook, next: Notebook) => {
    const prevS = new Map(prev.sections.map((s) => [s.id, s]));
    const nextS = new Map(next.sections.map((s) => [s.id, s]));
    let structural = false;
    for (const s of next.sections) {
      const old = prevS.get(s.id);
      if (!old || JSON.stringify(old) !== JSON.stringify(s)) {
        this.pendingSections.set(s.id, s);
        structural = true;
      }
    }
    for (const s of prev.sections) {
      if (!nextS.has(s.id)) {
        this.pendingSections.delete(s.id);
        this.pendingDeletes.push({ table: "sections", id: s.id });
        structural = true;
      }
    }

    const prevP = new Map(prev.pages.map((p) => [p.id, p]));
    const nextP = new Map(next.pages.map((p) => [p.id, p]));
    for (const p of next.pages) {
      const old = prevP.get(p.id);
      if (!old) structural = true;
      if (!old || old !== p) this.pendingPages.set(p.id, p);
    }
    for (const p of prev.pages) {
      if (!nextP.has(p.id)) {
        this.pendingPages.delete(p.id);
        this.pendingDeletes.push({ table: "pages", id: p.id });
        structural = true;
      }
    }
    this.schedule(structural ? 0 : PAGE_DELAY);
  };

  private schedule(delay: number) {
    this.onStatus("saving");
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flushNow(), delay);
  }

  flushNow = async () => {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (this.flushing) return this.schedule(200);
    const sections = [...this.pendingSections.values()];
    const pages = [...this.pendingPages.values()];
    const deletes = this.pendingDeletes;
    if (!sections.length && !pages.length && !deletes.length) return;
    this.pendingSections.clear();
    this.pendingPages.clear();
    this.pendingDeletes = [];
    this.flushing = true;
    try {
      // Ordre important : sections d'abord (les pages en dépendent), suppressions de pages avant sections.
      if (sections.length) {
        const r = await this.sb.from("sections").upsert(sections.map(this.sectionRow));
        if (r.error) throw r.error;
      }
      if (pages.length) {
        const r = await this.sb.from("pages").upsert(pages.map(this.pageRow));
        if (r.error) throw r.error;
      }
      const delPages = deletes.filter((d) => d.table === "pages").map((d) => d.id);
      const delSections = deletes.filter((d) => d.table === "sections").map((d) => d.id);
      if (delPages.length) {
        const r = await this.sb.from("pages").delete().in("id", delPages);
        if (r.error) throw r.error;
      }
      if (delSections.length) {
        const r = await this.sb.from("sections").delete().in("id", delSections);
        if (r.error) throw r.error;
      }
      const idle = !this.pendingSections.size && !this.pendingPages.size && !this.pendingDeletes.length;
      if (idle) this.onStatus("synced");
    } catch (e) {
      // On remet en file ce qui n'a pas pu partir (sans écraser des changements plus récents) et on réessaie.
      for (const s of sections) if (!this.pendingSections.has(s.id)) this.pendingSections.set(s.id, s);
      for (const p of pages) if (!this.pendingPages.has(p.id)) this.pendingPages.set(p.id, p);
      this.pendingDeletes = [...deletes, ...this.pendingDeletes];
      this.onStatus("error", (e as Error).message);
      if (!this.stopped) {
        if (this.timer) clearTimeout(this.timer);
        this.timer = setTimeout(() => void this.flushNow(), RETRY_DELAY);
      }
    } finally {
      this.flushing = false;
    }
  };

  // ---------- Cloud -> local (temps réel) ----------
  private subscribe() {
    const filter = `user_id=eq.${this.userId}`;
    this.channel = this.sb
      .channel(`notebook-${this.userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "sections", filter }, (payload) =>
        this.onRemoteSection(payload.eventType, payload.new as SectionRow, payload.old as Partial<SectionRow>),
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "pages", filter }, (payload) =>
        this.onRemotePage(payload.eventType, payload.new as PageRow, payload.old as Partial<PageRow>),
      )
      .subscribe();
  }

  onRemoteSection(type: string, row: SectionRow, old: Partial<SectionRow>) {
    const nb = notebookStore.get();
    if (type === "DELETE") {
      if (!old.id || !nb.sections.some((s) => s.id === old.id)) return;
      notebookStore.applyRemote({
        ...nb,
        sections: nb.sections.filter((s) => s.id !== old.id),
        pages: nb.pages.filter((p) => p.sectionId !== old.id),
      });
      return;
    }
    if (this.pendingSections.has(row.id)) return; // une modification locale plus récente arrive
    const incoming = toSection(row);
    const current = nb.sections.find((s) => s.id === row.id);
    if (current && JSON.stringify(current) === JSON.stringify(incoming)) return;
    notebookStore.applyRemote({
      ...nb,
      sections: current ? nb.sections.map((s) => (s.id === row.id ? incoming : s)) : [...nb.sections, incoming],
    });
  }

  onRemotePage(type: string, row: PageRow, old: Partial<PageRow>) {
    const nb = notebookStore.get();
    if (type === "DELETE") {
      if (!old.id || !nb.pages.some((p) => p.id === old.id)) return;
      notebookStore.applyRemote({ ...nb, pages: nb.pages.filter((p) => p.id !== old.id) });
      return;
    }
    if (this.pendingPages.has(row.id)) return; // une modification locale plus récente arrive
    const incoming = toPage(row);
    const current = nb.pages.find((p) => p.id === row.id);
    // Ignore l'écho de nos propres envois, ou une version plus ancienne que la nôtre.
    if (current && new Date(current.updatedAt).getTime() >= new Date(incoming.updatedAt).getTime()) return;
    notebookStore.applyRemote({
      ...nb,
      pages: current ? nb.pages.map((p) => (p.id === row.id ? incoming : p)) : [...nb.pages, incoming],
    });
  }
}
