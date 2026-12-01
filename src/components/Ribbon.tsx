"use client";

// Ruban d'outils façon OneNote (onglet Accueil).
// Agit sur la sélection dans l'éditeur via document.execCommand.

type Props = {
  voiceActive: boolean;
  onToggleVoice: () => void;
};

const exec = (cmd: string, value?: string) => document.execCommand(cmd, false, value);

/** Transforme la liste courante (ou la ligne) en liste de cases à cocher, ou l'inverse. */
function toggleTodo() {
  const sel = window.getSelection();
  let node = sel?.anchorNode as HTMLElement | null;
  while (node && node.nodeType !== 1) node = node.parentElement;
  let ul = node?.closest("ul");
  if (!ul) {
    exec("insertUnorderedList");
    node = (window.getSelection()?.anchorNode as HTMLElement | null) ?? null;
    while (node && node.nodeType !== 1) node = node.parentElement;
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
  ul.closest("[contenteditable]")?.dispatchEvent(new Event("input", { bubbles: true }));
}

function toggleImportant() {
  const sel = window.getSelection();
  let node = sel?.anchorNode as HTMLElement | null;
  while (node && node.nodeType !== 1) node = node.parentElement;
  const block = node?.closest("li, p, div:not([contenteditable])") as HTMLElement | null;
  if (!block) return;
  block.toggleAttribute("data-important");
  block.closest("[contenteditable]")?.dispatchEvent(new Event("input", { bubbles: true }));
}

function Btn(props: { title: string; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button
      type="button"
      title={props.title}
      onMouseDown={(e) => e.preventDefault() /* garde la sélection dans l'éditeur */}
      onClick={props.onClick}
      className={`h-8 min-w-8 shrink-0 whitespace-nowrap rounded px-1.5 text-sm text-neutral-700 hover:bg-neutral-200 ${props.className ?? ""}`}
    >
      {props.children}
    </button>
  );
}

const Sep = () => <div className="mx-1 h-7 w-px bg-neutral-200" />;

export default function Ribbon({ voiceActive, onToggleVoice }: Props) {
  return (
    <div className="border-b border-neutral-200 bg-white">
      <div className="flex gap-6 px-4 pt-2 text-sm">
        <span className="border-b-2 border-[var(--accent)] pb-1 font-semibold">Accueil</span>
        <span className="pb-1 text-neutral-400">Insertion</span>
        <span className="pb-1 text-neutral-400">Affichage</span>
      </div>
      <div className="flex items-center gap-0.5 overflow-x-auto px-3 py-2">
        <Btn title="Gras" onClick={() => exec("bold")} className="font-bold">G</Btn>
        <Btn title="Italique" onClick={() => exec("italic")} className="italic">I</Btn>
        <Btn title="Souligné" onClick={() => exec("underline")} className="underline">S</Btn>
        <Btn title="Barré" onClick={() => exec("strikeThrough")} className="line-through">ab</Btn>
        <Btn title="Surligner" onClick={() => exec("hiliteColor", "#e5c7f5")}>
          <span className="rounded bg-[#e5c7f5] px-1">ab</span>
        </Btn>
        <Btn title="Texte rouge" onClick={() => exec("foreColor", "#c92a2a")}>
          <span className="font-semibold text-[#c92a2a]">A</span>
        </Btn>
        <Sep />
        <Btn title="Liste à puces" onClick={() => exec("insertUnorderedList")}>• ≡</Btn>
        <Btn title="Liste numérotée" onClick={() => exec("insertOrderedList")}>1. ≡</Btn>
        <Btn title="Diminuer le retrait" onClick={() => exec("outdent")}>⇤</Btn>
        <Btn title="Augmenter le retrait" onClick={() => exec("indent")}>⇥</Btn>
        <Sep />
        <Btn title="Titre 1" onClick={() => exec("formatBlock", "h2")} className="font-semibold text-[#1c5aa6]">Titre 1</Btn>
        <Btn title="Titre 2" onClick={() => exec("formatBlock", "h3")} className="text-[#1c5aa6]">Titre 2</Btn>
        <Btn title="Texte normal" onClick={() => exec("formatBlock", "p")}>Normal</Btn>
        <Sep />
        <Btn title="À faire (case à cocher)" onClick={toggleTodo}>
          <span className="text-[var(--accent)]">☑</span> À faire
        </Btn>
        <Btn title="Important" onClick={toggleImportant}>
          <span className="text-amber-500">★</span> Important
        </Btn>
        <Btn title="Effacer la mise en forme" onClick={() => exec("removeFormat")} className="text-red-500">✕</Btn>
        <div className="ml-auto pl-3">
          <button
            type="button"
            onClick={onToggleVoice}
            className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium text-white shadow ${
              voiceActive ? "bg-red-500 hover:bg-red-600" : "bg-[var(--accent)] hover:opacity-90"
            }`}
          >
            <MicIcon /> {voiceActive ? "Arrêter" : "Conversation"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function MicIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0M12 17v5" />
    </svg>
  );
}
