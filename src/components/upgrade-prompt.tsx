import { useEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Link, useLocation } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { startCheckout } from "@/lib/billing/billing.functions";
import { bundleSaving, formatPrice, INTEGRAL_PARTS, PLANS, type PlanKey } from "@/lib/billing/plans";
import { billingErrorText, useBilling } from "@/lib/billing/use-billing";
import {
  countInteraction,
  INTERACTION_EVENT,
  isFreeTier,
  PROMPT_TABS,
  readInteractionCount,
  RECOMMENDED_PLAN,
  writeInteractionCount,
} from "@/lib/billing/upgrade-prompt";

/** Invitation to the paid plans for people on the free tier, after every second interaction. Always dismissible. */
export function UpgradePrompt() {
  const { lang } = useI18n();
  const es = lang === "es";
  const { pathname } = useLocation();
  const billing = useBilling();
  const state = billing.data;
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const checkoutFn = useServerFn(startCheckout);

  const free = isFreeTier(state);
  const live = useRef({ free, pathname });
  live.current = { free, pathname };

  useEffect(() => {
    const onInteraction = () => {
      if (!live.current.free) return;
      const next = countInteraction(readInteractionCount());
      writeInteractionCount(next.count);
      if (next.prompt && live.current.pathname !== "/planes") {
        setError(null);
        setOpen(true);
      }
    };
    window.addEventListener(INTERACTION_EVENT, onInteraction);
    return () => window.removeEventListener(INTERACTION_EVENT, onInteraction);
  }, []);

  // A plan that becomes active while the invitation is open closes it.
  useEffect(() => {
    if (!free) setOpen(false);
  }, [free]);

  const buy = useMutation({
    mutationFn: (plan: PlanKey) => checkoutFn({ data: { plan } }),
    onMutate: () => setError(null),
    onSuccess: ({ url }) => window.location.assign(url),
    onError: (e) => setError(billingErrorText(e, es)),
  });

  const saving = bundleSaving("integral", INTEGRAL_PARTS);
  const savingText = saving.percent.toLocaleString(es ? "es" : "en", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const cta =
    "btn-gold focus-mist mt-5 block w-full px-4 py-2.5 text-center text-small disabled:opacity-50";

  const card = (key: PlanKey) => {
    const plan = PLANS[key];
    const recommended = key === RECOMMENDED_PLAN;
    const direct = Boolean(state?.signedIn && state.checkout.purchasable.includes(key));
    const label = es ? `Elegir ${plan.name.es}` : `Choose ${plan.name.en}`;
    return (
      <article
        key={key}
        data-testid={`upgrade-plan-${key}`}
        className={cn(
          "relative flex h-full flex-col rounded-lg border bg-background/40 p-5 transition duration-300",
          "hover:-translate-y-0.5 hover:border-primary/70 hover:shadow-[0_0_28px_-10px_var(--primary)] motion-reduce:transition-none motion-reduce:hover:translate-y-0",
          recommended ? "border-primary/60" : "border-border",
        )}
      >
        {recommended && (
          <span className="absolute -top-2.5 right-4 rounded-full bg-primary px-2.5 py-0.5 text-micro font-medium text-primary-foreground">
            {es ? "Recomendado" : "Recommended"}
          </span>
        )}
        <p className="label">{plan.name[lang]}</p>
        <p className="mt-2 font-serif text-title font-light text-foreground">
          {recommended && (
            <span className="mr-2 text-subtitle text-muted-foreground line-through">{formatPrice(saving.sumCents)}</span>
          )}
          {formatPrice(plan.priceCents)}
          <span className="ml-1 text-small text-muted-foreground">/{es ? "mes" : "month"}</span>
        </p>
        {recommended && (
          <p className="mt-1 text-micro text-primary">
            {es
              ? `Ahorra ${savingText} % frente a la suma de los precios de Explora y Profundiza.`
              : `Save ${savingText}% against the sum of the Explore and Deepen prices.`}
          </p>
        )}
        <ul className="mt-4 flex-1 space-y-1.5 text-small leading-relaxed text-foreground">
          {plan.features.slice(0, 4).map((f) => (
            <li key={f.es} className="flex gap-2">
              <span aria-hidden className="text-primary">·</span>
              <span>{f[lang]}</span>
            </li>
          ))}
        </ul>
        {direct ? (
          <button type="button" disabled={buy.isPending} onClick={() => buy.mutate(key)} className={cta}>
            {buy.isPending && buy.variables === key ? (es ? "Abriendo el pago…" : "Opening checkout…") : label}
          </button>
        ) : (
          <Link to="/planes" onClick={() => setOpen(false)} className={cta}>
            {label}
          </Link>
        )}
      </article>
    );
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 motion-reduce:animate-none" />
        <DialogPrimitive.Content
          data-testid="upgrade-prompt"
          className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-4xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-xl border border-primary/25 bg-card/75 p-5 shadow-2xl backdrop-blur-xl duration-300 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 motion-reduce:animate-none sm:p-8"
        >
          <DialogPrimitive.Close
            aria-label={es ? "Cerrar" : "Close"}
            className="focus-mist absolute right-3 top-3 rounded-full p-2 text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </DialogPrimitive.Close>

          <p className="label text-primary">{es ? "Planes Kionas" : "Kionas plans"}</p>
          <DialogPrimitive.Title className="mt-2 max-w-2xl pr-8 font-serif text-title font-light text-foreground">
            {es ? "No detengas el diálogo aquí" : "Don't stop the dialogue here"}
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="mt-2 max-w-2xl text-small leading-relaxed text-muted-foreground">
            {es
              ? "Puedes seguir gratis con Platón, Aristóteles y Kant. Si quieres profundizar con todo el catálogo y todas las herramientas, elige un plan."
              : "You can carry on free with Plato, Aristotle and Kant. To go deeper with the whole catalogue and every tool, choose a plan."}
          </DialogPrimitive.Description>

          <Tabs defaultValue="individual" className="mt-6">
            <TabsList className="h-auto bg-background/50 p-1">
              <TabsTrigger value="individual" className="px-4 py-1.5">
                Individual
              </TabsTrigger>
              <TabsTrigger value="teaching" className="px-4 py-1.5">
                {es ? "Docentes y familias" : "Teachers and families"}
              </TabsTrigger>
            </TabsList>
            {PROMPT_TABS.map((tab) => (
              <TabsContent key={tab.id} value={tab.id} className="mt-5">
                <div className={cn("grid gap-4", tab.id === "individual" ? "md:grid-cols-3" : "sm:grid-cols-2")}>
                  {tab.plans.map(card)}
                </div>
              </TabsContent>
            ))}
          </Tabs>

          {error && (
            <p role="alert" className="mt-4 text-small text-destructive">
              {error}
            </p>
          )}
          <p className="mt-5 text-micro text-muted-foreground">
            {es
              ? "Precios mensuales en dólares. Pagos en modo de prueba: no se realiza ningún cobro real."
              : "Monthly prices in US dollars. Payments are in test mode: no real charge is made."}
          </p>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
