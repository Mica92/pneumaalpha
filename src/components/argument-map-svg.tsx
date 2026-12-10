import { KIND_LABEL, RELATION_LABEL, type LabDoc, type Lang, type NodeKind } from "@/lib/argument-lab";

const ROW: Record<NodeKind, number> = { thesis: 0, reason: 1, warrant: 1, assumption: 1, objection: 2, response: 3, revision: 4 };
const W = 190;
const H = 78;
const GX = 24;
const GY = 70;

function wrap(text: string, max = 30, lines = 3) {
  const words = text.split(/\s+/);
  const out: string[] = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > max) {
      out.push(cur.trim());
      cur = w;
      if (out.length === lines) break;
    } else cur += " " + w;
  }
  if (out.length < lines && cur.trim()) out.push(cur.trim());
  if (out.length === lines && words.join(" ").length > out.join(" ").length) out[lines - 1] = `${out[lines - 1]}…`;
  return out;
}

/** Read-only visual map; editing happens in the list beside it. */
export function ArgumentMapSvg({ doc, lang, selected, onSelect }: { doc: LabDoc; lang: Lang; selected?: string | null; onSelect?: (id: string) => void }) {
  const rows = new Map<number, string[]>();
  for (const n of doc.nodes) {
    const r = ROW[n.kind];
    rows.set(r, [...(rows.get(r) ?? []), n.id]);
  }
  const usedRows = [...rows.keys()].sort((a, b) => a - b);
  const maxCols = Math.max(1, ...[...rows.values()].map((v) => v.length));
  const width = Math.max(560, maxCols * (W + GX) + GX);
  const pos = new Map<string, { x: number; y: number }>();
  usedRows.forEach((r, ri) => {
    const ids = rows.get(r) ?? [];
    const total = ids.length * W + (ids.length - 1) * GX;
    ids.forEach((id, i) => pos.set(id, { x: (width - total) / 2 + i * (W + GX), y: 20 + ri * (H + GY) }));
  });
  const height = 40 + usedRows.length * (H + GY) - GY;
  if (!doc.nodes.length) return null;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label={lang === "es" ? "Mapa argumentativo" : "Argument map"}>
      {doc.edges.map((e, i) => {
        const a = pos.get(e.from);
        const b = pos.get(e.to);
        if (!a || !b) return null;
        const x1 = a.x + W / 2, y1 = a.y + (a.y > b.y ? 0 : H), x2 = b.x + W / 2, y2 = b.y + (a.y > b.y ? H : 0);
        const objects = e.relation === "objects" || e.relation === "limits";
        return (
          <g key={i}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={objects ? "var(--destructive)" : "var(--bronze)"} strokeWidth="1.4" strokeDasharray={objects ? "5 4" : undefined} />
            <text x={x1 + (x2 - x1) * 0.72} y={y1 + (y2 - y1) * 0.72 + 4} textAnchor="middle" fontSize="10" letterSpacing="1.5" fill={objects ? "var(--destructive)" : "var(--bronze)"} style={{ paintOrder: "stroke" }} stroke="var(--background)" strokeWidth="4">
              {RELATION_LABEL[e.relation][lang]}
            </text>
          </g>
        );
      })}
      {doc.nodes.map((n) => {
        const p = pos.get(n.id);
        if (!p) return null;
        const sel = selected === n.id;
        return (
          <g key={n.id} transform={`translate(${p.x},${p.y})`} onClick={() => onSelect?.(n.id)} className="cursor-pointer">
            <rect width={W} height={H} rx="8" fill="var(--card)" stroke={sel ? "var(--foreground)" : n.origin === "user" ? "var(--bronze)" : "var(--border)"} strokeWidth={sel ? 2 : 1} strokeDasharray={n.origin === "user" ? undefined : "4 3"} />
            <text x="10" y="17" fontSize="9" letterSpacing="1.5" fill="var(--bronze)">{KIND_LABEL[n.kind][lang].toUpperCase()}</text>
            {wrap(n.text).map((l, i) => (
              <text key={i} x="10" y={34 + i * 14} fontSize="11.5" fill="var(--foreground)">{l}</text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
