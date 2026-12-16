import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/use-auth";
import { useI18n } from "@/lib/i18n";
import { listMaterials } from "@/lib/docente/docente.functions";
import { listSources } from "@/lib/docente/sources.functions";
import { MapWorkspace, type MapEdge, type MapNode } from "@/components/atlas/map-workspace";
import {
  blank,
  change,
  courseEntries,
  names,
  pending,
  readCourse,
  types,
  type Block,
  type CourseMap,
  type Entry,
  type Mark,
  type Resource,
  type Topic,
} from "@/lib/docente/course-map";

import { transferObservations } from "@/lib/docente/transfer.functions";
import { MapQuestion } from "@/components/atlas/map-question";
import { GapDraft } from "./gap-draft";

type Props = {
  subject: string;
  discipline: string;
  program: string;
  title: string;
  blocks: Block[];
  raw: unknown;
  onChange: (v: CourseMap) => void;
};
const views = [
  ["Mi asignatura", "My course"],
  ["Contenidos", "Content"],
  ["Conexiones", "Connections"],
  ["Evolución", "History"],
  ["Por trabajar", "To work on"],
];
const button =
  "focus-mist rounded-md border border-border px-3 py-2 text-small text-foreground hover:border-bronze aria-pressed:underline";
const field = "focus-mist w-full rounded border border-border bg-background p-2 text-foreground";
const root = "course";
const eventNames = {
  add: ["Añadido", "Added"],
  link: ["Vinculado", "Linked"],
  review: ["Revisión docente", "Teacher review"],
  unlink: ["Desvinculado", "Unlinked"],
};

export function CourseMapSection(props: Props) {
  const { user } = useAuth();
  const { lang } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <section className="my-6 print:hidden">
      <button type="button" className={button} aria-expanded={open} onClick={() => setOpen(!open)}>
        {lang === "es" ? "Mapa de la asignatura" : "Course map"} {open ? "−" : "+"}
      </button>
      {open && user && <Course key={user.id + props.program} {...props} owner={user.id} />}
    </section>
  );
}

function Course({
  program,
  subject,
  discipline,
  title,
  blocks,
  raw,
  onChange,
  owner,
}: Props & { owner: string }) {
  const { lang } = useI18n();
  const es = lang === "es",
    ix = es ? 0 : 1;
  const [examFirst, setExamFirst] = useState(false);
  const [draftEntry, start] = useState<Entry | null>(null);
  const [view, setView] = useState(0);
  const [selected, select] = useState<string | null>(null);
  const [type, setType] = useState<Topic>("objective");
  const [label, setLabel] = useState("");
  const [parent, setParent] = useState("");
  const [choice, setChoice] = useState("");
  const getMaterials = useServerFn(listMaterials);
  const getSources = useServerFn(listSources);
  const materials = useQuery({
    queryKey: ["docente-materials", "map", owner, program],
    queryFn: () => getMaterials({ data: { limit: 200, activeOnly: true } }),
  });
  const sources = useQuery({
    queryKey: ["docente-sources", "map", owner, program],
    queryFn: () => getSources(),
  });
  const map = useMemo(() => readCourse(program, raw), [program, raw]);
  const resources = useMemo(() => {
    const rows: Resource[] = [];
    if (!materials.isError)
      for (const m of materials.data ?? []) {
        if (m.kind === "curriculum" || m.archived_at) continue;
        rows.push({
          id: m.id,
          title: m.title || m.concept,
          resource: "material",
          parentId: m.source_material_id,
          type:
            m.kind === "exam" || m.kind === "rubric"
              ? "assessment"
              : m.kind === "map"
                ? "concept"
                : m.kind === "research"
                  ? "source"
                  : "activity",
        });
      }
    if (!sources.isError)
      for (const s of sources.data ?? [])
        rows.push({ id: s.id, title: s.title, resource: "source", type: "source" });
    return rows;
  }, [materials.data, materials.isError, sources.data, sources.isError]);
  const entries = useMemo(() => courseEntries(map, blocks, resources), [map, blocks, resources]);
  const eligible = resources.filter(
    (r) => !entries.some((i) => i.resource === r.resource && i.ref === r.id),
  );
  const item = entries.find((i) => i.id === selected);
  const graph = useMemo(() => {
    const nodes: MapNode[] = [
      {
        id: root,
        label: title || views[0][ix],
        kind: "domain",
        typeLabel: views[0][ix],
        pinned: true,
      },
    ];
    const links: MapEdge[] = [];
    const activity = new Set(map.events.map((e) => e.id));
    const included = entries.filter((i) => {
      if (view === 1) return ["objective", "unit", "concept", "question"].includes(i.type);
      if (view === 2) return i.parent || i.resource || entries.some((n) => n.parent === i.id);
      if (view === 3) return activity.has(i.id);
      if (view === 4) return pending(map.marks[i.id] ?? blank);
      return true;
    });
    const ids = new Set(included.map((i) => i.id));
    for (const i of included) {
      const mark = map.marks[i.id] ?? blank;
      nodes.push({
        id: i.id,
        label: i.label,
        kind: i.type === "question" ? "question" : i.type === "unit" ? "school" : "concept",
        typeLabel: names[i.type][ix],
        sourceLabel: [
          mark.worked ? (es ? "Trabajado" : "Taught") : es ? "Preparado" : "Prepared",
          mark.evidence
            ? es
              ? "Con evidencia"
              : "Evidence recorded"
            : es
              ? "Sin evidencia"
              : "No evidence",
          mark.reinforce ? (es ? "Reforzar" : "Revisit") : "",
        ]
          .filter(Boolean)
          .join(" · "),
      });
      links.push({
        source: ids.has(i.parent) ? i.parent : root,
        target: i.id,
        kind: "relatedTo",
        origin: "recorded",
        relation: ids.has(i.parent)
          ? es
            ? "Vinculado a"
            : "Linked to"
          : es
            ? "Incluye"
            : "Includes",
      });
    }
    return { nodes, links };
  }, [map, entries, view, ix, es, title]);
  const record = (entry: Entry, action: "add" | "link" | "unlink" | "review", mark?: Mark) => {
    onChange(change(map, entry, action, new Date().toISOString(), mark));
    select(null);
    if (action === "add" || action === "link") {
      setLabel("");
      setChoice("");
      setView(0);
    }
    if (action === "unlink" && parent === entry.id) setParent("");
  };
  const target = entries.some((i) => i.id === parent) ? parent : "";
  const chosen = eligible.find((r) => r.resource + ":" + r.id === choice);
  if (draftEntry)
    return (
      <GapDraft
        examFirst={examFirst}
        program={program}
        subject={subject || title}
        discipline={discipline}
        entry={draftEntry}
        entries={entries}
        blocks={blocks}
        lang={lang}
        mark={map.marks[draftEntry.id] ?? blank}
        cancel={() => {
          setExamFirst(false);
          start(null);
        }}
        linked={(id) =>
          record(
            {
              id: "material:" + id,
              ref: id,
              resource: "material",
              label: "",
              type: "activity",
              parent: draftEntry.id,
            },
            "link",
          )
        }
      />
    );
  const missing = map.items.filter((i) => i.resource && !entries.some((n) => n.id === i.id));
  return (
    <div className="mt-5 space-y-4">
      <div role="group" aria-label={es ? "Vistas" : "Views"} className="flex flex-wrap gap-2">
        {views.map((v, j) => (
          <button
            type="button"
            className={button}
            key={j}
            aria-pressed={j === view}
            onClick={() => {
              select(null);
              setView(j);
            }}
          >
            {v[ix]}
          </button>
        ))}
      </div>
      {(materials.isPending || sources.isPending) && (
        <p role="status">{es ? "Cargando recursos…" : "Loading resources…"}</p>
      )}
      {(materials.isError || sources.isError) && (
        <p role="alert">
          {es ? "Faltan recursos." : "Some resources are unavailable."}{" "}
          <button
            type="button"
            className={button}
            onClick={() => {
              void materials.refetch();
              void sources.refetch();
            }}
          >
            {es ? "Reintentar" : "Retry"}
          </button>
        </p>
      )}
      {!entries.some((i) => i.type === "objective") && (
        <p>
          {es
            ? "Define el primer objetivo para orientar el trabajo."
            : "Define a first objective to guide your planning."}
        </p>
      )}
      <details className="rounded-lg border border-border p-3">
        <summary className="focus-mist cursor-pointer">
          {es ? "Añadir contenido o vincular un recurso" : "Add content or link a resource"}
        </summary>
        <div className="mt-4 space-y-3">
          <label className="block">
            {es ? "Vincular a" : "Link to"}
            <select className={field} value={target} onChange={(e) => setParent(e.target.value)}>
              <option value="">{title || views[0][ix]}</option>
              {entries.map((i) => (
                <option key={i.id} value={i.id}>
                  {names[i.type][ix]} · {i.label}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-col gap-2 md:flex-row">
            <select
              className={field}
              aria-label={es ? "Tipo" : "Type"}
              value={type}
              onChange={(e) => setType(e.target.value as Topic)}
            >
              {types.map((t) => (
                <option key={t} value={t}>
                  {names[t][ix]}
                </option>
              ))}
            </select>
            <input
              className={field}
              maxLength={250}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              aria-label={names[type][ix]}
              placeholder={names[type][ix]}
            />
            <button
              type="button"
              className={button}
              disabled={!label.trim()}
              onClick={() =>
                record(
                  {
                    id: "item:" + crypto.randomUUID(),
                    label: label.trim(),
                    type,
                    parent: target,
                  },
                  "add",
                )
              }
            >
              {es ? "Añadir" : "Add"}
            </button>
          </div>
          <div className="flex flex-col gap-2 md:flex-row">
            <select
              aria-label={es ? "Recurso" : "Resource"}
              className={field}
              value={choice}
              onChange={(e) => setChoice(e.target.value)}
            >
              <option value="">
                {es ? "Selecciona un material o una fuente" : "Select a material or source"}
              </option>
              {eligible.map((r) => (
                <option key={r.resource + r.id} value={r.resource + ":" + r.id}>
                  {names[r.type][ix]} · {r.title} · {r.id.slice(0, 8)}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!chosen}
              className={button}
              onClick={() =>
                chosen &&
                record(
                  {
                    id: choice,
                    parent: target,
                    ref: chosen.id,
                    resource: chosen.resource,
                    type: chosen.type,
                    label: "",
                  },
                  "link",
                )
              }
            >
              {es ? "Vincular" : "Link"}
            </button>
          </div>
          {(materials.data?.length === 200 || sources.data?.length === 300) && (
            <p>
              {es
                ? "Lista limitada a 200 materiales y 300 fuentes recientes."
                : "List limited to 200 materials and 300 recent sources."}
            </p>
          )}
          {!materials.isPending &&
            !sources.isPending &&
            missing.map((i) => (
              <button
                key={i.id}
                type="button"
                className={button}
                onClick={() => record(i, "unlink")}
              >
                {es ? "Desvincular recurso no disponible" : "Unlink unavailable resource"} ·{" "}
                {i.ref?.slice(0, 8)}
              </button>
            ))}
        </div>
      </details>
      {view === 3 && (
        <ol className="max-h-48 overflow-y-auto text-small">
          {!map.events.length && (
            <li>
              {es
                ? "Todavía no hay cambios registrados en el mapa."
                : "No map changes recorded yet."}
            </li>
          )}
          {map.events.map((e, index) => (
            <li key={index}>
              {new Date(e.at).toLocaleString(lang)} · {eventNames[e.action][ix]} ·{" "}
              {entries.find((i) => i.id === e.id)?.label ??
                (es ? "Referencia no disponible" : "Reference unavailable")}
            </li>
          ))}
        </ol>
      )}
      {view === 4 && (
        <p>
          {es
            ? "Incluye lo que falta trabajar, documentar o reforzar."
            : "Includes items to teach, document or revisit."}
        </p>
      )}
      {graph.nodes.length === 1 && (
        <p role="status">
          {es ? "Esta vista aún no tiene contenidos." : "No content in this view yet."}
        </p>
      )}
      <MapWorkspace
        lang={lang}
        nodes={graph.nodes}
        links={graph.links}
        selected={selected === root || item ? selected : null}
        onSelect={select}
        selectedLabel={item?.label || title}
        question={
          selected && (
            <MapQuestion
              key={selected}
              node={selected}
              course={program}
              lang={lang}
              available={(id) => id === root || entries.some((e) => e.id === id)}
              open={(id) => {
                setView(0);
                select(id);
              }}
              prepare={(id) => {
                const goal = entries.find((e) => e.id === id && e.type === "objective");
                if (goal) {
                  select(null);
                  setExamFirst(true);
                  start(goal);
                }
              }}
            />
          )
        }
        panel={
          item ? (
            <Review
              key={item.id}
              entry={item}
              program={program}
              lesson={
                item.resource === "material" &&
                materials.data?.some((m) => m.id === item.ref && m.kind === "class")
                  ? item.ref
                  : undefined
              }
              prepare={
                view === 4
                  ? () => {
                      select(null);
                      start(item);
                    }
                  : undefined
              }
              mark={map.marks[item.id] ?? blank}
              body={
                item.id.startsWith("block:")
                  ? blocks.find((b) => item.id.startsWith("block:" + b.id + ":"))?.body
                  : undefined
              }
              save={(m) => record(item, "review", m)}
              close={() => select(null)}
              unlink={
                map.items.some((i) => i.id === item.id) ? () => record(item, "unlink") : undefined
              }
            />
          ) : (
            <div className="p-4">
              <button className={button} type="button" onClick={() => select(null)}>
                {es ? "Cerrar" : "Close"}
              </button>
              <h3>{title}</h3>
            </div>
          )
        }
        placeholder={
          <aside className="card-editorial p-5 text-small">
            {es
              ? "Selecciona un nodo para revisar su origen, confirmar lo trabajado o registrar evidencia. Preparar una evaluación no demuestra aprendizaje."
              : "Select a node to check its source, confirm teaching or record evidence. Planning an assessment does not demonstrate learning."}
          </aside>
        }
      />
    </div>
  );
}

function Review({
  program,
  lesson,
  prepare,
  entry,
  mark,
  body,
  save,
  close,
  unlink,
}: {
  program: string;
  lesson?: string;
  prepare?: () => void;
  entry: Entry;
  mark: Mark;
  body?: string;
  save: (m: Mark) => void;
  close: () => void;
  unlink?: () => void;
}) {
  const { lang } = useI18n();
  const es = lang === "es";
  const [draft, setDraft] = useState(mark);
  const [inspect, setInspect] = useState(false);
  const { user } = useAuth();
  const getObservations = useServerFn(transferObservations);
  const observations = useQuery({
    queryKey: ["class-observations", user?.id, program, lesson],
    enabled: !!user && !!lesson && inspect,
    retry: false,
    gcTime: 0,
    queryFn: () => getObservations({ data: { program, lesson: lesson! } }),
  });
  const [reinforce, setReinforce] = useState(!!mark.reinforce);
  return (
    <article className="card-editorial space-y-4 p-5 text-small">
      <button type="button" className={button} onClick={close}>
        {es ? "Cerrar" : "Close"}
      </button>
      <p className="label">{names[entry.type][es ? 0 : 1]}</p>
      <h3 className="break-words font-serif text-xl">{entry.label}</h3>
      {prepare && (
        <div>
          <p>
            {mark.reinforce ||
              (!mark.worked
                ? es
                  ? "Sin confirmación de trabajo"
                  : "Teaching unconfirmed"
                : es
                  ? "Sin evidencia registrada"
                  : "No evidence recorded")}
          </p>
          <button type="button" className={button} onClick={prepare}>
            {es ? "Preparar clase, guía o examen" : "Prepare class, guide or exam"}
          </button>
        </div>
      )}
      {body && <p className="whitespace-pre-wrap">{body}</p>}
      {entry.ref && entry.resource === "material" && (
        <Link
          className="focus-mist underline"
          to="/docente/material/$id"
          params={{ id: entry.ref }}
        >
          {es ? "Abrir material" : "Open material"}
        </Link>
      )}
      {entry.ref && entry.resource === "source" && (
        <Link className="focus-mist underline" to="/docente/fuentes/$id" params={{ id: entry.ref }}>
          {es ? "Abrir fuente" : "Open source"}
        </Link>
      )}
      <label className="block">
        <input
          type="checkbox"
          checked={draft.worked}
          onChange={(e) => setDraft({ ...draft, worked: e.target.checked })}
        />{" "}
        {es ? "Confirmo que se trabajó" : "I confirm this was taught"}
      </label>
      <label className="block">
        {es
          ? "Evidencia observada, sin datos personales"
          : "Observed evidence, without personal data"}
        <textarea
          className={field}
          maxLength={350}
          value={draft.evidence}
          onChange={(e) =>
            setDraft({
              ...draft,
              evidence: e.target.value,
              rubricId: e.target.value.trim() ? draft.rubricId : undefined,
            })
          }
        />
      </label>
      <label className="block">
        <input
          type="checkbox"
          checked={reinforce}
          onChange={(e) => setReinforce(e.target.checked)}
        />{" "}
        {es ? "Necesita refuerzo" : "Needs reinforcement"}
      </label>
      {lesson && draft.rubricId && draft.evidence.trim() && (
        <Link
          className="focus-mist underline"
          to="/docente/material/$id"
          params={{ id: draft.rubricId }}
        >
          {es ? "Abrir rúbrica de origen" : "Open source rubric"}
        </Link>
      )}
      {lesson && (
        <div className="space-y-2">
          <button
            type="button"
            className={button}
            aria-expanded={inspect}
            onClick={() => setInspect(!inspect)}
          >
            {es ? "Revisar observaciones de rúbricas" : "Review rubric observations"}
          </button>
          {inspect &&
            (observations.isPending ? (
              <p role="status">…</p>
            ) : observations.isError ? (
              <p role="alert">
                {es ? "No se pudieron consultar las rúbricas." : "Unable to load rubrics."}
              </p>
            ) : !observations.data?.length ? (
              <p>
                {es
                  ? "Sin observaciones en las últimas 20 rúbricas vinculadas."
                  : "No observations in the last 20 linked rubrics."}
              </p>
            ) : (
              observations.data.map((r) => {
                const combined = [draft.evidence.trim(), r.observation].filter(Boolean).join("\n");
                return (
                  <div key={r.id} className="border-t border-border pt-3">
                    <Link
                      className="focus-mist underline"
                      to="/docente/material/$id"
                      params={{ id: r.id }}
                    >
                      {r.title}
                    </Link>
                    <p className="text-micro">{new Date(r.updated).toLocaleString(lang)}</p>
                    <p>{r.observation}</p>
                    <button
                      type="button"
                      className={button}
                      disabled={
                        combined.length > 350 ||
                        draft.evidence.includes(r.observation) ||
                        !!(draft.rubricId && draft.rubricId !== r.id)
                      }
                      onClick={() => {
                        setDraft({ ...draft, evidence: combined, rubricId: r.id });
                        setInspect(false);
                      }}
                    >
                      {es ? "Confirmar y añadir a la revisión" : "Confirm and add to review"}
                    </button>
                    <p>
                      {draft.rubricId && draft.rubricId !== r.id
                        ? es
                          ? "Ya hay una rúbrica vinculada. Borra la evidencia para cambiarla."
                          : "A rubric is already linked. Clear evidence to replace it."
                        : combined.length > 350
                          ? es
                            ? "Resume la evidencia en 350 caracteres."
                            : "Shorten the evidence to 350 characters."
                          : es
                            ? "Revisa el texto y pulsa Guardar revisión para vincularlo."
                            : "Review the text and select Save review to link it."}
                    </p>
                  </div>
                );
              })
            ))}
        </div>
      )}
      {reinforce && (
        <label className="block">
          {es ? "Motivo del refuerzo" : "Reason for reinforcement"}
          <textarea
            required
            className={field}
            maxLength={350}
            value={draft.reinforce}
            onChange={(e) => setDraft({ ...draft, reinforce: e.target.value })}
          />
        </label>
      )}
      <button
        type="button"
        disabled={reinforce && !draft.reinforce.trim()}
        className={button}
        onClick={() =>
          save({
            ...draft,
            evidence: draft.evidence.trim(),
            reinforce: reinforce ? draft.reinforce.trim() : "",
          })
        }
      >
        {es ? "Guardar revisión" : "Save review"}
      </button>
      {unlink && (
        <button type="button" className={button} onClick={unlink}>
          {es ? "Quitar del mapa" : "Remove from map"}
        </button>
      )}
    </article>
  );
}
