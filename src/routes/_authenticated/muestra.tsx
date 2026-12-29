import { useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { recordInteraction } from "@/lib/billing/upgrade-prompt";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { DocMarkdown } from "@/components/docente/doc-markdown";
import { useI18n } from "@/lib/i18n";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { SAMPLE_GUIDE } from "@/lib/billing/sample-guide";

export const Route = createFileRoute("/_authenticated/muestra")({
  head: () => ({
    meta: [
      { title: `Guía de muestra: ¿qué hace justa una decisión? — ${SITE_NAME}` },
      {
        name: "description",
        content: "Guía socrática de muestra de Kionas con rúbrica y actividad para el hogar, a partir de Platón, Aristóteles y Kant.",
      },
      { property: "og:title", content: `Guía de muestra — ${SITE_NAME}` },
      { property: "og:description", content: "Una guía socrática con rúbrica y actividad para el hogar, gratis." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/muestra` }],
  }),
  component: SamplePage,
});

function SamplePage() {
  const { lang } = useI18n();
  const es = lang === "es";
  // Opening the sample guide counts as one use.
  useEffect(() => recordInteraction(), []);
  return (
    <>
      <SiteNav />
      <main className="route-enter relative z-10 mx-auto max-w-3xl px-5 py-16 md:px-8 md:py-24">
        <p className="label">{es ? "Guía de muestra · gratis" : "Sample guide · free"}</p>
        <article className="card-editorial mt-6 p-6 md:p-10">
          <DocMarkdown text={SAMPLE_GUIDE[lang]} />
        </article>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/planes" className="btn-gold focus-mist px-5 py-2.5 text-small">
            {es ? "Crear mis propias guías" : "Create my own guides"}
          </Link>
          <Link to="/$philosopher" params={{ philosopher: "kant" }} className="btn-ghost-gold focus-mist px-5 py-2.5 text-small">
            {es ? "Conversar con Kant" : "Talk with Kant"}
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
