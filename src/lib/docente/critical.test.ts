import { test } from "node:test";
import assert from "node:assert/strict";
import { alignmentIssues, asCritical, contentFromForm, counterbalanced, criticalToMarkdown, newContent, summarize, FORMS } from "./critical";

test("NO and absences never count as zero or level 1", () => {
  const s = summarize({ coherence: 3, evidence: "NO", objections: "absent", transfer: 1 });
  assert.equal(s.scored, 2);
  assert.equal(s.mean, 2);
  assert.deepEqual(s.excluded.sort(), ["evidence", "objections"]);
  assert.equal(summarize({ evidence: "by_design" }).mean, null);
});

test("forms C and D are reserved; A and B are counterbalanced", () => {
  assert.equal(FORMS.C.reserved && FORMS.D.reserved, true);
  assert.equal(FORMS.A.reserved || FORMS.B.reserved, false);
  assert.equal(contentFromForm("C", "es").reserved, true);
  assert.deepEqual(counterbalanced().map((s) => s.pre + s.post), ["AB", "BA"]);
});

test("student copy never carries rubric, expected operation or evidence notes", () => {
  const c = contentFromForm("A", "es");
  c.activity.evidence = "NOTA-EVIDENCIA";
  c.rubric[0]!.examples = "EJEMPLO-DOCENTE";
  const md = criticalToMarkdown(c, "es", "student").join("\n");
  assert.ok(md.includes("80 de 100"));
  for (const leak of ["NOTA-EVIDENCIA", "EJEMPLO-DOCENTE", "sobrerrepresentados", "Rúbrica", "Inicial"]) assert.ok(!md.includes(leak), leak);
});

test("a rubric alone does not make an activity aligned", () => {
  const c = newContent("es", ["transfer"]);
  const codes = alignmentIssues(c).map((i) => i.code);
  assert.ok(codes.includes("no_objective"));
  assert.ok(codes.includes("unobservable"));
});

test("dimensions not observable by the prompt are flagged; observable ones are not", () => {
  const c = newContent("es", ["evidence", "objections"]);
  c.activity.objective = "x";
  c.activity.evidence = "y";
  assert.deepEqual(alignmentIssues(c), []);
});

test("asCritical keeps reserved status of reserved forms even if the flag is lost", () => {
  const c = asCritical({ ...contentFromForm("D", "es"), reserved: false }, "es");
  assert.equal(c.reserved, true);
  assert.equal(asCritical(null).rubric.length, 4);
});
