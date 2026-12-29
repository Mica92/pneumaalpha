import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import {
  canDialogueWith,
  capabilitiesFor,
  docenteTier,
  bundleSaving,
  FREE_THINKERS,
  grantsAccess,
  paywallError,
  paywallFrom,
  INTEGRAL_PARTS,
  PLANS,
  plansWith,
  productMatchesPlan,
} from "./plans";
import { productIds } from "./dodo.server";
import { countInteraction, isFreeTier, PROMPT_TABS, RECOMMENDED_PLAN } from "./upgrade-prompt";
import { interpretEvent, signStandardWebhook, verifyStandardWebhook } from "./webhook.server";

/** Every key of `want` is found, deeply, in `got`. */
function matches(got: unknown, want: unknown): void {
  if (want && typeof want === "object") {
    assert.ok(got && typeof got === "object", `expected an object, got ${String(got)}`);
    for (const [k, v] of Object.entries(want)) matches((got as Record<string, unknown>)[k], v);
  } else assert.equal(got, want);
}

const USER = "7b1f0c7e-3a52-4b8e-9a53-0d6a5f2c9e11";
const PRODUCTS = { pdt_explora: "explora", pdt_profundiza: "profundiza", pdt_integral: "integral", pdt_fplus: "familia_plus" } as const;

const subEvent = (type: string, data: Record<string, unknown>) => ({
  type,
  timestamp: "2026-12-29T18:00:00Z",
  data: {
    payload_type: "Subscription",
    subscription_id: "sub_1",
    product_id: "pdt_explora",
    customer: { customer_id: "cus_1", email: "a@example.com" },
    metadata: { user_id: USER },
    next_billing_date: "2027-01-29T18:00:00Z",
    cancel_at_next_billing_date: false,
    ...data,
  },
});

describe("catalogue", () => {
  it("charges the monthly USD prices the owner set", () => {
    const prices = Object.fromEntries(Object.values(PLANS).map((p) => [p.key, p.priceCents]));
    assert.deepEqual(prices, { explora: 900, profundiza: 900, integral: 1400, docente: 1800, docente_plus: 2500, familia: 2400, familia_plus: 3800 });
    for (const p of Object.values(PLANS)) assert.deepEqual([p.currency, p.interval], ["USD", "Month"]);
  });

  it("keeps Explora and Profundiza as separate products even at the same price", () => {
    assert.deepEqual(productIds({ DODO_PRODUCT_EXPLORA: "pdt_a", DODO_PRODUCT_PROFUNDIZA: "pdt_b" }), { explora: "pdt_a", profundiza: "pdt_b" });
    assert.deepEqual(productIds({ DODO_PRODUCT_EXPLORA: "pdt_a", DODO_PRODUCT_PROFUNDIZA: "pdt_a", DODO_PRODUCT_DOCENTE: "pdt_c" }), { docente: "pdt_c" });
  });

  it("sells a product only at the catalogue price, monthly, in USD", () => {
    const ok = { is_recurring: true, price: { type: "recurring_price", price: 900, currency: "USD", payment_frequency_count: 1, payment_frequency_interval: "Month" } };
    assert.equal(productMatchesPlan("explora", ok), true);
    assert.equal(productMatchesPlan("docente", ok), false);
    assert.equal(productMatchesPlan("explora", { ...ok, price: { ...ok.price, price: 899 } }), false);
    assert.equal(productMatchesPlan("explora", { ...ok, price: { ...ok.price, payment_frequency_interval: "Year" } }), false);
    assert.equal(productMatchesPlan("explora", { ...ok, price: { ...ok.price, payment_frequency_count: 3 } }), false);
    assert.equal(productMatchesPlan("explora", { ...ok, price: { ...ok.price, currency: "EUR" } }), false);
    assert.equal(productMatchesPlan("explora", { is_recurring: false, price: { ...ok.price, type: "one_time_price" } }), false);
  });
});

describe("permissions", () => {
  it("free: full dialogue with Plato, Aristotle and Kant only", () => {
    assert.deepEqual([...FREE_THINKERS], ["plato", "aristotle", "kant"]);
    for (const t of FREE_THINKERS) assert.equal(canDialogueWith([], t), true);
    assert.equal(canDialogueWith([], "nietzsche"), false);
    assert.deepEqual(capabilitiesFor([], false), []);
  });

  it("Explora opens the catalogue; Profundiza opens contrast, objections and map evolution", () => {
    assert.equal(canDialogueWith(capabilitiesFor(["explora"], false), "nietzsche"), true);
    assert.deepEqual(capabilitiesFor(["explora"], false).sort(), ["catalog", "connections"]);
    assert.deepEqual(capabilitiesFor(["profundiza"], false).sort(), ["contrast", "map_evolution", "objections"]);
    assert.equal(canDialogueWith(capabilitiesFor(["profundiza"], false), "nietzsche"), false);
  });

  it("Kionas Integral is exactly Explora + Profundiza, without Docente", () => {
    const integral = capabilitiesFor(["integral"], false).sort();
    assert.deepEqual(integral, capabilitiesFor(["explora", "profundiza"], false).sort());
    assert.deepEqual(integral, ["catalog", "connections", "contrast", "map_evolution", "objections"]);
    assert.equal(docenteTier(integral), "none");
    assert.equal(canDialogueWith(integral, "nietzsche"), true);
  });

  it("Kionas Integral costs US$14 and saves 22.2% against the US$18 sum", () => {
    assert.equal(PLANS.integral.priceCents, 1400);
    assert.deepEqual(bundleSaving("integral", INTEGRAL_PARTS), { sumCents: 1800, percent: 22.2 });
  });

  it("paywalls for Explora and Profundiza features also suggest Kionas Integral", () => {
    assert.deepEqual(plansWith("catalog").slice(0, 2), ["explora", "integral"]);
    for (const cap of ["contrast", "objections", "map_evolution"] as const) {
      assert.deepEqual(plansWith(cap).slice(0, 2), ["profundiza", "integral"]);
    }
    assert.equal(plansWith("docente").includes("integral"), false);
    assert.equal(plansWith("docente_plus").includes("integral"), false);
  });

  it("Kionas Integral is its own provider product at 1400 cents monthly", () => {
    assert.deepEqual(productIds({ DODO_PRODUCT_INTEGRAL: "pdt_i", DODO_PRODUCT_EXPLORA: "pdt_a" }), { explora: "pdt_a", integral: "pdt_i" });
    assert.deepEqual(productIds({ DODO_PRODUCT_INTEGRAL: "pdt_a", DODO_PRODUCT_EXPLORA: "pdt_a" }), {});
    assert.deepEqual(productIds({}), {});
    const price = { type: "recurring_price", price: 1400, currency: "USD", payment_frequency_count: 1, payment_frequency_interval: "Month" };
    assert.equal(productMatchesPlan("integral", { is_recurring: true, price }), true);
    assert.equal(productMatchesPlan("integral", { is_recurring: true, price: { ...price, price: 1800 } }), false);
    assert.equal(productMatchesPlan("explora", { is_recurring: true, price }), false);
  });

  it("Docente and Docente Plus differ by rubrics, assessments and sequences", () => {
    assert.equal(docenteTier(capabilitiesFor([], false)), "none");
    assert.equal(docenteTier(capabilitiesFor(["docente"], false)), "base");
    assert.equal(docenteTier(capabilitiesFor(["docente_plus"], false)), "plus");
  });

  it("Familia = Explora + Docente; Familia Plus = Explora + Profundiza + Docente Plus + second adult", () => {
    assert.deepEqual(capabilitiesFor(["familia"], false).sort(), capabilitiesFor(["explora", "docente"], false).sort());
    const plus = capabilitiesFor(["familia_plus"], false).sort();
    assert.deepEqual(plus, [...capabilitiesFor(["explora", "profundiza", "docente_plus"], false), "family_second_adult"].sort());
    assert.deepEqual(plansWith("family_second_adult"), ["familia_plus"]);
  });

  it("keeps institutional access complete without any plan", () => {
    const caps = capabilitiesFor([], true);
    assert.equal(docenteTier(caps), "plus");
    assert.equal(canDialogueWith(caps, "nietzsche"), true);
    assert.equal((caps as unknown[]).includes("family_second_adult"), false);
  });

  it("only active and past-due subscriptions open features", () => {
    assert.equal((["active", "past_due"] as const).every(grantsAccess), true);
    assert.equal((["on_hold", "paused", "canceled", "expired", "failed", "pending"] as const).some(grantsAccess), false);
  });

  it("carries the refused feature to the page", () => {
    assert.equal(paywallFrom(paywallError("contrast")), "contrast");
    assert.equal(paywallFrom(new Error("Server error: PAYWALL:docente_plus (500)")), "docente_plus");
    assert.equal(paywallFrom(new Error("PAYWALL:nope")), null);
    assert.equal(paywallFrom(new Error("boom")), null);
  });
});

describe("webhook signature", () => {
  const secret = `whsec_${Buffer.from("test-signing-key-for-unit-tests").toString("base64")}`;
  const body = JSON.stringify(subEvent("subscription.active", { status: "active" }));
  const now = Date.parse("2026-12-29T18:00:30Z");
  const timestamp = String(Date.parse("2026-12-29T18:00:00Z") / 1000);
  const signature = signStandardWebhook(secret, "msg_1", timestamp, body);
  const base = { secret, id: "msg_1", timestamp, signature, body, now };

  it("accepts a correctly signed delivery, also among rotated signatures", () => {
    assert.equal(verifyStandardWebhook(base), true);
    assert.equal(verifyStandardWebhook({ ...base, signature: `v1,AAAA ${signature}` }), true);
  });

  it("rejects a changed body, another id, a wrong secret, a missing or stale signature", () => {
    assert.equal(verifyStandardWebhook({ ...base, body: body.replace("explora", "fplus") }), false);
    assert.equal(verifyStandardWebhook({ ...base, id: "msg_2" }), false);
    assert.equal(verifyStandardWebhook({ ...base, secret: `whsec_${Buffer.from("other").toString("base64")}` }), false);
    assert.equal(verifyStandardWebhook({ ...base, signature: "" }), false);
    assert.equal(verifyStandardWebhook({ ...base, now: now + 6 * 60 * 1000 }), false);
  });
});

describe("subscription events", () => {
  const read = (type: string, data: Record<string, unknown>) => interpretEvent(subEvent(type, data), PRODUCTS);

  it("purchase: activates the plan of the product that was charged", () => {
    const r = read("subscription.active", { status: "active" });
    matches(r, { kind: "subscription", change: { userId: USER, plan: "explora", status: "active", subscriptionId: "sub_1", customerId: "cus_1", cancelAtPeriodEnd: false } });
    if (r.kind === "subscription") assert.equal(grantsAccess(r.change.status), true);
  });

  it("purchase and cancellation of Kionas Integral follow the charged product", () => {
    const on = read("subscription.active", { status: "active", product_id: "pdt_integral" });
    matches(on, { kind: "subscription", change: { plan: "integral", status: "active" } });
    const off = read("subscription.cancelled", { status: "cancelled", product_id: "pdt_integral" });
    matches(off, { kind: "subscription", change: { plan: "integral", status: "canceled" } });
    if (off.kind === "subscription") assert.equal(grantsAccess(off.change.status), false);
  });

  it("never takes the plan from metadata", () => {
    const r = read("subscription.active", { status: "active", metadata: { user_id: USER, plan: "familia_plus" } });
    matches(r, { kind: "subscription", change: { plan: "explora" } });
  });

  it("suspension: a subscription on hold closes access", () => {
    const r = read("subscription.on_hold", { status: "on_hold" });
    matches(r, { kind: "subscription", change: { status: "on_hold" } });
    if (r.kind === "subscription") assert.equal(grantsAccess(r.change.status), false);
  });

  it("cancellation: scheduled keeps access until the period ends, then closes it", () => {
    const scheduled = read("subscription.updated", { status: "active", cancel_at_next_billing_date: true });
    matches(scheduled, { kind: "subscription", change: { status: "active", cancelAtPeriodEnd: true, periodEnd: "2027-01-29T18:00:00.000Z" } });
    const ended = read("subscription.cancelled", { status: "cancelled", next_billing_date: null });
    matches(ended, { kind: "subscription", change: { status: "canceled", periodEnd: null } });
    if (ended.kind === "subscription") assert.equal(grantsAccess(ended.change.status), false);
  });

  it("ignores unknown products, other events and malformed payloads", () => {
    assert.deepEqual(read("subscription.active", { status: "active", product_id: "pdt_other" }), { kind: "ignored", reason: "unknown_product" });
    assert.deepEqual(interpretEvent({ type: "payment.succeeded", data: {} }, PRODUCTS), { kind: "ignored", reason: "not_subscription" });
    assert.deepEqual(read("subscription.active", { status: "weird" }), { kind: "ignored", reason: "malformed" });
    assert.deepEqual(interpretEvent(null, PRODUCTS), { kind: "ignored", reason: "not_subscription" });
  });

  it("does not trust a user reference that is not an account id", () => {
    matches(read("subscription.active", { status: "active", metadata: { user_id: "1 OR 1=1" } }), { change: { userId: null } });
  });
});

describe("plans invitation for the free tier", () => {
  it("appears after the 2nd interaction and then every 2 (2nd, 4th, 6th, 8th)", () => {
    const shown: number[] = [];
    let count = 0;
    for (let i = 0; i < 8; i += 1) {
      const next = countInteraction(count);
      count = next.count;
      if (next.prompt) shown.push(count);
    }
    assert.deepEqual(shown, [2, 4, 6, 8]);
    assert.deepEqual(countInteraction(Number.NaN), { count: 1, prompt: false });
  });

  it("never appears for anyone with a paid plan or institutional access", () => {
    assert.equal(isFreeTier({ plans: [], institutional: false }), true);
    for (const plan of Object.keys(PLANS)) assert.equal(isFreeTier({ plans: [plan], institutional: false }), false);
    assert.equal(isFreeTier({ plans: [], institutional: true }), false);
    assert.equal(isFreeTier(undefined), false);
  });

  it("offers every paid plan once, in two tabs, and recommends Kionas Integral", () => {
    assert.deepEqual(PROMPT_TABS.map((t) => t.plans), [
      ["explora", "profundiza", "integral"],
      ["docente", "docente_plus", "familia", "familia_plus"],
    ]);
    assert.deepEqual(PROMPT_TABS.flatMap((t) => t.plans).sort(), Object.keys(PLANS).sort());
    assert.equal(RECOMMENDED_PLAN, "integral");
  });
});
