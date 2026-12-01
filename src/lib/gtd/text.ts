// Conversion entre le HTML de l'éditeur et du texte simple lisible par l'IA.

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Texte simple -> HTML. Conventions :
 *   "- [ ] tâche" / "- [x] tâche" -> case à cocher
 *   "- élément"                    -> puce
 *   autre ligne                    -> paragraphe
 */
export function textToHtml(text: string): string {
  const out: string[] = [];
  let list: "todo" | "ul" | null = null;
  const close = () => {
    if (list) out.push("</ul>");
    list = null;
  };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    const todo = line.match(/^[-*]\s*\[( |x|X)\]\s*(.*)$/);
    const bullet = !todo && line.match(/^[-*•]\s+(.*)$/);
    if (todo) {
      if (list !== "todo") {
        close();
        out.push('<ul data-type="todo">');
        list = "todo";
      }
      const checked = todo[1].toLowerCase() === "x";
      out.push(`<li data-checked="${checked}">${escapeHtml(todo[2])}</li>`);
    } else if (bullet) {
      if (list !== "ul") {
        close();
        out.push("<ul>");
        list = "ul";
      }
      out.push(`<li>${escapeHtml(bullet[1])}</li>`);
    } else {
      close();
      if (line) out.push(`<p>${escapeHtml(line)}</p>`);
    }
  }
  close();
  return out.join("");
}

/** HTML -> texte simple (côté navigateur, via DOMParser). */
export function htmlToText(html: string): string {
  if (typeof DOMParser === "undefined") return html.replace(/<[^>]+>/g, " ");
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  const lines: string[] = [];
  const walk = (el: Element) => {
    for (const node of Array.from(el.childNodes)) {
      if (node.nodeType === Node.TEXT_NODE) {
        const t = node.textContent?.trim();
        if (t) lines.push(t);
        continue;
      }
      if (!(node instanceof Element)) continue;
      if (node.tagName === "LI") {
        const parent = node.parentElement;
        const prefix =
          parent?.getAttribute("data-type") === "todo"
            ? node.getAttribute("data-checked") === "true"
              ? "- [x] "
              : "- [ ] "
            : "- ";
        lines.push(prefix + (node.textContent ?? "").trim());
      } else if (["P", "DIV", "H1", "H2", "H3", "BLOCKQUOTE"].includes(node.tagName)) {
        const t = (node.textContent ?? "").trim();
        if (t) lines.push(t);
      } else if (node.tagName === "BR") {
        continue;
      } else {
        walk(node);
      }
    }
  };
  walk(doc.body.firstElementChild!);
  return lines.join("\n");
}
