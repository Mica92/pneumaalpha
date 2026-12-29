import { createHmac, timingSafeEqual } from "node:crypto";
import { isPlanKey, mapDodoStatus, type AppStatus, type PlanKey } from "./plans";

const TOLERANCE_MS = 5 * 60 * 1000;

/** Standard Webhooks check (the scheme Dodo Payments signs with): HMAC-SHA256 over `id.timestamp.body`. */
export function verifyStandardWebhook(input: {
  secret: string;
  id: string;
  timestamp: string;
  signature: string;
  body: string;
  now?: number;
}): boolean {
  const { secret, id, timestamp, signature, body } = input;
  if (!secret || !id || !timestamp || !signature) return false;
  const seconds = Number(timestamp);
  if (!Number.isFinite(seconds)) return false;
  if (Math.abs((input.now ?? Date.now()) - seconds * 1000) > TOLERANCE_MS) return false;
  const key = Buffer.from(secret.startsWith("whsec_") ? secret.slice(6) : secret, "base64");
  if (!key.length) return false;
  const expected = createHmac("sha256", key).update(`${id}.${timestamp}.${body}`).digest();
  for (const part of signature.split(" ")) {
    const [version, value] = part.split(",");
    if (version !== "v1" || !value) continue;
    const got = Buffer.from(value, "base64");
    if (got.length === expected.length && timingSafeEqual(got, expected)) return true;
  }
  return false;
}

export function signStandardWebhook(secret: string, id: string, timestamp: string, body: string): string {
  const key = Buffer.from(secret.startsWith("whsec_") ? secret.slice(6) : secret, "base64");
  return `v1,${createHmac("sha256", key).update(`${id}.${timestamp}.${body}`).digest("base64")}`;
}

export type SubscriptionChange = {
  /** Null when the provider sent no user reference; the caller may resolve it from the customer. */
  userId: string | null;
  plan: PlanKey;
  status: AppStatus;
  subscriptionId: string;
  customerId: string;
  productId: string;
  periodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  eventAt: string;
};

export type Interpreted =
  | { kind: "subscription"; change: SubscriptionChange }
  | { kind: "ignored"; reason: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const str = (v: unknown) => (typeof v === "string" ? v : "");
const isoOrNull = (v: unknown) => {
  const s = str(v);
  return s && !Number.isNaN(Date.parse(s)) ? new Date(s).toISOString() : null;
};

/**
 * Turns a verified event into the subscription state to store. The plan comes only from the
 * product the provider charged for, never from metadata, so a buyer cannot name their own plan.
 */
export function interpretEvent(event: unknown, productToPlan: Readonly<Record<string, PlanKey>>): Interpreted {
  const e = obj(event);
  const type = str(e["type"]);
  if (!type.startsWith("subscription.")) return { kind: "ignored", reason: "not_subscription" };
  const d = obj(e["data"]);
  const subscriptionId = str(d["subscription_id"]);
  const productId = str(d["product_id"]);
  const status = mapDodoStatus(d["status"]);
  if (!subscriptionId || !status) return { kind: "ignored", reason: "malformed" };
  const plan = productToPlan[productId];
  if (!plan || !isPlanKey(plan)) return { kind: "ignored", reason: "unknown_product" };
  const meta = obj(d["metadata"]);
  const uid = str(meta["user_id"]);
  return {
    kind: "subscription",
    change: {
      userId: UUID.test(uid) ? uid : null,
      plan,
      status,
      subscriptionId,
      customerId: str(obj(d["customer"])["customer_id"]),
      productId,
      periodEnd: isoOrNull(d["next_billing_date"]),
      cancelAtPeriodEnd: d["cancel_at_next_billing_date"] === true,
      eventAt: isoOrNull(e["timestamp"]) ?? new Date().toISOString(),
    },
  };
}
