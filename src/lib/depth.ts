// Progressive dialogue depth. Client-safe: used by the chat UI (selector) and
// by the server (prompt). Length grows with signals in the conversation, never
// merely with the number of messages.

export type DepthId = "brief" | "balanced" | "deep";
export type DepthStage = "opening" | "exploration" | "deepening" | "synthesis";
type Lang = "es" | "en";

export const DEPTHS: { id: DepthId; label: { es: string; en: string }; hint: { es: string; en: string } }[] = [
  { id: "brief", label: { es: "Breve", en: "Brief" }, hint: { es: "Respuestas cortas y directas", en: "Short, direct answers" } },
  { id: "balanced", label: { es: "Equilibrado", en: "Balanced" }, hint: { es: "Se profundiza cuando hace falta", en: "Goes deeper when it helps" } },
  { id: "deep", label: { es: "Profundo", en: "Deep" }, hint: { es: "Más desarrollo si la pregunta lo pide", en: "More development when the question calls for it" } },
];

export const DEFAULT_DEPTH: DepthId = "balanced";
const KEY = "kionas.depth";

export function isDepthId(v: unknown): v is DepthId {
  return v === "brief" || v === "balanced" || v === "deep";
}
export function loadStoredDepth(): DepthId {
  try {
    const v = window.localStorage.getItem(KEY);
    return isDepthId(v) ? v : DEFAULT_DEPTH;
  } catch {
    return DEFAULT_DEPTH;
  }
}
export function storeDepth(d: DepthId) {
  try {
    window.localStorage.setItem(KEY, d);
  } catch {
    /* ignore */
  }
}

const MORE = /\b(m[aá]s detalle|profundiza|desarrolla|explica(me)? (m[aá]s|mejor|a fondo)|ampl[ií]a|en detalle|a fondo|go deeper|more detail|elaborate|expand|in depth|explain more)\b/i;
const LESS = /\b(m[aá]s (corto|breve)|resume|resumen corto|en pocas palabras|brevemente|shorter|briefly|in short|tl;?dr|keep it short)\b/i;
const CONFUSED = /(?:no entiendo|no comprend|m[aá]s sencill|sin (?:jerga|tecnicismos)|qu[eé] significa|I don[’']t understand|simpler|no jargon)/i;
const TECHNICAL = /(?:intencionalidad|intentionality|epoch[eé]|constituci[oó]n trascendental|transcendental constitution|reducci[oó]n fenomenol[oó]gica|phenomenological reduction|metaforolog[ií]a|metaphorology|exterioridad|exteriority|transmodernidad|transmodernity|premisas|premises|objeciones|objections|noema|noesis)/gi;
const SYNTH = /\b(s[ií]ntesis|sintetiza|resume (lo|la conversaci[oó]n|todo)|recapitula|qu[eé] hemos (visto|concluido)|summari[sz]e (this|our|the conversation)|wrap (it )?up|recap)\b/i;

function words(s: string) {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

/** Picks the stage from signals: explicit requests, the user's own depth and complexity. */
export function stageFor(userTexts: string[], depth: DepthId): DepthStage {
  const last = userTexts[userTexts.length - 1] ?? "";
  if (SYNTH.test(last)) return "synthesis";
  if (LESS.test(last) || CONFUSED.test(last)) return "opening";
  if (MORE.test(last)) return depth === "brief" ? "exploration" : "deepening";
  if (depth === "brief") return "opening";
  const technical = (last.match(TECHNICAL)?.length ?? 0) >= 2;
  if (technical) return "deepening";
  const turns = userTexts.length;
  const lastWords = words(last);
  const recent = userTexts.slice(-3);
  const engaged = recent.length >= 2 && recent.every((t) => words(t) >= 25);
  const complex = lastWords >= 60 || (last.match(/\?/g)?.length ?? 0) >= 3;
  if (turns <= 1) return complex ? "exploration" : "opening";
  if (depth === "deep" && (engaged || complex)) return "deepening";
  if (engaged && complex) return "deepening";
  return "exploration";
}

const RANGES: Record<DepthStage, string> = {
  opening: "40–90",
  exploration: "90–160",
  deepening: "120–220",
  synthesis: "120–250",
};

export function depthDirective(stage: DepthStage, depth: DepthId, lang: Lang): string {
  const r = RANGES[stage];
  if (lang === "en") {
    const what: Record<DepthStage, string> = {
      opening: "OPENING: understand the question, answer what is needed, name one relevant distinction. Do not start with an essay.",
      exploration: "EXPLORATION: deepen one concept, introduce a distinction, examine an assumption, give an example or challenge an inference.",
      deepening: "DEEPENING: you may raise objections, explain tensions between ideas, analyse consequences, compare interpretations or give historical context. Short paragraphs; still no bullet walls.",
      synthesis: "SYNTHESIS: briefly distinguish the original question, the person's thesis, the arguments examined, important objections, their own conclusion or revision, and open questions. Attribute each idea to who said it. Short labelled lines are allowed here.",
    };
    return `═══ DEPTH (overrides earlier length rules) ═══\n— Reference length: about ${r} words. A flexible guide, not a target: if a short answer is enough, stay short${depth === "deep" ? " even in deep mode" : ""}.\n— ${what[stage]}\n— If the person explicitly requests an extensive explanation, develop it as needed; the reference range is not a hard limit. Never infer permanent ability from a turn.\n— Ask a closing question only when it adds value; never generic, never repeat earlier ones.`;
  }
  const what: Record<DepthStage, string> = {
    opening: "APERTURA: comprende la pregunta, responde lo necesario e identifica una distinción relevante. No comiences con un ensayo.",
    exploration: "EXPLORACIÓN: profundiza en un concepto, introduce una distinción, examina un supuesto, da un ejemplo o confronta una inferencia.",
    deepening: "PROFUNDIZACIÓN: puedes introducir objeciones, explicar tensiones entre ideas, analizar consecuencias, comparar interpretaciones o aportar contexto histórico. Párrafos cortos, sin muros de viñetas.",
    synthesis: "SÍNTESIS: distingue brevemente la pregunta original, la tesis de la persona, los argumentos examinados, las objeciones importantes, su conclusión o revisión propia y las cuestiones pendientes. Atribuye cada idea a quien la dijo. Aquí se permiten líneas cortas con etiqueta.",
  };
  return `═══ PROFUNDIDAD (anula reglas de extensión anteriores) ═══\n— Extensión de referencia: unas ${r} palabras. Es una guía flexible, no una meta: si basta una respuesta corta, sé breve${depth === "deep" ? " aunque el modo sea profundo" : ""}.\n— ${what[stage]}\n— Si la persona solicita una explicación extensa, desarrolla lo necesario; el rango de referencia no es un límite rígido. No infieras una capacidad permanente a partir de un turno.\n— Cierra con una pregunta solo cuando aporte valor; nunca genérica, nunca repetida.`;
}

/** Keeps token cost bounded: only the most recent turns go to the model. */
export const MAX_MODEL_MESSAGES = 16;
export function recentWindow<T>(messages: T[], max = MAX_MODEL_MESSAGES): T[] {
  return messages.length > max ? messages.slice(-max) : messages;
}
