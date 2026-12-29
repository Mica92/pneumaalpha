import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { useI18n } from "@/lib/i18n";
import { lovable } from "@/integrations/lovable";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { openBillingPortal, startCheckout } from "@/lib/billing/billing.functions";
import { bundleSaving, FREE_FEATURES, formatPrice, INTEGRAL_PARTS, PLANS, type PlanKey } from "@/lib/billing/plans";
import { billingErrorText, useBilling } from "@/lib/billing/use-billing";

export const Route = createFileRoute("/_authenticated/planes")({
  validateSearch: (search: Record<string, unknown>): { checkout?: string } =>
    search["checkout"] === "return" ? { checkout: "return" } : {},
  head: () => ({
    meta: [
      { title: `Planes — ${SITE_NAME}` },
      {
        name: "description",
        content:
          "Planes de Kionas: empieza gratis con Platón, Aristóteles y Kant, y elige Explora, Profundiza, Kionas Integral, Docente o Familia cuando quieras ir más lejos.",
      },
      { property: "og:title", content: `Planes — ${SITE_NAME}` },
      {
        property: "og:description",
        content: "Empieza gratis y elige Explora, Profundiza, Docente o Familia cuando quieras ir más lejos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/planes` }],
  }),
  component: PlansPage,
});

const STATUS_LABEL: Record<string, { es: string; en: string }> = {
  active: { es: "Activo", en: "Active" },
  past_due: { es: "Pago pendiente", en: "Payment due" },
  on_hold: { es: "Suspendido por un pago fallido", en: "On hold after a failed payment" },
  paused: { es: "En pausa", en: "Paused" },
};

function PlansPage() {
  const { lang } = useI18n();
  const es = lang === "es";
  const { checkout } = Route.useSearch();
  const qc = useQueryClient();
  const billing = useBilling();
  const state = billing.data;
  const checkoutFn = useServerFn(startCheckout);
  const portalFn = useServerFn(openBillingPortal);
  const [error, setError] = useState<string | null>(null);

  const buy = useMutation({
    mutationFn: (plan: PlanKey) => checkoutFn({ data: { plan } }),
    onMutate: () => setError(null),
    onSuccess: ({ url }) => window.location.assign(url),
    onError: (e) => setError(billingErrorText(e, es)),
  });
  const portal = useMutation({
    mutationFn: () => portalFn(),
    onMutate: () => setError(null),
    onSuccess: ({ url }) => window.location.assign(url),
    onError: (e) => setError(billingErrorText(e, es)),
  });

  // Back from checkout: the subscription arrives by webhook, so look again for a short while.
  const [waiting, setWaiting] = useState(checkout === "return");
  const hasPlan = (state?.subscriptions.length ?? 0) > 0;
  useEffect(() => {
    if (!waiting || hasPlan) return;
    let tries = 0;
    const timer = setInterval(() => {
      tries += 1;
      void qc.invalidateQueries({ queryKey: ["billing"] });
      void qc.invalidateQueries({ queryKey: ["docente-access"] });
      if (tries >= 10) {
        clearInterval(timer);
        setWaiting(false);
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [waiting, hasPlan, qc]);

  const signIn = () =>
    lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/planes` });

  const active = (plan: PlanKey) => state?.subscriptions.find((s) => s.plan === plan);
  const viaFamily = (plan: PlanKey) => Boolean(state?.plans.includes(plan)) && !active(plan);

  const saving = bundleSaving("integral", INTEGRAL_PARTS);
  const savingText = saving.percent.toLocaleString(es ? "es" : "en", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  const card = (key: PlanKey, note?: string) => {
    const plan = PLANS[key];
    const sub = active(key);
    const purchasable = state?.checkout.purchasable.includes(key) ?? false;
    return (
      <article key={key} data-testid={`plan-${key}`} className="card-editorial flex h-full flex-col p-6">
        <p className="label">{plan.name[lang]}</p>
        <p className="mt-3 font-serif text-title font-light text-foreground">
          {formatPrice(plan.priceCents)}
          <span className="ml-1 text-small text-muted-foreground">/{es ? "mes" : "month"}</span>
        </p>
        <p className="mt-2 text-small text-muted-foreground">{plan.tagline[lang]}</p>
        {note && (
          <p data-testid={`plan-${key}-saving`} className="mt-3 text-small text-primary">
            {note}
          </p>
        )}
        <ul className="mt-5 flex-1 space-y-2 text-small leading-relaxed text-foreground">
          {plan.features.map((f) => (
            <li key={f.es} className="flex gap-2">
              <span aria-hidden className="text-primary">·</span>
              <span>{f[lang]}</span>
            </li>
          ))}
        </ul>
        <div className="mt-6">
          {sub ? (
            <p className="text-small text-foreground">
              {STATUS_LABEL[sub.status]?.[lang] ?? sub.status}
              {sub.periodEnd && (
                <span className="block text-micro text-muted-foreground">
                  {sub.cancelAtPeriodEnd
                    ? es
                      ? "Termina el "
                      : "Ends on "
                    : es
                      ? "Se renueva el "
                      : "Renews on "}
                  {new Date(sub.periodEnd).toLocaleDateString(lang)}
                </span>
              )}
            </p>
          ) : viaFamily(key) ? (
            <p className="text-small text-foreground">{es ? "Incluido por tu familia" : "Included through your family"}</p>
          ) : !state ? (
            <p className="text-small text-muted-foreground">…</p>
          ) : !state.signedIn ? (
            <button type="button" onClick={signIn} className="btn-ghost-gold focus-mist w-full px-4 py-2.5 text-small">
              {es ? "Entrar con Google para elegirlo" : "Sign in with Google to choose it"}
            </button>
          ) : (
            <button
              type="button"
              disabled={!purchasable || buy.isPending}
              onClick={() => buy.mutate(key)}
              className="btn-gold focus-mist w-full px-4 py-2.5 text-small disabled:opacity-50"
            >
              {!purchasable
                ? es
                  ? "Pago de prueba sin configurar"
                  : "Test checkout not configured"
                : buy.isPending && buy.variables === key
                  ? es
                    ? "Abriendo el pago…"
                    : "Opening checkout…"
                  : es
                    ? `Elegir ${plan.name.es}`
                    : `Choose ${plan.name.en}`}
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <>
      <SiteNav />
      <main className="route-enter relative z-10 mx-auto max-w-5xl px-5 pb-24 pt-12 md:px-8 md:pt-16">
        <header>
          <p className="label">{es ? "Planes" : "Plans"}</p>
          <h1 className="mt-4 max-w-3xl font-serif text-display font-light text-foreground">
            {es ? "Empieza gratis. Elige un plan cuando quieras ir más lejos." : "Start free. Choose a plan when you want to go further."}
          </h1>
          <p className="mt-4 max-w-2xl text-small leading-relaxed text-muted-foreground">
            {es
              ? "Precios mensuales en dólares. Los pagos están en modo de prueba: no se realiza ningún cobro real."
              : "Monthly prices in US dollars. Payments are in test mode: no real charge is made."}
          </p>
        </header>

        {waiting && !hasPlan && (
          <p role="status" className="card-editorial mt-8 p-4 text-small text-foreground">
            {es ? "Estamos confirmando tu suscripción. Puede tardar unos segundos." : "We are confirming your subscription. This can take a few seconds."}
          </p>
        )}
        {checkout === "return" && hasPlan && (
          <p role="status" className="card-editorial mt-8 p-4 text-small text-foreground">
            {es ? "Tu plan ya está activo." : "Your plan is now active."}
          </p>
        )}
        {state?.institutional && (
          <p className="card-editorial mt-8 p-4 text-small text-foreground">
            {es
              ? "Tu acceso institucional sigue activo e incluye Kionas completo y Kionas Docente. No necesitas un plan."
              : "Your institutional access is still active and includes all of Kionas and Kionas for teachers. You do not need a plan."}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-6 text-small text-destructive">
            {error}
          </p>
        )}

        <section className="card-editorial mt-10 p-6" data-testid="plan-free">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <p className="label">{es ? "Gratis" : "Free"}</p>
            <p className="font-serif text-title font-light text-foreground">US$0</p>
          </div>
          <ul className="mt-4 grid gap-2 text-small leading-relaxed text-foreground sm:grid-cols-2">
            {FREE_FEATURES.map((f) => (
              <li key={f.es} className="flex gap-2">
                <span aria-hidden className="text-primary">·</span>
                <span>{f[lang]}</span>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/filosofos" className="btn-ghost-gold focus-mist px-4 py-2 text-small">
              {es ? "Empezar a dialogar" : "Start a dialogue"}
            </Link>
            <Link to="/muestra" className="btn-ghost-gold focus-mist px-4 py-2 text-small">
              {es ? "Ver la guía de muestra" : "See the sample guide"}
            </Link>
          </div>
        </section>

        <section className="mt-14" aria-labelledby="plans-think">
          <h2 id="plans-think" className="max-w-3xl font-serif text-title font-light text-foreground">
            {es
              ? "¿Quieres descubrir con quién pensar o profundizar en una pregunta que ya tienes?"
              : "Do you want to discover who to think with, or go deeper into a question you already have?"}
          </h2>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {card("explora")}
            {card("profundiza")}
          </div>
          <div className="mt-5">
            {card(
              "integral",
              es
                ? `Ahorra ${savingText} % frente a ${formatPrice(saving.sumCents)}, la suma de los precios de Explora y Profundiza.`
                : `Save ${savingText}% against ${formatPrice(saving.sumCents)}, the sum of the Explore and Deepen prices.`,
            )}
          </div>
        </section>

        <section className="mt-14" aria-labelledby="plans-teach">
          <h2 id="plans-teach" className="font-serif text-title font-light text-foreground">
            {es ? "Para enseñar" : "For teaching"}
          </h2>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {card("docente")}
            {card("docente_plus")}
          </div>
        </section>

        <section className="mt-14" aria-labelledby="plans-family">
          <h2 id="plans-family" className="font-serif text-title font-light text-foreground">
            {es ? "En familia" : "For families"}
          </h2>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {card("familia")}
            {card("familia_plus")}
          </div>
          {state?.plans.includes("familia_plus") || state?.family.pendingInvite ? (
            <Link to="/familia" className="btn-ghost-gold focus-mist mt-6 inline-block px-4 py-2 text-small">
              {es ? "Gestionar mi familia" : "Manage my family"}
            </Link>
          ) : null}
        </section>

        {state?.hasCustomer && (
          <section className="mt-14">
            <h2 className="font-serif text-subtitle font-light text-foreground">
              {es ? "Tu suscripción" : "Your subscription"}
            </h2>
            <p className="mt-2 max-w-xl text-small text-muted-foreground">
              {es
                ? "Cambia el medio de pago, revisa tus recibos o cancela. Si cancelas, tu historial y tus materiales se conservan."
                : "Change your payment method, review receipts or cancel. If you cancel, your history and materials are kept."}
            </p>
            <button
              type="button"
              disabled={portal.isPending}
              onClick={() => portal.mutate()}
              className="btn-ghost-gold focus-mist mt-4 px-4 py-2 text-small disabled:opacity-50"
            >
              {portal.isPending ? (es ? "Abriendo…" : "Opening…") : es ? "Gestionar suscripción" : "Manage subscription"}
            </button>
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
