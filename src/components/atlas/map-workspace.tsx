import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AtlasCanvas, type AtlasViewNode, type AtlasViewLink } from "./atlas-canvas";

export type MapNode = AtlasViewNode & { typeLabel: string; sourceLabel?: string };
export type MapEdge = AtlasViewLink & {
  origin: NonNullable<AtlasViewLink["origin"]>;
  relation: string;
};

const origins = {
  recorded: { es: "Conexión registrada", en: "Recorded connection" },
  suggested: { es: "Sugerencia", en: "Suggestion" },
  editorial: { es: "Relación editorial", en: "Editorial relation" },
};

type Props = {
  lang: "es" | "en";
  nodes: MapNode[];
  links: MapEdge[];
  selected: string | null;
  onSelect: (id: string | null) => void;
  question?: ReactNode;
  panel: ReactNode;
  placeholder: ReactNode;
  selectedLabel?: string;
};

const Directory = memo(function Directory({
  nodes,
  links,
  onSelect,
  lang,
}: Pick<Props, "nodes" | "links" | "onSelect" | "lang">) {
  const [filter, setFilter] = useState("");
  const es = lang === "es";
  const outgoing = useMemo(() => {
    const result = new Map<string, MapEdge[]>();
    for (const edge of links) {
      const group = result.get(edge.source) ?? [];
      group.push(edge);
      result.set(edge.source, group);
    }
    return result;
  }, [links]);
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const matches = nodes.filter((n) =>
    n.label.toLocaleLowerCase(lang).includes(filter.trim().toLocaleLowerCase(lang)),
  );
  return (
    <details className="mb-3 rounded-lg border border-border bg-card p-3">
      <summary className="focus-mist cursor-pointer text-small text-foreground">
        {es ? "Ver nodos y conexiones en lista" : "List nodes and connections"}
      </summary>
      <input
        type="search"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        aria-label={es ? "Buscar un nodo" : "Search nodes"}
        placeholder={es ? "Buscar un nodo" : "Search nodes"}
        className="focus-mist mt-3 w-full rounded border border-border bg-background p-3 text-foreground"
      />
      {!matches.length && <p role="status">{es ? "Sin coincidencias" : "No matches"}</p>}
      <ul className="max-h-72 divide-y divide-border overflow-y-auto">
        {matches.map((n) => (
          <li key={n.id} className="py-2">
            <button
              type="button"
              className="focus-mist py-2 text-left text-foreground underline"
              onClick={() => onSelect(n.id)}
            >
              {n.label} · {n.typeLabel}
            </button>
            {n.sourceLabel && <p className="text-small text-muted-foreground">{n.sourceLabel}</p>}
            {outgoing.get(n.id)?.map((edge, index) => {
              const target = byId.get(edge.target);
              return target ? (
                <button
                  key={index}
                  type="button"
                  onClick={() => onSelect(target.id)}
                  className="focus-mist block py-2 text-left text-small text-foreground hover:underline"
                >
                  {origins[edge.origin][lang]} · {edge.relation} → {target.label}
                </button>
              ) : null;
            })}
          </li>
        ))}
      </ul>
    </details>
  );
});

// The caller supplies all data and panel content, including its close action.
export function MapWorkspace({
  lang,
  nodes,
  links,
  selected,
  onSelect,
  selectedLabel,
  question,
  panel,
  placeholder,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const directory = useRef<HTMLDivElement>(null);
  const open = selected !== null;
  useEffect(() => {
    const el = dialog.current;
    if (!el || !open) return;
    const previous = document.activeElement;
    const narrow = window.matchMedia("(max-width: 63.999rem)");
    const display = () => {
      if (el.open) el.close();
      if (narrow.matches) el.showModal();
      else el.show();
      el.querySelector("button")?.focus({ preventScroll: narrow.matches });
    };
    display();
    narrow.addEventListener("change", display);
    return () => {
      narrow.removeEventListener("change", display);
      el.close();
      if (previous instanceof HTMLElement && previous !== document.body && previous.isConnected)
        previous.focus();
      else directory.current?.querySelector("summary")?.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <div className="relative">
      <div ref={directory}>
        <Directory nodes={nodes} links={links} lang={lang} onSelect={onSelect} />
      </div>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_340px]">
        <AtlasCanvas
          nodes={nodes}
          links={links}
          focus={selected}
          onSelect={onSelect}
          preserveView
          lang={lang}
          className="relative h-[56dvh] min-h-72 w-full overflow-hidden rounded-xl border border-border bg-card/30 md:h-[72vh]"
        />
        {!open && placeholder}
        <dialog
          ref={dialog}
          aria-label={selectedLabel || (lang === "es" ? "Detalle del mapa" : "Map details")}
          onCancel={(e) => {
            e.preventDefault();
            onSelect(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              onSelect(null);
            }
          }}
          className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-xl bg-background p-3 text-foreground backdrop:bg-black/50 lg:static lg:max-h-[76vh] lg:self-start lg:rounded-xl lg:p-0"
        >
          {open && question}
          {open && panel}
        </dialog>
      </div>
    </div>
  );
}
