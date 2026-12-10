import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { PHILOSOPHERS, PHILOSOPHER_LIST, PHILOSOPHER_ALIASES, normalizePhilosopherText, buildSystemPrompt } from "@/lib/philosophers";
import { WAVE6_PHILOSOPHERS } from "@/lib/philosophers-wave6";
import { FACETS, CENTRAL_QUESTIONS, MOVEMENT_LABELS, MOVEMENT_DESCRIPTIONS, CATEGORIES } from "@/lib/discovery";
import { GRAPH_NODES, GRAPH_LINKS, NODE_BY_ID } from "@/lib/knowledge-graph";
import { entityForChat, expansionOf, searchAtlas } from "@/lib/atlas";
import { profileOf } from "@/lib/portraits";
import { REGISTERED_THINKERS, mentionsRegistered } from "@/lib/docente/thinkers";
import { seatSystemPrompt } from "@/lib/roundtable.shared";
import { TRADITIONS, traditionById, buildTraditionSystemPrompt } from "@/lib/traditions";

const original = "plato,confucius,buddha,suntzu,aristotle,marcusaurelius,seneca,socrates,cioran,rousseau,burke,emerson,thoreau,stirner,bakunin,arendt,rand,gadamer,ibnkhaldun,nishida,iqbal,eliade,evola,jabri,quoist,sartre,camus,berlin,bostrom,krishnamurti,zubiri,wollstonecraft,astell,mill,weil,kusch,giannini,derrida,porete,marinella,deshoulieres,sable,hildebrand,ziemiecka,stein,anscombe,lipman,marcel,hayek,volpi,bauman,maritain,mises,ortega,beauvoir,strauss,smith,heidegger,schopenhauer,james,nietzsche,marx,bentham,pohlenz,rationalism,pascal,kierkegaard,yannaras,levinas,maimonides,aquinas,eckhart,kant,hegel,spengler,junger".split(",");

describe("philosophical integration", () => {
  test("preserves the 76 original perspectives and adds exactly five unique identities", () => {
    assert.equal(original.length, 76);
    for (const id of original) assert.ok(Object.hasOwn(PHILOSOPHERS, id), id);
    assert.equal(PHILOSOPHER_LIST.length, 81);
    assert.equal(new Set(PHILOSOPHER_LIST.map((p) => p.id)).size, 81);
    assert.equal(new Set(PHILOSOPHER_LIST.map((p) => normalizePhilosopherText(p.name))).size, 81);
  });
  test("the five thinkers have profiles, questions, facets, sources and compatible tool identities", () => {
    for (const p of Object.values(WAVE6_PHILOSOPHERS)) {
      const profile = profileOf(p.id);
      assert.ok(profile?.works?.length);
      assert.ok(profile?.sources?.every((s) => new URL(s.url).protocol === "https:"));
      assert.ok(profile?.thesis?.es && profile.thesis.en);
      assert.ok(FACETS[p.id].families.length);
      assert.equal(CENTRAL_QUESTIONS[p.id], p.opening);
      assert.ok(CATEGORIES.some((category) => category.philosophers.includes(p.id)));
      assert.equal(entityForChat(p.id)?.chat, p.id);
      assert.ok(NODE_BY_ID.has(`work_${p.id}_0`));
      assert.ok(REGISTERED_THINKERS.includes(p.name));
      assert.ok(buildSystemPrompt(p.id, [], "en").includes(p.systemPrompt));
      assert.ok(seatSystemPrompt(p.id, "es").includes(p.systemPrompt));
    }
  });
  test("all four broad categories are available without forcing every thinker into one doctrine", () => {
    for (const movement of ["phenomenology", "humanism", "christian_humanism", "progressivism"] as const) {
      assert.ok(MOVEMENT_LABELS[movement].es && MOVEMENT_LABELS[movement].en);
      assert.ok(MOVEMENT_DESCRIPTIONS[movement]?.es);
      assert.ok(Object.values(FACETS).some((facet) => facet.movements.includes(movement)));
      assert.ok(NODE_BY_ID.has(movement));
    }
    assert.deepEqual(FACETS.husserl.movements, ["phenomenology"]);
    assert.ok(FACETS.dussel.movements.includes("liberation"));
    assert.equal(FACETS.blumenberg.movements.includes("phenomenology"), false);
    assert.equal(FACETS.zenkovsky.movements.includes("progressivism"), false);
  });
  test("Zenkovsky transliterations resolve to one registered author", () => {
    for (const alias of PHILOSOPHER_ALIASES.zenkovsky ?? []) {
      assert.ok(mentionsRegistered(alias), alias);
      assert.ok(searchAtlas(alias, "en").some((e) => e.chat === "zenkovsky"), alias);
    }
    assert.equal(PHILOSOPHER_LIST.filter((p) => p.id === "zenkovsky").length, 1);
  });
  test("the four categories also work in the existing tradition dialogue catalogue", () => {
    assert.equal(new Set(TRADITIONS.map((t) => t.id)).size, TRADITIONS.length);
    for (const id of ["fenomenologia", "humanismo", "humanismo-cristiano", "progresismo"]) {
      const tradition = traditionById(id);
      assert.ok(tradition?.concepts.length);
      assert.ok(tradition?.premises.length);
      assert.ok(tradition?.authors.length);
      assert.ok(tradition?.questions.every((q) => q.es && q.en));
    }
    assert.ok(traditionById("humanismo-cristiano")?.authors.some((a) => a.includes("Zenkovsky")));
    assert.ok(buildTraditionSystemPrompt("fenomenologia", "es", [], ["¿Qué relación existe entre intencionalidad y epoché?"]).includes("PROFUNDIZACIÓN:"));
  });
  test("the shared graph has no duplicate ids or dangling endpoints and offers bounded expansion", () => {
    assert.equal(new Set(GRAPH_NODES.map((n) => n.id)).size, GRAPH_NODES.length);
    for (const link of GRAPH_LINKS) {
      assert.ok(NODE_BY_ID.has(link.source), link.source);
      assert.ok(NODE_BY_ID.has(link.target), link.target);
    }
    for (const p of PHILOSOPHER_LIST) assert.equal(GRAPH_NODES.filter((n) => n.chat === p.id).length, 1, p.id);
    assert.ok(expansionOf("husserl", 3).length <= 3);
    assert.ok(GRAPH_LINKS.some((l) => l.source === "husserl" && l.target === "intentionality" && l.sourceUrl));
    assert.ok(GRAPH_LINKS.some((l) => l.source === "zenkovsky" && l.target === "education" && l.sourceUrl));
  });
});