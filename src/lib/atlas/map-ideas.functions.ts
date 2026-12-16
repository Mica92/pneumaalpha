import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import type { Idea } from "./idea-evidence";

export const mapIdeas = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Idea[]> => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("thought_objects")
      .select("id, text, kind, philosopher, reflection_id, created_at")
      .eq("user_id", userId)
      .eq("in_map", true)
      .eq("muted", false)
      .order("created_at", { ascending: false })
      .limit(150);
    if (error) throw error;
    const notes = data ?? [];
    const ids = [...new Set(notes.flatMap((n) => (n.reflection_id ? [n.reflection_id] : [])))];
    if (!ids.length) return notes.map((n) => ({ ...n, source: null }));
    const refs = await supabase
      .from("reflections")
      .select("id, title, philosopher")
      .eq("user_id", userId)
      .in("id", ids);
    if (refs.error) throw refs.error;
    const byId = new Map((refs.data ?? []).map((r) => [r.id, r]));
    return notes.map((n) => ({
      ...n,
      source: n.reflection_id ? (byId.get(n.reflection_id) ?? null) : null,
    }));
  });

// Read-only history. Never call openReflection here: it can create a new conversation.
export const readMapDialogue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ note: z.string().uuid(), reflection: z.string().uuid() }).parse(input),
  )
  .handler(async ({ context, data }) => {
    const { supabase, userId } = context;
    const note = await supabase
      .from("thought_objects")
      .select("id")
      .eq("user_id", userId)
      .eq("id", data.note)
      .eq("reflection_id", data.reflection)
      .eq("muted", false)
      .eq("in_map", true)
      .maybeSingle();
    if (note.error || !note.data) return [];
    const ref = await supabase
      .from("reflections")
      .select("id")
      .eq("user_id", userId)
      .eq("id", data.reflection)
      .maybeSingle();
    if (ref.error || !ref.data) return [];
    const history = await supabase
      .from("messages")
      .select("id, role, content")
      .eq("user_id", userId)
      .eq("reflection_id", data.reflection)
      .in("role", ["user", "assistant"])
      .order("created_at", { ascending: false })
      .limit(40);
    if (history.error) throw history.error;
    return (history.data ?? []).reverse();
  });
