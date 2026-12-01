"use client";

import { useEffect, useRef } from "react";
import { notebookStore } from "@/lib/gtd/store";
import type { Page } from "@/lib/gtd/types";
import Toolbar from "./Toolbar";

// Vue d'une page : barre de mise en forme, grand titre, date, contenu riche éditable.

export default function PageEditor({ page, sectionName }: { page: Page; sectionName?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const lastSaved = useRef<string>("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const titleRef = useRef<HTMLTextAreaElement>(null);

  // Le titre s'agrandit sur plusieurs lignes si besoin (utile sur mobile).
  useEffect(() => {
    const t = titleRef.current;
    if (!t) return;
    const fit = () => {
      t.style.height = "auto";
      if (t.scrollHeight) t.style.height = `${t.scrollHeight}px`;
    };
    fit();
    // Recalcule quand la largeur change (rotation, page affichée après avoir été masquée…).
    const ro = new ResizeObserver(fit);
    ro.observe(t);
    return () => ro.disconnect();
  }, [page.title]);

  // Recharge le contenu si on change de page, ou si l'assistant vocal l'a modifiée.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (page.content !== lastSaved.current) {
      el.innerHTML = page.content;
      lastSaved.current = page.content;
    }
  }, [page.id, page.content]);

  const save = () => {
    const el = ref.current;
    if (!el) return;
    const html = el.innerHTML;
    if (html === lastSaved.current) return;
    lastSaved.current = html;
    notebookStore.updatePage(page.id, { content: html });
  };

  const onInput = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(save, 400);
  };

  // Clic sur la case d'une tâche -> coche / décoche.
  const onClick = (e: React.MouseEvent) => {
    const li = (e.target as HTMLElement).closest("li");
    if (!li || li.parentElement?.getAttribute("data-type") !== "todo") return;
    const rect = li.getBoundingClientRect();
    if (e.clientX - rect.left < 28) {
      li.setAttribute("data-checked", li.getAttribute("data-checked") === "true" ? "false" : "true");
      save();
    }
  };

  const updated = new Date(page.updatedAt);
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pt-4 pb-40 md:px-10 md:pt-6">
      <div className="sticky top-0 z-10 -mx-1 bg-bg/80 px-1 py-2 backdrop-blur-md">
        <Toolbar />
      </div>
      {sectionName && (
        <div className="mt-6 text-xs font-semibold tracking-wider text-accent-text uppercase">{sectionName}</div>
      )}
      <textarea
        ref={titleRef}
        rows={1}
        value={page.title}
        onChange={(e) => notebookStore.updatePage(page.id, { title: e.target.value.replace(/\n/g, " ") })}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            ref.current?.focus();
          }
        }}
        placeholder="Sans titre"
        className="mt-1 w-full resize-none overflow-hidden bg-transparent text-3xl leading-tight font-bold tracking-tight outline-none placeholder:text-muted/50 md:text-4xl"
      />
      <div className="mt-2 text-sm text-muted">
        Modifiée le{" "}
        {updated.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} à{" "}
        {updated.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
      </div>
      <div
        ref={ref}
        className="page-content mt-8 min-h-[50vh] outline-none"
        contentEditable
        suppressContentEditableWarning
        onInput={onInput}
        onBlur={save}
        onClick={onClick}
        data-placeholder="Commencez à écrire, ou parlez à Jarvis…"
      />
    </div>
  );
}
