import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { conversationToMarkdown, expiresAt, keepVerbatim, shareIsActive, synthesisToMarkdown } from "@/lib/conversation-export";

const now = new Date("2026-12-10T12:00:00Z");

describe("conversation export and sharing", () => {
  it("drops quotes the user never wrote", () => {
    const kept = keepVerbatim(["la justicia es dar a cada uno lo suyo", "la justicia es una ilusión"], ["Creo que la justicia es dar a cada uno lo suyo."]);
    assert.deepEqual(kept, ["la justicia es dar a cada uno lo suyo"]);
  });
  it("keeps the author of every turn and accents", () => {
    const md = conversationToMarkdown({ philosopherName: "Sócrates", lang: "es", date: now, turns: [
      { role: "user", content: "¿Qué es la virtud?" },
      { role: "assistant", content: "Dime primero qué crees tú." },
    ] });
    assert.match(md, /### Tú\n\n> ¿Qué es la virtud\?/);
    assert.match(md, /### Sócrates\n\nDime primero/);
  });
  it("marks the synthesis as AI-generated", () => {
    const md = synthesisToMarkdown({ philosopherName: "Kant", lang: "en", date: now, synthesis: { question: "q", user_positions: [], reasons: [], objections: [], revisions: [], open_questions: [] } });
    assert.match(md, /AI-generated synthesis/);
  });
  it("revoked or expired links stop working", () => {
    assert.equal(shareIsActive({ revoked_at: null, expires_at: null }, now), true);
    assert.equal(shareIsActive({ revoked_at: "2026-12-09T00:00:00Z", expires_at: null }, now), false);
    assert.equal(shareIsActive({ revoked_at: null, expires_at: "2026-12-10T11:00:00Z" }, now), false);
  });
  it("expiry options", () => {
    assert.equal(expiresAt("never", now), null);
    assert.equal(expiresAt("7", now)?.toISOString(), "2026-12-17T12:00:00.000Z");
  });
});
