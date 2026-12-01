"use client";

import {
  Bold,
  Eraser,
  Heading1,
  Heading2,
  Highlighter,
  Italic,
  List,
  ListOrdered,
  ListTodo,
  Star,
  Strikethrough,
  Underline,
  type LucideIcon,
} from "lucide-react";

// Barre de mise en forme compacte, au-dessus de la page.
// Agit sur la sélection dans l'éditeur via document.execCommand.

const exec = (cmd: string, value?: string) => document.execCommand(cmd, false, value);

function currentElement(): HTMLElement | null {
  let node = window.getSelection()?.anchorNode as HTMLElement | null;
  while (node && node.nodeType !== 1) node = node.parentElement;
  return node;
}

const notify = (el: Element | null | undefined) =>
  el?.closest("[contenteditable]")?.dispatchEvent(new Event("input", { bubbles: true }));

/** Transforme la liste courante (ou la ligne) en liste de cases à cocher, ou l'inverse. */
function toggleTodo() {
  let node = currentElement();
  let ul = node?.closest("ul");
  if (!ul) {
    exec("insertUnorderedList");
    node = currentElement();
    ul = node?.closest("ul") ?? null;
  }
  if (!ul) return;
  const li = node?.closest("li");
  if (ul.getAttribute("data-type") === "todo") {
    ul.removeAttribute("data-type");
    ul.querySelectorAll("li").forEach((li) => li.removeAttribute("data-checked"));
  } else {
    ul.setAttribute("data-type", "todo");
    ul.querySelectorAll("li").forEach((li) => li.setAttribute("data-checked", "false"));
  }
  // Remet le curseur en fin de ligne (le navigateur le place parfois au début).
  if (li) {
    const range = document.createRange();
    range.selectNodeContents(li);
    range.collapse(false);
    const s = window.getSelection();
    s?.removeAllRanges();
    s?.addRange(range);
  }
  notify(ul);
}

function toggleImportant() {
  const block = currentElement()?.closest("li, p, h2, h3") as HTMLElement | null;
  if (!block) return;
  block.toggleAttribute("data-important");
  notify(block);
}

const TOOLS: ({ icon: LucideIcon; title: string; run: () => void } | "sep")[] = [
  { icon: Bold, title: "Gras", run: () => exec("bold") },
  { icon: Italic, title: "Italique", run: () => exec("italic") },
  { icon: Underline, title: "Souligné", run: () => exec("underline") },
  { icon: Strikethrough, title: "Barré", run: () => exec("strikeThrough") },
  { icon: Highlighter, title: "Surligner", run: () => exec("hiliteColor", "#fff3a3") },
  "sep",
  { icon: Heading1, title: "Titre", run: () => exec("formatBlock", "h2") },
  { icon: Heading2, title: "Sous-titre", run: () => exec("formatBlock", "h3") },
  "sep",
  { icon: List, title: "Liste à puces", run: () => exec("insertUnorderedList") },
  { icon: ListOrdered, title: "Liste numérotée", run: () => exec("insertOrderedList") },
  { icon: ListTodo, title: "À faire (case à cocher)", run: toggleTodo },
  { icon: Star, title: "Important", run: toggleImportant },
  "sep",
  { icon: Eraser, title: "Effacer la mise en forme", run: () => exec("removeFormat") },
];

export default function Toolbar() {
  return (
    <div className="scroll-thin flex w-fit max-w-full items-center gap-0.5 overflow-x-auto rounded-xl border border-line bg-surface p-1 shadow-soft">
      {TOOLS.map((t, i) =>
        t === "sep" ? (
          <div key={i} className="mx-1 h-5 w-px shrink-0 bg-line" />
        ) : (
          <button
            key={t.title}
            type="button"
            title={t.title}
            aria-label={t.title}
            onMouseDown={(e) => e.preventDefault() /* garde la sélection dans l'éditeur */}
            onClick={t.run}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-hover hover:text-ink"
          >
            <t.icon size={17} strokeWidth={2} />
          </button>
        ),
      )}
    </div>
  );
}
