import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canCompare,
  createGate,
  requestComparison,
  takeComparison,
  validSelection,
} from "./comparison-intent.ts";

const question = "¿Soy libre si solo puedo elegir entre opciones injustas?";
const valid = (id: string): id is "a" | "b" => id === "a" || id === "b";

test("navigation, absent IDs and changed selections cannot authorize generation", () => {
  assert.equal(takeComparison("id", "a,b"), false);
  requestComparison(undefined, "a,b");
  assert.equal(takeComparison(undefined, "a,b"), false);
  requestComparison("id", "a,b");
  assert.equal(takeComparison("id", "b,a"), false);
  assert.equal(takeComparison("id", "a,b"), false);
});

test("accepts an explicit intent once and preserves the question", async () => {
  requestComparison("id", "a,b");
  const calls: string[] = [];
  const runRoundtableRound = async (topic: string) => {
    calls.push(topic);
  };
  for (let i = 0; i < 3; i++) {
    if (takeComparison("id", "a,b")) await runRoundtableRound(question);
  }
  assert.deepEqual(calls, [question]);
});

test("invalid or repeated seats never auto-run", () => {
  for (const raw of ["", "a", "a,a", "a,b,x", "a,b,a"]) {
    assert.equal(validSelection(raw, valid, 4).complete, false);
  }
  assert.equal(validSelection("a,b", valid, 4).complete, true);
  assert.equal(canCompare("  x ", 2), false);
  assert.equal(canCompare("x".repeat(1201), 2), false);
  assert.equal(canCompare(question, 2), true);
});

test("double click costs one call, edits and explicit retries remain possible", async () => {
  const gate = createGate();
  const calls: string[] = [];
  const runRoundtableRound = async (topic: string) => {
    calls.push(topic);
  };
  const run = () => gate(() => runRoundtableRound(question));
  await Promise.all([run(), run()]);
  assert.deepEqual(calls, [question]);
  await assert.rejects(
    gate(async () => {
      throw new Error("offline");
    }),
  );
  await gate(() => runRoundtableRound("¿Qué significa elegir?"));
  assert.deepEqual(calls, [question, "¿Qué significa elegir?"]);
});
