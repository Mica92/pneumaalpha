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
});
