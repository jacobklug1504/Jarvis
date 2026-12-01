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
      "Ajoute un ou plusieurs éléments à la page Inbox (capture rapide). Une ligne par élément.",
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
      "Crée une nouvelle page dans une section (ex. un nouveau projet dans Projects).",
    parameters: {
      type: "object",
      properties: {
        section: str("Nom de la section (ex. Projects)"),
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
    description: "Déplace une page vers une autre section (ex. un projet terminé vers Someday).",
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

// ---------- Gmail + Google Agenda (exécutés sur le serveur) ----------
export const GOOGLE_TOOL_NAMES = new Set([
  "search_emails",
  "read_email",
  "create_email_draft",
  "send_email_draft",
  "list_calendar_events",
  "create_calendar_event",
]);

GTD_TOOLS.push(
  {
    name: "search_emails",
    description:
      "Cherche dans les mails Gmail de l'utilisateur. Syntaxe de recherche Gmail : 'is:unread', 'from:joseph', 'newer_than:2d', 'subject:LSE', 'in:inbox'… Renvoie expéditeur, objet, date et un extrait.",
    parameters: {
      type: "object",
      properties: {
        query: str("Requête Gmail (ex. 'in:inbox is:unread newer_than:3d')"),
        max: { type: "integer", description: "Nombre maximum de mails (1 à 25, 10 conseillé)" },
      },
      required: ["query", "max"],
      additionalProperties: false,
    },
  },
  {
    name: "read_email",
    description: "Lit le contenu complet d'un mail (identifiant obtenu via search_emails).",
    parameters: {
      type: "object",
      properties: { email_id: str("Identifiant du mail") },
      required: ["email_id"],
      additionalProperties: false,
    },
  },
  {
    name: "create_email_draft",
    description:
      "Prépare un BROUILLON de mail dans Gmail (rien n'est envoyé). Pour répondre à un mail, indique son identifiant dans reply_to_email_id.",
    parameters: {
      type: "object",
      properties: {
        to: str("Adresse(s) du destinataire"),
        subject: str("Objet (vide pour reprendre celui du mail auquel on répond)"),
        body: str("Texte du mail, signé du prénom de l'utilisateur si connu"),
        reply_to_email_id: str("Identifiant du mail auquel on répond, ou chaîne vide"),
      },
      required: ["to", "subject", "body", "reply_to_email_id"],
      additionalProperties: false,
    },
  },
  {
    name: "send_email_draft",
    description:
      "Envoie un brouillon créé avec create_email_draft. Une fenêtre de confirmation s'affiche chez l'utilisateur : n'appelle cet outil que s'il a demandé l'envoi.",
    parameters: {
      type: "object",
      properties: { draft_id: str("Identifiant du brouillon") },
      required: ["draft_id"],
      additionalProperties: false,
    },
  },
  {
    name: "list_calendar_events",
    description: "Liste les événements de Google Agenda entre deux dates (format ISO, ex. 2026-12-03T00:00:00).",
    parameters: {
      type: "object",
      properties: { from: str("Début de la période"), to: str("Fin de la période") },
      required: ["from", "to"],
      additionalProperties: false,
    },
  },
  {
    name: "create_calendar_event",
    description:
      "Crée un événement dans Google Agenda. Heures en heure locale de l'utilisateur, format AAAA-MM-JJTHH:MM.",
    parameters: {
      type: "object",
      properties: {
        title: str("Titre de l'événement"),
        start: str("Début (AAAA-MM-JJTHH:MM, ou AAAA-MM-JJ pour une journée entière)"),
        end: str("Fin (même format), ou chaîne vide pour 1 h"),
        location: str("Lieu, ou chaîne vide"),
        description: str("Notes, ou chaîne vide"),
        all_day: { type: "boolean", description: "true pour un événement sur la journée entière" },
      },
      required: ["title", "start", "end", "location", "description", "all_day"],
      additionalProperties: false,
    },
  },
);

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
