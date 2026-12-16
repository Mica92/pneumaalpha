import { ArrowUpRight, BookOpen, ClipboardCheck, Library, ListChecks } from "lucide-react";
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

const panels = [
  {
    to: "/docente/guias/nueva",
    icon: BookOpen,
    title: ["Crear guía", "Create guide"],
    copy: [
      "Organiza preguntas y actividades en torno a un tema.",
      "Build questions and activities around a topic.",
    ],
    tone: "bg-sky-500/[0.08] border-sky-600/30 hover:border-sky-400",
    ink: "text-sky-200 [.light_&]:text-sky-800",
  },
  {
    to: "/docente/examenes/nuevo",
    icon: ClipboardCheck,
    title: ["Preparar examen", "Prepare exam"],
    copy: [
      "Evalúa cómo se identifican supuestos y se justifican ideas.",
      "Assess how students identify assumptions and justify ideas.",
    ],
    tone: "bg-teal-500/[0.08] border-teal-600/30 hover:border-teal-400",
    ink: "text-teal-200 [.light_&]:text-teal-800",
  },
  {
    to: "/docente/rubricas/nueva",
    icon: ListChecks,
    title: ["Diseñar rúbrica", "Design rubric"],
    copy: [
      "Define criterios y niveles para revisar argumentos.",
      "Set criteria and levels for reviewing arguments.",
    ],
    tone: "bg-violet-500/[0.08] border-violet-500/30 hover:border-violet-400",
    ink: "text-violet-200 [.light_&]:text-violet-800",
  },
  {
    to: "/docente/fuentes",
    icon: Library,
    title: ["Consultar fuentes", "Explore sources"],
    copy: [
      "Examina textos y recupera evidencia para la clase.",
      "Examine texts and find evidence for your lesson.",
    ],
    tone: "bg-bronze/10 border-bronze/40 hover:border-bronze",
    ink: "text-amber-200 [.light_&]:text-amber-900",
  },
] as const;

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
  const secondary =
    "focus-mist inline-flex min-h-11 items-center text-small text-foreground underline decoration-border underline-offset-4 hover:decoration-bronze";

  return (
    <DocenteShell>
      <header className="mb-7">
        <h1 className="font-serif text-title font-light text-foreground">Kionas Docente</h1>
        <p className="mt-2 text-foreground">
          {tr(
            "Diseña actividades y recursos para desarrollar el pensamiento crítico.",
            "Design activities and resources to develop critical thinking.",
          )}
        </p>
      </header>

      <section
        className="rounded-xl border border-border bg-card p-5 sm:p-6"
        aria-labelledby="today"
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void navigate({ to: "/docente/investigar", search: { q: c } });
          }}
        >
          <label id="today" htmlFor="today-input" className="font-serif text-2xl text-foreground">
            {tr("¿Qué tema quieres trabajar?", "What topic would you like to explore?")}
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
            <button type="submit" className={secondary}>
              {tr("Investigar", "Research")}
            </button>
          </div>
        </form>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link
            to="/docente/clases/nueva"
            search={{ concept: c }}
            className="btn-gold focus-mist inline-flex min-h-11 items-center px-5 py-3 text-small"
          >
            {tr("Preparar una clase", "Plan a class")}
          </Link>
          <Link to="/docente/mapas/nuevo" search={{ concept: c }} className={secondary}>
            {tr("Crear mapa", "Create map")}
          </Link>
          <Link to="/docente/analizador" className={secondary}>
            {tr("Evaluar un argumento", "Evaluate an argument")}
          </Link>
        </div>
      </section>
      <nav
        aria-label={tr("Tareas principales", "Main tasks")}
        className="mt-5 grid gap-4 sm:grid-cols-2"
      >
        {panels.map(({ to, icon: Icon, tone, ink, title, copy }) => (
          <Link
            key={to}
            to={to}
            search={to === "/docente/fuentes" ? undefined : { concept: c }}
            className={`focus-mist group flex min-w-0 items-start gap-4 rounded-xl border p-5 text-foreground transition-colors ${tone}`}
          >
            <Icon aria-hidden="true" className={`mt-1 size-6 shrink-0 ${ink}`} />
            <span className="min-w-0 flex-1">
              <span className="block font-serif text-2xl leading-tight">
                {tr(title[0], title[1])}
              </span>
              <span className="mt-2 block text-small leading-relaxed">{tr(copy[0], copy[1])}</span>
            </span>
            <ArrowUpRight
              aria-hidden="true"
              className="mt-1 size-5 shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
            />
          </Link>
        ))}
      </nav>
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
        {!error && !isPending && recent.length === 0 && (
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
