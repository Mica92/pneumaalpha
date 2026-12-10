import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { generateJson } from "@/lib/docente/ai-helpers";
import { isPhilosopherId, PHILOSOPHERS, type PhilosopherId } from "@/lib/philosophers";
import {
  conversationToMarkdown,
  expiresAt,
  keepVerbatim,
  synthesisToMarkdown,
  type Synthesis,
  type Turn,
} from "@/lib/conversation-export";

const Phil = z.string().refine(isPhilosopherId, { message: "Filósofo desconocido" });
const Lang = z.enum(["es", "en"]);
const MAX_TURNS = 400;

type Ctx = { supabase: ReturnType<typeof createClient<Database>>; userId: string };

async function ownTurns(ctx: Ctx, philosopher: string): Promise<Turn[]> {
  const { data, error } = await ctx.supabase
    .from("messages")
    .select("role, content, created_at")
    .eq("user_id", ctx.userId)
    .eq("philosopher", philosopher)
    .order("created_at", { ascending: true })
    .limit(MAX_TURNS);
  if (error) throw new Error("No se pudo leer la conversación.");
  return (data ?? []).map((r) => ({ role: r.role as Turn["role"], content: r.content as string, created_at: r.created_at as string }));
}

const SynthSchema = z.object({
  question: z.string().default(""),
  user_positions: z.array(z.string()).default([]),
  reasons: z.array(z.string()).default([]),
  objections: z.array(z.string()).default([]),
  revisions: z.array(z.string()).default([]),
  open_questions: z.array(z.string()).default([]),
});

async function synthesize(turns: Turn[], philosopher: PhilosopherId, lang: "es" | "en"): Promise<Synthesis> {
  const name = PHILOSOPHERS[philosopher].name;
  const transcript = turns
    .slice(-60)
    .map((t) => `${t.role === "user" ? "USER" : name.toUpperCase()}: ${t.content.slice(0, 2500)}`)
    .join("\n\n");
  const system =
    lang === "es"
      ? `Sintetizas un diálogo filosófico. Responde SOLO JSON con claves: question (la pregunta original del usuario), user_positions (citas LITERALES copiadas de mensajes USER, máx 4; nunca inventes ni parafrasees), reasons, objections, revisions (cambios de postura del usuario, si los hubo), open_questions. Listas de frases breves en español. No atribuyas al usuario conclusiones de ${name}.`
      : `You summarize a philosophical dialogue. Reply ONLY JSON with keys: question (the user's original question), user_positions (VERBATIM quotes copied from USER messages, max 4; never invent or paraphrase), reasons, objections, revisions (changes in the user's position, if any), open_questions. Lists of short phrases in English. Never attribute ${name}'s conclusions to the user.`;
  let parsed: Synthesis;
  try {
    parsed = SynthSchema.parse(await generateJson({ system, prompt: `<dialogo>\n${transcript}\n</dialogo>`, maxOutputTokens: 4000 }));
  } catch {
    throw new Error(lang === "es" ? "No se pudo generar la síntesis. Inténtalo de nuevo." : "Could not create the synthesis. Please try again.");
  }
  const userTexts = turns.filter((t) => t.role === "user").map((t) => t.content);
  return { ...parsed, user_positions: keepVerbatim(parsed.user_positions, userTexts) };
}

/** Builds the exportable Markdown from the signed-in user's own history only. */
export const prepareExport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ philosopher: Phil, kind: z.enum(["conversation", "synthesis"]), language: Lang }).parse(d))
  .handler(async ({ data, context }) => {
    const philosopher = data.philosopher as PhilosopherId;
    const turns = await ownTurns(context as Ctx, philosopher);
    if (!turns.length) return { markdown: "", empty: true };
    const philosopherName = PHILOSOPHERS[philosopher].name;
    const date = new Date();
    const markdown =
      data.kind === "conversation"
        ? conversationToMarkdown({ philosopherName, turns, lang: data.language, date })
        : synthesisToMarkdown({ philosopherName, synthesis: await synthesize(turns, philosopher, data.language), lang: data.language, date });
    return { markdown, empty: false };
  });

export const createShare = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        philosopher: Phil,
        kind: z.enum(["conversation", "synthesis"]),
        language: Lang,
        title: z.string().trim().min(1).max(200),
        content_md: z.string().min(1).max(200_000),
        expiry: z.enum(["7", "30", "never"]),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const ctx = context as Ctx;
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    const token = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const exp = expiresAt(data.expiry, new Date());
    const { data: row, error } = await ctx.supabase
      .from("conversation_shares")
      .insert({
        token,
        user_id: ctx.userId,
        philosopher: data.philosopher,
        kind: data.kind,
        language: data.language,
        title: data.title,
        content_md: data.content_md,
        expires_at: exp ? exp.toISOString() : null,
      })
      .select("id, token")
      .single();
    if (error || !row) throw new Error("No se pudo crear el enlace.");
    return { id: row.id, token: row.token };
  });

export const listShares = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ philosopher: Phil }).parse(d))
  .handler(async ({ data, context }) => {
    const ctx = context as Ctx;
    const { data: rows } = await ctx.supabase
      .from("conversation_shares")
      .select("id, token, kind, title, created_at, expires_at, revoked_at")
      .eq("user_id", ctx.userId)
      .eq("philosopher", data.philosopher)
      .order("created_at", { ascending: false })
      .limit(30);
    return rows ?? [];
  });

export const revokeShare = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const ctx = context as Ctx;
    const { error } = await ctx.supabase
      .from("conversation_shares")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", data.id)
      .eq("user_id", ctx.userId);
    if (error) throw new Error("No se pudo revocar el enlace.");
    return { ok: true };
  });

/** Public: returns only the frozen snapshot for an active link, nothing else. */
export const getSharedConversation = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ token: z.string().min(16).max(128).regex(/^[A-Za-z0-9_-]+$/) }).parse(d))
  .handler(async ({ data }) => {
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const client = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
      auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
          headers.set("apikey", key);
          return fetch(input, { ...init, headers });
        },
      },
    });
    const { data: rows, error } = await client.rpc("get_shared_conversation", { _token: data.token });
    if (error) console.error("[share] lookup failed", error.message);
    const row = rows?.[0];
    return row ? { title: row.title, kind: row.kind, content_md: row.content_md, language: row.language, created_at: row.created_at } : null;
  });
