// Modèle de données du carnet GTD (inspiré de OneNote : sections -> pages).

export type SectionKind =
  | "inbox"
  | "next"
  | "projects"
  | "waiting"
  | "calendar"
  | "someday"
  | "areas"
  | "goals"
  | "vision"
  | "purpose"
  | "method"
  | "custom";

export interface Section {
  id: string;
  name: string;
  kind: SectionKind;
  color: string; // couleur de l'onglet, façon OneNote
  order: number;
}

export interface Page {
  id: string;
  sectionId: string;
  title: string;
  /** Contenu riche en HTML (édité dans l'éditeur). */
  content: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface Notebook {
  version: 1;
  sections: Section[];
  pages: Page[];
}
