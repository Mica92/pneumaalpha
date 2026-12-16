import { useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PHILOSOPHERS, type PhilosopherId } from "@/lib/philosophers";
import { useI18n } from "@/lib/i18n";
import { SITE_URL, SITE_NAME } from "@/lib/site";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { track } from "@/lib/analytics";
import { stashQuestion } from "@/lib/question-handoff";

const TITLE = "Kionas — Piensa con más profundidad";
const DESCRIPTION =
  "Explora ideas, conversa con filósofos y pon a prueba tus argumentos. Kionas te ayuda a examinar supuestos y construir criterio propio.";

export const Route = createFileRoute("/_authenticated/")({
  component: Home,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE_URL}/` },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/` }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: SITE_NAME,
          description:
            "Filosofía aplicada para comprender situaciones complejas, examinar supuestos y ver patrones en cómo piensas. En español e inglés.",
          applicationCategory: "EducationalApplication",
          operatingSystem: "Web",
          inLanguage: ["es", "en"],
          url: SITE_URL,
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "¿Qué es Kionas?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Un espacio para pensar con claridad: filosofía aplicada que ayuda a comprender una situación, examinar supuestos y tensiones, y reformular la pregunta. No piensa por ti.",
              },
            },
            {
              "@type": "Question",
              name: "¿Qué es una perspectiva?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Una construcción editorial basada en la obra, los conceptos y el contexto intelectual de un pensador. No pretende ser la persona histórica.",
              },
            },
            {
              "@type": "Question",
              name: "¿Kionas reemplaza a un terapeuta?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "No. Kionas es una herramienta de claridad de pensamiento, no un servicio de salud mental ni un sustituto de terapia profesional.",
              },
            },
          ],
        }),
      },
    ],
  }),
});

type L = { es: string; en: string };

const EXAMPLES: L[] = [
  { es: "¿Qué hace que una creencia esté justificada?", en: "What makes a belief justified?" },
  { es: "¿Es la libertad compatible con la igualdad?", en: "Is freedom compatible with equality?" },
  { es: "¿Puede una ley injusta obligarnos?", en: "Can an unjust law bind us?" },
];

const DEMO_QUESTION: L = {
  es: "¿Aprender significa tener la respuesta correcta o saber justificarla?",
  en: "Does learning mean having the right answer or being able to justify it?",
};

// Editorial paraphrases grounded in each tradition — not literal quotations.
const DEMO_VOICES: { id: PhilosopherId; text: L }[] = [
  {
    id: "socrates",
    text: {
      es: "Una opinión verdadera que no sabe dar razón de sí misma se escapa con facilidad; saber es poder sostenerla ante el examen.",
      en: "A true opinion that cannot give an account of itself slips away easily; knowing is being able to hold it under examination.",
    },
  },
  {
    id: "aristotle",
    text: {
      es: "Conocer es conocer por causas: quien sabe, no solo dice que algo es así, sino por qué es así.",
      en: "To know is to know through causes: whoever knows says not only that something is so, but why it is so.",
    },
  },
  {
    id: "james",
    text: {
      es: "Una idea se vuelve verdaderamente nuestra cuando la ponemos a trabajar y vemos qué diferencia hace en la experiencia.",
      en: "An idea becomes truly ours when we put it to work and see what difference it makes in experience.",
    },
  },
];

const DEMO_TENSION: L = {
  es: "Una persona puede repetir correctamente una respuesta sin comprender las razones que la justifican.",
  en: "A person can repeat an answer correctly without understanding the reasons that justify it.",
};

const DEMO_NEXT: L = {
  es: "¿Cómo distinguirías entre recordar una respuesta y comprenderla?",
  en: "How would you tell remembering an answer apart from understanding it?",
};

const DEMO_LABELS: L[] = [
  { es: "1 · La pregunta", en: "1 · The question" },
  { es: "2 · Tres perspectivas", en: "2 · Three perspectives" },
  { es: "3 · Una confrontación", en: "3 · A confrontation" },
  { es: "4 · Una nueva pregunta", en: "4 · A new question" },
];

const FEATURES: { to: "/explorar" | "/filosofos" | "/mi-mapa"; name: L; text: L }[] = [
  {
    to: "/explorar",
    name: { es: "Explorar ideas", en: "Explore ideas" },
    text: {
      es: "Plantea una pregunta y descubre qué mente puede ayudarte a pensarla.",
      en: "Ask a question and find the mind that can help you think it through.",
    },
  },
  {
    to: "/filosofos",
    name: { es: "Conversar con filósofos", en: "Talk with philosophers" },
    text: {
      es: "Diálogos que empiezan breves y se profundizan cuando lo necesitas.",
      en: "Dialogues that start brief and go deeper when you need it.",
    },
  },
  {
    to: "/mi-mapa",
    name: { es: "Mi mapa de ideas", en: "My idea map" },
    text: {
      es: "Las ideas y tensiones de tus conversaciones, conectadas.",
      en: "The ideas and tensions from your conversations, connected.",
    },
  },
];

function Home() {
  const { lang } = useI18n();
  const es = lang === "es";
  const navigate = useNavigate();
  const [inquiry, setInquiry] = useState("");
  const startedRef = useRef(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [step, setStep] = useState(0);
  const last = DEMO_LABELS.length - 1;

  function ask(text: string, source: string) {
    const q = text.trim();
    if (!q) return;
    track("question_submitted", { surface: "home", source, length: q.length });
    const qid = stashQuestion(q);
    navigate({ to: "/oraculo", search: { ...(qid ? { qid } : {}) } });
  }

  function onType(value: string) {
    setInquiry(value);
    if (!startedRef.current && value.trim().length > 2) {
      startedRef.current = true;
      track("question_started", { surface: "home" });
    }
  }

  return (
    <>
      <SiteNav />

      <main className="route-enter relative z-10 pb-16 md:pb-0">
        {/* Hero + question */}
        <section className="mx-auto max-w-3xl px-5 pb-16 pt-16 text-center md:px-8 md:pb-20 md:pt-24">
          <h1 className="fade-up balance font-serif text-display font-light text-foreground">
            {es ? "Piensa con más profundidad." : "Think more deeply."}
          </h1>
          <p className="lead mx-auto mt-5 max-w-xl text-muted-foreground">
            {es
              ? "Explora ideas, conversa con filósofos y pon a prueba tus argumentos."
              : "Explore ideas, talk with philosophers and test your arguments."}
          </p>

          <form
            className="mt-10 text-left"
            onSubmit={(e) => {
              e.preventDefault();
              ask(inquiry, "hero");
            }}
          >
            <label
              htmlFor="inquiry-hero"
              className="block font-serif text-subtitle font-light text-foreground"
            >
              {es ? "¿Qué idea quieres explorar?" : "What idea do you want to explore?"}
            </label>
            <textarea
              id="inquiry-hero"
              ref={inputRef}
              value={inquiry}
              rows={3}
              onChange={(e) => onType(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  ask(inquiry, "hero");
                }
              }}
              placeholder={
                es
                  ? "Escribe una pregunta, una idea o un dilema…"
                  : "Write a question, an idea or a dilemma…"
              }
              className="focus-mist mt-4 w-full resize-y rounded-md border border-border bg-background/70 px-4 py-4 text-body leading-relaxed text-foreground transition-colors placeholder:text-muted-foreground hover:border-bronze/60"
            />
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <button type="submit" className="btn-gold focus-mist px-7 py-3 text-small">
                {es ? "Explorar pregunta" : "Explore question"}
              </button>
              <span className="text-micro text-muted-foreground">
                {es ? "El juicio sigue siendo tuyo." : "The judgment remains yours."}
              </span>
            </div>
            <ul className="mt-6 flex flex-wrap gap-2" aria-label={es ? "Ejemplos" : "Examples"}>
              {EXAMPLES.map((ex) => (
                <li key={ex.en}>
                  <button
                    type="button"
                    onClick={() => {
                      setInquiry(ex[lang]);
                      inputRef.current?.focus();
                    }}
                    className="focus-mist rounded-full border border-border/70 px-4 py-2 text-small text-muted-foreground transition-colors hover:border-bronze/60 hover:text-foreground"
                  >
                    {ex[lang]}
                  </button>
                </li>
              ))}
            </ul>
          </form>
        </section>

        {/* Demonstration */}
        <section className="mx-auto max-w-3xl px-5 pb-20 md:px-8" aria-labelledby="demo-heading">
          <div className="rounded-lg border border-border/70 bg-card/50 p-6 md:p-8">
            <p id="demo-heading" className="label">
              {es ? "Así se piensa en Kionas" : "How thinking works in Kionas"}
            </p>
            <p className="mt-4 border-l border-bronze/60 pl-4 font-serif text-subtitle font-light leading-snug text-foreground">
              {DEMO_QUESTION[lang]}
            </p>

            <div className="mt-6 min-h-[9rem]" aria-live="polite">
              <p className="label">{DEMO_LABELS[step]?.[lang]}</p>
              {step === 0 && (
                <p className="mt-3 text-small leading-relaxed text-muted-foreground">
                  {es
                    ? "Una pregunta de filosofía del conocimiento que toca la educación, el pensamiento crítico y la argumentación."
                    : "A question in the philosophy of knowledge that touches education, critical thinking and argument."}
                </p>
              )}
              {step === 1 && (
                <ul className="mt-3 grid gap-4">
                  {DEMO_VOICES.filter((v) => v.id in PHILOSOPHERS).map((v) => (
                    <li key={v.id}>
                      <span className="font-serif text-body text-bronze-bright">
                        {PHILOSOPHERS[v.id].name}
                      </span>
                      <p className="mt-1 text-small leading-relaxed text-foreground/90">
                        {v.text[lang]}
                      </p>
                    </li>
                  ))}
                  <li className="text-micro text-muted-foreground">
                    {es
                      ? "Paráfrasis editoriales, no citas literales."
                      : "Editorial paraphrases, not literal quotations."}
                  </li>
                </ul>
              )}
              {step === 2 && (
                <p className="mt-3 font-serif text-subtitle font-light leading-snug text-foreground">
                  {DEMO_TENSION[lang]}
                </p>
              )}
              {step === 3 && (
                <p className="mt-3 font-serif text-subtitle font-light leading-snug text-bronze-bright">
                  {DEMO_NEXT[lang]}
                </p>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {step > 0 && (
                <button
                  type="button"
                  onClick={() => setStep((s) => s - 1)}
                  className="btn-ghost-gold focus-mist px-4 py-2 text-micro"
                >
                  {es ? "Anterior" : "Back"}
                </button>
              )}
              {step < last ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => s + 1)}
                  className="btn-ghost-gold focus-mist px-4 py-2 text-micro"
                >
                  {es ? "Siguiente" : "Next"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => ask(DEMO_QUESTION[lang], "demo")}
                  className="btn-gold focus-mist px-5 py-2 text-micro"
                >
                  {es ? "Explorar esta pregunta" : "Explore this question"}
                </button>
              )}
              <span className="ml-auto text-micro text-muted-foreground">
                {step + 1} / {DEMO_LABELS.length}
              </span>
            </div>
          </div>
        </section>

        {/* Core capabilities */}
        <section className="border-t border-border/60">
          <ul className="mx-auto grid max-w-6xl gap-8 px-5 py-16 md:grid-cols-3 md:px-8 md:py-20">
            {FEATURES.map((f) => (
              <li key={f.to}>
                <Link to={f.to} className="focus-mist group block">
                  <h2 className="font-serif text-subtitle font-light text-foreground group-hover:text-bronze-bright">
                    {f.name[lang]} <span aria-hidden="true">→</span>
                  </h2>
                  <p className="mt-2 text-small leading-relaxed text-muted-foreground">
                    {f.text[lang]}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
