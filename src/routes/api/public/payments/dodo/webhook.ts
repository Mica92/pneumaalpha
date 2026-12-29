import { createFileRoute } from "@tanstack/react-router";

/**
 * Dodo Payments webhook (test mode). Signed with Standard Webhooks; every delivery is
 * verified against the raw body, recorded once by its id, and applied in event order.
 */
export const Route = createFileRoute("/api/public/payments/dodo/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["DODO_PAYMENTS_WEBHOOK_KEY"];
        if (!secret) return new Response("Not configured", { status: 503 });

        const body = await request.text();
        const id = request.headers.get("webhook-id") ?? "";
        const { verifyStandardWebhook, interpretEvent } = await import("@/lib/billing/webhook.server");
        const valid = verifyStandardWebhook({
          secret,
          id,
          timestamp: request.headers.get("webhook-timestamp") ?? "",
          signature: request.headers.get("webhook-signature") ?? "",
          body,
        });
        if (!valid) return new Response("Invalid signature", { status: 401 });

        let event: unknown;
        try {
          event = JSON.parse(body);
        } catch {
          return new Response("Bad payload", { status: 400 });
        }
        const type = typeof (event as { type?: unknown })?.type === "string" ? (event as { type: string }).type : "";

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { productToPlan, DODO_ENVIRONMENT } = await import("@/lib/billing/dodo.server");

        // Idempotency: a delivery already processed is acknowledged and skipped; a failed one is retried.
        const { data: seen } = await supabaseAdmin
          .from("billing_webhook_events")
          .select("processed_at")
          .eq("webhook_id", id)
          .maybeSingle();
        if (seen?.processed_at) return Response.json({ received: true, duplicate: true });
        if (!seen) {
          const { error } = await supabaseAdmin
            .from("billing_webhook_events")
            .insert({ webhook_id: id, event_type: type.slice(0, 80) });
          if (error && error.code !== "23505") return new Response("Storage error", { status: 500 });
        }

        const result = interpretEvent(event, productToPlan());
        let outcome = result.kind === "ignored" ? `ignored:${result.reason}` : "applied";
        if (result.kind === "subscription") {
          const c = result.change;
          let userId = c.userId;
          if (!userId && c.customerId) {
            const { data: known } = await supabaseAdmin
              .from("subscriptions")
              .select("user_id")
              .eq("dodo_customer_id", c.customerId)
              .limit(1)
              .maybeSingle();
            userId = (known?.user_id as string | undefined) ?? null;
          }
          if (!userId) {
            outcome = "ignored:no_user";
          } else {
            const { data: applied, error } = await supabaseAdmin.rpc("apply_dodo_subscription", {
              _user_id: userId,
              _plan: c.plan,
              _status: c.status,
              _subscription_id: c.subscriptionId,
              _customer_id: c.customerId,
              _product_id: c.productId,
              _environment: DODO_ENVIRONMENT,
              _period_end: c.periodEnd as string,
              _cancel_at_period_end: c.cancelAtPeriodEnd,
              _event_at: c.eventAt,
            });
            if (error) {
              console.error("[dodo webhook] apply failed", error.code);
              return new Response("Processing error", { status: 500 });
            }
            outcome = applied ? "applied" : "skipped:stale";
          }
        }

        await supabaseAdmin
          .from("billing_webhook_events")
          .update({ processed_at: new Date().toISOString(), outcome })
          .eq("webhook_id", id);
        return Response.json({ received: true });
      },
    },
  },
});
