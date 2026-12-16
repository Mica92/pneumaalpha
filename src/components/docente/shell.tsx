import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { SiteNav } from "@/components/site-nav";
import { useDocenteAccess, useTr } from "@/lib/docente/use-docente";
import { cn } from "@/lib/utils";

const PRIMARY = [
  { to: "/docente", es: "Inicio", en: "Home" },
  { to: "/docente/programas/nuevo", es: "Programas", en: "Syllabi" },
  { to: "/docente/biblioteca", es: "Biblioteca", en: "Library" },
  { to: "/docente/insights", es: "Seguimiento", en: "Insights" },
] as const;

const GROUPS = [
  {
    es: "Programas",
    en: "Syllabi",
    items: [
      { to: "/docente/clases/nueva", es: "Clases", en: "Classes" },
      { to: "/docente/guias/nueva", es: "Guías", en: "Guides" },
      { to: "/docente/mapas/nuevo", es: "Mapas", en: "Maps" },
    ],
  },
  {
    es: "Biblioteca",
    en: "Library",
    items: [
      { to: "/docente/investigar", es: "Investigar", en: "Research" },
      { to: "/docente/fuentes", es: "Fuentes", en: "Sources" },
      { to: "/docente/banco", es: "Banco de preguntas", en: "Question bank" },
    ],
  },
  {
    es: "Seguimiento",
    en: "Insights",
    items: [
      { to: "/docente/analizador", es: "Argumentos", en: "Arguments" },
      { to: "/docente/examenes/nuevo", es: "Exámenes", en: "Exams" },
      { to: "/docente/rubricas/nueva", es: "Rúbricas", en: "Rubrics" },
    ],
  },
] as const;

export function DocenteShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  const tr = useTr();
  const { data: access } = useDocenteAccess();
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <>
      <SiteNav className="print:hidden" />
      <div className="docente relative z-10 print:hidden">
        <div className="border-b border-border/50 bg-background/80 backdrop-blur">
          <nav aria-label="Kionas Docente" className="mx-auto max-w-6xl px-5 md:px-8">
            <div className="flex flex-wrap items-center gap-x-4 md:gap-x-7">
              {PRIMARY.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  activeOptions={{ exact: true }}
                  className="focus-mist border-b-2 border-transparent py-3 text-small text-muted-foreground hover:text-foreground"
                  activeProps={{ className: "border-bronze text-foreground" }}
                >
                  {tr(l.es, l.en)}
                </Link>
              ))}
              <details key={path} className="w-full border-t border-border/50">
                <summary className="focus-mist w-fit cursor-pointer py-3 text-small text-foreground">
                  {tr("Herramientas y preferencias", "Tools and preferences")}
                </summary>
                <div className="grid gap-4 pb-4 sm:grid-cols-3">
                  {GROUPS.map((group) => (
                    <div key={group.en}>
                      <h2 className="label">{tr(group.es, group.en)}</h2>
                      {group.items.map((l) => (
                        <Link
                          key={l.to}
                          to={l.to}
                          className="focus-mist block py-3 text-small text-foreground hover:underline"
                          activeProps={{ className: "underline underline-offset-4" }}
                        >
                          {tr(l.es, l.en)}
                        </Link>
                      ))}
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-x-6 border-t border-border/50">
                  <Link
                    to="/docente/preferencias"
                    className="focus-mist py-3 text-small text-foreground hover:underline"
                  >
                    {tr("Preferencias", "Preferences")}
                  </Link>
                  {access?.isAdmin && (
                    <Link
                      to="/docente/admin"
                      className="focus-mist py-3 text-small text-foreground hover:underline"
                    >
                      {tr("Administrar permisos", "Manage permissions")}
                    </Link>
                  )}
                </div>
              </details>
            </div>
          </nav>
        </div>
      </div>
      <main
        className={cn(
          "docente route-enter relative z-10 mx-auto px-5 pt-8 pb-28 md:px-8 md:pt-12",
          wide ? "max-w-7xl" : "max-w-5xl",
        )}
      >
        {children}
      </main>
    </>
  );
}

export function PageHeading({
  eyebrow,
  title,
  lead,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
}) {
  return (
    <header className="mb-8">
      {eyebrow && <p className="label">{eyebrow}</p>}
      <h1 className="mt-2 font-serif text-title font-light text-foreground">{title}</h1>
      {lead && <p className="mt-3 max-w-2xl text-lead text-muted-foreground">{lead}</p>}
    </header>
  );
}

export function SaveIndicator({
  state,
  onRetry,
}: {
  state: "saved" | "dirty" | "saving" | "error";
  onRetry: () => void;
}) {
  const tr = useTr();
  if (state === "error")
    return (
      <span role="status" className="text-small text-destructive">
        {tr("No se pudo guardar.", "Could not save.")}{" "}
        <button type="button" onClick={onRetry} className="focus-mist underline">
          {tr("Reintentar", "Retry")}
        </button>
      </span>
    );
  const label =
    state === "saving"
      ? tr("Guardando…", "Saving…")
      : state === "dirty"
        ? tr("Cambios sin guardar", "Unsaved changes")
        : tr("Guardado", "Saved");
  return (
    <span
      role="status"
      className={cn("text-small", state === "saved" ? "text-muted-foreground" : "text-bronze")}
    >
      {label}
    </span>
  );
}
