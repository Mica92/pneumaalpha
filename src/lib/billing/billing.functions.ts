import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { readAccess } from "@/lib/docente/access";
import { materialToMarkdown } from "@/lib/docente/markdown";
import type { MaterialKind } from "@/lib/docente/model";
import { SITE_URL } from "@/lib/site";
import { grantsAccess, paywallError, PLAN_KEYS, type AppStatus, type Capability, type PlanKey } from "./plans";

const PlanSchema = z.enum(PLAN_KEYS as [PlanKey, ...PlanKey[]]);

export type BillingState = {
  signedIn: boolean;
  plans: string[];
  institutional: boolean;
  capabilities: Capability[];
  subscriptions: { plan: string; status: string; periodEnd: string | null; cancelAtPeriodEnd: boolean; own: boolean }[];
  hasCustomer: boolean;
  freeUse: { comparisonUsed: number; mapConnections: number };
  checkout: { environment: "test_mode"; purchasable: PlanKey[] };
  family: {
    role: "owner" | "member" | null;
    status: "invited" | "active" | null;
    otherEmail: string | null;
    pendingInvite: boolean;
  };
};

export const getBillingState = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<BillingState> => {
    const { supabase, userId } = context;
    const claims = context.claims as Record<string, unknown>;
    const { billingStatus } = await import("./dodo.server");
    const [access, subs, usage, nodes, fam] = await Promise.all([
      readAccess(supabase, userId, claims),
      supabase
        .from("subscriptions")
        .select("plan, status, current_period_end, cancel_at_period_end, dodo_customer_id, updated_at")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false })
        .limit(20),
      supabase.from("feature_usage").select("used").eq("user_id", userId).eq("feature", "comparison").maybeSingle(),
      supabase.from("journey_nodes").select("id", { count: "exact", head: true }).eq("user_id", userId),
      supabase.from("family_members").select("owner_id, member_user_id, invited_email, status").neq("status", "removed").limit(5),
    ]);
    if (subs.error) throw subs.error;
    const rows = subs.data ?? [];
    const links = fam.data ?? [];
    const mine = links.find((l) => l.owner_id === userId) ?? links.find((l) => l.member_user_id === userId) ?? null;
    const pendingInvite = links.some((l) => l.status === "invited" && l.owner_id !== userId);
    const role = mine ? (mine.owner_id === userId ? "owner" : "member") : null;
    return {
      signedIn: access.signedIn,
      plans: access.plans,
      institutional: access.institutional,
      capabilities: access.capabilities,
      subscriptions: rows
        .filter((r) => grantsAccess(r.status as AppStatus) || r.status === "on_hold" || r.status === "paused")
        .map((r) => ({
          plan: r.plan as string,
          status: r.status as string,
          periodEnd: (r.current_period_end as string | null) ?? null,
          cancelAtPeriodEnd: Boolean(r.cancel_at_period_end),
          own: true,
        })),
      hasCustomer: rows.some((r) => Boolean(r.dodo_customer_id)),
      freeUse: { comparisonUsed: (usage.data?.used as number | undefined) ?? 0, mapConnections: nodes.count ?? 0 },
      checkout: (({ environment, purchasable }) => ({ environment, purchasable }))(billingStatus()),
      family: {
        role,
        status: mine ? (mine.status as "invited" | "active") : null,
        otherEmail: role === "owner" ? (mine?.invited_email as string) : null,
        pendingInvite,
      },
    };
  });

/** Where the provider sends the buyer back: only this app's own addresses. */
async function appOrigin(): Promise<string> {
  const { getRequestHeader } = await import("@tanstack/react-start/server");
  const origin = getRequestHeader("origin") ?? "";
  const ok =
    /^https:\/\/[a-z0-9-]+(--[a-z0-9-]+)*\.lovable\.app$/.test(origin) ||
    origin === SITE_URL ||
    /^http:\/\/localhost:\d+$/.test(origin);
  return ok ? origin : SITE_URL;
}

function signedInEmail(claims: Record<string, unknown>): string {
  if (claims["is_anonymous"]) throw new Error("SIGN_IN_REQUIRED");
  const email = typeof claims["email"] === "string" ? claims["email"].trim() : "";
  if (!email) throw new Error("SIGN_IN_REQUIRED");
  return email;
}

export const startCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ plan: PlanSchema }).parse(input))
  .handler(async ({ data, context }): Promise<{ url: string }> => {
    const { supabase, userId } = context;
    const claims = context.claims as Record<string, unknown>;
    const email = signedInEmail(claims);
    const { productIds, assertProductMatches, createCheckout } = await import("./dodo.server");
    const productId = productIds()[data.plan];
    if (!productId) throw new Error("BILLING_NOT_CONFIGURED");

    const { data: rows, error } = await supabase
      .from("subscriptions")
      .select("plan, status, dodo_customer_id")
      .eq("user_id", userId);
    if (error) throw error;
    if ((rows ?? []).some((r) => r.plan === data.plan && grantsAccess(r.status as AppStatus))) {
      throw new Error("ALREADY_SUBSCRIBED");
    }
    // Price and billing period are confirmed with the provider on every purchase, not trusted from the page.
    await assertProductMatches(data.plan, productId);

    const meta = (claims["user_metadata"] ?? {}) as Record<string, unknown>;
    const name = typeof meta["full_name"] === "string" ? meta["full_name"] : typeof meta["name"] === "string" ? meta["name"] : "";
    const customerId = (rows ?? []).map((r) => r.dodo_customer_id as string | null).find(Boolean) ?? null;
    const url = await createCheckout({
      productId,
      plan: data.plan,
      userId,
      email,
      name: name.slice(0, 120),
      customerId,
      returnUrl: `${await appOrigin()}/planes?checkout=return`,
    });
    return { url };
  });

export const openBillingPortal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ url: string }> => {
    signedInEmail(context.claims as Record<string, unknown>);
    const { data: rows, error } = await context.supabase
      .from("subscriptions")
      .select("dodo_customer_id, updated_at")
      .eq("user_id", context.userId)
      .not("dodo_customer_id", "is", null)
      .order("updated_at", { ascending: false })
      .limit(1);
    if (error) throw error;
    const customerId = rows?.[0]?.dodo_customer_id as string | undefined;
    if (!customerId) throw new Error("NO_SUBSCRIPTION");
    const { createPortalLink } = await import("./dodo.server");
    return { url: await createPortalLink(customerId, `${await appOrigin()}/planes`) };
  });

/* ───────── Familia Plus: second adult and shared activities ───────── */

export const inviteSecondAdult = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ email: z.string().trim().toLowerCase().email().max(255) }).parse(input))
  .handler(async ({ data, context }): Promise<{ ok: true }> => {
    const { supabase, userId } = context;
    const email = signedInEmail(context.claims as Record<string, unknown>);
    if (data.email === email.toLowerCase()) throw new Error("FAMILY_SAME_EMAIL");
    // Only the adult who holds the plan invites; the invited adult cannot pass access on.
    const { data: own, error } = await supabase.from("subscriptions").select("plan, status").eq("user_id", userId).eq("plan", "familia_plus");
    if (error) throw error;
    if (!(own ?? []).some((r) => grantsAccess(r.status as AppStatus))) throw paywallError("family_second_adult");
    const { error: e2 } = await supabase.from("family_members").insert({ owner_id: userId, invited_email: data.email });
    if (e2) throw new Error(e2.code === "23505" ? "FAMILY_ALREADY_INVITED" : "FAMILY_FAILED");
    return { ok: true };
  });

export const acceptFamilyInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ ok: boolean }> => {
    const { data, error } = await context.supabase.rpc("accept_family_invite");
    if (error) throw new Error("FAMILY_FAILED");
    return { ok: data === true };
  });

export const leaveFamily = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ ok: boolean }> => {
    const { data, error } = await context.supabase.rpc("leave_family");
    if (error) throw new Error("FAMILY_FAILED");
    return { ok: data === true };
  });

export type FamilyActivity = { id: string; title: string; contentMd: string; createdAt: string; mine: boolean };

export const listFamilyActivities = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<FamilyActivity[]> => {
    const { data, error } = await context.supabase
      .from("family_activities")
      .select("id, title, content_md, created_at, author_id")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    return (data ?? []).map((r) => ({
      id: r.id as string,
      title: r.title as string,
      contentMd: r.content_md as string,
      createdAt: r.created_at as string,
      mine: r.author_id === context.userId,
    }));
  });

const SHAREABLE: MaterialKind[] = ["guide", "class", "rubric", "exam"];

/** Shares a frozen student-version copy of one of the caller's materials; answers and teacher notes never travel. */
export const shareFamilyActivity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ materialId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }): Promise<{ ok: true }> => {
    const { supabase, userId } = context;
    const { data: link } = await supabase
      .from("family_members")
      .select("id")
      .eq("status", "active")
      .or(`owner_id.eq.${userId},member_user_id.eq.${userId}`)
      .maybeSingle();
    if (!link) throw paywallError("family_second_adult");
    const { data: m, error } = await supabase
      .from("teaching_materials")
      .select("kind, title, concept, discipline, subject, level, language, content")
      .eq("id", data.materialId)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw error;
    if (!m) throw new Error("NOT_FOUND");
    if (!SHAREABLE.includes(m.kind as MaterialKind)) throw new Error("FAMILY_KIND");
    const md = materialToMarkdown(
      {
        title: m.title as string,
        kind: m.kind as MaterialKind,
        language: m.language as "es" | "en",
        subject: m.subject as string,
        discipline: m.discipline as string,
        level: m.level as string,
      },
      m.content,
      "student",
    );
    if (md.length > 200_000) throw new Error("CONTENT_TOO_LARGE");
    const { error: e2 } = await supabase.from("family_activities").insert({
      family_id: link.id,
      author_id: userId,
      title: ((m.title as string) || "—").slice(0, 240),
      content_md: md,
    });
    if (e2) throw e2.code === "42501" ? paywallError("family_second_adult") : new Error("FAMILY_FAILED");
    return { ok: true };
  });

export const deleteFamilyActivity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }): Promise<{ ok: true }> => {
    const { error } = await context.supabase.from("family_activities").delete().eq("id", data.id).eq("author_id", context.userId);
    if (error) throw new Error("FAMILY_FAILED");
    return { ok: true };
  });
