export type Idea = {
  id: string;
  text: string;
  kind: string;
  created_at: string;
  philosopher: string | null;
  reflection_id: string | null;
  source: { id: string; title: string; philosopher: string | null } | null;
};

export const ideaId = (id: string) => "note:" + id;

// Only compare distinct texts from the same verified conversation.
export function comparisons(notes: Idea[]) {
  const groups = new Map<string, Idea[]>();
  for (const note of notes) {
    if (
      !note.source ||
      note.source.id !== note.reflection_id ||
      !Number.isFinite(Date.parse(note.created_at))
    )
      continue;
    const group = groups.get(note.source.id) ?? [];
    group.push(note);
    groups.set(note.source.id, group);
  }
  const earlier = new Map<string, Idea>();
  const candidates = new Map<string, Idea[]>();
  const position = (n: Idea) =>
    ["perspective", "assumption", "value", "decision", "insight"].includes(n.kind);
  const key = (n: Idea) => n.text.trim().normalize().toLowerCase().replace(/\s+/g, " ");
  for (const group of groups.values()) {
    group.sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
    for (const n of group) {
      const others = group.filter((m) => m.id !== n.id && key(m) !== key(n));
      const prior = others
        .filter((m) => m.kind === n.kind && Date.parse(m.created_at) < Date.parse(n.created_at))
        .pop();
      if (prior) earlier.set(n.id, prior);
      if (position(n)) {
        const choices = others.filter(position);
        if (choices.length) candidates.set(n.id, choices);
      }
    }
  }
  return { earlier, candidates };
}

export function pairKey(a: string, b: string) {
  return JSON.stringify([a, b].sort());
}
