/**
 * Kionas plan catalogue and the rules that turn plans into permissions.
 * Client-safe: shared by the plans page, paywalls, server functions and tests.
 */
export type L = { es: string; en: string };

export type PlanKey = "explora" | "profundiza" | "integral" | "docente" | "docente_plus" | "familia" | "familia_plus";
export const PLAN_KEYS: PlanKey[] = ["explora", "profundiza", "integral", "docente", "docente_plus", "familia", "familia_plus"];

export type Capability =
  | "catalog" // dialogue with every thinker
  | "connections" // author / idea / tradition connections and tradition dialogue
  | "contrast" // compare perspectives without limit, choosing the thinkers
  | "objections" // confront a thesis with objections
  | "map_evolution" // personal map beyond the first connection
  | "docente" // Docente workspace: dilemmas, Socratic guides, export
  | "docente_plus" // adaptable rubrics, assessments, sequences
  | "family_second_adult";

/** Thinkers anyone can talk to in full, with history, without paying. */
export const FREE_THINKERS = ["plato", "aristotle", "kant"] as const;
export const FREE_LIMITS = { comparison: 1, mapConnection: 1 } as const;

export type Plan = {
  key: PlanKey;
  priceCents: number;
  currency: "USD";
  interval: "Month";
  name: L;
  tagline: L;
  features: L[];
  capabilities: Capability[];
};

const EXPLORA: Capability[] = ["catalog", "connections"];
const PROFUNDIZA: Capability[] = ["contrast", "objections", "map_evolution"];

export const PLANS: Record<PlanKey, Plan> = {
  explora: {
    key: "explora",
    priceCents: 900,
    currency: "USD",
    interval: "Month",
    name: { es: "Explora", en: "Explore" },
    tagline: { es: "Descubre con quién pensar.", en: "Discover who to think with." },
    features: [
      { es: "Catálogo completo de pensadores", en: "The full catalogue of thinkers" },
      { es: "Conexiones entre autores, ideas y corrientes", en: "Connections between authors, ideas and traditions" },
      { es: "Diálogo con cualquier pensador o corriente", en: "Dialogue with any thinker or tradition" },
    ],
    capabilities: EXPLORA,
  },
  profundiza: {
    key: "profundiza",
    priceCents: 900,
    currency: "USD",
    interval: "Month",
    name: { es: "Profundiza", en: "Deepen" },
    tagline: { es: "Profundiza en una pregunta que ya tienes.", en: "Go deeper into a question you already have." },
    features: [
      { es: "Selección de pensadores para tu pregunta", en: "A selection of thinkers for your question" },
      { es: "Contraste de perspectivas sin límite", en: "Unlimited contrast of perspectives" },
      { es: "Objeciones a tu propia tesis", en: "Objections to your own thesis" },
      { es: "Evolución de tu mapa personal", en: "The evolution of your personal map" },
    ],
    capabilities: PROFUNDIZA,
  },
  integral: {
    key: "integral",
    priceCents: 1400,
    currency: "USD",
    interval: "Month",
    name: { es: "Kionas Integral", en: "Kionas Integral" },
    tagline: { es: "Descubre con quién pensar y profundiza, en un solo plan.", en: "Discover who to think with and go deeper, in one plan." },
    features: [
      { es: "Todo lo de Explora", en: "Everything in Explore" },
      { es: "Todo lo de Profundiza", en: "Everything in Deepen" },
    ],
    capabilities: [...EXPLORA, ...PROFUNDIZA],
  },
  docente: {
    key: "docente",
    priceCents: 1800,
    currency: "USD",
    interval: "Month",
    name: { es: "Docente", en: "Teacher" },
    tagline: { es: "Prepara conversaciones que enseñan a pensar.", en: "Prepare conversations that teach thinking." },
    features: [
      { es: "Dilemas para trabajar un concepto", en: "Dilemmas to work on a concept" },
      { es: "Guías socráticas", en: "Socratic guides" },
      { es: "Exportación a PDF y Word", en: "Export to PDF and Word" },
    ],
    capabilities: ["docente"],
  },
  docente_plus: {
    key: "docente_plus",
    priceCents: 2500,
    currency: "USD",
    interval: "Month",
    name: { es: "Docente Plus", en: "Teacher Plus" },
    tagline: { es: "Todo Docente, más evaluación y secuencias.", en: "Everything in Teacher, plus assessment and sequences." },
    features: [
      { es: "Todo lo de Docente", en: "Everything in Teacher" },
      { es: "Rúbricas adaptables", en: "Adaptable rubrics" },
      { es: "Evaluaciones con pauta", en: "Assessments with answer keys" },
      { es: "Secuencias de clase y programas", en: "Class sequences and syllabi" },
    ],
    capabilities: ["docente", "docente_plus"],
  },
  familia: {
    key: "familia",
    priceCents: 2400,
    currency: "USD",
    interval: "Month",
    name: { es: "Familia", en: "Family" },
    tagline: { es: "Explora y Docente, juntos en casa.", en: "Explore and Teacher, together at home." },
    features: [
      { es: "Todo lo de Explora", en: "Everything in Explore" },
      { es: "Todo lo de Docente", en: "Everything in Teacher" },
    ],
    capabilities: [...EXPLORA, "docente"],
  },
  familia_plus: {
    key: "familia_plus",
    priceCents: 3800,
    currency: "USD",
    interval: "Month",
    name: { es: "Familia Plus", en: "Family Plus" },
    tagline: { es: "Todo Kionas para dos adultos.", en: "All of Kionas for two adults." },
    features: [
      { es: "Explora, Profundiza y Docente Plus", en: "Explore, Deepen and Teacher Plus" },
      { es: "Segundo adulto incluido", en: "A second adult included" },
      { es: "Actividades compartidas entre ambos", en: "Activities shared between both" },
      { es: "Historiales privados para cada uno", en: "Private histories for each" },
    ],
    capabilities: [...EXPLORA, ...PROFUNDIZA, "docente", "docente_plus", "family_second_adult"],
  },
};

export const FREE_FEATURES: L[] = [
  { es: "Sin tarjeta y sin límite de mensajes", en: "No card and no message limit" },
  { es: "Diálogo completo con Platón, Aristóteles y Kant", en: "Full dialogue with Plato, Aristotle and Kant" },
  { es: "Historial de tus conversaciones", en: "Your conversation history" },
  { es: "Una comparación y una conexión en tu mapa personal", en: "One comparison and one connection in your personal map" },
  { es: "Guía de muestra con rúbrica y actividad para el hogar", en: "A sample guide with a rubric and a home activity" },
];

/** Plans sold before this catalogue: they keep every student feature. */
const LEGACY_PLANS = ["monthly", "semiannual", "lifetime"];
const STUDENT_ALL: Capability[] = [...EXPLORA, ...PROFUNDIZA];

export function isPlanKey(v: unknown): v is PlanKey {
  return typeof v === "string" && (PLAN_KEYS as string[]).includes(v);
}

/** Institutional access (approved teacher or admin) keeps everything it had before plans existed. */
export function capabilitiesFor(plans: readonly string[], institutional: boolean): Capability[] {
  const out = new Set<Capability>();
  for (const p of plans) {
    if (isPlanKey(p)) for (const c of PLANS[p].capabilities) out.add(c);
    else if (LEGACY_PLANS.includes(p)) for (const c of STUDENT_ALL) out.add(c);
  }
  if (institutional) for (const c of [...STUDENT_ALL, "docente", "docente_plus"] as Capability[]) out.add(c);
  return [...out];
}

export function canDialogueWith(caps: readonly Capability[], thinker: string): boolean {
  return (FREE_THINKERS as readonly string[]).includes(thinker) || caps.includes("catalog");
}

export function docenteTier(caps: readonly Capability[]): "none" | "base" | "plus" {
  return caps.includes("docente_plus") ? "plus" : caps.includes("docente") ? "base" : "none";
}

/** How much cheaper a bundle is than the summed catalogue prices of the plans it joins, as a percentage with one decimal. */
export function bundleSaving(bundle: PlanKey, parts: readonly PlanKey[]): { sumCents: number; percent: number } {
  const sumCents = parts.reduce((n, k) => n + PLANS[k].priceCents, 0);
  const percent = sumCents > 0 ? Math.round(((sumCents - PLANS[bundle].priceCents) / sumCents) * 1000) / 10 : 0;
  return { sumCents, percent };
}
export const INTEGRAL_PARTS: PlanKey[] = ["explora", "profundiza"];

/** Cheapest plans first: the ones a paywall should suggest for a capability. */
export function plansWith(cap: Capability): PlanKey[] {
  return PLAN_KEYS.filter((k) => PLANS[k].capabilities.includes(cap)).sort(
    (a, b) => PLANS[a].priceCents - PLANS[b].priceCents,
  );
}

export const PAYWALL_COPY: Record<Capability, { title: L; body: L }> = {
  catalog: {
    title: { es: "Este pensador forma parte de Explora", en: "This thinker is part of Explore" },
    body: {
      es: "Puedes dialogar sin límite con Platón, Aristóteles y Kant. Con Explora conversas con todo el catálogo.",
      en: "You can talk without limits with Plato, Aristotle and Kant. Explore opens the whole catalogue.",
    },
  },
  connections: {
    title: { es: "El diálogo con corrientes forma parte de Explora", en: "Dialogue with traditions is part of Explore" },
    body: {
      es: "Explora abre las conexiones entre autores, ideas y corrientes, y el diálogo con cada una.",
      en: "Explore opens the connections between authors, ideas and traditions, and dialogue with each of them.",
    },
  },
  contrast: {
    title: { es: "Ya usaste tu comparación gratuita", en: "You have used your free comparison" },
    body: {
      es: "Con Profundiza contrastas perspectivas las veces que quieras y eliges a los pensadores para tu pregunta.",
      en: "With Deepen you contrast perspectives as often as you like and choose the thinkers for your question.",
    },
  },
  objections: {
    title: { es: "Las objeciones forman parte de Profundiza", en: "Objections are part of Deepen" },
    body: {
      es: "Profundiza pone tu tesis frente a las mejores objeciones de una corriente.",
      en: "Deepen puts your thesis in front of a tradition's strongest objections.",
    },
  },
  map_evolution: {
    title: { es: "Tu mapa ya tiene su primera conexión", en: "Your map already has its first connection" },
    body: {
      es: "Con Profundiza tu mapa personal sigue creciendo y puedes ver cómo evoluciona. Lo que ya guardaste se conserva.",
      en: "With Deepen your personal map keeps growing and you can see how it evolves. What you saved stays.",
    },
  },
  docente: {
    title: { es: "Kionas Docente", en: "Kionas for teachers" },
    body: {
      es: "El plan Docente incluye dilemas, guías socráticas y exportación.",
      en: "The Teacher plan includes dilemmas, Socratic guides and export.",
    },
  },
  docente_plus: {
    title: { es: "Esta herramienta forma parte de Docente Plus", en: "This tool is part of Teacher Plus" },
    body: {
      es: "Docente Plus añade rúbricas adaptables, evaluaciones y secuencias. Tus materiales guardados siguen disponibles.",
      en: "Teacher Plus adds adaptable rubrics, assessments and sequences. Your saved materials stay available.",
    },
  },
  family_second_adult: {
    title: { es: "El segundo adulto forma parte de Familia Plus", en: "The second adult is part of Family Plus" },
    body: {
      es: "Familia Plus incluye a un segundo adulto, con actividades compartidas e historiales privados.",
      en: "Family Plus includes a second adult, with shared activities and private histories.",
    },
  },
};

const PAYWALL_PREFIX = "PAYWALL:";
export const paywallError = (cap: Capability) => new Error(`${PAYWALL_PREFIX}${cap}`);

/** Reads the capability a server function refused, from the error it threw. */
export function paywallFrom(err: unknown): Capability | null {
  const msg = String((err as { message?: string } | null)?.message ?? err ?? "");
  const at = msg.indexOf(PAYWALL_PREFIX);
  if (at < 0) return null;
  const cap = msg.slice(at + PAYWALL_PREFIX.length).match(/^[a-z_]+/)?.[0];
  return cap && cap in PAYWALL_COPY ? (cap as Capability) : null;
}

/* ───────── Provider rules (Dodo Payments) ───────── */

export type AppStatus = "active" | "past_due" | "pending" | "on_hold" | "paused" | "canceled" | "expired" | "failed";

const STATUS_MAP: Record<string, AppStatus> = {
  active: "active",
  past_due: "past_due",
  pending: "pending",
  on_hold: "on_hold",
  paused: "paused",
  cancelled: "canceled",
  expired: "expired",
  failed: "failed",
};
export const mapDodoStatus = (s: unknown): AppStatus | null => (typeof s === "string" ? (STATUS_MAP[s] ?? null) : null);

/** Suspended (on hold, paused), cancelled, expired and failed subscriptions open nothing. */
export const grantsAccess = (s: AppStatus) => s === "active" || s === "past_due";

export type ProductShape = {
  is_recurring?: unknown;
  price?: {
    type?: unknown;
    price?: unknown;
    currency?: unknown;
    payment_frequency_count?: unknown;
    payment_frequency_interval?: unknown;
  } | null;
};

/** A provider product may be sold for a plan only if it charges exactly the catalogue price, monthly, in USD. */
export function productMatchesPlan(plan: PlanKey, product: ProductShape): boolean {
  const p = product.price;
  const want = PLANS[plan];
  return (
    product.is_recurring === true &&
    !!p &&
    p.type === "recurring_price" &&
    p.price === want.priceCents &&
    p.currency === want.currency &&
    p.payment_frequency_count === 1 &&
    p.payment_frequency_interval === want.interval
  );
}

export const formatPrice = (cents: number) => `US$${cents % 100 === 0 ? cents / 100 : (cents / 100).toFixed(2)}`;
