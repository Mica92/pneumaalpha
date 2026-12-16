import { test } from "node:test";
import assert from "node:assert/strict";
import {
  asCritical,
  criticalToMarkdown,
  fromClass,
  alignmentIssues,
  contentFromForm,
  rubricTable,
} from "./critical";
import { resolveConversion } from "./conversions";

test("transfer requires a class and creates only a rubric", () => {
  assert.ok(resolveConversion("class_transfer", "class", "rubric"));
  assert.equal(resolveConversion("class_transfer", "exam", "rubric"), null);
  assert.equal(resolveConversion("class_transfer", "class", "guide"), null);
});

test("speech cases use a common task and six independent four-level descriptors", () => {
  const c = fromClass("es", "Responder a objeciones", "Libertad de expresión");
  assert.match(c.activity.caseText, /colegio/);
  assert.match(c.transfer!.second, /comunidad digital/);
  assert.equal(c.activity.operation, "transfer");
  assert.equal(c.transfer!.rows.length, 6);
  for (const r of c.transfer!.rows) assert.equal(new Set(r.levels).size, 4);
  assert.equal(alignmentIssues(c).length, 0);
  c.transfer!.second = c.activity.caseText;
  assert.ok(alignmentIssues(c).some((i) => i.code === "no_case"));
});

test("teacher observations, evidence status and edits survive reload but never enter student copy", () => {
  const c = fromClass("es", "Objetivo privado", "Libertad de expresión");
  c.transfer!.observation = "Observación privada";
  c.transfer!.rows[5].levels[3] = "Descriptor privado";
  c.transfer!.rows[0].noEvidence = true;
  c.transfer!.second = "Caso digital editado";
  c.activity.expected = "Respuesta privada";
  c.activity.evidence = "Pauta privada";
  const saved = asCritical(JSON.parse(JSON.stringify(c)), "es");
  assert.equal(saved.activity.objective, c.activity.objective);
  assert.equal(saved.transfer!.rows[0].levels.length, 4);
  const teacher = criticalToMarkdown(saved, "es", "teacher").join("\n");
  const student = criticalToMarkdown(saved, "es", "student").join("\n");
  for (const s of [
    c.activity.objective,
    c.activity.expected,
    c.activity.evidence,
    "Descriptor privado",
    "Observación privada",
    "Sin evidencia",
    "Humildad epistémica",
  ]) {
    assert.ok(teacher.includes(s), s);
    assert.ok(!student.includes(s), s);
  }
  for (const s of [c.activity.caseText, c.transfer!.second, c.activity.prompt])
    assert.ok(student.includes(s));
  assert.equal(rubricTable(saved, "es").length, 8);
});
test("existing reserved forms retain their dimensions and restrictions", () => {
  const c = contentFromForm("C", "en");
  const saved = asCritical({ ...c, transfer: fromClass("en", "Test", "Freedom").transfer }, "en");
  assert.equal(saved.transfer, undefined);
  assert.equal(saved.reserved, true);
  assert.deepEqual(saved.rubric, c.rubric);
});
