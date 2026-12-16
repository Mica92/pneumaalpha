import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { assertTeacher } from "./access";
import { resolveConversion } from "./conversions";
import { asDoc } from "./model";
import { asCritical, fromClass } from "./critical";
import { readCourse } from "./course-map";
import type { Json } from "@/integrations/supabase/types";

export const createTransfer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    const { supabase, userId } = context;
    await assertTeacher(supabase, userId, context.claims as Record<string, unknown>);
    const { data: source, error } = await supabase
      .from("teaching_materials")
      .select("id,kind,title,subject,discipline,language,level,concept,config,content,updated_at")
      .eq("user_id", userId)
      .eq("id", data.id)
      .eq("kind", "class")
      .is("archived_at", null)
      .maybeSingle();
    if (error) throw error;
    if (!source || source.kind !== "class" || !resolveConversion("class_transfer", source.kind, "rubric"))
      throw new Error("NOT_FOUND");
    const lang = source.language === "en" ? "en" : "es";
    const obj = asDoc(source.content)
      .sections.filter((s) =>
        ["objective", "objectives", "learning_objectives", "outcomes"].includes(s.key),
      )
      .map((s) => s.body.trim())
      .filter(Boolean)
      .join("\n");
    const declared = (source.config as { objective?: unknown } | null)?.objective;
    const content = fromClass(
      lang,
      obj || (typeof declared === "string" ? declared : ""),
      source.concept || source.title,
    );
    const result = await supabase
      .from("teaching_materials")
      .insert({
        user_id: userId,
        kind: "rubric",
        title: ((lang === "es" ? "Transferencia · " : "Transfer · ") + source.title).slice(0, 240),
        concept: source.concept,
        subject: source.subject,
        language: lang,
        level: source.level,
        discipline: source.discipline,
        source_material_id: source.id,
        source_synced_at: source.updated_at,
        conversion: "class_transfer",
        config: {},
        content: content as unknown as Json,
      })
      .select("id")
      .single();
    if (result.error) throw result.error;
    return { id: result.data.id };
  });

export const transferObservations = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ program: z.string().uuid(), lesson: z.string().uuid() }).parse(input),
  )
  .handler(async ({ context, data }) => {
    const { supabase, userId } = context;
    await assertTeacher(supabase, userId, context.claims as Record<string, unknown>);
    const pair = await supabase
      .from("teaching_materials")
      .select("id,kind,source_material_id,content")
      .eq("user_id", userId)
      .is("archived_at", null)
      .in("id", [data.program, data.lesson]);
    if (pair.error) throw pair.error;
    const program = pair.data.find((m) => m.id === data.program && m.kind === "curriculum");
    const lesson = pair.data.find((m) => m.id === data.lesson && m.kind === "class");
    if (!program || !lesson) throw new Error("NOT_FOUND");
    const map = readCourse(program.id, (program.content as { courseMap?: unknown } | null)?.courseMap);
    if (
      lesson.source_material_id !== program.id &&
      !map.items.some((i) => i.resource === "material" && i.ref === lesson.id)
    )
      throw new Error("NOT_FOUND");
    const result = await supabase
      .from("teaching_materials")
      .select("id,title,content,updated_at")
      .eq("user_id", userId)
      .eq("kind", "rubric")
      .eq("conversion", "class_transfer")
      .eq("source_material_id", lesson.id)
      .is("archived_at", null)
      .order("updated_at", { ascending: false })
      .limit(20);
    if (result.error) throw result.error;
    return result.data.flatMap((row) => {
      const observation = asCritical(row.content).transfer?.observation.trim();
      return observation ? [{ id: row.id, title: row.title, observation, updated: row.updated_at }] : [];
    });
  });
