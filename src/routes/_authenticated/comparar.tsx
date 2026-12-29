import { recordInteraction } from "@/lib/billing/upgrade-prompt";
import { createFileRoute, Link } from "@tanstack/react-router";
import { SITE_URL } from "@/lib/site";
import { canCompare, createGate, takeComparison, validSelection } from "@/lib/comparison-intent";
import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { runRoundtableRound } from "@/lib/roundtable.functions";
import { Paywall } from "@/components/paywall";
import { paywallFrom, type Capability } from "@/lib/billing/plans";
import { MAX_SEATS, type RoundtableTurn } from "@/lib/roundtable.shared";
import {
  PHILOSOPHERS,
  isPhilosopherId,
  type PhilosopherId,
} from "@/lib/philosophers";
import { portraitFocus, portraitOf } from "@/lib/portraits";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { GreekGlyph } from "@/components/greek-glyph";
import { useI18n } from "@/lib/i18n";
import { PageAtmosphere } from "@/components/page-atmosphere";
import {
  claimQuestion,
  readQuestion,
  useQuestionHandoff,
  validateQid,
} from "@/lib/question-handoff";
import { track } from "@/lib/analytics";
import { PerspectivePicker } from "@/components/perspective-picker";

const MAX_COMPARE = MAX_SEATS;

export const Route = createFileRoute("/_authenticated/comparar")({
  validateSearch: (search: Record<string, unknown>): { qid?: string; seats?: string } => ({
    ...validateQid(search),
    ...(typeof search.seats === "string" && search.seats
      ? { seats: search.seats.slice(0, 120) }
      : {}),
  }),
  component: ComparePage,
  head: () => ({
    meta: [
      { title: "Comparar perspectivas — Kionas" },
      {
        name: "description",
        content:
          "Una misma pregunta, respondida en paralelo por dos a cuatro mentes filosóficas. Compara las perspectivas y continúa la conversación con la que te interpele.",
      },
      { property: "og:title", content: "Comparar perspectivas — Kionas" },
      {
        property: "og:description",
        content: "Una pregunta, varias mentes respondiendo al mismo tiempo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/comparar` }],
  }),
});

function ComparePage() {
  const { qid, seats: seatsParam } = Route.useSearch();
  return <Comparison key={JSON.stringify([qid, seatsParam])} qid={qid} raw={seatsParam ?? ""} />;
}

function Comparison({ qid, raw }: { qid?: string; raw: string }) {
  const { lang } = useI18n();
  const es = lang === "es";
  const runFn = useServerFn(runRoundtableRound);

  const [question, setQuestion] = useState("");
  const [seats, setSeats] = useState<PhilosopherId[]>([]);
  const [turns, setTurns] = useState<RoundtableTurn[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paywall, setPaywall] = useState<Capability | null>(null);
  const [synthesis, setSynthesis] = useState<string | null>(null);
  const [synthBusy, setSynthBusy] = useState(false);

  const [gate] = useState(createGate);
  const input = useRef<HTMLTextAreaElement>(null);
  const [copy, setCopy] = useState<"ok" | "manual" | null>(null);
  const [missing, setMissing] = useState(false);
  const questionQid = useQuestionHandoff(turns.length ? question : undefined);
  const canRun = canCompare(question, seats.length) && !busy && !synthBusy && !turns.length;

  const resetResults = () => {
    setTurns([]);
    setSynthesis(null);
    setError(null);
  };

  const copyQuestion = async () => {
    try {
      await navigator.clipboard.writeText(question);
      setCopy("ok");
    } catch {
      input.current?.focus();
      input.current?.select();
      setCopy("manual");
    }
  };

  const toggle = (id: PhilosopherId) =>
    setSeats((prev) =>
      prev.includes(id)
        ? prev.filter((s) => s !== id)
        : prev.length >= MAX_COMPARE
          ? prev
          : [...prev, id],
    );

  const run = useCallback(
    (topic: string, seats: PhilosopherId[]) =>
      gate(async () => {
        if (!canCompare(topic, seats.length)) return;
        setBusy(true);
        setError(null);
        setTurns([]);
        setSynthesis(null);
        track("compare_run", { seats: seats.length });
        try {
          const res = await runFn({
            data: {
              topic: topic.trim(),
              seats,
              language: lang,
              previous: [],
              synthesize: false,
            },
          });
          setTurns(res.turns);
          track("comparison_completed", { seats: seats.length });
          recordInteraction();
        } catch (e) {
          const cap = paywallFrom(e);
          if (cap) return setPaywall(cap);
          console.error("[comparar] failed", e);
          setError(
            es
              ? "No pudimos reunir las perspectivas. Inténtalo otra vez."
              : "We couldn't gather the perspectives. Please try again.",
          );
        } finally {
          setBusy(false);
        }
      }),
    [es, gate, lang, runFn],
  );

  const initialized = useRef(false);
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const handed = readQuestion(qid);
    const picked = validSelection(raw, isPhilosopherId, MAX_COMPARE);
    setQuestion(handed ?? "");
    setMissing(!!qid && !handed);
    setSeats(picked.seats);
    if (
      takeComparison(qid, raw) &&
      handed &&
      picked.complete &&
      canCompare(handed, picked.seats.length) &&
      claimQuestion(qid, "compare")
    ) {
      void run(handed, picked.seats);
    }
  }, [qid, raw, run]);

  const synthesize = () =>
    gate(async () => {
      if (turns.length < 2 || synthBusy) return;
      setSynthBusy(true);
      setError(null);
      try {
        const res = await runFn({
          data: {
            topic: question.trim(),
            seats,
            language: lang,
            previous: turns,
            synthesize: true,
          },
        });
        setSynthesis(res.synthesis);
        recordInteraction();
        track("synthesis_generated", { seats: seats.length });
      } catch (e) {
        const cap = paywallFrom(e);
        if (cap) return setPaywall(cap);
        console.error("[comparar] synthesis failed", e);
        setError(
          es
            ? "No pudimos escribir la síntesis. Inténtalo otra vez."
            : "We couldn't write the synthesis. Please try again.",
        );
      } finally {
        setSynthBusy(false);
      }
    });

  return (
    <>
      <SiteNav />
      <main className="route-enter relative z-10 overflow-hidden">
        <PageAtmosphere variant="study" />
        <div className="relative mx-auto min-h-72 max-w-5xl px-5 pt-20 md:px-8 md:pt-28">
          <p className="label">{es ? "Comparar perspectivas" : "Compare perspectives"}</p>
          <h1 className="mt-3 max-w-3xl font-serif text-title font-light text-foreground">
            {es ? "Una pregunta, varias respuestas" : "One question, several answers"}
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground">
            {es
              ? "Elige dos a cuatro mentes y hazles la misma pregunta. Verás sus respuestas lado a lado y podrás seguir con la que te interpele."
              : "Pick two to four minds and ask them the same question. See their answers side by side and continue with the one that speaks to you."}
          </p>
        </div>

        <section className="mx-auto max-w-5xl space-y-6 px-5 py-10 md:px-8 md:py-14">
          <div>
            <label htmlFor="compare-q" className="label">
              {es ? "Tu pregunta" : "Your question"}
            </label>
            <textarea
              id="compare-q"
              rows={3}
              maxLength={1200}
              ref={input}
              readOnly={busy || synthBusy}
              value={question}
              onChange={(e) => {
                resetResults();
                setCopy(null);
                setMissing(false);
                setQuestion(e.target.value);
              }}
              placeholder={
                es
                  ? "¿Qué hago con el miedo a equivocarme?"
                  : "What do I do with the fear of error?"
              }
              className="page-form focus-mist mt-2 w-full resize-none px-5 py-4 text-body text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap items-center gap-3 text-small">
              <button
                type="button"
                className="btn-ghost-gold focus-mist"
                disabled={!question.trim()}
                onClick={copyQuestion}
              >
                {es ? "Copiar pregunta" : "Copy question"}
              </button>
              <span role="status">
                {missing
                  ? es
                    ? "Pregunta no disponible. Vuelve al origen o escríbela aquí."
                    : "Question unavailable. Go back or type it here."
                  : copy === "ok"
                    ? es
                      ? "Pregunta copiada."
                      : "Question copied."
                    : copy === "manual"
                      ? es
                        ? "Texto seleccionado. Usa la opción Copiar."
                        : "Text selected. Use Copy."
                      : question.trim().length > 1200
                        ? es
                          ? "Acorta la pregunta a 1200 caracteres."
                          : "Shorten the question to 1200 characters."
                        : ""}
              </span>
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-3">
              <p className="label">
                {es ? "Mentes elegidas" : "Chosen minds"} · {seats.length}/{MAX_COMPARE}
              </p>
              <span className="text-micro text-muted-foreground">
                {es ? "Elige entre 2 y 4" : "Pick 2 to 4"}
              </span>
            </div>
            <div className="mt-4">
              <PerspectivePicker
                selected={seats}
                max={MAX_COMPARE}
                onToggle={(id) => {
                  resetResults();
                  toggle(id);
                }}
                disabled={busy || synthBusy}
                idPrefix="compare"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (canRun) void run(question, seats);
            }}
            disabled={!canRun}
            className="btn-gold"
          >
            {es ? "Comparar" : "Compare"}
          </button>

          {paywall && <Paywall capability={paywall} />}
          {error && (
            <p className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-small text-destructive">
              {error}
            </p>
          )}
        </section>

        <section className="mx-auto max-w-5xl px-5 pb-20 md:px-8" aria-live="polite">
          {busy && (
            <div className="flex items-center gap-3">
              <GreekGlyph className="pneuma-breathe font-serif text-lg text-bronze-bright" />
              <span className="label">
                {es
                  ? "Cada perspectiva está respondiendo tu pregunta…"
                  : "Each perspective is answering your question…"}
              </span>
            </div>
          )}

          {turns.length > 0 && (
            <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {turns.map((turn) => {
                const meta = PHILOSOPHERS[turn.philosopher];
                const portrait = portraitOf(turn.philosopher);
                return (
                  <li key={turn.philosopher} className="card-editorial flex flex-col p-6">
                    <div className="flex items-center gap-3">
                      {portrait ? (
                        <img
                          src={portrait}
                          alt={meta.name}
                          loading="lazy"
                          width={40}
                          height={40}
                          className={`h-10 w-10 rounded-full border border-border/70 object-cover ${portraitFocus(turn.philosopher)} grayscale portrait-bronze`}
                        />
                      ) : (
                        <span aria-hidden="true" className="font-serif text-subtitle text-bronze">
                          {meta.glyph}
                        </span>
                      )}
                      <h2 className="font-serif text-subtitle font-light text-foreground">
                        {meta.name}
                      </h2>
                    </div>
                    <p className="mt-4 whitespace-pre-wrap text-body text-foreground/90">
                      {turn.text}
                    </p>
                    <Link
                      to="/$philosopher"
                      params={{ philosopher: turn.philosopher }}
                      search={questionQid ? { qid: questionQid } : {}}
                      className="btn-ghost-gold mt-6 self-start"
                    >
                      {es ? `Seguir con ${meta.name}` : `Continue with ${meta.name}`}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          {turns.length >= 2 && (
            <div className="mt-10 rounded-xl border border-bronze/45 bg-bronze/5 p-7 md:p-9">
              <p className="label text-bronze-bright">
                {es
                  ? "¿Qué cambia cuando las ponemos juntas?"
                  : "What changes when we put them together?"}
              </p>
              {synthesis ? (
                <>
                  <p className="mt-4 whitespace-pre-wrap text-body leading-relaxed text-foreground/90">
                    {synthesis}
                  </p>
                  <Link
                    to="/$philosopher"
                    params={{ philosopher: turns[0].philosopher }}
                    search={questionQid ? { qid: questionQid } : {}}
                    className="btn-gold mt-6 inline-block"
                  >
                    {es ? "Seguir pensando esto" : "Keep thinking this"}
                  </Link>
                </>
              ) : (
                <>
                  <p className="mt-3 text-small leading-relaxed text-muted-foreground">
                    {es
                      ? "Acuerdos, contradicciones, el supuesto que hay debajo y la pregunta que queda abierta."
                      : "Agreements, contradictions, the assumption underneath and the question left open."}
                  </p>
                  <button
                    type="button"
                    onClick={synthesize}
                    disabled={synthBusy}
                    className="btn-gold mt-6 disabled:opacity-40"
                  >
                    {synthBusy
                      ? es
                        ? "Reuniendo las perspectivas…"
                        : "Bringing the perspectives together…"
                      : es
                        ? "Ver la síntesis"
                        : "See the synthesis"}
                  </button>
                </>
              )}
            </div>
          )}
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
