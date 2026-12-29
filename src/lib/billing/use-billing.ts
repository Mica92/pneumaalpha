import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/use-auth";
import { getBillingState, type BillingState } from "./billing.functions";

export const billingKey = (userId: string | null, anonymous: boolean) => ["billing", userId ?? "none", anonymous] as const;

/** The signed-in person's plans and what they open; anonymous visitors get the free tier. */
export function useBilling() {
  const { user, loading } = useAuth();
  const fetchState = useServerFn(getBillingState);
  return useQuery<BillingState>({
    queryKey: billingKey(user?.id ?? null, user?.is_anonymous ?? true),
    queryFn: () => fetchState(),
    enabled: !loading && Boolean(user),
    staleTime: 60_000,
    retry: 1,
  });
}

export function billingErrorText(err: unknown, es: boolean): string {
  const msg = String((err as { message?: string } | null)?.message ?? err ?? "");
  if (msg.includes("SIGN_IN_REQUIRED")) return es ? "Entra con Google para continuar." : "Sign in with Google to continue.";
  if (msg.includes("ALREADY_SUBSCRIBED")) return es ? "Ya tienes este plan activo." : "You already have this plan.";
  if (msg.includes("BILLING_NOT_CONFIGURED"))
    return es ? "El pago de prueba de este plan aún no está configurado." : "Test checkout for this plan is not configured yet.";
  if (msg.includes("BILLING_PRODUCT_MISMATCH"))
    return es
      ? "El precio configurado en el proveedor no coincide con este plan. No se inició ningún pago."
      : "The price configured at the provider does not match this plan. No payment was started.";
  if (msg.includes("BILLING_LIVE_DISABLED"))
    return es ? "Los cobros reales no están activados." : "Real charges are not enabled.";
  if (msg.includes("NO_SUBSCRIPTION")) return es ? "No hay una suscripción que gestionar." : "There is no subscription to manage.";
  if (msg.includes("FAMILY_SAME_EMAIL")) return es ? "Indica el correo del otro adulto, no el tuyo." : "Enter the other adult's email, not yours.";
  if (msg.includes("FAMILY_ALREADY_INVITED")) return es ? "Ya hay un segundo adulto en tu plan." : "Your plan already has a second adult.";
  if (msg.includes("FAMILY_KIND"))
    return es ? "Ese tipo de material no tiene versión para compartir." : "That kind of material has no version to share.";
  if (msg.includes("PAYWALL")) return es ? "Tu plan no incluye esta acción." : "Your plan does not include this action.";
  return es ? "No pudimos completar la acción. Inténtalo de nuevo." : "We could not complete the action. Please try again.";
}
