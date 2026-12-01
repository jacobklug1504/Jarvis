import type { Notebook, Page, Section } from "./types";

// Structure GTD de l'utilisateur (reprise de son ancien carnet OneNote).
// Tout reste modifiable (renommer, recolorer, supprimer, ajouter).
export const DEFAULT_SECTIONS: (Omit<Section, "id"> & { pages: string[] })[] = [
  { name: "Inbox", kind: "inbox", color: "#ef4444", order: 0, pages: ["Inbox"] },
  {
    name: "Next Actions",
    kind: "next",
    color: "#22c55e",
    order: 1,
    pages: ["Phone", "Computer", "In person"],
  },
  { name: "Projects", kind: "projects", color: "#8b5cf6", order: 2, pages: [] },
  { name: "Waiting For", kind: "waiting", color: "#06b6d4", order: 3, pages: ["Waiting for"] },
  {
    name: "Calendar",
    kind: "calendar",
    color: "#f97316",
    order: 4,
    pages: ["Calendar", "Activable à cette date"],
  },
  { name: "Someday", kind: "someday", color: "#ec4899", order: 5, pages: ["Someday"] },
  { name: "Areas of Focus", kind: "areas", color: "#3b82f6", order: 6, pages: [] },
  { name: "Goals & Objectives", kind: "goals", color: "#6366f1", order: 7, pages: [] },
  { name: "Vision", kind: "vision", color: "#10b981", order: 8, pages: [] },
  { name: "Purpose & Principles", kind: "purpose", color: "#d97706", order: 9, pages: [] },
  { name: "Method", kind: "method", color: "#64748b", order: 10, pages: [] },
];

export function createDefaultNotebook(newId: () => string): Notebook {
  const now = new Date().toISOString();
  const sections: Section[] = [];
  const pages: Page[] = [];
  for (const { pages: titles, ...s } of DEFAULT_SECTIONS) {
    const section = { ...s, id: newId() };
    sections.push(section);
    titles.forEach((title, i) =>
      pages.push({
        id: newId(),
        sectionId: section.id,
        title,
        content: "",
        order: i,
        createdAt: now,
        updatedAt: now,
      }),
    );
  }
  return { version: 1, sections, pages };
}
