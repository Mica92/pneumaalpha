/**
 * Client-safe rules for exporting and sharing a dialogue.
 * The same Markdown feeds the PDF and the shared-link snapshot, so both always match.
 */
export type Lang = "es" | "en";
export type Turn = { role: "user" | "assistant"; content: string; created_at?: string };
export type Synthesis = {
  question: string;
  user_positions: string[]; // verbatim quotes from the user's own messages
  reasons: string[];
  objections: string[];
  revisions: string[];
  open_questions: string[];
};
export type ShareKind = "conversation" | "synthesis";
export type ExpiryOption = "7" | "30" | "never";

const L = {
  es: {
    question: "Pregunta original",
    date: "Fecha",
    with: "Conversación con",
    you: "Tú",
    synth: "Síntesis",
    aiNote: "Síntesis generada por IA a partir del diálogo. Solo las citas de «Lo que planteaste» son palabras tuyas.",
    positions: "Lo que planteaste (en tus palabras)",
    reasons: "Razones que aparecieron",
    objections: "Objeciones",
    revisions: "Revisiones",
    open: "Preguntas abiertas",
    none: "—",
  },
  en: {
    question: "Original question",
    date: "Date",
    with: "Conversation with",
    you: "You",
    synth: "Synthesis",
    aiNote: "AI-generated synthesis of the dialogue. Only the quotes under “What you said” are your own words.",
    positions: "What you said (in your words)",
    reasons: "Reasons raised",
    objections: "Objections",
    revisions: "Revisions",
    open: "Open questions",
    none: "—",
  },
} as const;

export function formatDate(d: Date, lang: Lang) {
  return d.toLocaleDateString(lang === "es" ? "es-CL" : "en-US", { year: "numeric", month: "long", day: "numeric" });
}

function quoteBlock(text: string) {
  return text
    .trim()
    .split("\n")
    .map((l) => `> ${l}`)
    .join("\n");
}

export function firstQuestion(turns: Turn[]) {
  return turns.find((t) => t.role === "user")?.content.trim() ?? "";
}

export function conversationToMarkdown(o: { philosopherName: string; turns: Turn[]; lang: Lang; date: Date }) {
  const l = L[o.lang];
  const turns = o.turns.filter((t) => t.content.trim());
  const out = [
    `# ${l.with} ${o.philosopherName}`,
    `**${l.question}:** ${firstQuestion(turns) || l.none}  \n**${l.date}:** ${formatDate(o.date, o.lang)}`,
    "---",
  ];
  for (const t of turns) {
    if (t.role === "user") out.push(`### ${l.you}`, quoteBlock(t.content));
    else out.push(`### ${o.philosopherName}`, t.content.trim());
  }
  return out.join("\n\n");
}

const list = (items: string[], none: string) => (items.length ? items.map((i) => `- ${i}`).join("\n") : none);

export function synthesisToMarkdown(o: { philosopherName: string; synthesis: Synthesis; lang: Lang; date: Date }) {
  const l = L[o.lang];
  const s = o.synthesis;
  return [
    `# ${l.synth} · ${o.philosopherName}`,
    `**${l.question}:** ${s.question || l.none}  \n**${l.date}:** ${formatDate(o.date, o.lang)}`,
    `*${l.aiNote}*`,
    `## ${l.positions}`,
    s.user_positions.length ? s.user_positions.map((q) => quoteBlock(q)).join("\n\n") : l.none,
    `## ${l.reasons}`,
    list(s.reasons, l.none),
    `## ${l.objections}`,
    list(s.objections, l.none),
    `## ${l.revisions}`,
    list(s.revisions, l.none),
    `## ${l.open}`,
    list(s.open_questions, l.none),
  ].join("\n\n");
}

const norm = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();

/** Keeps only quotes that really appear in the user's messages, so AI conclusions are never attributed to the user. */
export function keepVerbatim(quotes: string[], userTexts: string[]) {
  const pool = userTexts.map(norm);
  return quotes.map((q) => q.trim()).filter((q) => q.length >= 3 && pool.some((u) => u.includes(norm(q))));
}

export function expiresAt(option: ExpiryOption, now: Date): Date | null {
  if (option === "never") return null;
  return new Date(now.getTime() + Number(option) * 86_400_000);
}

export function shareIsActive(row: { revoked_at: string | null; expires_at: string | null }, now: Date) {
  if (row.revoked_at) return false;
  return !row.expires_at || new Date(row.expires_at).getTime() > now.getTime();
}
