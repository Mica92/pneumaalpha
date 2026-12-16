import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDraft, directions, finalContent, preset, reason } from "./gap-draft.ts";
import {
  auditExam,
  toStudentDoc,
  toStudentExam,
  type DocContent,
  type ExamContent,
} from "./model.ts";
import type { Entry } from "./course-map";

const topic: Entry = { id: "a", type: "concept", label: "Libertad de expresión", parent: "o" };
const objective: Entry = {
  id: "o",
  type: "objective",
  label: "Responder a una objeción",
  parent: "",
};
const question: Entry = {
  id: "q",
  type: "question",
  label: "¿Qué límites son legítimos?",
  parent: "a",
};
const source: Entry = { id: "s", type: "source", label: "Reglamento escolar", parent: "a" };
const setup = preset(topic, [topic, objective, question, source], [], "Educación ciudadana", "es");

test("only direct, unambiguous course links prefill fields", () => {
  assert.equal(setup.subject, "Educación ciudadana");
  assert.equal(setup.question, question.label);
  assert.equal(setup.objective, objective.label);
  assert.equal(setup.source, source.label);
  assert.equal(preset(topic, [{ ...source, parent: "other" }], [], "A", "es").source, "");
  assert.equal(preset(topic, [source, { ...source, id: "another" }], [], "A", "es").source, "");
  assert.match(reason({ worked: true, evidence: "", reinforce: "" }, "es"), /evidencia/);
});
test("classroom, home, classroom preserves teacher edits and pending source", () => {
  const d = buildDraft(setup);
  if (d.format === "exam") throw Error("expected class");
  d.content.sections[1].body = "¿Puede el colegio prohibir toda crítica?";
  const original = structuredClone(d);
  const classroom = finalContent(d, "classroom", "Debate editado", "es");
  const home = finalContent(d, "home", directions("home", "es"), "es") as DocContent;
  assert.deepEqual(d, original);
  assert.deepEqual(finalContent(d, "classroom", "Debate editado", "es"), classroom);
  assert.equal(home.sections[2].body, original.content.sections[1].body);
  assert.equal(home.sections[2].sources[0].status, "pending");
  assert.ok(home.sections.some((s) => s.id === "d3-adult"));
  assert.ok(!toStudentDoc(home).sections.some((s) => s.audience === "teacher"));
});
test("exam key and adult notes remain private", () => {
  const d = buildDraft({ ...setup, format: "exam" });
  const exam = finalContent(d, "home", "Explica tu postura", "es") as ExamContent;
  assert.equal(auditExam(exam).filter((i) => i.severity === "error").length, 0);
  assert.match(exam.bibliography, /Pendiente/);
  assert.ok(exam.questions[0].teacherNotes);
  assert.ok(toStudentExam(exam).questions.every((q) => !q.teacherNotes && !q.answerGuide));
});
test("guide adjusts reasoning and transfer prompts for ages 12 and 18", () => {
  const guide = (age: number) => JSON.stringify(buildDraft({ ...setup, age, format: "guide" }));
  assert.match(guide(12), /ejemplo concreto/);
  assert.match(guide(18), /contraejemplo/);
});
