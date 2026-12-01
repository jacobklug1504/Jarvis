// Outils que l'assistant vocal peut utiliser sur le carnet GTD.
// Définis UNE SEULE FOIS, au format neutre (JSON Schema), puis convertis
// pour OpenAI Realtime ou pour Claude. C'est ce qui rend les moteurs interchangeables.

export interface ToolDef {
  name: string;
  description: string;
  parameters: {
    type: "object";
    properties: Record<string, unknown>;
    required: string[];
    additionalProperties: false;
  };
}

const str = (description: string) => ({ type: "string", description });

export const GTD_TOOLS: ToolDef[] = [
  {
    name: "get_overview",
    description:
      "Liste toutes les sections du carnet GTD avec les titres et identifiants de leurs pages. À appeler en premier pour s'orienter.",
    parameters: { type: "object", properties: {}, required: [], additionalProperties: false },
  },
  {
    name: "read_page",
    description: "Lit le contenu d'une page (texte simple ; '- [ ]' = tâche à faire, '- [x]' = faite).",
    parameters: {
      type: "object",
      properties: { page: str("Identifiant ou titre de la page") },
      required: ["page"],
      additionalProperties: false,
    },
  },
  {
    name: "search",
    description: "Recherche un mot ou une expression dans tous les titres et contenus de pages.",
    parameters: {
      type: "object",
      properties: { query: str("Texte à rechercher") },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "capture_to_inbox",
    description:
      "Ajoute un ou plusieurs éléments à la page INBOX (capture rapide). Une ligne par élément.",
    parameters: {
      type: "object",
      properties: { text: str("Éléments à capturer, une ligne par élément") },
      required: ["text"],
      additionalProperties: false,
    },
  },
  {
    name: "append_to_page",
    description:
      "Ajoute des lignes à la fin d'une page existante. Conventions : '- [ ] tâche', '- élément', ou texte simple.",
    parameters: {
      type: "object",
      properties: {
        page: str("Identifiant ou titre de la page"),
        text: str("Lignes à ajouter"),
      },
      required: ["page", "text"],
      additionalProperties: false,
    },
  },
  {
    name: "remove_line",
    description:
      "Supprime d'une page la ou les lignes contenant le texte donné (ex. après avoir déplacé un élément de l'Inbox).",
    parameters: {
      type: "object",
      properties: {
        page: str("Identifiant ou titre de la page"),
        line: str("Texte (ou extrait) de la ligne à supprimer"),
      },
      required: ["page", "line"],
      additionalProperties: false,
    },
  },
  {
    name: "set_task_done",
    description: "Coche (ou décoche) une tâche '- [ ]' dans une page.",
    parameters: {
      type: "object",
      properties: {
        page: str("Identifiant ou titre de la page"),
        line: str("Texte (ou extrait) de la tâche"),
        done: { type: "boolean", description: "true pour cocher, false pour décocher" },
      },
      required: ["page", "line", "done"],
      additionalProperties: false,
    },
  },
  {
    name: "create_page",
    description:
      "Crée une nouvelle page dans une section (ex. un nouveau projet dans PROJECTS).",
    parameters: {
      type: "object",
      properties: {
        section: str("Nom de la section (ex. PROJECTS)"),
        title: str("Titre de la page"),
        text: str("Contenu initial (facultatif, peut être vide)"),
      },
      required: ["section", "title", "text"],
      additionalProperties: false,
    },
  },
  {
    name: "rename_page",
    description: "Renomme une page.",
    parameters: {
      type: "object",
      properties: { page: str("Identifiant ou titre actuel"), title: str("Nouveau titre") },
      required: ["page", "title"],
      additionalProperties: false,
    },
  },
  {
    name: "move_page",
    description: "Déplace une page vers une autre section (ex. un projet terminé vers SOMEDAY).",
    parameters: {
      type: "object",
      properties: { page: str("Identifiant ou titre"), section: str("Section de destination") },
      required: ["page", "section"],
      additionalProperties: false,
    },
  },
  {
    name: "delete_page",
    description:
      "Supprime définitivement une page. N'utiliser qu'après confirmation explicite de l'utilisateur.",
    parameters: {
      type: "object",
      properties: { page: str("Identifiant ou titre") },
      required: ["page"],
      additionalProperties: false,
    },
  },
  {
    name: "create_section",
    description: "Crée une nouvelle section dans le carnet.",
    parameters: {
      type: "object",
      properties: { name: str("Nom de la section") },
      required: ["name"],
      additionalProperties: false,
    },
  },
  {
    name: "open_page",
    description: "Affiche une page à l'écran pour que l'utilisateur la voie.",
    parameters: {
      type: "object",
      properties: { page: str("Identifiant ou titre") },
      required: ["page"],
      additionalProperties: false,
    },
  },
];

/** Format attendu par OpenAI Realtime (session.tools). */
export const toOpenAITools = (tools: ToolDef[]) =>
  tools.map((t) => ({
    type: "function" as const,
    name: t.name,
    description: t.description,
    parameters: t.parameters,
  }));

/** Format attendu par l'API Claude (tools). */
export const toClaudeTools = (tools: ToolDef[]) =>
  tools.map((t) => ({
    name: t.name,
    description: t.description,
    input_schema: t.parameters,
    strict: true,
  }));
