import { Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { formatPrice, PAYWALL_COPY, PLANS, plansWith, type Capability } from "@/lib/billing/plans";

/** Contextual paywall: says which feature needs a plan and which plans open it. Never about message counts. */
export function Paywall({ capability, className }: { capability: Capability; className?: string }) {
  const { lang } = useI18n();
  const es = lang === "es";
  const copy = PAYWALL_COPY[capability];
  const plans = plansWith(capability).slice(0, 3);
  return (
    <section
      data-testid={`paywall-${capability}`}
      aria-label={es ? "Función incluida en un plan" : "Feature included in a plan"}
      className={cn("card-editorial p-6", className)}
    >
      <p className="label text-primary">{es ? "Incluido en un plan" : "Included in a plan"}</p>
      <h2 className="mt-2 font-serif text-subtitle font-light text-foreground">{copy.title[lang]}</h2>
      <p className="mt-2 max-w-xl text-small leading-relaxed text-muted-foreground">{copy.body[lang]}</p>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-small text-foreground">
        {plans.map((k) => (
          <li key={k}>
            {PLANS[k].name[lang]} · {formatPrice(PLANS[k].priceCents)}/{es ? "mes" : "mo"}
          </li>
        ))}
      </ul>
      <Link to="/planes" className="btn-gold focus-mist mt-5 inline-block px-5 py-2.5 text-small">
        {es ? "Ver planes" : "See plans"}
      </Link>
    </section>
  );
}
