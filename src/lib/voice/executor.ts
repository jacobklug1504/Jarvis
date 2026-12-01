"use client";

import { notebookStore, pagesOf, sortedSections } from "@/lib/gtd/store";
import { htmlToText, textToHtml } from "@/lib/gtd/text";
import type { Page, Section } from "@/lib/gtd/types";
import { authHeaders } from "@/lib/cloud/supabase";
import { GOOGLE_TOOL_NAMES } from "./tools";

// Exécute les outils de l'assistant sur le carnet local.
// Commun aux deux moteurs (OpenAI Realtime et Claude).

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

function findSection(name: string): Section | undefined {
  const nb = notebookStore.get();
  const n = norm(name);
  return (
    nb.sections.find((s) => s.id === name) ??
    nb.sections.find((s) => norm(s.name) === n) ??
    nb.sections.find((s) => norm(s.name).includes(n) || n.includes(norm(s.name)))
  );
}

function findPage(ref: string): Page | undefined {
  const nb = notebookStore.get();
  const n = norm(ref);
  return (
    nb.pages.find((p) => p.id === ref) ??
    nb.pages.find((p) => norm(p.title) === n) ??
    nb.pages.find((p) => norm(p.title).includes(n))
  );
}

function inboxPage(): Page {
  const nb = notebookStore.get();
  const section = nb.sections.find((s) => s.kind === "inbox") ?? sortedSections(nb)[0];
  const existing = section && pagesOf(nb, section.id)[0];
  if (existing) return existing;
  const sec = section ?? notebookStore.addSection("Inbox", "#ef4444");
  return notebookStore.addPage(sec.id, "Inbox");
}

/** Supprime ou modifie des éléments de liste / paragraphes dont le texte contient `line`. */
function editLines(page: Page, line: string, fn: (el: Element) => void): number {
  const doc = new DOMParser().parseFromString(`<div id="root">${page.content}</div>`, "text/html");
  const root = doc.getElementById("root")!;
  const n = norm(line);
  let count = 0;
  root.querySelectorAll("li, p, div").forEach((el) => {
    if (el.querySelector("li, p, div")) return; // on ne vise que les feuilles
    if (norm(el.textContent ?? "").includes(n)) {
      fn(el);
      count++;
    }
  });
  root.querySelectorAll("ul, ol").forEach((ul) => {
    if (!ul.children.length) ul.remove();
  });
  if (count) notebookStore.updatePage(page.id, { content: root.innerHTML });
  return count;
}

export type ToolUiHooks = { openPage?: (pageId: string) => void };

export function executeTool(
  name: string,
  args: Record<string, unknown>,
  ui: ToolUiHooks = {},
): string {
  try {
    const a = args as Record<string, string> & { done?: boolean };
    const nb = notebookStore.get();
    const needPage = () => {
      const p = findPage(a.page);
      if (!p) throw new Error(`Page introuvable : « ${a.page} ». Appelle get_overview.`);
      return p;
    };

    switch (name) {
      case "get_overview":
        return JSON.stringify(
          sortedSections(nb).map((s) => ({
            section: s.name,
            pages: pagesOf(nb, s.id).map((p) => ({ id: p.id, title: p.title })),
          })),
        );

      case "read_page": {
        const p = needPage();
        const section = nb.sections.find((s) => s.id === p.sectionId)?.name;
        return JSON.stringify({ id: p.id, title: p.title, section, content: htmlToText(p.content) });
      }

      case "search": {
        const q = norm(a.query);
        const hits = nb.pages
          .map((p) => {
            const text = htmlToText(p.content);
            const lines = text.split("\n").filter((l) => norm(l).includes(q));
            const titleHit = norm(p.title).includes(q);
            return titleHit || lines.length ? { id: p.id, title: p.title, lines } : null;
          })
          .filter(Boolean);
        return JSON.stringify(hits.length ? hits : "Aucun résultat");
      }

      case "capture_to_inbox": {
        const p = inboxPage();
        notebookStore.updatePage(p.id, { content: p.content + textToHtml(a.text) });
        return "Ajouté à l'Inbox.";
      }

      case "append_to_page": {
        const p = needPage();
        notebookStore.updatePage(p.id, { content: p.content + textToHtml(a.text) });
        return `Ajouté à « ${p.title} ».`;
      }

      case "remove_line": {
        const p = needPage();
        const n = editLines(p, a.line, (el) => el.remove());
        return n ? `${n} ligne(s) supprimée(s).` : "Aucune ligne correspondante.";
      }

      case "set_task_done": {
        const p = needPage();
        const n = editLines(p, a.line, (el) => {
          if (el.tagName === "LI") el.setAttribute("data-checked", String(!!a.done));
        });
        return n ? "Tâche mise à jour." : "Tâche introuvable.";
      }

      case "create_page": {
        const s = findSection(a.section);
        if (!s) return `Section introuvable : « ${a.section} ».`;
        const p = notebookStore.addPage(s.id, a.title, a.text ? textToHtml(a.text) : "");
        ui.openPage?.(p.id);
        return JSON.stringify({ created: p.id, section: s.name });
      }

      case "rename_page": {
        const p = needPage();
        notebookStore.updatePage(p.id, { title: a.title });
        return "Page renommée.";
      }

      case "move_page": {
        const p = needPage();
        const s = findSection(a.section);
        if (!s) return `Section introuvable : « ${a.section} ».`;
        notebookStore.updatePage(p.id, { sectionId: s.id });
        return `Page déplacée dans ${s.name}.`;
      }

      case "delete_page": {
        const p = needPage();
        notebookStore.deletePage(p.id);
        return `Page « ${p.title} » supprimée.`;
      }

      case "create_section": {
        const s = notebookStore.addSection(a.name);
        return JSON.stringify({ created: s.id });
      }

      case "open_page": {
        const p = needPage();
        ui.openPage?.(p.id);
        return "Page affichée.";
      }

      default:
        return `Outil inconnu : ${name}`;
    }
  } catch (e) {
    return `Erreur : ${(e as Error).message}`;
  }
}

// ---------- Outils Gmail / Agenda (exécutés côté serveur) ----------

/** Résumés des brouillons créés, pour la fenêtre de confirmation avant envoi. */
const drafts = new Map<string, { to: string; subject: string }>();

async function runGoogleTool(name: string, args: Record<string, unknown>): Promise<string> {
  if (name === "send_email_draft") {
    const id = String(args.draft_id ?? "");
    const d = drafts.get(id);
    const ok = window.confirm(
      d ? `Envoyer ce mail ?\n\nÀ : ${d.to}\nObjet : ${d.subject}` : "Envoyer le brouillon préparé par Jarvis ?",
    );
    if (!ok) return "L'utilisateur a refusé l'envoi. Le brouillon reste dans Gmail.";
  }
  const r = await fetch("/api/google/tool", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(await authHeaders()) },
    body: JSON.stringify({ name, args }),
  });
  if (r.status === 501) return "Gmail et Agenda ne sont disponibles que sur la version en ligne de Jarvis.";
  if (!r.ok) return `Erreur ${r.status} : ${await r.text()}`;
  const { result } = (await r.json()) as { result: string };
  if (name === "create_email_draft") {
    try {
      const d = JSON.parse(result) as { draft_id: string; to: string; subject: string };
      drafts.set(d.draft_id, { to: d.to, subject: d.subject });
    } catch {
      /* résultat non JSON : erreur déjà formulée */
    }
  }
  return result;
}

/** Point d'entrée unique utilisé par les moteurs vocaux. */
export async function runTool(name: string, args: Record<string, unknown>, ui: ToolUiHooks = {}): Promise<string> {
  if (GOOGLE_TOOL_NAMES.has(name)) return runGoogleTool(name, args);
  return executeTool(name, args, ui);
}
