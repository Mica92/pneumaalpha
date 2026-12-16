import { test } from "node:test";
import assert from "node:assert/strict";
import { comparisons, pairKey, type Idea } from "./idea-evidence.ts";

const first: Idea = {
  id: "1",
  kind: "perspective",
  text: "La libertad consiste en poder elegir.",
  source: { id: "r", title: "Libertad y responsabilidad", philosopher: "kant" },
  philosopher: "kant",
  created_at: "2026-09-12T13:00:00Z",
  reflection_id: "r",
};
const second: Idea = {
  ...first,
  id: "2",
  text: "Elegir implica asumir responsabilidad.",
  created_at: "2026-09-13T13:00:00Z",
};

test("two dated notes are ordered regardless of retrieval order; no automatic tension", () => {
  const { earlier, candidates } = comparisons([second, first]);
  assert.equal(earlier.get(second.id), first);
  assert.equal(earlier.size, 1);
  assert.deepEqual(candidates.get(first.id), [second]);
  assert.equal(pairKey("1", "2"), pairKey("2", "1"));
});

test("a visit alone supplies no position", () => {
  assert.equal(comparisons([]).candidates.size, 0);
  assert.equal(comparisons([first]).earlier.size, 0);
});

test("deleted source, incompatible reflection, invalid date and duplicate text cannot support comparison", () => {
  for (const patch of [
    { source: null },
    { reflection_id: "r2" },
    { created_at: "bad" },
    { text: first.text.toUpperCase() },
  ]) {
    const result = comparisons([first, { ...second, ...patch }]);
    assert.equal(result.earlier.size, 0);
    assert.equal(result.candidates.size, 0);
  }
});

test("different kinds or identical timestamps cannot establish a chronological change", () => {
  assert.equal(comparisons([first, { ...second, kind: "assumption" }]).earlier.size, 0);
  assert.equal(comparisons([first, { ...second, created_at: first.created_at }]).earlier.size, 0);
  assert.equal(comparisons([first, { ...second, kind: "question" }]).candidates.size, 0);
});
