import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

// Connexion à Google (OAuth) + accès à Gmail et Google Agenda, côté serveur uniquement.

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID || "";
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || "";
export const TIMEZONE = process.env.TIMEZONE || "Europe/London";

export const SCOPES = [
  "openid",
  "email",
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.compose", // brouillons + envoi (après votre validation)
  "https://www.googleapis.com/auth/calendar.events",
];

export function googleConfigured() {
  return Boolean(CLIENT_ID && CLIENT_SECRET && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/** Client Supabase « administrateur » (serveur uniquement) pour lire/écrire les jetons Google. */
function admin() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// ---------- OAuth ----------

/** « state » signé : relie le retour de Google à votre compte, sans pouvoir être falsifié. */
function sign(payload: string) {
  return createHmac("sha256", CLIENT_SECRET).update(payload).digest("base64url");
}
export function makeState(userId: string) {
  const payload = Buffer.from(JSON.stringify({ u: userId, t: Date.now() })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}
export function readState(state: string): string | null {
  const [payload, sig] = state.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  const { u, t } = JSON.parse(Buffer.from(payload, "base64url").toString());
  if (Date.now() - t > 15 * 60 * 1000) return null; // valable 15 min
  return u as string;
}

export const redirectUri = (origin: string) => `${origin}/api/google/callback`;

export function authUrl(origin: string, userId: string) {
  const p = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: redirectUri(origin),
    response_type: "code",
    scope: SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state: makeState(userId),
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

type TokenResponse = { access_token: string; expires_in: number; refresh_token?: string; scope?: string; id_token?: string };

async function tokenRequest(body: Record<string, string>): Promise<TokenResponse> {
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: CLIENT_ID, client_secret: CLIENT_SECRET, ...body }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error_description || data.error || `Google ${r.status}`);
  return data;
}

export async function handleCallback(origin: string, code: string, userId: string) {
  const t = await tokenRequest({ code, grant_type: "authorization_code", redirect_uri: redirectUri(origin) });
  if (!t.refresh_token) throw new Error("Google n'a pas fourni d'accès permanent. Réessayez la connexion.");
  const info = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${t.access_token}` },
  }).then((r) => r.json());
  const { error } = await admin()
    .from("google_accounts")
    .upsert({
      user_id: userId,
      email: info.email ?? null,
      refresh_token: t.refresh_token,
      access_token: t.access_token,
      expires_at: new Date(Date.now() + t.expires_in * 1000).toISOString(),
      scopes: t.scope ?? null,
      updated_at: new Date().toISOString(),
    });
  if (error) throw new Error(error.message);
}

export async function status(userId: string) {
  const { data } = await admin().from("google_accounts").select("email").eq("user_id", userId).maybeSingle();
  return { connected: Boolean(data), email: data?.email ?? null };
}

export async function disconnect(userId: string) {
  const { data } = await admin().from("google_accounts").select("refresh_token").eq("user_id", userId).maybeSingle();
  if (data?.refresh_token) {
    await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(data.refresh_token)}`, { method: "POST" }).catch(() => {});
  }
  await admin().from("google_accounts").delete().eq("user_id", userId);
}

/** Jeton d'accès valide (renouvelé automatiquement s'il a expiré). */
async function accessToken(userId: string): Promise<string> {
  const db = admin();
  const { data } = await db.from("google_accounts").select("*").eq("user_id", userId).maybeSingle();
  if (!data) throw new NotConnected();
  if (data.access_token && data.expires_at && new Date(data.expires_at).getTime() > Date.now() + 60_000) {
    return data.access_token;
  }
  const t = await tokenRequest({ refresh_token: data.refresh_token, grant_type: "refresh_token" });
  await db
    .from("google_accounts")
    .update({
      access_token: t.access_token,
      expires_at: new Date(Date.now() + t.expires_in * 1000).toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId);
  return t.access_token;
}

export class NotConnected extends Error {
  constructor() {
    super("Google n'est pas connecté. L'utilisateur doit cliquer sur « Connecter Google » dans le menu de gauche.");
  }
}

async function g<T = Record<string, unknown>>(userId: string, url: string, init: RequestInit = {}): Promise<T> {
  const token = await accessToken(userId);
  const r = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(init.headers || {}) },
  });
  const text = await r.text();
  const data = text ? JSON.parse(text) : {};
  if (!r.ok) throw new Error(data.error?.message || `Google ${r.status}`);
  return data as T;
}

// ---------- Gmail ----------

const GMAIL = "https://gmail.googleapis.com/gmail/v1/users/me";

type GmailHeader = { name: string; value: string };
type GmailPart = { mimeType?: string; body?: { data?: string }; parts?: GmailPart[]; headers?: GmailHeader[] };
type GmailMessage = { id: string; threadId: string; snippet?: string; labelIds?: string[]; payload?: GmailPart };

const header = (m: GmailMessage, name: string) =>
  m.payload?.headers?.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? "";

const decode = (data?: string) => (data ? Buffer.from(data, "base64url").toString("utf8") : "");

/** Cherche récursivement la première partie d'un type donné. */
function findPart(part: GmailPart | undefined, mime: string): string {
  if (!part) return "";
  if (part.mimeType === mime && part.body?.data) return decode(part.body.data);
  for (const p of part.parts ?? []) {
    const t = findPart(p, mime);
    if (t) return t;
  }
  return "";
}

/** Texte du mail : version texte si elle existe, sinon la version HTML nettoyée. */
function bodyText(part?: GmailPart): string {
  const plain = findPart(part, "text/plain");
  if (plain) return plain;
  return findPart(part, "text/html")
    .replace(/<(style|script)[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>|<\/p>|<\/div>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n\n")
    .trim();
}

export async function listEmails(userId: string, query: string, max = 10) {
  const list = await g<{ messages?: { id: string }[] }>(
    userId,
    `${GMAIL}/messages?${new URLSearchParams({ q: query || "in:inbox", maxResults: String(Math.min(max, 25)) })}`,
  );
  const ids = (list.messages ?? []).map((m) => m.id);
  const msgs = await Promise.all(
    ids.map((id) =>
      g<GmailMessage>(
        userId,
        `${GMAIL}/messages/${id}?format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Subject&metadataHeaders=Date`,
      ),
    ),
  );
  return msgs.map((m) => ({
    id: m.id,
    from: header(m, "From"),
    subject: header(m, "Subject"),
    date: header(m, "Date"),
    unread: m.labelIds?.includes("UNREAD") ?? false,
    snippet: m.snippet ?? "",
  }));
}

export async function readEmail(userId: string, id: string) {
  const m = await g<GmailMessage>(userId, `${GMAIL}/messages/${id}?format=full`);
  return {
    id: m.id,
    threadId: m.threadId,
    from: header(m, "From"),
    to: header(m, "To"),
    subject: header(m, "Subject"),
    date: header(m, "Date"),
    body: bodyText(m.payload).slice(0, 6000),
  };
}

const encodeHeader = (s: string) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${Buffer.from(s).toString("base64")}?=`);

export async function createDraft(
  userId: string,
  a: { to: string; subject: string; body: string; reply_to_email_id?: string },
) {
  let threadId: string | undefined;
  const extra: string[] = [];
  let subject = a.subject;
  if (a.reply_to_email_id) {
    const orig = await g<GmailMessage>(
      userId,
      `${GMAIL}/messages/${a.reply_to_email_id}?format=metadata&metadataHeaders=Message-ID&metadataHeaders=Subject&metadataHeaders=References`,
    );
    threadId = orig.threadId;
    const msgId = header(orig, "Message-ID");
    if (msgId) extra.push(`In-Reply-To: ${msgId}`, `References: ${[header(orig, "References"), msgId].filter(Boolean).join(" ")}`);
    if (!subject) subject = header(orig, "Subject");
    if (subject && !/^re:/i.test(subject)) subject = `Re: ${subject}`;
  }
  const mime = [
    `To: ${a.to}`,
    `Subject: ${encodeHeader(subject)}`,
    ...extra,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    Buffer.from(a.body).toString("base64"),
  ].join("\r\n");
  const d = await g<{ id: string }>(userId, `${GMAIL}/drafts`, {
    method: "POST",
    body: JSON.stringify({ message: { raw: Buffer.from(mime).toString("base64url"), threadId } }),
  });
  return { draft_id: d.id, to: a.to, subject };
}

export async function sendDraft(userId: string, draftId: string) {
  await g(userId, `${GMAIL}/drafts/send`, { method: "POST", body: JSON.stringify({ id: draftId }) });
  return "Mail envoyé.";
}

// ---------- Google Agenda ----------

const CAL = "https://www.googleapis.com/calendar/v3/calendars/primary/events";

type CalEvent = {
  id: string;
  summary?: string;
  location?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  htmlLink?: string;
};

export async function listEvents(userId: string, from: string, to: string) {
  const p = new URLSearchParams({
    timeMin: new Date(from).toISOString(),
    timeMax: new Date(to).toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "50",
    timeZone: TIMEZONE,
  });
  const r = await g<{ items?: CalEvent[] }>(userId, `${CAL}?${p}`);
  return (r.items ?? []).map((e) => ({
    id: e.id,
    title: e.summary ?? "(sans titre)",
    start: e.start?.dateTime ?? e.start?.date,
    end: e.end?.dateTime ?? e.end?.date,
    location: e.location,
  }));
}

export async function createEvent(
  userId: string,
  a: { title: string; start: string; end?: string; location?: string; description?: string; all_day?: boolean },
) {
  let start: Record<string, string>;
  let end: Record<string, string>;
  if (a.all_day) {
    const day = a.start.slice(0, 10);
    const next = new Date(`${(a.end || day).slice(0, 10)}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    start = { date: day };
    end = { date: next.toISOString().slice(0, 10) };
  } else {
    const s = a.start.slice(0, 19);
    const e = a.end ? a.end.slice(0, 19) : addMinutes(s, 60);
    start = { dateTime: s, timeZone: TIMEZONE };
    end = { dateTime: e, timeZone: TIMEZONE };
  }
  const ev = await g<CalEvent>(userId, CAL, {
    method: "POST",
    body: JSON.stringify({ summary: a.title, location: a.location, description: a.description, start, end }),
  });
  return { created: ev.id, title: ev.summary, start: ev.start, link: ev.htmlLink };
}

/** Ajoute des minutes à une date locale « AAAA-MM-JJTHH:MM(:SS) » sans changer de fuseau. */
function addMinutes(local: string, minutes: number) {
  const d = new Date(`${local.length === 16 ? local + ":00" : local}Z`);
  d.setUTCMinutes(d.getUTCMinutes() + minutes);
  return d.toISOString().slice(0, 19);
}

// ---------- Point d'entrée des outils de l'IA ----------

export async function runGoogleTool(userId: string, name: string, args: Record<string, unknown>): Promise<unknown> {
  const a = args as Record<string, string> & { max?: number; all_day?: boolean };
  switch (name) {
    case "search_emails":
      return listEmails(userId, a.query, a.max ?? 10);
    case "read_email":
      return readEmail(userId, a.email_id);
    case "create_email_draft":
      return createDraft(userId, { to: a.to, subject: a.subject ?? "", body: a.body, reply_to_email_id: a.reply_to_email_id || undefined });
    case "send_email_draft":
      return sendDraft(userId, a.draft_id);
    case "list_calendar_events":
      return listEvents(userId, a.from, a.to);
    case "create_calendar_event":
      return createEvent(userId, {
        title: a.title,
        start: a.start,
        end: a.end || undefined,
        location: a.location || undefined,
        description: a.description || undefined,
        all_day: Boolean(a.all_day),
      });
    default:
      throw new Error(`Outil Google inconnu : ${name}`);
  }
}
