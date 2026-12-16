import type { Entry, Block, Mark } from "./course-map";
import type { DocContent, ExamContent, Lang, DocSection } from "./model";

export type Format = "class" | "guide" | "exam";
export type Mode = "classroom" | "home";
export type Setup = {
  subject: string;
  topic: string;
  objective: string;
  question: string;
  source: string;
  age: number;
  lang: Lang;
  format: Format;
};
export type Draft =
  | { format: "exam"; content: ExamContent }
  | { format: "guide" | "class"; content: DocContent };

export function reason(mark: Mark, lang: Lang) {
  const es = lang === "es";
  if (mark.reinforce.trim())
    return (es ? "Refuerzo solicitado · " : "Requested reinforcement · ") + mark.reinforce;
  if (!mark.worked)
    return es
      ? "El docente aún no ha confirmado que se trabajó este contenido."
      : "Teaching this content has not yet been confirmed.";
  return es
    ? "Se trabajó el contenido y aún no se ha registrado evidencia."
    : "Teaching was confirmed. No evidence has been recorded yet.";
}
export function valueOfEntry(e: Entry, blocks: Block[]) {
  return (blocks.find((b) => e.id.startsWith("block:" + b.id + ":"))?.body || e.label).trim();
}
export function preset(
  entry: Entry,
  entries: Entry[],
  blocks: Block[],
  subject: string,
  lang: Lang,
): Setup {
  const es = lang === "es";
  const topic = entry.label.trim().slice(0, 200);
  const family = [entry, ...entries.filter((i) => i.id === entry.parent || i.parent === entry.id)];
  function match(type: Entry["type"]) {
    const options = family.filter((i) => i.type === type);
    const one = entry.type === type ? entry : options.length === 1 ? options[0] : undefined;
    return one ? valueOfEntry(one, blocks) : "";
  }
  return {
    subject: subject.slice(0, 160),
    topic,
    lang,
    format: "class",
    age: 14,
    objective:
      match("objective") ||
      (es
        ? "Justificar una postura y responder a una objeción."
        : "Justify a position and address an objection."),
    question:
      match("question") ||
      (es
        ? "¿Qué postura defenderías sobre " + topic + " y por qué?"
        : "What position would you defend on " + topic + ", and why?"),
    source: match("source"),
  };
}

export function directions(mode: Mode, lang: Lang) {
  const es = lang === "es";
  if (mode === "home")
    return es
      ? "Piensa en una situación de tu vida diaria. Explica tu postura a un adulto, escucha su objeción y escribe tu respuesta."
      : "Think of an everyday situation. Explain your position to an adult, listen to their objection and write a response.";
  return es
    ? "Trabajen en parejas. Presenten sus razones, intercambien objeciones y escriban una conclusión individual."
    : "Work in pairs. Share reasons, exchange objections and write an individual conclusion.";
}
export function buildDraft(s: Setup): Draft {
  const es = s.lang === "es";
  const steps = es
    ? [
        s.age <= 13
          ? "Da una razón y un ejemplo concreto."
          : "Formula una tesis y explica qué premisa la sostiene.",
        s.age <= 13
          ? "¿Qué diría alguien que no está de acuerdo? ¿Cómo responderías?"
          : "Expón la objeción más fuerte. ¿Qué evidencia te haría revisar tu premisa?",
        s.age >= 16
          ? "Aplica tu criterio a un caso nuevo. Construye un contraejemplo y explica dónde deja de funcionar."
          : "Aplica tu respuesta a otra situación. ¿Qué cambia y qué se mantiene?",
      ]
    : [
        s.age <= 13
          ? "Give a reason and a specific example."
          : "State a thesis and explain its supporting premise.",
        s.age <= 13
          ? "What would someone who disagrees say? How would you reply?"
          : "Present the strongest objection. What evidence would change your premise?",
        s.age >= 16
          ? "Apply your criterion to a new case. Construct a counterexample and explain the limit."
          : "Apply your answer to another situation. What changes and what stays the same?",
      ];
  const guidance = es
    ? [
        "Distingue la razón del ejemplo.",
        "Comprueba que responda a la objeción real.",
        "Busca una justificación del cambio de contexto.",
      ]
    : [
        "Distinguish the reason from the example.",
        "Check that the response addresses the actual objection.",
        "Look for a justified transfer to a new context.",
      ];
  if (s.format === "exam") {
    return {
      format: "exam",
      content: {
        instructions: s.objective + "\n\n" + s.question,
        durationMin: 30,
        totalPoints: 12,
        bibliography: s.source
          ? (es ? "Pendiente de verificar · " : "Pending verification · ") + s.source
          : "",
        questions: steps.map((prompt, i) => ({
          id: "q" + i,
          type: i === 0 ? "argument" : i === 1 ? "confrontation" : "case",
          prompt,
          caseText: "",
          options: [],
          correctOption: null,
          points: 4,
          answerLines: 5,
          answerGuide: guidance[i],
          rubric: [],
          teacherNotes: "",
        })),
      },
    };
  }
  const section = (key: string, title: string, body: string): DocSection => ({
    id: "d3-" + key,
    key,
    title,
    body,
    audience: "all",
    epistemic: "pedagogical",
    sources: [],
  });
  const question = section(
    "essential_question",
    es ? "Pregunta central" : "Central question",
    s.question,
  );
  if (s.source.trim()) question.sources.push({ id: "d3-ref", text: s.source, status: "pending" });
  const sections = [
    section("objectives", es ? "Objetivo" : "Objective", s.objective),
    question,
    ...steps.map((step, i) =>
      section(
        "task" + i,
        (es ? ["Razones", "Objeción", "Transferencia"] : ["Reasons", "Objection", "Transfer"])[i],
        step,
      ),
    ),
  ];
  if (s.format === "class")
    sections.push({
      ...section(
        "teacher_notes",
        es ? "Orientación docente" : "Teaching notes",
        guidance.join("\n"),
      ),
      audience: "teacher",
    });
  return { format: s.format, content: { sections } };
}

// Apply the selected setting to a copy only at save time. Never rebuild edited sections.
export function finalContent(
  d: Draft,
  mode: Mode,
  instruction: string,
  lang: Lang,
): DocContent | ExamContent {
  const es = lang === "es";
  const adult = es
    ? "Pide una razón antes de ofrecer tu opinión. Pregunta qué ejemplo cambiaría su respuesta."
    : "Ask for a reason before offering your view. Ask what example would change the answer.";
  if (d.format === "exam")
    return {
      ...d.content,
      instructions: instruction + "\n\n" + d.content.instructions,
      questions: d.content.questions.map((q, i) =>
        mode === "home" && i === 0
          ? { ...q, teacherNotes: [q.teacherNotes, adult].filter(Boolean).join("\n") }
          : q,
      ),
    };
  const sections: DocSection[] = [
    {
      id: "d3-mode",
      key: "instructions",
      title: es ? "Consigna" : "Instructions",
      body: instruction,
      epistemic: "pedagogical",
      audience: "all",
      sources: [],
    },
    ...d.content.sections,
  ];
  if (mode === "home")
    sections.push({
      id: "d3-adult",
      key: "teacher_notes",
      title: es ? "Para el adulto" : "For the adult",
      body: adult,
      epistemic: "pedagogical",
      audience: "teacher",
      sources: [],
    });
  return { sections };
}
