import type { SupabaseClient } from "@supabase/supabase-js";
import { readAccess } from "@/lib/docente/access";
import { paywallError, type Capability } from "./plans";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Ctx = { supabase: SupabaseClient<any, any, any>; userId: string; claims: unknown };

/** Capabilities of the caller, read as the caller (own subscriptions, family link and institutional access). */
export async function readCapabilities(ctx: Ctx): Promise<Capability[]> {
  const a = await readAccess(ctx.supabase, ctx.userId, ctx.claims as Record<string, unknown>);
  return a.capabilities;
}

export async function requireCapability(ctx: Ctx, cap: Capability): Promise<void> {
  if (!(await readCapabilities(ctx)).includes(cap)) throw paywallError(cap);
}

/**
 * Comparisons: unlimited with the capability. Without it, one free comparison — its first round
 * ("start") and its synthesis; further rounds belong to the paid plan.
 */
export async function requireContrast(ctx: Ctx, step: "start" | "synthesis" | "continue"): Promise<void> {
  if ((await readCapabilities(ctx)).includes("contrast")) return;
  if (step === "start") {
    const { data, error } = await ctx.supabase.rpc("consume_free_use", { _feature: "comparison" });
    if (error) throw error;
    if (data === true) return;
  } else if (step === "synthesis") {
    const { data } = await ctx.supabase
      .from("feature_usage")
      .select("used")
      .eq("user_id", ctx.userId)
      .eq("feature", "comparison")
      .maybeSingle();
    if (((data?.used as number | undefined) ?? 0) >= 1) return;
  }
  throw paywallError("contrast");
}

/** Personal map: one connection without the capability; connections already saved are never removed. */
export async function canAddMapConnection(ctx: Ctx): Promise<boolean> {
  if ((await readCapabilities(ctx)).includes("map_evolution")) return true;
  const { count, error } = await ctx.supabase
    .from("journey_nodes")
    .select("id", { count: "exact", head: true })
    .eq("user_id", ctx.userId);
  if (error) throw error;
  return (count ?? 0) < 1;
}
