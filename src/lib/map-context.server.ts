import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { assertTeacher } from "./docente/access";
import { asDoc } from "./docente/model";
import { readCourse, courseEntries, blank, type Resource } from "./docente/course-map";
import { ENTITY_BY_ID, neighborsOf, relationLabel } from "./atlas";
import { ideaId } from "./atlas/idea-evidence";
import { retrieve, type Candidate, type Request } from "./context-budget.server";

type Caller = { supabase: SupabaseClient<Database>; userId: string; claims: unknown };
export function personalContext(ctx: Caller, req: Request) {
  return retrieve(req, async () => {
    const { supabase: db, userId: owner } = ctx;
    const records: Candidate[] = [];
    const scope = { owner, area: "personal" as const, permission: "own-visible" };
    const es = req.lang === "es";
    const notes = () =>
      db
        .from("thought_objects")
        .select("id,text,kind,created_at,updated_at,reflection_id")
        .eq("user_id", owner)
        .eq("in_map", true)
        .eq("muted", false);
    if (req.node.startsWith("note:")) {
      const selected = await notes().eq("id", req.node.slice(5)).maybeSingle();
      const n = selected.data;
      if (selected.error || !n) throw Error("NODE_UNAVAILABLE");
      records.push({
        id: ideaId(n.id),
        text: n.text,
        kind: n.kind,
        date: n.created_at,
        version: n.updated_at,
        relation: "selected",
      });
      if (n.reflection_id) {
        const source = await db
          .from("reflections")
          .select("id")
          .eq("user_id", owner)
          .eq("id", n.reflection_id)
          .maybeSingle();
        if (source.error) throw Error("SOURCE_UNAVAILABLE");
        if (source.data) {
          const peers = await notes()
            .eq("reflection_id", source.data.id)
            .eq("kind", n.kind)
            .neq("id", n.id)
            .order("created_at", { ascending: false })
            .limit(50);
          if (peers.error) throw Error("SOURCE_UNAVAILABLE");
          for (const p of peers.data ?? []) {
            if (p.created_at === n.created_at || p.text.trim() === n.text.trim()) continue;
            records.push({
              id: ideaId(p.id),
              text: p.text,
              date: p.created_at,
              kind: p.kind,
              version: p.updated_at,
              relation: "same-dialogue",
            });
          }
        }
      }
    } else if (req.node === "__self__") {
      const recent = await notes().order("created_at", { ascending: false }).limit(50);
      if (recent.error) throw Error("SOURCE_UNAVAILABLE");
      records.push({
        id: req.node,
        text: es ? "Recorrido personal" : "Personal journey",
        kind: "root",
        version: "1",
        relation: "selected",
      });
      for (const n of recent.data ?? [])
        records.push({
          id: ideaId(n.id),
          text: n.text,
          date: n.created_at,
          kind: n.kind,
          version: n.updated_at,
          relation: "journey",
        });
    } else {
      const entity = ENTITY_BY_ID.get(req.node);
      const visit = await db
        .from("journey_nodes")
        .select("entity_id,updated_at")
        .eq("user_id", owner)
        .eq("entity_id", req.node)
        .maybeSingle();
      if (!entity || visit.error || !visit.data) throw Error("NODE_UNAVAILABLE");
      records.push({
        id: entity.id,
        kind: "visit",
        text: entity.label[req.lang],
        relation: "selected",
        date: visit.data.updated_at,
        version: visit.data.updated_at,
      });
      for (const link of neighborsOf(entity.id).slice(0, 40)) {
        const ends = [entity.label[req.lang], link.entity.label[req.lang]];
        if (link.direction === "in") ends.reverse();
        records.push({
          id: link.id,
          kind: "editorial",
          relation: "atlas",
          version: "atlas-v1",
          text: ends.join(" " + relationLabel(link.kind, req.lang) + " "),
        });
      }
    }
    return { scope, records };
  });
}

export function courseContext(ctx: Caller, req: Request & { course: string }) {
  return retrieve(req,()=>readCourseContext(ctx,req));
}
export async function readCourseContext(ctx:Caller, req:Request & {course:string}){
    const { supabase: db, userId: owner } = ctx;
    const access = await assertTeacher(db, owner, ctx.claims as Record<string, unknown>);
    const course = req.course;
    const program = await db
      .from("teaching_materials")
      .select("id,title,concept,content,updated_at")
      .eq("user_id", owner)
      .eq("id", course)
      .eq("kind", "curriculum")
      .is("archived_at", null)
      .maybeSingle();
    const p = program.data;
    if (program.error || !p) throw Error("COURSE_UNAVAILABLE");
    const scope = {
      area: "teacher" as const,
      owner,
      course,
      permission: access.isAdmin ? "admin" : access.status,
    };
    const map = readCourse(course, (p.content as { courseMap?: unknown } | null)?.courseMap);
    const blocks = asDoc(p.content).sections;
    const rows: Resource[] = [];
    const materials = () =>
      db
        .from("teaching_materials")
        .select("id,title,concept,kind,source_material_id")
        .eq("user_id", owner)
        .is("archived_at", null)
        .neq("kind", "curriculum");
    const ids = (type: Resource["resource"]) => [
      ...new Set(map.items.flatMap((i) => (i.resource === type && i.ref ? [i.ref] : []))),
    ];
    const linkedIds = ids("material"),
      sources = ids("source");
    const linked = linkedIds.length ? await materials().in("id", linkedIds) : null;
    const derived = await materials().eq("source_material_id", course).limit(200);
    const refs = sources.length
      ? await db
          .from("academic_sources")
          .select("id,title")
          .eq("user_id", owner)
          .is("archived_at", null)
          .in("id", sources)
      : null;
    if (linked?.error || derived.error || refs?.error) throw Error("SOURCE_UNAVAILABLE");
    for (const m of [...(linked?.data ?? []), ...(derived.data ?? [])]) {
      if (rows.some((r) => r.id === m.id)) continue;
      rows.push({
        resource: "material",
        id: m.id,
        title: m.title || m.concept,
        parentId: m.source_material_id,
        type:
          m.kind === "rubric" || m.kind === "exam"
            ? "assessment"
            : m.kind === "map"
              ? "concept"
              : m.kind === "research"
                ? "source"
                : "activity",
      });
    }
    for (const r of refs?.data ?? [])
      rows.push({ resource: "source", id: r.id, title: r.title, type: "source" });
    const entries = courseEntries(map, blocks, rows);
    const selected = entries.find((e) => e.id === req.node);
    if (!selected && req.node !== "course") throw Error("NODE_UNAVAILABLE");
    let excerpt = "";
    if (selected?.ref && selected.resource === "source") {
      const doc = await db
        .from("academic_sources")
        .select("body")
        .eq("user_id", owner)
        .eq("id", selected.ref)
        .is("archived_at", null)
        .maybeSingle();
      if (doc.error || !doc.data) throw Error("SOURCE_UNAVAILABLE");
      excerpt = doc.data.body.slice(0, 2400);
    }
    if (selected?.ref && selected.resource === "material") {
      const doc = await db
        .from("teaching_materials")
        .select("kind,content,concept")
        .eq("user_id", owner)
        .eq("id", selected.ref)
        .is("archived_at", null)
        .maybeSingle();
      if (doc.error || !doc.data) throw Error("SOURCE_UNAVAILABLE");
      const d = doc.data;
      // Never pass answer keys, private observations or teacher-only sections.
      excerpt = ["class", "guide"].includes(d.kind)
        ? asDoc(d.content)
            .sections.filter((s) => s.audience === "all")
            .map((s) => s.body)
            .join(" ")
            .slice(0, 2400)
        : d.concept;
    }
    const records: Candidate[] = [];
    const es = req.lang === "es";
    if (!selected)
      records.push({
        id: "course",
        kind: "curriculum",
        relation: "selected",
        version: "1",
        text: p.title || p.concept || (es ? "Mi asignatura" : "My course"),
      });
    for (const e of entries) {
      const direct = e.parent === req.node || selected?.parent === e.id;
      if (selected && e.id !== req.node && !direct) continue;
      const status = map.marks[e.id] ?? blank;
      const state = es
        ? [
            status.worked ? "trabajado" : "preparado",
            status.evidence.trim() ? "evidencia registrada" : "sin evidencia",
            status.reinforce.trim() ? "reforzar" : "",
          ]
        : [
            status.worked ? "taught" : "prepared",
            status.evidence.trim() ? "evidence recorded" : "no evidence",
            status.reinforce.trim() ? "revisit" : "",
          ];
      const block = blocks.find((b) => e.id.startsWith("block:" + b.id + ":"));
      records.push({
        id: e.id,
        kind: e.type,
        parent: e.parent || "course",
        relation: e.id === req.node ? "selected" : direct ? "linked" : "course",
        text: [...state, e.label, block?.body, e.id === req.node ? excerpt : ""]
          .filter(Boolean)
          .join(" · "),
        version: "course-v1",
      });
    }
    return {scope, records, entries:entries.map(entry=>{
      const block=entry.type==="objective"&&blocks.find(b=>entry.id.startsWith("block:"+b.id+":"));
      return block?{...entry,label:block.body.trim()||entry.label}:entry;
    }),map,title:p.title||p.concept};
}
