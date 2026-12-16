/**
 * Critical-thinking rubrics, aligned activities and the A–D instrument forms.
 * Client-safe: pure rules shared by the editor, exports and the server.
 * The rubric is a local instrument pending calibration; it never grades students here.
 */
import type { Lang } from "./model";
import { uid } from "./model";

type L = { es: string; en: string };

export const CT_DIMENSIONS = ["concepts", "coherence", "evidence", "objections", "transfer", "metacognition"] as const;
export type CtDimension = (typeof CT_DIMENSIONS)[number];

export const CT_DIMENSION_LABELS: Record<CtDimension, { letter: string; name: L; scope: L }> = {
  concepts: { letter: "A", name: { es: "Comprensión conceptual", en: "Conceptual understanding" }, scope: { es: "Distinguir y aplicar conceptos relevantes.", en: "Distinguish and apply relevant concepts." } },
  coherence: { letter: "B", name: { es: "Coherencia e inferencia", en: "Coherence and inference" }, scope: { es: "Conectar razones con conclusiones mediante garantías defendibles.", en: "Connect reasons to conclusions through defensible warrants." } },
  evidence: { letter: "C", name: { es: "Evaluación de evidencia", en: "Evaluating evidence" }, scope: { es: "Seleccionar, interpretar y delimitar evidencia pertinente.", en: "Select, interpret and bound relevant evidence." } },
  objections: { letter: "D", name: { es: "Supuestos y objeciones", en: "Assumptions and objections" }, scope: { es: "Reconocer premisas, reconstruir objeciones y responder a ellas.", en: "Recognise premises, reconstruct objections and answer them." } },
  transfer: { letter: "E", name: { es: "Transferencia", en: "Transfer" }, scope: { es: "Aplicar lo aprendido a un caso nuevo, ajustando el criterio cuando cambian los hechos.", en: "Apply what was learned to a new case, adjusting the criterion when facts change." } },
  metacognition: { letter: "F", name: { es: "Metacognición", en: "Metacognition" }, scope: { es: "Reconocer qué modificó o confirmó el propio juicio y qué evidencia podría cambiarlo.", en: "Recognise what changed or confirmed one's judgment and what evidence could change it again." } },
};

export const CT_LEVELS = [1, 2, 3, 4] as const;
export type CtLevel = (typeof CT_LEVELS)[number];
export const CT_LEVEL_LABELS: Record<CtLevel, L> = {
  1: { es: "Inicial", en: "Initial" },
  2: { es: "En desarrollo", en: "Developing" },
  3: { es: "Competente", en: "Competent" },
  4: { es: "Avanzado", en: "Advanced" },
};
/** "NO" is not zero: it never enters a score. */
export const NOT_OBSERVABLE: L = { es: "NO — No observable", en: "NO — Not observable" };

/** Ways evidence can be missing; none of them is equivalent to level 1. */
export const ABSENCE_KINDS = ["by_design", "omitted", "absent", "incomplete"] as const;
export type AbsenceKind = (typeof ABSENCE_KINDS)[number];
export const ABSENCE_LABELS: Record<AbsenceKind, L> = {
  by_design: { es: "No observable por diseño", en: "Not observable by design" },
  omitted: { es: "Respuesta entregada que omite un requisito", en: "Submitted response omitting a requirement" },
  absent: { es: "Entrega ausente", en: "No submission" },
  incomplete: { es: "Respuesta incompleta", en: "Incomplete response" },
};

const ANCHORS: Record<CtDimension, Record<CtLevel, L>> = {
  concepts: {
    1: { es: "Confunde dos criterios relevantes.", en: "Confuses two relevant criteria." },
    2: { es: "Los nombra, pero los aplica indistintamente.", en: "Names them but applies them interchangeably." },
    3: { es: "Distingue ambos y utiliza el pertinente.", en: "Distinguishes both and uses the relevant one." },
    4: { es: "Explica un caso límite que modifica la aplicación.", en: "Explains a borderline case that changes the application." },
  },
  coherence: {
    1: { es: "Presenta una conclusión sin razón pertinente.", en: "States a conclusion without a relevant reason." },
    2: { es: "Ofrece una razón relacionada, pero deja implícita una inferencia crucial.", en: "Offers a related reason but leaves a crucial inference implicit." },
    3: { es: "Conecta razón y conclusión mediante una garantía defendible.", en: "Connects reason and conclusion through a defensible warrant." },
    4: { es: "Delimita cuándo esa garantía pierde fuerza.", en: "Specifies when that warrant loses force." },
  },
  evidence: {
    1: { es: "Afirma algo incompatible con los materiales o sin respaldo.", en: "Claims something incompatible with the materials or unsupported." },
    2: { es: "Cita un dato sin valorar su pertinencia.", en: "Cites a datum without weighing its relevance." },
    3: { es: "Utiliza un dato pertinente e interpreta su alcance.", en: "Uses a relevant datum and interprets its scope." },
    4: { es: "Contrasta fuentes y ajusta la certeza de su conclusión según sus límites.", en: "Contrasts sources and adjusts the certainty of the conclusion to their limits." },
  },
  objections: {
    1: { es: "Ignora una objeción disponible en la tarea.", en: "Ignores an objection available in the task." },
    2: { es: "Menciona un desacuerdo sin formular su razón.", en: "Mentions a disagreement without stating its reason." },
    3: { es: "Reconstruye una objeción pertinente y responde a ella.", en: "Reconstructs a relevant objection and answers it." },
    4: { es: "Identifica el supuesto decisivo y responde a la versión más fuerte de la objeción.", en: "Identifies the decisive assumption and answers the strongest version of the objection." },
  },
  transfer: {
    1: { es: "Repite la solución anterior pese al cambio de hechos.", en: "Repeats the previous solution despite the changed facts." },
    2: { es: "Reconoce un parecido, pero aplica mecánicamente el criterio anterior.", en: "Recognises a similarity but applies the previous criterion mechanically." },
    3: { es: "Aplica el principio al caso nuevo, ajustándolo a los hechos.", en: "Applies the principle to the new case, adjusting it to the facts." },
    4: { es: "Explica dónde deja de ser análogo y formula una nueva condición.", en: "Explains where the analogy breaks and states a new condition." },
  },
  metacognition: {
    1: { es: "Describe su postura sin explicar su revisión.", en: "Describes the position without explaining the revision." },
    2: { es: "Afirma que cambió o se reafirmó con una razón genérica.", en: "Says it changed or held with a generic reason." },
    3: { es: "Identifica el dato u objeción que justificó mantener o modificar el juicio.", en: "Identifies the datum or objection that justified keeping or changing the judgment." },
    4: { es: "Precisa la incertidumbre restante y qué evidencia modificaría nuevamente el juicio.", en: "States the remaining uncertainty and what evidence would change the judgment again." },
  },
};

export const OPERATIONS = ["define", "analyze", "infer", "evaluate_evidence", "argue", "object", "transfer"] as const;
export type Operation = (typeof OPERATIONS)[number];
export const OPERATION_LABELS: Record<Operation, L> = {
  define: { es: "Definir", en: "Define" },
  analyze: { es: "Analizar", en: "Analyse" },
  infer: { es: "Inferir", en: "Infer" },
  evaluate_evidence: { es: "Evaluar evidencia", en: "Evaluate evidence" },
  argue: { es: "Argumentar", en: "Argue" },
  object: { es: "Objetar", en: "Object" },
  transfer: { es: "Transferir", en: "Transfer" },
};
/** Dimensions an operation can genuinely make observable. */
export const OPERATION_DIMENSIONS: Record<Operation, CtDimension[]> = {
  define: ["concepts"],
  analyze: ["concepts", "coherence"],
  infer: ["coherence", "evidence"],
  evaluate_evidence: ["evidence", "coherence"],
  argue: ["coherence", "evidence", "objections"],
  object: ["objections", "coherence"],
  transfer: ["transfer", "concepts"],
};

export type RubricRow = {
  dimension: CtDimension;
  criterion: string;
  descriptors: Record<"1" | "2" | "3" | "4", string>;
  examples: string;
};
export type CtActivity = {
  objective: string;
  operation: Operation;
  prompt: string;
  caseText: string;
  product: string;
  minutes: number;
  /** Where in the response each dimension can be observed (teacher-only). */
  evidence: string;
  expected: string;
};
export const MOMENTS = ["pretest", "posttest", "deferred", "practice"] as const;
export type Moment = (typeof MOMENTS)[number];
export const MOMENT_LABELS: Record<Moment, L> = {
  pretest: { es: "Pretest", en: "Pre-test" },
  posttest: { es: "Postest", en: "Post-test" },
  deferred: { es: "Medición diferida", en: "Deferred measurement" },
  practice: { es: "Práctica", en: "Practice" },
};
/** Documentation of a planned application — protocol only, never student data. */
export type CtApplication = {
  id: string;
  group: string;
  sequence: string;
  form: FormId | "";
  moment: Moment;
  date: string;
  minutes: number;
  aids: string;
  adaptations: string;
  rubricVersion: string;
  scoring: string;
};
export type CtContent = {
  transfer?: TransferPlan;
  rubric: RubricRow[];
  activity: CtActivity;
  form: FormId | null;
  /** Reserved instruments never print a student copy unless the teacher administers them. */
  reserved: boolean;
  applications: CtApplication[];
};

export function defaultRow(d: CtDimension, lang: Lang): RubricRow {
  const a = ANCHORS[d];
  return {
    dimension: d,
    criterion: CT_DIMENSION_LABELS[d].scope[lang],
    descriptors: { "1": a[1][lang], "2": a[2][lang], "3": a[3][lang], "4": a[4][lang] },
    examples: "",
  };
}

export const DECISION_PROMPT: L = {
  es: "Recomienda una decisión. Identifica el criterio que utilizarás, incorpora al menos un antecedente del expediente, explica cómo apoya tu conclusión y responde a la mejor objeción. Indica qué dato adicional podría cambiar tu juicio.",
  en: "Recommend a decision. Identify the criterion you will use, include at least one item from the case file, explain how it supports your conclusion and answer the best objection. State what additional datum could change your judgment.",
};

export function emptyActivity(lang: Lang): CtActivity {
  return {
    objective: "",
    operation: "argue",
    prompt: DECISION_PROMPT[lang],
    caseText: "",
    product: lang === "es" ? "Respuesta escrita" : "Written response",
    minutes: 15,
    evidence: "",
    expected: "",
  };
}

export function newContent(lang: Lang, dims: readonly CtDimension[] = ["coherence", "evidence", "objections", "metacognition"]): CtContent {
  return { rubric: dims.map((d) => defaultRow(d, lang)), activity: emptyActivity(lang), form: null, reserved: false, applications: [] };
}

/* ───────── Forms A–D ───────── */
export const FORM_IDS = ["A", "B", "C", "D"] as const;
export type FormId = (typeof FORM_IDS)[number];
export type CtForm = { id: FormId; title: L; caseText: L; expected: L; reserved: boolean; restriction: L | null; use: L };

export const FORMS: Record<FormId, CtForm> = {
  A: {
    id: "A",
    title: { es: "Forma A — Biblioteca", en: "Form A — Library" },
    caseText: {
      es: "Una sede solicita ampliar el horario nocturno. En una encuesta voluntaria realizada en horario nocturno, 80 de 100 participantes solicitan una ampliación. Un contador registra 18 visitas por noche durante cuatro semanas. Existen recursos para ampliar el horario o para financiar préstamos remotos.",
      en: "A branch asks to extend its evening hours. In a voluntary survey run during evening hours, 80 of 100 participants ask for an extension. A counter records 18 visits per night over four weeks. There are resources either to extend the hours or to fund remote loans.",
    },
    expected: {
      es: "Reconocer que quienes ya acuden están sobrerrepresentados. Distinguir demanda observada de demanda potencial. Proponer una decisión con cautelas. No hay una única conclusión defendible.",
      en: "Recognise that current visitors are over-represented. Distinguish observed from potential demand. Propose a decision with caveats. There is no single defensible conclusion.",
    },
    reserved: false,
    restriction: null,
    use: { es: "Pretest o postest (contrabalanceada con B)", en: "Pre- or post-test (counterbalanced with B)" },
  },
  B: {
    id: "B",
    title: { es: "Forma B — Tutorías", en: "Form B — Tutoring" },
    caseText: {
      es: "Una institución debe elegir entre ampliar tutorías presenciales o cupos remotos. En una consulta voluntaria a asistentes, 60 de 75 prefieren presencial. Hubo 15 asistentes por sesión durante cuatro semanas. Se desconocen las barreras de transporte de quienes no participaron.",
      en: "An institution must choose between expanding in-person tutoring or remote places. In a voluntary poll of attendees, 60 of 75 prefer in person. There were 15 attendees per session over four weeks. The transport barriers of those who did not take part are unknown.",
    },
    expected: {
      es: "Distinguir preferencias de usuarios actuales de necesidades de quienes no asisten. Reconocer límites de selección. Proponer evidencia adicional.",
      en: "Distinguish current users' preferences from the needs of non-attendees. Recognise selection limits. Propose additional evidence.",
    },
    reserved: false,
    restriction: null,
    use: { es: "Pretest o postest (contrabalanceada con A)", en: "Pre- or post-test (counterbalanced with A)" },
  },
  C: {
    id: "C",
    title: { es: "Forma C — Transferencia reservada", en: "Form C — Reserved transfer" },
    caseText: {
      es: "Un municipio debe decidir entre ampliar una ruta de autobús o financiar transporte a demanda. Entre usuarios del autobús, 72 de 90 encuestados solicitan ampliación. Existen asientos sin ocupar en seis mediciones. No se entrevistó a personas de barrios fuera de la ruta.",
      en: "A municipality must decide between extending a bus route or funding on-demand transport. Among bus users, 72 of 90 respondents ask for the extension. There are empty seats in six measurements. People from neighbourhoods outside the route were not interviewed.",
    },
    expected: {
      es: "Aplicar el principio de sesgo de selección a un ámbito diferente. Distinguir demanda actual de demanda potencial.",
      en: "Apply the selection-bias principle to a different domain. Distinguish current from potential demand.",
    },
    reserved: true,
    restriction: {
      es: "Mantener reservada cuando forme parte de un instrumento formal. No mostrarla como ejemplo resuelto a estudiantes.",
      en: "Keep reserved when part of a formal instrument. Never show it to students as a worked example.",
    },
    use: { es: "Transferencia", en: "Transfer" },
  },
  D: {
    id: "D",
    title: { es: "Forma D — Evaluación diferida", en: "Form D — Deferred assessment" },
    caseText: {
      es: "Una clínica docente debe distribuir horas entre atención presencial y remota. Entre 60 usuarios de videollamada, 48 prefieren ampliar la atención remota. Existen registros de ausencias presenciales, pero no de sus motivos.",
      en: "A teaching clinic must split hours between in-person and remote care. Among 60 video-call users, 48 prefer expanding remote care. There are records of in-person absences, but not of their reasons.",
    },
    expected: {
      es: "Evaluar la representatividad de la fuente. Considerar alternativas. Identificar evidencia adicional.",
      en: "Evaluate the source's representativeness. Consider alternatives. Identify additional evidence.",
    },
    reserved: true,
    restriction: {
      es: "Reservar para una medición diferida (orientativamente 2–4 semanas después). No publicar soluciones.",
      en: "Reserve for a deferred measurement (roughly 2–4 weeks later). Never publish solutions.",
    },
    use: { es: "Medición diferida", en: "Deferred measurement" },
  },
};

export function contentFromForm(id: FormId, lang: Lang): CtContent {
  const f = FORMS[id];
  const dims: CtDimension[] = id === "C" ? ["transfer", "evidence", "coherence"] : ["evidence", "coherence", "objections", "metacognition"];
  const c = newContent(lang, dims);
  return {
    ...c,
    form: id,
    reserved: f.reserved,
    activity: { ...c.activity, operation: id === "C" ? "transfer" : "evaluate_evidence", caseText: f.caseText[lang], expected: f.expected[lang] },
  };
}

/** Counterbalanced pre/post sequences with forms A and B; assignment stays with the teacher's protocol. */
export function counterbalanced(): { sequence: string; pre: FormId; post: FormId }[] {
  return [
    { sequence: "1", pre: "A", post: "B" },
    { sequence: "2", pre: "B", post: "A" },
  ];
}

export function newApplication(lang: Lang, partial: Partial<CtApplication> = {}): CtApplication {
  return {
    id: uid("ap"),
    group: "",
    sequence: "",
    form: "",
    moment: "pretest",
    date: "",
    minutes: 15,
    aids: lang === "es" ? "Sin ayuda" : "No aids",
    adaptations: "",
    rubricVersion: "",
    scoring: "",
    ...partial,
  };
}

/* ───────── Coercion ───────── */
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown, d = "") => (typeof v === "string" ? v : d);

export function asCritical(v: unknown, lang: Lang = "es"): CtContent {
  const base = newContent(lang, []);
  if (!isObj(v)) return newContent(lang);
  const rubric: RubricRow[] = Array.isArray(v["rubric"])
    ? v["rubric"].flatMap((r): RubricRow[] => {
        if (!isObj(r) || !CT_DIMENSIONS.includes(r["dimension"] as CtDimension)) return [];
        const d = r["dimension"] as CtDimension;
        const def = defaultRow(d, lang);
        const ds = isObj(r["descriptors"]) ? r["descriptors"] : {};
        return [{
          dimension: d,
          criterion: str(r["criterion"], def.criterion),
          descriptors: { "1": str(ds["1"], def.descriptors["1"]), "2": str(ds["2"], def.descriptors["2"]), "3": str(ds["3"], def.descriptors["3"]), "4": str(ds["4"], def.descriptors["4"]) },
          examples: str(r["examples"]),
        }];
      })
    : [];
  const a = isObj(v["activity"]) ? v["activity"] : {};
  const op = OPERATIONS.includes(a["operation"] as Operation) ? (a["operation"] as Operation) : "argue";
  const form = FORM_IDS.includes(v["form"] as FormId) ? (v["form"] as FormId) : null;
  const apps: CtApplication[] = Array.isArray(v["applications"])
    ? v["applications"].filter(isObj).map((x) => ({
        ...newApplication(lang),
        id: str(x["id"], uid("ap")),
        group: str(x["group"]),
        sequence: str(x["sequence"]),
        form: FORM_IDS.includes(x["form"] as FormId) ? (x["form"] as FormId) : "",
        moment: MOMENTS.includes(x["moment"] as Moment) ? (x["moment"] as Moment) : "practice",
        date: str(x["date"]),
        minutes: typeof x["minutes"] === "number" ? x["minutes"] : 15,
        aids: str(x["aids"]),
        adaptations: str(x["adaptations"]),
        rubricVersion: str(x["rubricVersion"]),
        scoring: str(x["scoring"]),
      }))
    : [];
  return {
    rubric,
    activity: {
      ...base.activity,
      objective: str(a["objective"]),
      operation: op,
      prompt: str(a["prompt"], base.activity.prompt),
      caseText: str(a["caseText"]),
      product: str(a["product"], base.activity.product),
      minutes:
        typeof a["minutes"] === "number" && a["minutes"] > 0 ? Math.min(600, a["minutes"]) : 15,
      evidence: str(a["evidence"]),
      expected: str(a["expected"]),
    },
    form,
    reserved: v["reserved"] === true || (form !== null && FORMS[form].reserved),
    applications: apps,
    ...(!form && isObj(v.transfer) ? { transfer: transferPlan(lang, v.transfer) } : {}),
  };
}

/* ───────── Alignment: objective → prompt → product → criterion → evidence ───────── */
export type AlignmentIssue = { code: "no_objective" | "no_prompt" | "no_product" | "no_criteria" | "no_evidence" | "unobservable" | "no_case"; dimension?: CtDimension };

/** Signals for the teacher, never a validity verdict: a rubric alone never makes an activity valid. */
export function alignmentIssues(c: CtContent): AlignmentIssue[] {
  const out: AlignmentIssue[] = [];
  const a = c.activity;
  if (!a.objective.trim()) out.push({ code: "no_objective" });
  if (!a.prompt.trim()) out.push({ code: "no_prompt" });
  if (!a.product.trim()) out.push({ code: "no_product" });
  if (!c.transfer && c.rubric.length === 0) out.push({ code: "no_criteria" });
  if (!a.evidence.trim()) out.push({ code: "no_evidence" });
  if ((a.operation === "evaluate_evidence" || a.operation === "transfer") && !a.caseText.trim()) out.push({ code: "no_case" });
  if (c.transfer && (!c.transfer.second.trim() || c.transfer.second.trim() === a.caseText.trim()))
    out.push({ code: "no_case" });
  const allowed = new Set<CtDimension>([...OPERATION_DIMENSIONS[a.operation], "metacognition"]);
  const p = a.prompt.toLowerCase();
  if (/objeci|objection/.test(p)) allowed.add("objections");
  if (/antecedente|dato|evidencia|expediente|evidence|datum|case file/.test(p)) allowed.add("evidence");
  if (/criterio|criterion|concept/.test(p)) allowed.add("concepts");
  if (/conclusi|conclusion|apoya|support/.test(p)) allowed.add("coherence");
  if (c.form === "C" || /caso nuevo|new case/.test(p)) allowed.add("transfer");
  for (const r of c.rubric) if (!allowed.has(r.dimension)) out.push({ code: "unobservable", dimension: r.dimension });
  return out;
}

export const ALIGNMENT_TEXT: Record<AlignmentIssue["code"], L> = {
  no_objective: { es: "Falta el objetivo: ¿qué debe demostrar el estudiante?", en: "Missing objective: what must the student demonstrate?" },
  no_prompt: { es: "Falta la consigna.", en: "Missing prompt." },
  no_product: { es: "Falta el producto observable.", en: "Missing observable product." },
  no_criteria: { es: "La rúbrica no tiene dimensiones.", en: "The rubric has no dimensions." },
  no_evidence: { es: "Indica dónde se observará cada dimensión en la respuesta.", en: "State where each dimension will be observed in the response." },
  no_case: { es: "Esta operación necesita un caso o expediente.", en: "This operation needs a case or case file." },
  unobservable: { es: "La consigna no ofrece una oportunidad clara de observar esta dimensión; considera quitarla o ajustar la consigna.", en: "The prompt gives no clear opportunity to observe this dimension; consider removing it or adjusting the prompt." },
};

/**
 * Summary of a set of ratings: "NO" and absences are excluded, never counted as zero or level 1.
 * Used only to preview how the rubric behaves; Kionas stores no student ratings.
 */
export type Rating = CtLevel | "NO" | AbsenceKind;
export function summarize(ratings: Partial<Record<CtDimension, Rating>>): { scored: number; mean: number | null; excluded: CtDimension[] } {
  const vals: number[] = [];
  const excluded: CtDimension[] = [];
  for (const d of CT_DIMENSIONS) {
    const r = ratings[d];
    if (r === undefined) continue;
    if (typeof r === "number") vals.push(r);
    else excluded.push(d);
  }
  return { scored: vals.length, mean: vals.length ? Math.round((vals.reduce((s, x) => s + x, 0) / vals.length) * 100) / 100 : null, excluded };
}

/* ───────── Markdown ───────── */
const T = (lang: Lang, es: string, en: string) => (lang === "es" ? es : en);
const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\n+/g, " ");

export function rubricTable(c: CtContent, lang: Lang): string[] {
  if (!c.transfer && c.rubric.length === 0) return [];
  const out = [
    `| ${T(lang, "Dimensión", "Dimension")} | 1 · ${CT_LEVEL_LABELS[1][lang]} | 2 · ${CT_LEVEL_LABELS[2][lang]} | 3 · ${CT_LEVEL_LABELS[3][lang]} | 4 · ${CT_LEVEL_LABELS[4][lang]} |`,
    "|---|---|---|---|---|",
  ];
  if (c.transfer) {
    for (const row of c.transfer.rows) {
      const badge = row.noEvidence ? T(lang, " · Sin evidencia", " · No evidence") : "";
      out.push("| **" + cell(row.name + badge) + "** | " + row.levels.map(cell).join(" | ") + " |");
    }
    return out;
  }
  for (const r of c.rubric) {
    const L = CT_DIMENSION_LABELS[r.dimension];
    out.push(`| **${L.letter}. ${cell(L.name[lang])}** — ${cell(r.criterion)} | ${cell(r.descriptors["1"])} | ${cell(r.descriptors["2"])} | ${cell(r.descriptors["3"])} | ${cell(r.descriptors["4"])} |`);
  }
  return out;
}

/** Teacher copy: everything. Student copy: prompt, case, time and product only — never rubric anchors, expected operation or evidence notes. */
export function criticalToMarkdown(c: CtContent, lang: Lang, variant: "teacher" | "student"): string[] {
  const a = c.activity;
  const out: string[] = [];
  if (variant === "teacher" && c.form) out.push(`> ${FORMS[c.form].title[lang]}${c.reserved ? ` · ${T(lang, "INSTRUMENTO RESERVADO", "RESERVED INSTRUMENT")}` : ""}`);
  out.push(`## ${T(lang, "Actividad", "Activity")}`);
  out.push(`*${T(lang, "Tiempo orientativo", "Suggested time")}: ${a.minutes} min · ${T(lang, "Producto", "Product")}: ${a.product}*`);
  if (c.transfer) {
    out.push(
      "### " + T(lang, "Caso inicial", "Initial case"),
      a.caseText.trim(),
      "### " + T(lang, "Caso de transferencia", "Transfer case"),
      c.transfer.second.trim(),
    );
  } else if (a.caseText.trim()) out.push(`### ${T(lang, "Caso", "Case")}`, a.caseText.trim());
  out.push(`### ${T(lang, "Consigna", "Prompt")}`, a.prompt.trim());
  if (variant === "student") return out;
  out.push(`## ${T(lang, "Alineación", "Alignment")}`);
  out.push(`- **${T(lang, "Objetivo", "Objective")}:** ${a.objective || "—"}`);
  out.push(`- **${T(lang, "Operación intelectual", "Intellectual operation")}:** ${OPERATION_LABELS[a.operation][lang]}`);
  if (a.evidence.trim()) out.push(`- **${T(lang, "Dónde se observa", "Where it is observed")}:** ${a.evidence}`);
  if (a.expected.trim()) out.push(`- **${T(lang, "Operación esperada", "Expected operation")}:** ${a.expected}`);
  out.push(`## ${T(lang, "Rúbrica de pensamiento crítico", "Critical-thinking rubric")}`);
  out.push(rubricTable(c, lang).join("\n"));
  if (c.transfer?.observation.trim())
    out.push(
      "### " + T(lang, "Observación docente", "Teacher observation"),
      c.transfer.observation.trim(),
    );
  const ex = c.rubric.filter((r) => r.examples.trim());
  if (ex.length) {
    out.push(`### ${T(lang, "Ejemplos de desempeño", "Performance examples")}`);
    for (const r of ex) out.push(`- **${CT_DIMENSION_LABELS[r.dimension].name[lang]}:** ${r.examples}`);
  }
  out.push(
    `**${NOT_OBSERVABLE[lang]}:** ${T(lang, "no equivale a cero ni a nivel 1. Registra por separado", "is not zero or level 1. Record separately")}: ${ABSENCE_KINDS.map((k) => ABSENCE_LABELS[k][lang]).join(" · ")}.`,
  );
  if (c.applications.length) {
    out.push(`## ${T(lang, "Plan de aplicación", "Application plan")}`);
    const rows: string[] = [];
    rows.push(`| ${T(lang, "Grupo", "Group")} | ${T(lang, "Secuencia", "Sequence")} | ${T(lang, "Forma", "Form")} | ${T(lang, "Momento", "Moment")} | ${T(lang, "Fecha", "Date")} | Min | ${T(lang, "Ayudas", "Aids")} | ${T(lang, "Adaptaciones", "Adaptations")} | ${T(lang, "Versión rúbrica", "Rubric version")} | ${T(lang, "Corrección", "Scoring")} |`);
    rows.push("|---|---|---|---|---|---|---|---|---|---|");
    for (const p of c.applications)
      rows.push(`| ${cell(p.group)} | ${cell(p.sequence)} | ${p.form} | ${MOMENT_LABELS[p.moment][lang]} | ${cell(p.date)} | ${p.minutes} | ${cell(p.aids)} | ${cell(p.adaptations)} | ${cell(p.rubricVersion)} | ${cell(p.scoring)} |`);
    out.push(rows.join("\n"));
    out.push(`*${T(lang, "Registrar mediciones pre/post no permite inferir un efecto causal por sí solo.", "Recording pre/post measurements does not on its own support a causal inference.")}*`);
  }
  out.push(`*${T(lang, "Rúbrica local inspirada en tradiciones de pensamiento crítico y metacognición; pendiente de calibración y validación. No ha sido validada por Paul y Elder ni por Halpern.", "Local rubric inspired by critical-thinking and metacognition traditions; pending calibration and validation. Not validated by Paul and Elder or Halpern.")}*`);
  return out;
}

// Class transfer is a distinct instrument. Do not reinterpret A–D dimensions.
const transferRows = {
 es: [
 ["Claridad","Afirma algo sin definir la idea central.","Nombra la idea central, pero deja términos ambiguos.","Define la idea central y la ilustra con un ejemplo.","Distingue dos interpretaciones y explica cuál utiliza."],
 ["Precisión","Generaliza sin delimitar el alcance.","Menciona una condición sin explicar su efecto.","Delimita a quién y en qué circunstancias se aplica su criterio.","Identifica una excepción y ajusta el alcance de la afirmación."],
 ["Relevancia","Cita un dato ajeno a la decisión.","Cita un dato pertinente sin conectarlo con la tesis.","Explica por qué el dato respalda su decisión.","Distingue entre datos decisivos y accesorios y justifica la selección."],
 ["Profundidad","Repite el problema sin examinar sus supuestos.","Identifica un supuesto o una consecuencia.","Explica cómo el supuesto afecta la decisión.","Contrasta consecuencias y examina un supuesto alternativo en el segundo caso."],
 ["Lógica","Concluye sin aportar razones.","Ofrece una razón sin mostrar cómo se sigue la conclusión.","Conecta premisas y conclusión mediante una regla explícita.","Prueba la regla en ambos casos y justifica cualquier diferencia."],
 ["Humildad epistémica","Ignora la objeción presentada.","Reconoce la objeción sin analizarla.","Explica qué parte de su argumento cuestiona la objeción.","Revisa o defiende su postura con razones y señala qué evidencia podría cambiarla."],
 ],
 en: [
 ["Clarity","Makes a claim without defining its central idea.","Names the idea but leaves key terms ambiguous.","Defines the idea and gives an example.","Distinguishes two interpretations and explains the chosen one."],
 ["Precision","Generalizes without limits.","Mentions a condition without explaining its effect.","Specifies who is affected and under what conditions.","Identifies an exception and adjusts the scope of the claim."],
 ["Relevance","Cites an unrelated detail.","Names a relevant detail without connecting it to the claim.","Explains why the detail supports the decision.","Distinguishes decisive facts from incidental details and explains the choice."],
 ["Depth","Restates the problem without examining assumptions.","Identifies an assumption or consequence.","Explains how an assumption affects the decision.","Weighs competing consequences and tests an alternative assumption in the second case."],
 ["Logic","Gives a conclusion without reasons.","Offers a reason without connecting it to the conclusion.","Connects premises to the conclusion with an explicit rule.","Tests the rule in both cases and justifies differences."],
 ["Epistemic humility","Ignores the stated objection.","Acknowledges the objection without examining it.","Explains which part of the argument is challenged.","Revises or defends the position with reasons and identifies evidence that could change it."],
 ],
};
export type TransferPlan = {
  second: string;
  observation: string;
  rows: { name: string; levels: string[]; noEvidence: boolean }[];
};
function transferPlan(lang:Lang, raw:unknown):TransferPlan {
  const v = isObj(raw) ? raw : {};
  const rows = Array.isArray(v.rows) ? v.rows : [];
  return {
    second:str(v.second), observation:str(v.observation),
    rows:transferRows[lang].map(([name,...defaults],i)=>{
      const row = isObj(rows[i]) ? rows[i] : {};
      const levels = Array.isArray(row.levels) ? row.levels : [];
      return {name,levels:defaults.map((d,j)=>str(levels[j],d)),noEvidence:row.noEvidence===true};
    })
  };
}

export function fromClass(lang:Lang, objective:string, topic:string):CtContent {
  const es=lang==="es";
  const speech=/libertad de expresi[oó]n|freedom of (speech|expression)|free speech/i.test(topic+" "+objective);
  const result = newContent(lang,[]);
  const a=result.activity;
  a.objective=objective.trim() || (es?"Justificar una decisión y contrastarla en un contexto nuevo.":"Justify a decision and test it in a new context.");
  a.operation="transfer";
  a.minutes=25;
  a.product=es?"Dos decisiones justificadas y una comparación":"Two justified decisions and a comparison";
  a.caseText=speech
    ? (es?"Un colegio exige autorización previa para publicar críticas al reglamento en el diario escolar. La dirección quiere evitar acusaciones falsas. Los editores objetan que la autorización puede silenciar críticas fundadas. ¿Qué regla propondrías?":"A school requires prior approval for criticism of its rules in the student paper. The principal wants to prevent false accusations. Editors object that approval can silence justified criticism. What rule would you propose?")
    : (es?"Un curso debe elegir un criterio para debatir «"+topic+"». La mayoría propone aceptar solo ejemplos del manual. Otra persona objeta que eso excluiría experiencias pertinentes. ¿Qué criterio defenderías?":"A class discussing “"+topic+"” proposes accepting only textbook examples. Someone objects that this would exclude relevant experiences. What criterion would you defend?");
  result.transfer=transferPlan(lang,{second:speech
    ? (es?"Una comunidad digital oculta automáticamente toda publicación que recibe cinco denuncias. Sus moderadores buscan frenar el acoso. Un grupo objeta que se pueden coordinar denuncias para censurar opiniones legítimas. ¿Qué regla propondrías?":"An online community hides any post that receives five reports. Moderators want to reduce harassment. Members object that coordinated reports can silence legitimate views. What rule would you propose?")
    : (es?"Una biblioteca municipal prepara una exposición sobre «"+topic+"». Solo admite testimonios locales. Una asociación objeta que faltan estudios externos que podrían corregir errores. ¿Qué criterio defenderías?":"A public library preparing an exhibit on “"+topic+"” accepts only local accounts. A group objects that outside studies could correct errors. What criterion would you defend?")});
  a.prompt=es?"En cada caso define el concepto central, delimita a quién afecta la regla y justifica tu decisión con un dato pertinente. Explica un supuesto y responde a la objeción. Compara tus decisiones y señala qué evidencia te haría cambiar de opinión.":"In each case define the central concept, specify who the rule affects and justify your decision with a relevant fact. Explain an assumption and respond to the objection. Compare the decisions and identify evidence that could change your mind.";
  a.evidence=es?"Contrasta las razones, el tratamiento de la objeción y el alcance del criterio en ambas respuestas.":"Compare the reasons, responses to objections and scope of the criterion in both answers.";
  a.expected=es?"Aplicar el mismo criterio o justificar su revisión. Una actividad aislada no demuestra progreso ni impacto causal.":"Apply the same criterion or justify revising it. One activity cannot establish progress or causal impact.";
  return result;
}
