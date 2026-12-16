// Server-only retrieval. Authorization and the live set of records are never cached.
export type Scope = { owner: string; permission: string } & (
  | { area: "personal" }
  | { area: "teacher"; course: string }
);
export type Request = { node: string; query: string; lang: "es" | "en" };
export type Candidate = {
  id: string;
  kind: string;
  text: string;
  version: string;
  date?: string;
  relation: "selected" | "same-dialogue" | "atlas" | "linked" | "course" | "journey";
  parent?: string;
};
export type Limits = { fragments: number; contextTokens: number; outputTokens: number };
export const defaults: Readonly<Limits> = { fragments: 5, contextTokens: 1500, outputTokens: 450 };
type Fragment = Omit<Candidate, "version">;
const encoder = new TextEncoder();
// Conservative planning estimate including JSON keys and escaping, not provider billing.
export function estimate(value: unknown) {
  return Math.ceil(encoder.encode(JSON.stringify(value)).length / 2);
}
async function fingerprint(data: unknown) {
  const bytes = await crypto.subtle.digest("SHA-256", encoder.encode(JSON.stringify(data)));
  return Array.from(new Uint8Array(bytes), (v) => v.toString(16).padStart(2, "0")).join("");
}
const ignored = new Set(
  "qué que para sobre este esta una con del los las mis mi por como cual hay the how what with from for and this that has have are".split(
    " ",
  ),
);
function tokens(s: string) {
  return new Set(
    (
      s
        .toLowerCase()
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .match(/[\p{L}\p{N}]+/gu) ?? []
    ).filter((w) => w.length > 2 && !ignored.has(w)),
  );
}
function score(text: string, terms: Set<string>) {
  const words = tokens(text);
  let count = 0;
  for (const term of terms) if (words.has(term)) count++;
  return count;
}
const priority = {
  selected: 10000,
  "same-dialogue": 15,
  atlas: 8,
  linked: 12,
  course: 0,
  journey: 0,
};
export function createRetriever(options: Partial<Limits> = {}, now = Date.now) {
  const limits = { ...defaults, ...options };
  for (const n of Object.values(limits))
    if (!Number.isSafeInteger(n) || n < 1) throw Error("INVALID_LIMIT");
  // No names, raw IDs, text, prompts, generated answers or permission decisions.
  const cache = new Map<string, { expires: number; score: number }>();
  return async (
    request: Request,
    authorizeAndRead: () => Promise<{ scope: Scope; records: Candidate[] }>,
  ) => {
    const { scope, records } = await authorizeAndRead();
    if (!scope.owner || !scope.permission || (scope.area === "teacher" && !scope.course))
      throw Error("FORBIDDEN");
    if (!records.some((r) => r.id === request.node && r.relation === "selected"))
      throw Error("NODE_UNAVAILABLE");
    const at = now();
    for (const [key, v] of cache) if (v.expires <= at) cache.delete(key);
    const terms = tokens(request.query);
    const prefix = await fingerprint([
      "map-v1",
      scope,
      request.lang,
      request.node,
      request.query.trim(),
    ]);
    let processed = 0,
      hits = 0;
    const ranked = await Promise.all(
      records.map(async (r) => {
        // Editing, unlinking, hiding or revoking a source makes the old score unreachable.
        const key = await fingerprint([
          prefix,
          r.id,
          r.kind,
          r.version,
          r.text,
          r.date,
          r.parent,
          r.relation,
        ]);
        const old = cache.get(key);
        let similarity: number;
        if (old) {
          hits++;
          similarity = old.score;
        } else {
          processed++;
          similarity = score(r.text, terms);
          if (cache.size >= 2048) cache.delete(cache.keys().next().value!);
          cache.set(key, { score: similarity, expires: at + 120_000 });
        }
        return { r, rank: priority[r.relation] + similarity * 4 };
      }),
    );
    ranked.sort(
      (a, b) =>
        b.rank - a.rank ||
        (b.r.date ?? "").localeCompare(a.r.date ?? "") ||
        a.r.id.localeCompare(b.r.id),
    );
    const fragments: Fragment[] = [];
    for (const { r } of ranked) {
      if (fragments.length >= limits.fragments) break;
      if (fragments.some((f) => f.id === r.id)) continue;
      const { id, date, kind, parent, relation } = r;
      const chars = Array.from(r.text.trim()).slice(0, 3200);
      if (!chars.length) {
        if (relation === "selected") throw Error("NO_EVIDENCE");
        continue;
      }
      const size = Math.floor(
        (limits.contextTokens - estimate(fragments)) /
          Math.max(1, Math.min(limits.fragments, ranked.length) - fragments.length),
      );
      const budget = Math.min(limits.contextTokens, estimate(fragments) + size);
      const make = (n: number): Fragment => ({
        id,
        date,
        kind,
        parent,
        relation,
        text: chars.slice(0, n).join("") + (n < chars.length ? "…" : ""),
      });
      let lo = 0,
        hi = chars.length;
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        if (estimate([...fragments, make(mid)]) <= budget) lo = mid;
        else hi = mid - 1;
      }
      if (lo) fragments.push(make(lo));
      else if (relation === "selected") throw Error("CONTEXT_LIMIT");
    }
    return {
      fragments,
      estimatedTokens: estimate(fragments),
      maxOutputTokens: limits.outputTokens,
      metrics: { processed, hits },
    };
  };
}
export const retrieve = createRetriever();
export type Packet = Awaited<ReturnType<typeof retrieve>>;
// This is the only optional generation boundary. Retrieval itself never calls a model.
export async function withContext<T>(
  packet: Packet,
  generate: (args: { evidence: string; maxOutputTokens: number; maxRetries: 0 }) => Promise<T>,
) {
  if (!packet.fragments.length) throw Error("NO_EVIDENCE");
  return generate({
    evidence: JSON.stringify(packet.fragments),
    maxOutputTokens: packet.maxOutputTokens,
    maxRetries: 0,
  });
}
