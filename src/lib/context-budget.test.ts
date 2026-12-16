import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createRetriever,
  estimate,
  withContext,
  type Candidate,
  type Scope,
} from "./context-budget.server.ts";

const personal: Scope = { area: "personal", owner: "A", permission: "own-visible" };
const req = { node: "note:1", query: "¿Cómo cambió mi idea de libertad?", lang: "es" as const };
const rows = (count: number): Candidate[] =>
  Array.from({ length: count }, (_, i) => ({
    id: "note:" + (i + 1),
    kind: "perspective",
    version: "v1",
    text: i === 2 ? "Libertad y responsabilidad" : "Una postura " + i,
    relation: i === 0 ? "selected" : "same-dialogue",
    date: "2026-11-" + String(i + 1).padStart(2, "0"),
  }));
test("authorize every read, recompute only changed rows, forget removed IDs", async () => {
  const retrieve = createRetriever();
  let auth = 0,
    allowed = true;
  const records = rows(4);
  const read = async () => {
    auth++;
    if (!allowed) throw Error("FORBIDDEN");
    return { scope: personal, records };
  };
  const first = await retrieve(req, read);
  assert.equal(first.fragments.length, 4);
  assert.equal(first.fragments[0].id, req.node);
  assert.equal(first.fragments[1].id, "note:3");
  assert.deepEqual(first.metrics, { processed: 4, hits: 0 });
  const again = await retrieve(req, read);
  assert.deepEqual(again.metrics, { processed: 0, hits: 4 });
  records[1] = { ...records[1], text: "Corrección sin cambio de fecha" };
  const edited = await retrieve(req, read);
  assert.deepEqual(edited.metrics, { processed: 1, hits: 3 });
  assert.ok(edited.fragments.some((x) => x.text.startsWith("Corrección")));
  records.pop();
  const removed = await retrieve(req, read);
  assert.equal(removed.fragments.length, 3);
  assert.ok(!removed.fragments.some((x) => x.id === "note:4"));
  records.shift();
  await assert.rejects(retrieve(req, read), /NODE_UNAVAILABLE/);
  allowed = false;
  await assert.rejects(retrieve(req, read), /FORBIDDEN/);
  assert.equal(auth, 6);
});

test("user, course, role, scope, query, revision and expiry partition cached scores", async () => {
  let now = 0;
  const get = createRetriever({}, () => now);
  const records = rows(1);
  const teacher: Scope = { area: "teacher", owner: "A", course: "X", permission: "approved" };
  const run = (scope: Scope, query = req.query) =>
    get({ ...req, query }, async () => ({ scope, records }));
  for (const s of [
    personal,
    { ...personal, owner: "B" },
    teacher,
    { ...teacher, course: "Y" },
    { ...teacher, permission: "admin" },
  ]) {
    assert.equal((await run(s)).metrics.hits, 0);
    assert.equal((await run(s)).metrics.hits, 1);
  }
  assert.equal((await run(teacher, "Otra pregunta")).metrics.hits, 0);
  records[0].version = "v2";
  assert.equal((await run(teacher)).metrics.hits, 0);
  now = 120001;
  assert.equal((await run(teacher)).metrics.hits, 0);
});

test("context and generation have independent budgets; retrieval never invokes the provider", async () => {
  const records = rows(12).map((r) => ({ ...r, text: r.text + " — ¿Por qué? 🌎".repeat(300) }));
  const read = async () => ({ scope: personal, records });
  const get = createRetriever();
  let calls = 0;
  const first = await get(req, read);
  const again = await get(req, read);
  assert.equal(calls, 0);
  assert.equal(first.fragments.length, 5);
  assert.equal(again.metrics.hits, 12);
  assert.equal(first.estimatedTokens, estimate(first.fragments));
  assert.ok(first.estimatedTokens <= 1500);
  const provider = async ({
    evidence,
    maxOutputTokens,
    maxRetries,
  }: {
    evidence: string;
    maxOutputTokens: number;
    maxRetries: number;
  }) => {
    calls++;
    assert.equal(maxOutputTokens, 450);
    assert.equal(maxRetries, 0);
    return JSON.parse(evidence).length;
  };
  assert.equal(await withContext(first, provider), 5);
  assert.equal(calls, 1);
  const small = await createRetriever({ fragments: 2, contextTokens: 450, outputTokens: 90 })(
    req,
    read,
  );
  assert.equal(small.fragments.length, 2);
  assert.ok(small.estimatedTokens <= 450);
  assert.equal(small.maxOutputTokens, 90);
  await assert.rejects(createRetriever({ contextTokens: 1 })(req, read), /CONTEXT_LIMIT/);
});
