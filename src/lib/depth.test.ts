import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { stageFor, recentWindow } from "@/lib/depth";

const long = (n: number) => Array.from({ length: n }, () => "palabra").join(" ");

describe("progressive depth", () => {
  it("opens concisely for a simple first question", () => {
    assert.equal(stageFor(["¿Qué es la justicia?"], "balanced"), "opening");
  });
  it("does not deepen just because there are many messages", () => {
    const texts = Array.from({ length: 12 }, () => "sí, ok");
    assert.equal(stageFor(texts, "balanced"), "exploration");
    assert.equal(stageFor(texts, "deep"), "exploration");
  });
  it("deepens when the user asks for more detail", () => {
    assert.equal(stageFor(["hola", "Profundiza en eso, por favor"], "balanced"), "deepening");
  });
  it("shortens when the user asks for less", () => {
    assert.equal(stageFor([long(80), long(80), "Más corto, por favor"], "deep"), "opening");
  });
  it("brief mode stays short unless asked", () => {
    assert.equal(stageFor([long(80), long(80)], "brief"), "opening");
  });
  it("deep mode deepens for an engaged user", () => {
    assert.equal(stageFor([long(30), long(30)], "deep"), "deepening");
  });
  it("offers a synthesis on request", () => {
    assert.equal(stageFor(["hola", "Haz una síntesis de lo que hemos visto"], "balanced"), "synthesis");
  });
  it("sends only the recent window to the model", () => {
    assert.equal(recentWindow(Array.from({ length: 30 }, (_, i) => i)).length, 16);
    assert.deepEqual(recentWindow([1, 2]), [1, 2]);
  });
  it("addresses an advanced Husserl question directly on the first turn", () => {
    assert.equal(stageFor(["¿Qué relación existe entre intencionalidad, epoché y constitución trascendental?"], "balanced"), "deepening");
    assert.equal(stageFor(["How do intentionality, epoché and transcendental constitution relate?"], "balanced"), "deepening");
  });
  it("returns to simplicity when the user expresses confusion", () => {
    assert.equal(stageFor([long(80), "No entiendo; explícalo sin tecnicismos"], "deep"), "opening");
    assert.equal(stageFor([long(80), "I don't understand; explain it with no jargon"], "deep"), "opening");
  });
  it("keeps an explicitly brief answer brief even for technical questions", () => {
    assert.equal(stageFor(["Explica brevemente la intencionalidad, la epoché y la constitución trascendental"], "deep"), "opening");
  });
});
