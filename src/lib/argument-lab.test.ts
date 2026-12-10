import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { addNode, difficulties, emptyDoc, productionSummary, removeNode, verifyOrigins, type ArgNode } from "@/lib/argument-lab";
import { scaffoldLevel } from "@/lib/socratic.shared";

describe("argument lab", () => {
  it("never attributes an AI inference to the user", () => {
    const nodes: ArgNode[] = [
      { id: "a", kind: "thesis", text: "x", origin: "user", source: "una respuesta correcta no prueba comprensión" },
      { id: "b", kind: "reason", text: "y", origin: "user", source: "memorizar es suficiente" },
    ];
    const out = verifyOrigins(nodes, ["Creo que una respuesta correcta no prueba comprensión."]);
    assert.equal(out[0]?.origin, "user");
    assert.equal(out[1]?.origin, "inferred");
  });
  it("signals a thesis without reasons and an unanswered objection, without blocking", () => {
    let d = addNode(emptyDoc(), { kind: "thesis", text: "La tecnología es neutral", origin: "user" });
    d = addNode(d, { kind: "objection", text: "Los diseños incorporan valores", origin: "proposed" });
    const codes = difficulties(d).map((x) => x.code);
    assert.ok(codes.includes("no_reasons"));
    assert.ok(codes.includes("unanswered_objection"));
    const obj = d.nodes[1]!.id;
    d = addNode(d, { kind: "response", text: "Depende del uso", origin: "user" });
    assert.equal(d.edges.at(-1)?.to, obj);
    assert.ok(!difficulties(d).some((x) => x.code === "unanswered_objection"));
  });
  it("removing a node removes its links", () => {
    let d = addNode(emptyDoc(), { kind: "thesis", text: "t", origin: "user" });
    d = addNode(d, { kind: "reason", text: "r", origin: "user" });
    d = removeNode(d, d.nodes[0]!.id);
    assert.equal(d.edges.length, 0);
  });
  it("measures productions by stage, not by message count", () => {
    let d = addNode(emptyDoc(), { kind: "thesis", text: "t", origin: "user", stage: "initial" });
    d = { ...d, transfer: { case: "c", explanation: "e", answer: "mi respuesta", revealed: false } };
    assert.deepEqual(productionSummary(d), { initial: 1, assisted: 0, revision: 0, independent: 1 });
  });
  it("scaffolding grows when stuck and shrinks with understanding", () => {
    assert.equal(scaffoldLevel(["no sé", "no entiendo"]), 3);
    assert.equal(scaffoldLevel(["no sé", "no entiendo", "ah, ya entiendo"]), 2);
  });
});
