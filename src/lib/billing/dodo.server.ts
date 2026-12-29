import { PLAN_KEYS, productMatchesPlan, type PlanKey, type ProductShape } from "./plans";

/**
 * Dodo Payments, test mode only. This build has no live endpoint on purpose:
 * a live key cannot charge anyone because every call goes to the test API.
 */
const TEST_API = "https://test.dodopayments.com";
export const DODO_ENVIRONMENT = "test_mode" as const;

export const PRODUCT_ENV: Record<PlanKey, string> = {
  explora: "DODO_PRODUCT_EXPLORA",
  profundiza: "DODO_PRODUCT_PROFUNDIZA",
  integral: "DODO_PRODUCT_INTEGRAL",
  docente: "DODO_PRODUCT_DOCENTE",
  docente_plus: "DODO_PRODUCT_DOCENTE_PLUS",
  familia: "DODO_PRODUCT_FAMILIA",
  familia_plus: "DODO_PRODUCT_FAMILIA_PLUS",
};

function assertTestMode() {
  const env = (process.env["DODO_PAYMENTS_ENVIRONMENT"] ?? DODO_ENVIRONMENT).trim();
  if (env !== DODO_ENVIRONMENT) throw new Error("BILLING_LIVE_DISABLED");
}

/** Product id per plan from the environment. A product shared by two plans is dropped for both. */
export function productIds(env: Record<string, string | undefined> = process.env): Partial<Record<PlanKey, string>> {
  const raw = PLAN_KEYS.map((k) => [k, (env[PRODUCT_ENV[k]] ?? "").trim()] as const).filter(([, id]) => id);
  const out: Partial<Record<PlanKey, string>> = {};
  for (const [k, id] of raw) if (raw.filter(([, other]) => other === id).length === 1) out[k] = id;
  return out;
}

export function productToPlan(): Record<string, PlanKey> {
  const out: Record<string, PlanKey> = {};
  for (const [k, id] of Object.entries(productIds())) out[id] = k as PlanKey;
  return out;
}

export function billingStatus() {
  const apiKey = Boolean(process.env["DODO_PAYMENTS_API_KEY"]);
  let live = false;
  try {
    assertTestMode();
  } catch {
    live = true;
  }
  return {
    environment: DODO_ENVIRONMENT,
    apiKey,
    webhookKey: Boolean(process.env["DODO_PAYMENTS_WEBHOOK_KEY"]),
    purchasable: apiKey && !live ? (Object.keys(productIds()) as PlanKey[]) : [],
  };
}

async function dodo<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  assertTestMode();
  const key = process.env["DODO_PAYMENTS_API_KEY"];
  if (!key) throw new Error("BILLING_NOT_CONFIGURED");
  const res = await fetch(`${TEST_API}${path}`, {
    method: init?.method ?? "GET",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    ...(init?.body === undefined ? {} : { body: JSON.stringify(init.body) }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    console.error("[dodo] request failed", path.split("?")[0], res.status);
    throw new Error("BILLING_PROVIDER_ERROR");
  }
  return (await res.json()) as T;
}

/** Confirms with the provider that the configured product charges the catalogue price, monthly. */
export async function assertProductMatches(plan: PlanKey, productId: string) {
  const product = await dodo<ProductShape>(`/products/${encodeURIComponent(productId)}`);
  if (!productMatchesPlan(plan, product)) throw new Error("BILLING_PRODUCT_MISMATCH");
}

export async function createCheckout(input: {
  productId: string;
  plan: PlanKey;
  userId: string;
  email: string;
  name: string;
  customerId: string | null;
  returnUrl: string;
}): Promise<string> {
  const res = await dodo<{ checkout_url?: string }>("/checkouts", {
    method: "POST",
    body: {
      product_cart: [{ product_id: input.productId, quantity: 1 }],
      customer: input.customerId
        ? { customer_id: input.customerId }
        : { email: input.email, ...(input.name ? { name: input.name } : {}) },
      return_url: input.returnUrl,
      metadata: { user_id: input.userId, plan: input.plan },
    },
  });
  if (!res.checkout_url) throw new Error("BILLING_PROVIDER_ERROR");
  return res.checkout_url;
}

export async function createPortalLink(customerId: string, returnUrl: string): Promise<string> {
  const res = await dodo<{ link?: string }>(
    `/customers/${encodeURIComponent(customerId)}/customer-portal/session?return_url=${encodeURIComponent(returnUrl)}`,
    { method: "POST" },
  );
  if (!res.link) throw new Error("BILLING_PROVIDER_ERROR");
  return res.link;
}
