"use client";

import { useEffect, useRef } from "react";
import { notebookStore } from "@/lib/gtd/store";
import type { Page } from "@/lib/gtd/types";

// Vue d'une page : grand titre souligné, date et heure, puis contenu riche éditable.

export default function PageEditor({ page }: { page: Page }) {
  const ref = useRef<HTMLDivElement>(null);
  const lastSaved = useRef<string>("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    if (e.clientX - rect.left < 26) {
      li.setAttribute("data-checked", li.getAttribute("data-checked") === "true" ? "false" : "true");
      save();
    }
  };

  const created = new Date(page.createdAt);
  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-6 md:px-10">
      <input
        value={page.title}
        onChange={(e) => notebookStore.updatePage(page.id, { title: e.target.value })}
        placeholder="Titre de la page"
        className="w-full max-w-xl border-b border-neutral-400 bg-transparent pb-1 text-3xl font-light outline-none"
      />
      <div className="mt-1 flex gap-8 text-sm text-neutral-500">
        <span className="capitalize">
          {created.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        </span>
        <span>{created.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</span>
      </div>
      <div
        ref={ref}
        className="page-content mt-6 min-h-[50vh] outline-none"
        contentEditable
        suppressContentEditableWarning
        onInput={onInput}
        onBlur={save}
        onClick={onClick}
        data-placeholder="Cliquez ici pour écrire…"
      />
    </div>
  );
}
