import type { Notebook, Page, Section } from "./types";

// Structure reprise du carnet OneNote « JK » de l'utilisateur.
// Tout reste modifiable (renommer, recolorer, supprimer, ajouter).
export const DEFAULT_SECTIONS: (Omit<Section, "id"> & { pages: string[] })[] = [
  { name: "INBOX", kind: "inbox", color: "#e03131", order: 0, pages: ["INBOX"] },
  {
    name: "NEXT ACTIONS",
    kind: "next",
    color: "#82c91e",
    order: 1,
    pages: ["PHONE", "COMPUTER", "IN PERSON"],
  },
  { name: "PROJECTS", kind: "projects", color: "#ae3ec9", order: 2, pages: [] },
  { name: "WAITING FOR", kind: "waiting", color: "#15aabf", order: 3, pages: ["Waiting for"] },
  {
    name: "CALENDAR",
    kind: "calendar",
    color: "#fd7e14",
    order: 4,
    pages: ["Calendar", "Activable à cette date"],
  },
  { name: "SOMEDAY", kind: "someday", color: "#e64980", order: 5, pages: ["Someday"] },
  { name: "AREA OF FOCUS", kind: "areas", color: "#1c7ed6", order: 6, pages: [] },
  { name: "GOAL AND OBJECTIVES", kind: "goals", color: "#6741d9", order: 7, pages: [] },
  { name: "VISION", kind: "vision", color: "#2b8a3e", order: 8, pages: [] },
  { name: "PURPOSE AND PRINCIPLES", kind: "purpose", color: "#c9a27a", order: 9, pages: [] },
  { name: "METHOD", kind: "method", color: "#868e96", order: 10, pages: [] },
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
