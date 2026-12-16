import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { DocenteShell } from "@/components/docente/shell";
import { MaterialRow } from "@/components/docente/material-list";
import { listMaterials, type MaterialSummary } from "@/lib/docente/docente.functions";
import { useTr } from "@/lib/docente/use-docente";


export const Route = createFileRoute("/_authenticated/docente/")({
  head: () => ({
    meta: [
      { title: "Inicio — Kionas Docente" },
      {
        name: "description",
        content: "Prepara clases, evalúa argumentos y trabaja con fuentes en Kionas Docente.",
      },
      { property: "og:title", content: "Inicio — Kionas Docente" },
      {
        property: "og:description",
        content: "Crea y recupera guías, exámenes y mapas conceptuales.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DocenteHome,
});

function DocenteHome() {
  const tr = useTr();
  const navigate = useNavigate();
  const [concept, setConcept] = useState("");
  const fetchList = useServerFn(listMaterials);
  const { user, loading } = useAuth();
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ["docente-materials", "recent", user?.id ?? null],
    enabled: !loading && !!user,
    queryFn: () =>
      fetchList({ data: { limit: 5, activeOnly: true } }) as Promise<MaterialSummary[]>,
  });
  const c = concept.trim() || undefined;
  const recent = !loading && user && !error ? (data ?? []) : [];
  const latest = recent[0];
  const action =
    "focus-mist flex min-h-14 items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-4 font-serif text-xl text-foreground transition-colors hover:border-bronze md:min-h-24 md:px-5";
  const secondary =
    "focus-mist inline-flex min-h-11 items-center text-small text-foreground underline decoration-border underline-offset-4 hover:decoration-bronze";

  return (
    <DocenteShell>
      <header className="mb-6">
        <p className="label">Kionas Docente</p>
        <h1 className="mt-2 font-serif text-title font-light text-foreground">
          {tr("¿Qué quieres trabajar hoy?", "What would you like to work on today?")}
        </h1>
      </header>

      <nav
        aria-label={tr("Tareas principales", "Main tasks")}
        className="grid gap-3 md:grid-cols-3"
      >
        <Link to="/docente/clases/nueva" search={{ concept: c }} className={action}>
          {tr("Preparar una clase", "Plan a class")} <span aria-hidden="true">→</span>
        </Link>
        <Link to="/docente/analizador" className={action}>
          {tr("Evaluar un argumento", "Evaluate an argument")} <span aria-hidden="true">→</span>
        </Link>
        <Link to="/docente/fuentes" className={action}>
          {tr("Trabajar con una fuente", "Work with a source")} <span aria-hidden="true">→</span>
        </Link>
      </nav>

      {latest && (
        <Link
          to="/docente/material/$id"
          params={{ id: latest.id }}
          className="focus-mist mt-6 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-l-2 border-bronze px-4 py-2 hover:bg-card"
        >
          <span className="text-small text-muted-foreground">
            {tr("Continuar con", "Continue with")}
          </span>
          <span className="min-w-0 break-words font-serif text-xl text-foreground">
            {latest.title || latest.concept || tr("Sin título", "Untitled")}
          </span>
        </Link>
      )}

      <section className="mt-10 border-t border-border pt-6" aria-labelledby="today">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void navigate({ to: "/docente/investigar", search: { q: c } });
          }}
        >
          <label id="today" htmlFor="today-input" className="font-serif text-2xl text-foreground">
            {tr("Explorar un tema", "Explore a topic")}
          </label>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <input
              id="today-input"
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              maxLength={200}
              placeholder={tr(
                "¿Qué significa elegir libremente?",
                "What does it mean to choose freely?",
              )}
              className="focus-mist min-w-0 flex-1 rounded-md border border-border bg-background px-4 py-3 text-foreground placeholder:text-muted-foreground"
            />
            <button type="submit" className="btn-gold focus-mist px-5 py-3 text-small">
              {tr("Investigar", "Research")}
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-5">
            <Link to="/docente/guias/nueva" search={{ concept: c }} className={secondary}>
              {tr("Crear guía", "Create guide")}
            </Link>
            <Link to="/docente/examenes/nuevo" search={{ concept: c }} className={secondary}>
              {tr("Crear examen", "Create exam")}
            </Link>
            <Link to="/docente/mapas/nuevo" search={{ concept: c }} className={secondary}>
              {tr("Crear mapa", "Create map")}
            </Link>
          </div>
        </form>
      </section>

      <section className="mt-8" aria-labelledby="recent">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 id="recent" className="font-serif text-2xl text-foreground">
            {tr("Materiales recientes", "Recent materials")}
          </h2>
          <Link to="/docente/biblioteca" className={secondary}>
            {tr("Ver biblioteca", "Open library")}
          </Link>
        </div>
        {isPending && <p role="status">{tr("Cargando…", "Loading…")}</p>}
        {error && (
          <p role="alert" className="text-small text-foreground">
            {tr("No se pudieron cargar los materiales.", "Could not load materials.")}{" "}
            <button type="button" className={secondary} onClick={() => void refetch()}>
              {tr("Reintentar", "Retry")}
            </button>
          </p>
        )}
        {!error && !isPending && !latest && (
          <p className="mt-3 text-small text-muted-foreground">
            {tr(
              "Aquí aparecerán los materiales que guardes.",
              "Materials you save will appear here.",
            )}
          </p>
        )}
        {recent.length > 0 && (
          <ul>
            {recent.map((m) => (
              <MaterialRow key={m.id} m={m} />
            ))}
          </ul>
        )}
      </section>
      <Link to="/app" className={secondary + " mt-10"}>
        {tr("Volver a Kionas", "Back to Kionas")}
      </Link>
    </DocenteShell>
  );
}
