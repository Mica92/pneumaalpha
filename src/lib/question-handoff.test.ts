import { test } from "node:test";
import assert from "node:assert/strict";
import { stashQuestion, readQuestion, claimQuestion } from "@/lib/question-handoff";

test("a philosophical question survives navigation and is sent only once per selected thinker", () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "window");
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, "window", { configurable: true, value: {
    sessionStorage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    },
  } });
  try {
    const question = "¿Vemos las cosas como son o como aparecen en nuestra experiencia?";
    const qid = stashQuestion(question);
    assert.ok(qid);
    assert.equal(readQuestion(qid), question);
    assert.equal(claimQuestion(qid, "husserl"), true);
    assert.equal(claimQuestion(qid, "husserl"), false);
    assert.equal(readQuestion(qid), question);
    assert.equal(claimQuestion(qid, "kant"), true);
    assert.equal(claimQuestion(qid, "kant"), false);
    assert.equal(claimQuestion("missing", "husserl"), false);
  } finally {
    if (previous) Object.defineProperty(globalThis, "window", previous);
    else Reflect.deleteProperty(globalThis, "window");
  }
});