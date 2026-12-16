import { z } from "zod";

export const types = [
  "objective",
  "unit",
  "concept",
  "question",
  "source",
  "activity",
  "assessment",
] as const;
export type Topic = (typeof types)[number];
export const names: Record<Topic, [string, string]> = {
  objective: ["Objetivo", "Objective"],
  unit: ["Unidad", "Unit"],
  concept: ["Concepto", "Concept"],
  question: ["Pregunta", "Question"],
  source: ["Fuente", "Source"],
  activity: ["Actividad", "Activity"],
  assessment: ["Evaluación", "Assessment"],
};
const mark = z.object({
  rubricId: z.string().uuid().optional(),
  worked: z.boolean(),
  evidence: z.string().max(350),
  reinforce: z.string().max(350),
});
const item = z.object({
  id: z.string().min(1),
  type: z.enum(types),
  label: z.string().max(250),
  parent: z.string(),
  resource: z.enum(["material", "source"]).optional(),
  ref: z.string().optional(),
});
const schema = z.object({
  program: z.string(),
  items: z.array(item),
  marks: z.record(z.string(), mark),
  events: z.array(
    z.object({
      id: z.string(),
      at: z.string(),
      action: z.enum(["link", "add", "review", "unlink"]),
    }),
  ),
});
export type CourseMap = z.infer<typeof schema>;
export type Entry = z.infer<typeof item>;
export type Mark = z.infer<typeof mark>;
export type Resource = {
  id: string;
  title: string;
  type: Topic;
  resource: "material" | "source";
  parentId?: string | null;
};
export type Block = { id: string; key: string; body: string; title: string };
export const blank: Mark = { worked: false, evidence: "", reinforce: "" };
export function readCourse(program: string, raw: unknown): CourseMap {
  const result = schema.safeParse(raw);
  if (result.success && result.data.program === program) return result.data;
  return { program, items: [], marks: {}, events: [] };
}
export function change(
  map: CourseMap,
  entry: Entry,
  action: CourseMap["events"][number]["action"],
  at: string,
  next?: Mark,
): CourseMap {
  const id = entry.id;
  const marks = { ...map.marks };
  let items = map.items;
  if (action === "unlink") {
    items = items
      .filter((i) => i.id !== id)
      .map((i) => (i.parent === id ? { ...i, parent: "" } : i));
    delete marks[id];
  } else if (action === "review" && next) {
    marks[id] = next;
  } else if (!items.some((i) => i.id === id)) items = [...items, entry];
  return { ...map, items, marks, events: [{ id, at, action }, ...map.events].slice(0, 100) };
}
const sections: Record<string, Topic> = {
  objectives: "objective",
  outcomes: "objective",
  units: "unit",
  essential_question: "question",
  assessment: "assessment",
  bibliography: "source",
  methodology: "activity",
  schedule: "activity",
};
// Invalidate old confirmations when a section is rewritten.
function revision(text: string) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(36);
}
export function courseEntries(map: CourseMap, blocks: Block[], resources: Resource[]): Entry[] {
  const entries: Entry[] = [];
  for (const s of blocks) {
    const type = sections[s.key];
    if (typeof type !== "string" || !s.body.trim()) continue;
    // One section is a block, not a guessed number of objectives.
    entries.push({
      id: "block:" + s.id + ":" + revision(s.body.trim()),
      type,
      label: s.title,
      parent: "",
    });
  }
  const used = new Set(map.items.map((i) => i.id));
  for (const i of map.items) {
    if (!i.resource) entries.push(i);
    else {
      const r = resources.find((r) => r.resource === i.resource && r.id === i.ref);
      if (r) entries.push({ ...i, label: r.title, type: r.type });
    }
  }
  for (const r of resources) {
    if (r.resource !== "material" || r.parentId !== map.program || used.has("material:" + r.id))
      continue;
    entries.push({
      id: "material:" + r.id,
      resource: "material",
      ref: r.id,
      type: r.type,
      label: r.title,
      parent: "",
    });
  }
  return entries;
}
export const pending = (m: Mark) => !m.worked || !!m.reinforce.trim() || !m.evidence.trim();
