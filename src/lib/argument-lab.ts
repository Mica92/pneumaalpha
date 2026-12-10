/**
 * Client-safe rules for the Argument Lab (Toulmin-inspired, never a rigid template).
 * Origins keep the user's words apart from AI inferences and proposals.
 */
import { keepVerbatim } from "@/lib/conversation-export";

export type Lang = "es" | "en";
export type NodeKind = "thesis" | "reason" | "warrant" | "assumption" | "objection" | "response" | "revision";
export type Origin = "user" | "inferred" | "proposed";
export type Relation = "supports" | "objects" | "presupposes" | "justifies" | "limits" | "revises";
/** Who produced the user's text: before help, with help, revising, or applying alone. */
export type Stage = "initial" | "assisted" | "revision" | "independent";

export type ArgNode = {
  id: string;
  kind: NodeKind;
  text: string;
  origin: Origin;
  confirmed?: boolean;
  source?: string; // verbatim fragment of the user's message, when it exists
  author?: string; // philosopher id for confrontation objections
  stage?: Stage;
};
export type Edge = { from: string; to: string; relation: Relation };
export type Closing = { initial: string; examined: string; keep: string; missing: string };
export type Transfer = { case: string; explanation: string; answer: string; revealed: boolean };
export type LabDoc = { nodes: ArgNode[]; edges: Edge[]; closing: Closing; transfer: Transfer | null; aiUsed: boolean };

export const KINDS: NodeKind[] = ["thesis", "reason", "warrant", "assumption", "objection", "response", "revision"];
export const RELATIONS: Relation[] = ["supports", "objects", "presupposes", "justifies", "limits", "revises"];

export const KIND_LABEL: Record<NodeKind, Record<Lang, string>> = {
  thesis: { es: "Tesis", en: "Thesis" },
  reason: { es: "Razón / dato", en: "Reason / data" },
  warrant: { es: "Garantía", en: "Warrant" },
  assumption: { es: "Supuesto", en: "Assumption" },
  objection: { es: "Objeción", en: "Objection" },
  response: { es: "Respuesta", en: "Response" },
  revision: { es: "Revisión / alcance", en: "Revision / scope" },
};
export const RELATION_LABEL: Record<Relation, Record<Lang, string>> = {
  supports: { es: "APOYA", en: "SUPPORTS" },
  objects: { es: "OBJETA", en: "OBJECTS" },
  presupposes: { es: "PRESUPONE", en: "PRESUPPOSES" },
  justifies: { es: "JUSTIFICA", en: "JUSTIFIES" },
  limits: { es: "LIMITA", en: "LIMITS" },
  revises: { es: "REVISA", en: "REVISES" },
};
export const ORIGIN_LABEL: Record<Origin, Record<Lang, string>> = {
  user: { es: "Expresado por ti", en: "Expressed by you" },
  inferred: { es: "Inferido por la IA", en: "Inferred by AI" },
  proposed: { es: "Propuesto por la IA", en: "Proposed by AI" },
};

export const emptyDoc = (): LabDoc => ({
  nodes: [],
  edges: [],
  closing: { initial: "", examined: "", keep: "", missing: "" },
  transfer: null,
  aiUsed: false,
});

export function defaultRelation(kind: NodeKind): Relation {
  switch (kind) {
    case "reason":
      return "supports";
    case "warrant":
      return "justifies";
    case "assumption":
      return "presupposes";
    case "objection":
    case "response":
      return "objects";
    case "revision":
      return "revises";
    default:
      return "supports";
  }
}

let seq = 0;
export const newId = () => `n${Date.now().toString(36)}${(seq++).toString(36)}`;

export function thesisOf(doc: LabDoc) {
  return doc.nodes.find((n) => n.kind === "thesis");
}

/** Default target: responses answer the latest objection; everything else points at the thesis. */
export function defaultTarget(doc: LabDoc, kind: NodeKind): string | undefined {
  if (kind === "thesis") return undefined;
  if (kind === "response") {
    const objs = doc.nodes.filter((n) => n.kind === "objection");
    const last = objs[objs.length - 1];
    if (last) return last.id;
  }
  return thesisOf(doc)?.id;
}

export function addNode(doc: LabDoc, node: Omit<ArgNode, "id">, target?: string): LabDoc {
  const n: ArgNode = { ...node, id: newId() };
  const to = target ?? defaultTarget(doc, n.kind);
  const edges = to && to !== n.id ? [...doc.edges, { from: n.id, to, relation: defaultRelation(n.kind) }] : doc.edges;
  return { ...doc, nodes: [...doc.nodes, n], edges };
}

export function removeNode(doc: LabDoc, id: string): LabDoc {
  return { ...doc, nodes: doc.nodes.filter((n) => n.id !== id), edges: doc.edges.filter((e) => e.from !== id && e.to !== id) };
}

export function updateNode(doc: LabDoc, id: string, patch: Partial<ArgNode>): LabDoc {
  return { ...doc, nodes: doc.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)) };
}

export function moveNode(doc: LabDoc, id: string, dir: -1 | 1): LabDoc {
  const i = doc.nodes.findIndex((n) => n.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= doc.nodes.length) return doc;
  const nodes = doc.nodes.slice();
  const a = nodes[i]!;
  nodes[i] = nodes[j]!;
  nodes[j] = a;
  return { ...doc, nodes };
}

/** Replaces the outgoing link of a node (one main link per node keeps the map readable). */
export function setLink(doc: LabDoc, from: string, to: string | null, relation: Relation): LabDoc {
  const rest = doc.edges.filter((e) => e.from !== from);
  return { ...doc, edges: to && to !== from ? [...rest, { from, to, relation }] : rest };
}

/** "user" origin is kept only when its source is verbatim in the user's messages; otherwise it is an inference. */
export function verifyOrigins(nodes: ArgNode[], userTexts: string[]): ArgNode[] {
  return nodes.map((n) => {
    if (n.origin !== "user") return n;
    const src = (n.source ?? n.text).trim();
    return keepVerbatim([src], userTexts).length ? { ...n, source: src } : { ...n, origin: "inferred", confirmed: false };
  });
}

export type Difficulty = { code: string; nodeId?: string };

/** Signals, never verdicts: nothing is declared false, no fallacy is diagnosed with certainty. */
export function difficulties(doc: LabDoc): Difficulty[] {
  const out: Difficulty[] = [];
  const thesis = thesisOf(doc);
  if (!thesis) return [{ code: "no_thesis" }];
  const into = (id: string, kinds: NodeKind[]) =>
    doc.edges.filter((e) => e.to === id).some((e) => kinds.includes(doc.nodes.find((n) => n.id === e.from)?.kind ?? "thesis"));
  if (!into(thesis.id, ["reason"])) out.push({ code: "no_reasons", nodeId: thesis.id });
  else if (!doc.nodes.some((n) => n.kind === "warrant")) out.push({ code: "no_warrant", nodeId: thesis.id });
  if (/\b(todos|todas|siempre|nunca|nadie|ningún|ninguna|all|always|never|nobody|everyone|every)\b/i.test(thesis.text))
    out.push({ code: "overgeneralization", nodeId: thesis.id });
  for (const n of doc.nodes) {
    if (n.kind === "objection" && !into(n.id, ["response", "revision"])) out.push({ code: "unanswered_objection", nodeId: n.id });
    if (n.kind === "assumption" && n.origin !== "user" && !n.confirmed) out.push({ code: "debatable_assumption", nodeId: n.id });
  }
  return out;
}

export const DIFFICULTY_LABEL: Record<string, Record<Lang, string>> = {
  no_thesis: { es: "Aún no hay una tesis.", en: "There is no thesis yet." },
  no_reasons: { es: "Esta conclusión necesita mayor justificación.", en: "This conclusion needs more justification." },
  no_warrant: { es: "Posible garantía no explicitada: ¿qué conecta tus razones con la tesis?", en: "Possible unstated warrant: what links your reasons to the thesis?" },
  overgeneralization: { es: "Posible generalización excesiva.", en: "Possible overgeneralization." },
  unanswered_objection: { es: "Existe una objeción pertinente sin respuesta.", en: "There is a relevant objection without a response." },
  debatable_assumption: { es: "Posible supuesto no explicitado: confírmalo o recházalo.", en: "Possible unstated assumption: confirm or reject it." },
};

/** Counts the user's own productions by stage, never by number of messages. */
export function productionSummary(doc: LabDoc): Record<Stage, number> {
  const c: Record<Stage, number> = { initial: 0, assisted: 0, revision: 0, independent: 0 };
  for (const n of doc.nodes) if (n.origin === "user" && n.stage) c[n.stage]++;
  if (Object.values(doc.closing).some((v) => v.trim())) c.revision++;
  if (doc.transfer?.answer.trim()) c.independent++;
  return c;
}

export function labToMarkdown(doc: LabDoc, title: string, question: string, lang: Lang, nameOf: (id: string) => string) {
  const L = lang === "es"
    ? { q: "Pregunta", map: "Mapa argumentativo", close: "Cierre", init: "Mi tesis inicial", ex: "Lo que examiné", keep: "Lo que mantengo o cambio", miss: "Lo que falta saber", tr: "Caso de transferencia", ans: "Mi respuesta", exp: "Explicación" }
    : { q: "Question", map: "Argument map", close: "Closing", init: "My initial thesis", ex: "What I examined", keep: "What I keep or change", miss: "What I still need to know", tr: "Transfer case", ans: "My answer", exp: "Explanation" };
  const out = [`# ${title || L.map}`];
  if (question) out.push(`**${L.q}:** ${question}`);
  out.push(`## ${L.map}`);
  for (const n of doc.nodes) {
    const e = doc.edges.find((x) => x.from === n.id);
    const target = e ? doc.nodes.find((x) => x.id === e.to) : undefined;
    const rel = e && target ? ` — *${RELATION_LABEL[e.relation][lang]} → ${KIND_LABEL[target.kind][lang]}*` : "";
    const who = n.author ? ` · ${nameOf(n.author)}` : "";
    out.push(`- **${KIND_LABEL[n.kind][lang]}** (${ORIGIN_LABEL[n.origin][lang]}${who}): ${n.text}${rel}`);
  }
  const c = doc.closing;
  if (Object.values(c).some((v) => v.trim())) {
    out.push(`## ${L.close}`, `**${L.init}:** ${c.initial}`, `**${L.ex}:** ${c.examined}`, `**${L.keep}:** ${c.keep}`, `**${L.miss}:** ${c.missing}`);
  }
  if (doc.transfer) {
    out.push(`## ${L.tr}`, doc.transfer.case);
    if (doc.transfer.answer) out.push(`**${L.ans}:** ${doc.transfer.answer}`);
    if (doc.transfer.revealed) out.push(`**${L.exp}:** ${doc.transfer.explanation}`);
  }
  return out.join("\n\n");
}

export function parseDoc(raw: unknown): LabDoc {
  const d = (raw ?? {}) as Partial<LabDoc>;
  const base = emptyDoc();
  return {
    nodes: Array.isArray(d.nodes) ? d.nodes : [],
    edges: Array.isArray(d.edges) ? d.edges : [],
    closing: { ...base.closing, ...(d.closing ?? {}) },
    transfer: d.transfer ?? null,
    aiUsed: !!d.aiUsed,
  };
}
