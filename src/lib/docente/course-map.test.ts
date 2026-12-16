import { test } from "node:test";
import assert from "node:assert/strict";
import {
  blank,
  change,
  courseEntries,
  pending,
  readCourse,
  type Entry,
  type Resource,
} from "./course-map.ts";

const date = "2026-12-16T12:00:00Z";
const a = readCourse("a", null),
  b = readCourse("b", null);
const guide: Resource = {
  id: "g1",
  title: "Libertad",
  resource: "material",
  type: "activity",
  parentId: "a",
};
const link: Entry = {
  id: "material:g2",
  label: "",
  type: "activity",
  parent: "",
  resource: "material",
  ref: "g2",
};
const resources: Resource[] = [guide, { ...guide, id: "g2", parentId: null }];

test("Two courses titled Libertad do not share links, even after a copy", () => {
  assert.deepEqual(
    courseEntries(a, [], resources).map((i) => i.id),
    ["material:g1"],
  );
  assert.deepEqual(courseEntries(b, [], resources), []);
  const mapped = change(a, link, "link", date);
  assert.deepEqual(readCourse("b", mapped), b);
  assert.equal(courseEntries(mapped, [], resources).length, 2);
  assert.equal(courseEntries(mapped, [], [guide]).length, 1);
});
test("preparation and assessment never imply teaching or evidence", () => {
  const entries = courseEntries(a, [], [guide, { ...guide, id: "e", type: "assessment" }]);
  assert.equal(entries.length, 2);
  for (const entry of entries) {
    const m = a.marks[entry.id] ?? blank;
    assert.equal(m.worked, false);
    assert.equal(m.evidence, "");
    assert.equal(pending(m), true);
  }
});
test("teacher corrects reinforcement independently of evidence and teaching", () => {
  const entry = courseEntries(a, [], resources)[0];
  const worked = change(a, entry, "review", date, { ...blank, worked: true });
  assert.ok(pending(worked.marks[entry.id]));
  const marked = change(worked, entry, "review", date, {
    worked: true,
    evidence: "Ensayo",
    reinforce: "Faltan objeciones",
  });
  assert.ok(pending(marked.marks[entry.id]));
  const revised = change(marked, entry, "review", date, {
    ...marked.marks[entry.id],
    reinforce: "",
  });
  const saved = readCourse("a", JSON.parse(JSON.stringify(revised)));
  assert.equal(saved.marks[entry.id].evidence, "Ensayo");
  assert.equal(pending(saved.marks[entry.id]), false);
  assert.equal(saved.events.length, 3);
});
test("no invented objectives, rewritten outcomes require fresh review", () => {
  assert.equal(courseEntries(a, [], []).length, 0);
  const block = { id: "1", key: "outcomes", title: "Objetivos", body: "Argumentar" };
  const original = courseEntries(a, [block], [])[0];
  const revised = courseEntries(a, [{ ...block, body: "Distinguir premisas" }], [])[0];
  assert.equal(original.type, "objective");
  assert.notEqual(original.id, revised.id);
});
test("unlink keeps the underlying resource and detaches children", () => {
  const linked = change(a, link, "link", date);
  const child: Entry = {
    id: "question",
    type: "question",
    parent: link.id,
    label: "¿Qué es la libertad?",
  };
  const updated = change(change(linked, child, "add", date), link, "unlink", date);
  assert.equal(updated.items[0].parent, "");
  assert.equal(resources[1].title, "Libertad");
  assert.equal(updated.items.length, 1);
});
