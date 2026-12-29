import { stashQuestion, validateQid } from "@/lib/question-handoff";
import { useAuth } from "@/hooks/use-auth";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { updateThoughtObject } from "@/lib/workspace.functions";
import { mapIdeas } from "@/lib/atlas/map-ideas.functions";
import { comparisons, ideaId, pairKey, type Idea } from "@/lib/atlas/idea-evidence";
import { IdeaPanel } from "@/components/atlas/idea-panel";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { SITE_URL } from "@/lib/site";
import { useCallback, useMemo, useState } from "react";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { MapQuestion } from "@/components/atlas/map-question";
import { MapWorkspace, type MapNode, type MapEdge } from "@/components/atlas/map-workspace";
import { AtlasPanel } from "@/components/atlas/atlas-panel";
import { useI18n } from "@/lib/i18n";
import { useJourney } from "@/lib/atlas/use-journey";
import { Paywall } from "@/components/paywall";
import {
  ATLAS_RELATIONS,
  ENTITY_BY_ID,
  expansionOf,
  entityForChat,
  kindLabel,
  relationLabel,
  suggestionsFrom,
  type EntityKind,
} from "@/lib/atlas";
import { PageAtmosphere } from "@/components/page-atmosphere";

export const Route = createFileRoute("/_authenticated/mi-mapa")({
  validateSearch: validateQid,
  component: PersonalMapPage,
  head: () => ({
    meta: [
      { title: "Mi mapa de ideas — Kionas" },
      {
        name: "description",
        content:
          "El mapa de tu propio recorrido: las mentes, ideas y preguntas que has explorado, y hacia dónde podrías seguir.",
      },
      { property: "og:title", content: "Mi mapa de ideas — Kionas" },
      {
        property: "og:description",
        content: "Tu recorrido intelectual, dibujado como una constelación que crece contigo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/mi-mapa` }],
  }),
});

const SELF_ID = "__self__";

const COPY = {
  kicker: { es: "Tu constelación", en: "Your constellation" },
  title: { es: "Mi mapa de ideas", en: "My idea map" },
  sub: {
    es: "Cada conversación deja una huella. Este mapa crece contigo: muestra lo que has explorado y hacia dónde se abre.",
    en: "Every conversation leaves a trace. This map grows with you: what you have explored, and where it opens next.",
  },
  you: { es: "Tú", en: "You" },
  youNote: {
    es: "El centro de tu recorrido. Todo lo que exploras se conecta aquí.",
    en: "The center of your journey. Everything you explore connects here.",
  },
  emptyTitle: {
    es: "Tu mapa todavía está comenzando",
    en: "Your map is just beginning",
  },
  emptyBody: {
    es: "Se dibuja solo, con lo que vayas pensando aquí. Plantea una pregunta y la primera perspectiva aparecerá en tu mapa.",
    en: "It draws itself from what you think about here. Ask a question and the first perspective will appear on your map.",
  },
  emptyPrimary: { es: "Plantear una pregunta", en: "Ask a question" },
  goExplore: { es: "O mirar el mapa universal", en: "Or browse the universal map" },
  next: { es: "Siguientes pasos", en: "Next steps" },
  loading: { es: "Cargando tu mapa…", en: "Loading your map…" },
  remove: { es: "Quitar del mapa", en: "Remove from map" },
  instruments: { es: "Tus instrumentos", en: "Your instruments" },
  instrumentsSub: {
    es: "Accesos directos a las herramientas de Kionas.",
    en: "Shortcuts to Kionas' tools.",
  },
} as const;

const INSTRUMENTS = [
  {
    to: "/oraculo",
    es: "Espacio de reflexión",
    en: "Reflection space",
    d: { es: "Conversa con una mente.", en: "Converse with a mind." },
  },
  {
    to: "/comparar",
    es: "Comparar filósofos",
    en: "Compare philosophers",
    d: { es: "Dos o tres mentes, una pregunta.", en: "Two or three minds, one question." },
  },
  {
    to: "/dialogos",
    es: "Diálogos filosóficos",
    en: "Philosophical dialogues",
    d: { es: "Razona desde una tradición.", en: "Reason from a tradition." },
  },
  {
    to: "/explorador",
    es: "Explorador ontológico",
    en: "Ontological explorer",
    d: { es: "El significado de una palabra.", en: "The meaning of a word." },
  },
  {
    to: "/analisis",
    es: "Análisis",
    en: "Analysis",
    d: { es: "Descompón una idea.", en: "Break an idea apart." },
  },
  {
    to: "/modo-socrates",
    es: "Modo Sócrates",
    en: "Socratic mode",
    d: { es: "Preguntas que afinan.", en: "Questions that sharpen." },
  },
  {
    to: "/reporte",
    es: "Reporte",
    en: "Report",
    d: { es: "Sintetiza tu exploración.", en: "Synthesize your exploration." },
  },
  {
    to: "/conocimiento",
    es: "Red de ideas",
    en: "Idea network",
    d: { es: "El mapa universal.", en: "The universal map." },
  },
] as const;

const NO_NOTES: Idea[] = [];
const views = [
  ["all", "Todo", "All"],
  ["journey", "Recorrido", "Journey"],
  ["notes", "Guardado", "Saved"],
  ["links", "Conexiones", "Connections"],
  ["changes", "Evolución", "Evolution"],
  ["pairs", "Tensiones", "Tensions"],
] as const;

function PersonalMapPage() {
  const { user, loading } = useAuth();
  return loading || !user ? null : <AccountMap key={user.id} owner={user.id} />;
}

function AccountMap({ owner }: { owner: string }) {
  const { lang } = useI18n();
  const navigate = useNavigate();
  const { qid } = Route.useSearch();
  const { nodes: journey, isLoading, isError, retry, add, remove, limited } = useJourney();
  const [selected, setSelected] = useState<string | null>(null);

  const es = lang === "es";
  const [view, setView] = useState<(typeof views)[number][0]>("all");
  const [tensions, setTensions] = useState(new Set<string>());
  const qc = useQueryClient();
  const list = useServerFn(mapIdeas);
  const update = useServerFn(updateThoughtObject);
  const noteKey = ["map-ideas", owner];
  const result = useQuery({ queryKey: noteKey, queryFn: () => list(), gcTime: 0, retry: false });
  const notes = result.isError ? NO_NOTES : (result.data ?? NO_NOTES);
  const hide = useMutation({
    mutationFn: (id: string) => update({ data: { id, inMap: false } }),
    onSuccess: (_, id) => {
      qc.setQueryData<Idea[]>(noteKey, (prev) => prev?.filter((n) => n.id !== id));
      setSelected((old) => (old === ideaId(id) ? null : old));
      void qc.invalidateQueries({ queryKey: noteKey });
      void qc.invalidateQueries({ queryKey: ["thought-objects"] });
    },
  });
  const { earlier, candidates } = useMemo(() => comparisons(notes), [notes]);
  const note = notes.find((n) => ideaId(n.id) === selected);
  const byId = useMemo(() => new Map(journey.map((n) => [n.entityId, n])), [journey]);

  const viewNodes: MapNode[] = useMemo(() => {
    const maxCount = Math.max(1, ...journey.map((n) => n.count));
    const list: MapNode[] = [
      {
        id: SELF_ID,
        kind: "self",
        typeLabel: lang === "es" ? "Centro" : "Center",
        label: COPY.you[lang],
        weight: 1,
        pinned: true,
      },
    ];
    for (const n of journey) {
      const e = ENTITY_BY_ID.get(n.entityId);
      if (!e) continue;
      list.push({
        id: n.entityId,
        kind: e.kind,
        label: e.label[lang],
        typeLabel: kindLabel(e.kind, lang),
        sourceLabel: n.reason ?? undefined,
        weight: n.count / maxCount,
        visited: true,
      });
    }
    for (const n of notes) {
      list.push({
        id: ideaId(n.id),
        label: n.text,
        kind: n.kind === "question" ? "question" : "concept",
        typeLabel: es ? "Nota guardada" : "Saved note",
        sourceLabel: n.source?.title,
      });
    }
    return list;
  }, [journey, notes, es, lang]);

  const viewLinks: MapEdge[] = useMemo(() => {
    const present = new Set(viewNodes.map((n) => n.id));
    const links: MapEdge[] = journey
      .filter((n) => present.has(n.entityId))
      .map((n) => ({
        source: SELF_ID,
        target: n.entityId,
        kind: "relatedTo" as const,
        origin: "recorded" as const,
        relation: lang === "es" ? "Exploraste" : "Explored",
      }));
    for (const r of ATLAS_RELATIONS) {
      if (present.has(r.source) && present.has(r.target)) {
        links.push({
          source: r.source,
          target: r.target,
          kind: r.kind,
          origin: "editorial",
          relation: relationLabel(r.kind, lang),
        });
      }
    }
    for (const n of notes) {
      const target = ideaId(n.id);
      const author = n.source?.philosopher ? entityForChat(n.source.philosopher) : undefined;
      const connected = author && present.has(author.id) ? author.id : null;
      links.push({
        source: connected ?? SELF_ID,
        target,
        kind: "relatedTo",
        origin: "recorded",
        relation: connected
          ? es
            ? "Guardada en este diálogo"
            : "Saved in this dialogue"
          : es
            ? "Guardaste"
            : "Saved",
      });
      const prev = earlier.get(n.id);
      if (prev)
        links.push({
          source: ideaId(prev.id),
          target,
          kind: "relatedTo",
          origin: "recorded",
          relation: es ? "Registro posterior del mismo tipo" : "Later entry of the same kind",
        });
      for (const other of candidates.get(n.id) ?? []) {
        if (n.id < other.id && tensions.has(pairKey(n.id, other.id))) {
          links.push({
            source: target,
            target: ideaId(other.id),
            kind: "opposedTo",
            origin: "recorded",
            relation: es ? "Tensión marcada por ti" : "Tension you marked",
          });
        }
      }
    }
    return links;
  }, [journey, viewNodes, lang, es, notes, earlier, candidates, tensions]);

  const visible = useMemo(() => {
    const edges = viewLinks.filter((l) => {
      const save = l.target.startsWith("note:");
      if (view === "journey") return !save;
      if (view === "notes") return save;
      if (view === "links") return l.source !== SELF_ID;
      if (view === "changes") return save && l.source.startsWith("note:") && l.kind !== "opposedTo";
      if (view === "pairs") return save && l.kind === "opposedTo";
      return true;
    });
    const ids = new Set(edges.flatMap((l) => [l.source, l.target]));
    return { edges, nodes: viewNodes.filter((n) => ids.has(n.id)) };
  }, [view, viewLinks, viewNodes]);

  const suggestions = useMemo(() => {
    const owned = new Set(journey.map((n) => n.entityId));
    const out = new Map<string, { id: string; label: string; kind: EntityKind; from: string }>();
    for (const n of journey.slice(0, 6)) {
      for (const s of suggestionsFrom(n.entityId, owned, 2)) {
        if (owned.has(s.id) || out.has(s.id)) continue;
        const source = ENTITY_BY_ID.get(n.entityId);
        out.set(s.id, {
          id: s.id,
          label: s.label[lang],
          kind: s.kind,
          from: source ? source.label[lang] : "",
        });
      }
      if (out.size >= 6) break;
    }
    if (out.size === 0) {
      for (const n of journey.slice(0, 3)) {
        for (const e of expansionOf(n.entityId, 3)) {
          if (!owned.has(e.id) && !out.has(e.id)) {
            out.set(e.id, {
              id: e.id,
              label: e.entity.label[lang],
              kind: e.entity.kind,
              from: ENTITY_BY_ID.get(n.entityId)?.label[lang] ?? "",
            });
          }
        }
      }
    }
    return [...out.values()].slice(0, 6);
  }, [journey, lang]);

  const handleSelect = useCallback((id: string | null) => {
    setSelected(id);
  }, []);

  const entity = selected ? (ENTITY_BY_ID.get(selected) ?? null) : null;
  const record = selected ? byId.get(selected) : undefined;
  const canAsk = Boolean(selected && (note || record || entity || selected === SELF_ID));
  const compare = (question: string) => {
    const context =
      question || note?.text || (!qid && !entity?.chat ? entity?.label[lang] : undefined);
    const author = note?.philosopher ?? note?.source?.philosopher ?? entity?.chat;
    void navigate({
      to: "/comparar",
      search: { qid: context ? stashQuestion(context) : qid, seats: author ?? undefined },
    });
  };

  return (
    <>
      <SiteNav />
      <main className="route-enter relative z-10 mx-auto flex min-h-dvh max-w-6xl flex-col overflow-hidden px-6 py-10 md:px-10 md:py-14">
        <PageAtmosphere variant="dome" />
        <header className="relative mb-8 mt-14 min-h-64">
          <p className="label text-primary">{COPY.kicker[lang]}</p>
          <h1 className="mt-4 max-w-3xl font-serif text-title font-light text-foreground">
            {COPY.title[lang]}
          </h1>
          <p className="mt-5 max-w-2xl text-small leading-relaxed text-muted-foreground md:text-base">
            {COPY.sub[lang]}
          </p>
          <Link
            to="/conocimiento"
            className="mt-6 inline-flex text-micro uppercase tracking-[0.3em] text-muted-foreground transition-colors hover:text-foreground"
          >
            {lang === "es"
              ? "Ver la red universal de ideas →"
              : "See the universal network of ideas →"}
          </Link>
        </header>

        {isLoading ? (
          <p className="text-small text-muted-foreground">{COPY.loading[lang]}</p>
        ) : isError ? (
          <div role="alert">
            <p>{lang === "es" ? "No se pudo cargar el mapa." : "Unable to load your map."}</p>
            <button
              type="button"
              onClick={() => void retry()}
              className="focus-mist btn-ghost-gold mt-3"
            >
              {lang === "es" ? "Reintentar" : "Retry"}
            </button>
          </div>
        ) : !journey.length && result.isPending ? (
          <p role="status">{COPY.loading[lang]}</p>
        ) : !journey.length && !notes.length && !result.isError ? (
          <div className="card-editorial max-w-xl p-8">
            <h2 className="font-serif text-subtitle font-light text-foreground">
              {COPY.emptyTitle[lang]}
            </h2>
            <p className="mt-3 text-small leading-relaxed text-muted-foreground">
              {COPY.emptyBody[lang]}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Link to="/oraculo" className="btn-gold inline-flex">
                {COPY.emptyPrimary[lang]}
              </Link>
              <Link
                to="/explorar"
                className="text-micro uppercase tracking-[0.3em] text-muted-foreground transition-colors hover:text-foreground"
              >
                {COPY.goExplore[lang]}
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div
              className="mb-4 flex flex-wrap gap-2"
              role="group"
              aria-label={es ? "Vistas" : "Views"}
            >
              {views.map(([id, spanish, english]) => (
                <button
                  type="button"
                  key={id}
                  className="focus-mist rounded-lg border border-border px-3 py-2 text-small text-foreground aria-pressed:font-bold aria-pressed:underline"
                  aria-pressed={view === id}
                  onClick={() => {
                    setSelected(null);
                    setView(id);
                  }}
                >
                  {es ? spanish : english}
                </button>
              ))}
            </div>
            {result.isError && (
              <p role="alert">
                {es ? "No se pudieron cargar las notas." : "Notes unavailable."}{" "}
                <button className="focus-mist underline" onClick={() => void result.refetch()}>
                  {es ? "Reintentar" : "Retry"}
                </button>
              </p>
            )}
            {notes.length === 150 && (
              <p>
                {es ? "Se muestran las 150 notas más recientes." : "Showing the latest 150 notes."}
              </p>
            )}
            {!visible.nodes.length ? (
              <p role="status" className="py-6 text-small text-foreground">
                {result.isPending
                  ? COPY.loading[lang]
                  : view === "changes"
                    ? es
                      ? "Guarda dos notas distintas del mismo tipo en un diálogo para comparar sus fechas."
                      : "Save two distinct notes of the same kind in one dialogue to compare dates."
                    : view === "pairs"
                      ? es
                        ? "En Guardado, abre una nota y contrasta dos posiciones del mismo diálogo para marcar una tensión."
                        : "Open a saved note and compare two positions from the same dialogue to mark a tension."
                      : view === "links"
                        ? es
                          ? "Todavía no hay relaciones entre estos nodos."
                          : "No links between these nodes yet."
                        : es
                          ? "No hay registros para esta vista."
                          : "No entries for this view."}
              </p>
            ) : (
              <MapWorkspace
                lang={lang}
                nodes={visible.nodes}
                links={visible.edges}
                selected={selected?.startsWith("note:") && !note ? null : selected}
                selectedLabel={note?.text ?? entity?.label[lang] ?? COPY.you[lang]}
                onSelect={handleSelect}
                question={
                  selected &&
                  canAsk && (
                    <MapQuestion
                      key={selected}
                      compare={compare}
                      node={selected}
                      lang={lang}
                      available={(id) => viewNodes.some((n) => n.id === id) || ENTITY_BY_ID.has(id)}
                      open={(id) => {
                        setView("all");
                        handleSelect(id);
                      }}
                    />
                  )
                }
                panel={
                  note ? (
                    <IdeaPanel
                      key={note.id}
                      owner={owner}
                      note={note}
                      lang={lang}
                      earlier={earlier.get(note.id)}
                      choices={candidates.get(note.id) ?? []}
                      tensions={tensions}
                      select={handleSelect}
                      toggle={(key) =>
                        setTensions((prev) => {
                          const next = new Set(prev);
                          if (next.has(key)) next.delete(key);
                          else next.add(key);
                          return next;
                        })
                      }
                      busy={hide.isPending}
                      failed={hide.isError && hide.variables === note.id}
                      remove={() => hide.mutate(note.id)}
                    />
                  ) : entity ? (
                    <div className="flex flex-col gap-2">
                      <AtlasPanel
                        entity={entity}
                        onSelect={handleSelect}
                        onClose={() => setSelected(null)}
                        reason={record?.reason ?? undefined}
                        count={record?.count}
                      />
                      {record && (
                        <p className="text-small text-muted-foreground">
                          {es ? "Último registro del recorrido" : "Latest journey entry"} ·{" "}
                          {new Date(record.updatedAt).toLocaleDateString(lang)}.
                          {es
                            ? " La visita no implica acuerdo. ¿Qué objeción plantearías?"
                            : " A visit does not imply agreement. What would you challenge?"}
                        </p>
                      )}
                      {record && (
                        <button
                          type="button"
                          onClick={() => {
                            remove(entity.id);
                            setSelected(null);
                          }}
                          className="self-start text-micro text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
                        >
                          {COPY.remove[lang]}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="card-editorial p-5">
                      <button
                        className="focus-mist underline"
                        type="button"
                        onClick={() => handleSelect(null)}
                      >
                        {lang === "es" ? "Cerrar" : "Close"}
                      </button>
                      <p className="mt-3">{COPY.youNote[lang]}</p>
                    </div>
                  )
                }
                placeholder={
                  <aside className="card-editorial flex flex-col justify-center gap-3 p-6">
                    <p className="label text-muted-foreground">{COPY.you[lang]}</p>
                    <p className="text-small leading-relaxed text-muted-foreground">
                      {COPY.youNote[lang]}
                    </p>
                  </aside>
                }
              />
            )}

            {view === "all" && suggestions.length > 0 && (
              <section className="mt-10">
                {limited && <Paywall capability="map_evolution" className="mb-6" />}
                <p className="label text-primary">{COPY.next[lang]}</p>
                <div className="mt-3 grid gap-3 md:grid-cols-3">
                  {suggestions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() =>
                        add(
                          s.id,
                          s.kind,
                          lang === "es" ? `Sugerido desde ${s.from}.` : `Suggested from ${s.from}.`,
                          true,
                        )
                      }
                      className="card-editorial p-4 text-left transition-colors hover:border-primary/50"
                    >
                      <p className="font-serif text-lg font-light text-foreground">{s.label}</p>
                      <p className="mt-1 text-micro text-muted-foreground">
                        {lang === "es" ? `Desde ${s.from}` : `From ${s.from}`}
                      </p>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        <section className="mt-14 border-t border-border/60 pt-10">
          <p className="label text-primary">{COPY.instruments[lang]}</p>
          <p className="mt-2 max-w-xl text-micro text-muted-foreground">
            {COPY.instrumentsSub[lang]}
          </p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {INSTRUMENTS.filter((ins) => !canAsk || ins.to !== "/comparar").map((ins) => (
              <li key={ins.to}>
                <Link
                  to={ins.to}
                  search={ins.to === "/comparar" ? { qid } : undefined}
                  className="card-editorial focus-mist block h-full p-5 transition-colors hover:border-primary/50"
                >
                  <span className="font-serif text-subtitle font-light text-foreground">
                    {ins[lang]}
                  </span>
                  <span className="mt-1 block text-micro text-muted-foreground">{ins.d[lang]}</span>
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
