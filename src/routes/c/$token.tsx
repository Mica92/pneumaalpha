import { createFileRoute, Link } from "@tanstack/react-router";
import ReactMarkdown from "react-markdown";
import { getSharedConversation } from "@/lib/share.functions";

export const Route = createFileRoute("/c/$token")({
  loader: async ({ params }) => {
    if (!/^[A-Za-z0-9_-]{16,128}$/.test(params.token)) return { share: null };
    return { share: await getSharedConversation({ data: { token: params.token } }) };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData?.share ? `${loaderData.share.title} · Kionas` : "Kionas" },
      { name: "description", content: "Diálogo compartido en Kionas." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: loaderData?.share?.title ?? "Kionas" },
      { property: "og:description", content: "Diálogo compartido en Kionas." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: () => <Unavailable />,
  notFoundComponent: () => <Unavailable />,
  component: SharedPage,
});

function Unavailable() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-24 text-center">
      <h1 className="font-serif text-3xl font-light">Este enlace no está disponible</h1>
      <p className="mt-3 text-muted-foreground">This link is not available. It may have been revoked or expired.</p>
      <Link to="/" className="btn-ghost-gold mt-8 inline-block">Kionas</Link>
    </main>
  );
}

function SharedPage() {
  const { share } = Route.useLoaderData();
  if (!share) return <Unavailable />;
  const es = share.language === "es";
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <p className="label mb-6">Kionas · {es ? "Copia compartida" : "Shared copy"}</p>
      <article className="ontology-response min-w-0">
        <ReactMarkdown>{share.content_md}</ReactMarkdown>
      </article>
      <div className="rule-hairline my-10" />
      <Link to="/" className="btn-ghost-gold">{es ? "Pensar con Kionas" : "Think with Kionas"}</Link>
    </main>
  );
}
