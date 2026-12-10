import { createFileRoute, notFound, redirect, useNavigate, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { ChatWindow } from "@/components/chat-window";
import { GreekGlyph } from "@/components/greek-glyph";
import { PHILOSOPHERS, isPhilosopherId, type PhilosopherId } from "@/lib/philosophers";
import { entityForChat } from "@/lib/atlas";
import { useJourney } from "@/lib/atlas/use-journey";
import { SITE_URL, WEBSITE_URL } from "@/lib/site";
import { claimQuestion, readQuestion, validateQid } from "@/lib/question-handoff";


/** Direcciones públicas que hoy pertenecen al sitio institucional independiente. */
const WEBSITE_PATHS = new Set([
  "plataforma",
  "soluciones",
  "instituciones",
  "metodologia",
  "evidencia",
  "pilotos",
  "nosotros",
  "contacto",
]);

export const Route = createFileRoute("/_authenticated/$philosopher")({
  beforeLoad: ({ params }) => {
    const id = params.philosopher;
    if (WEBSITE_PATHS.has(id)) throw redirect({ href: `${WEBSITE_URL}/${id}`, statusCode: 301 });
    if (!isPhilosopherId(id)) throw notFound();
  },
  component: PhilosopherChat,
  validateSearch: validateQid,
  head: ({ params }) => {
    const id = params.philosopher as string;
    if (!isPhilosopherId(id)) {
      return { meta: [{ title: "Kionas" }] };
    }
    const p = PHILOSOPHERS[id as PhilosopherId];
    const title = `Conversa con ${p.name} — Kionas`;
    const description = `${p.blurb.es} Diálogo bilingüe (ES / EN) desde una reconstrucción filosófica fundamentada de ${p.name}.`;
    const url = `${SITE_URL}/${id}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "profile" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary" },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Person",
            name: p.name,
            description: p.blurb.en,
            url,
          }),
        },
      ],
    };
  },
});

function PhilosopherChat() {
  const { philosopher } = useParams({ from: "/_authenticated/$philosopher" });
  const { qid } = Route.useSearch();
  const [q, setQ] = useState<string | undefined>(undefined);
  const [autoSend, setAutoSend] = useState(false);
  const [handoffRead, setHandoffRead] = useState(false);
  useEffect(() => {
    const fresh = claimQuestion(qid, philosopher);
    setQ(readQuestion(qid));
    setAutoSend((prev) => prev || fresh);
    setHandoffRead(true);
  }, [qid, philosopher]);
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { add } = useJourney();

  useEffect(() => {
    if (!isPhilosopherId(philosopher)) navigate({ to: "/" });
  }, [philosopher, navigate]);

  // Cada conversación deja huella en el mapa personal.
  useEffect(() => {
    if (!user || !isPhilosopherId(philosopher)) return;
    const entity = entityForChat(philosopher);
    if (!entity) return;
    add(entity.id, entity.kind, `Conversaste con ${PHILOSOPHERS[philosopher].name}.`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [philosopher, user?.id]);


  if (loading || !user || !isPhilosopherId(philosopher) || !handoffRead) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <GreekGlyph className="font-serif text-3xl text-primary ember-breathe" />
      </main>
    );
  }

  return (
    <ChatWindow
      userId={user.id}
      philosopher={philosopher}
      initialPrompt={autoSend ? q : undefined}
      autoSend={autoSend}
      onSignOut={() => navigate({ to: "/" })}
    />
  );
}
