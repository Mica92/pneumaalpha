import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/hooks/use-auth";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { ArgumentMapSvg } from "@/components/argument-map-svg";
import { PHILOSOPHER_LIST, PHILOSOPHERS, isPhilosopherId, type PhilosopherId } from "@/lib/philosophers";
import {
  DIFFICULTY_LABEL, KINDS, KIND_LABEL, ORIGIN_LABEL, RELATIONS, RELATION_LABEL,
  addNode, difficulties, emptyDoc, labToMarkdown, moveNode, parseDoc, productionSummary, removeNode, setLink, thesisOf, updateNode,
  type LabDoc, type NodeKind,
} from "@/lib/argument-lab";
import {
  confrontThesis, deleteArgumentMap, extractArgument, getArgumentMap, listArgumentMaps, saveArgumentMap, transferCase,
} from "@/lib/argument-lab.functions";

type Search = { id?: string; q?: string; from?: string };

export const Route = createFileRoute("/_authenticated/laboratorio")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    ...(typeof s["id"] === "string" ? { id: s["id"] } : {}),
    ...(typeof s["q"] === "string" ? { q: s["q"].slice(0, 2000) } : {}),
    ...(typeof s["from"] === "string" ? { from: s["from"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Laboratorio de argumentos · Kionas" },
      { name: "description", content: "Convierte tu razonamiento en un mapa examinable: tesis, razones, supuestos, objeciones y revisión." },
      { property: "og:title", content: "Laboratorio de argumentos · Kionas" },
      { property: "og:description", content: "Examina tus argumentos con filósofos y transfiere lo aprendido a casos nuevos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LabPage,
});

const THINKERS = PHILOSOPHER_LIST.filter((p) => p.id !== "rationalism").sort((a, b) => a.name.localeCompare(b.name));
const btn = "focus-mist rounded-md border border-border px-3 py-1.5 text-small transition-colors hover:border-bronze hover:text-foreground disabled:opacity-50";

const TXT = {
  es: {
    title: "Laboratorio de argumentos",
    lead: "Convierte tu razonamiento en una estructura que puedas examinar. Nada se atribuye a ti sin que lo hayas dicho.",
    q: "Tu pregunta o tesis", qPh: "¿Una respuesta correcta demuestra comprensión?",
    fromText: "Construir mapa", fromConv: "Extraer de una conversación con", choose: "Elige un filósofo", blank: "Empezar en blanco",
    building: "Analizando…", mine: "Mis mapas", none: "Aún no tienes mapas guardados.", open: "Abrir", del: "Eliminar",
    save: "Guardar", saved: "Guardado", pdf: "Descargar PDF", newMap: "Nuevo mapa",
    add: "Añadir", confirm: "Confirmar", reject: "Rechazar", up: "Subir", down: "Bajar", linkTo: "se relaciona con", noLink: "(sin relación)",
    source: "En tus palabras", signals: "Señales para examinar", noSignals: "Sin señales por ahora. Puedes seguir explorando.",
    confront: "Confrontación entre pensadores", confrontLead: "Elige una perspectiva y recibe una objeción fundamentada. Tú decides qué postura adoptar.",
    getObj: "Recibir objeción", answer: "Responder", answerPh: "Tu respuesta a esta objeción…", tensions: "Tensiones por perspectiva",
    closing: "Cierre: revisión y transferencia", initial: "Mi tesis inicial", examined: "Lo que examiné", keep: "Lo que mantengo o cambio, y por qué", missing: "Lo que falta saber (qué evidencia cambiaría mi juicio)",
    transfer: "Proponer un caso de transferencia", transferAns: "Tu respuesta al caso", reveal: "Ver explicación", revealHint: "Escribe tu respuesta antes de ver la explicación.",
    prod: "Tu trabajo propio", prodInitial: "producción inicial", prodAssisted: "con asistencia", prodRevision: "revisión", prodIndependent: "aplicación independiente",
    empty: "No encontramos un argumento tuyo en esa conversación.", confirmDel: "¿Eliminar este mapa?",
  },
  en: {
    title: "Argument Lab",
    lead: "Turn your reasoning into a structure you can examine. Nothing is attributed to you unless you said it.",
    q: "Your question or thesis", qPh: "Does a correct answer show understanding?",
    fromText: "Build map", fromConv: "Extract from a conversation with", choose: "Choose a philosopher", blank: "Start blank",
    building: "Analyzing…", mine: "My maps", none: "You have no saved maps yet.", open: "Open", del: "Delete",
    save: "Save", saved: "Saved", pdf: "Download PDF", newMap: "New map",
    add: "Add", confirm: "Confirm", reject: "Reject", up: "Up", down: "Down", linkTo: "relates to", noLink: "(no link)",
    source: "In your words", signals: "Signals to examine", noSignals: "No signals for now. Keep exploring.",
    confront: "Confrontation between thinkers", confrontLead: "Pick a perspective and get a grounded objection. You decide which position to take.",
    getObj: "Get objection", answer: "Respond", answerPh: "Your response to this objection…", tensions: "Tensions by perspective",
    closing: "Closing: revision and transfer", initial: "My initial thesis", examined: "What I examined", keep: "What I keep or change, and why", missing: "What I still need to know (what evidence would change my mind)",
    transfer: "Propose a transfer case", transferAns: "Your answer to the case", reveal: "Show explanation", revealHint: "Write your answer before seeing the explanation.",
    prod: "Your own work", prodInitial: "initial production", prodAssisted: "with assistance", prodRevision: "revision", prodIndependent: "independent application",
    empty: "We couldn't find an argument of yours in that conversation.", confirmDel: "Delete this map?",
  },
} as const;

function LabPage() {
  const { lang } = useI18n();
  const { user } = useAuth();
  const ready = !!user;
  const l = TXT[lang];
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/laboratorio" });
  const qc = useQueryClient();
  const extractFn = useServerFn(extractArgument);
  const confrontFn = useServerFn(confrontThesis);
  const transferFn = useServerFn(transferCase);
  const listFn = useServerFn(listArgumentMaps);
  const getFn = useServerFn(getArgumentMap);
  const saveFn = useServerFn(saveArgumentMap);
  const delFn = useServerFn(deleteArgumentMap);

  const [question, setQuestion] = useState(search.q ?? "");
  const [doc, setDoc] = useState<LabDoc>(emptyDoc());
  const [mapId, setMapId] = useState<string | undefined>(search.id);
  const [selected, setSelected] = useState<string | null>(null);
  const [convPhil, setConvPhil] = useState<string>(search.from && isPhilosopherId(search.from) ? search.from : "");
  const [thinker, setThinker] = useState<string>("rawls");
  const [replyTo, setReplyTo] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const loaded = useRef<string | undefined>(undefined);

  const maps = useQuery({ queryKey: ["argument-maps"], queryFn: () => listFn(), enabled: ready });

  useEffect(() => {
    if (!ready || !search.id || loaded.current === search.id) return;
    loaded.current = search.id;
    void getFn({ data: { id: search.id } }).then((row) => {
      if (!row) return;
      setMapId(row.id);
      setQuestion(row.question);
      setDoc(parseDoc(row.doc));
      setDirty(false);
    });
  }, [ready, search.id, getFn]);

  const edit = (fn: (d: LabDoc) => LabDoc) => {
    setDoc((d) => fn(d));
    setDirty(true);
  };
  const userStage = (): "assisted" | "initial" => (doc.aiUsed ? "assisted" : "initial");

  const extract = useMutation({
    mutationFn: (mode: "text" | "conv") =>
      extractFn({ data: mode === "conv" ? { philosopher: convPhil, language: lang } : { text: question, language: lang } }),
    onSuccess: (r) => {
      if (r.empty || !r.nodes.length) return void toast.message(l.empty);
      edit((d) => ({ ...d, nodes: [...d.nodes, ...r.nodes], edges: [...d.edges, ...r.edges], aiUsed: true }));
      const t = r.nodes.find((n) => n.kind === "thesis");
      if (!question && t) setQuestion(t.text);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : String(e)),
  });

  const confront = useMutation({
    mutationFn: () => {
      const t = thesisOf(doc);
      const reasons = doc.nodes.filter((n) => n.kind === "reason").map((n) => n.text);
      return confrontFn({ data: { thesis: t?.text || question, reasons, philosopher: thinker, language: lang } });
    },
    onSuccess: (r) =>
      edit((d) => ({
        ...addNode(d, { kind: "objection", text: `${r.objection}${r.question ? `\n\n${r.question}` : ""}`, origin: "proposed", author: thinker, ...(r.basis ? { source: r.basis } : {}) }),
        aiUsed: true,
      })),
    onError: (e) => toast.error(e instanceof Error ? e.message : String(e)),
  });

  const transfer = useMutation({
    mutationFn: () => transferFn({ data: { question, thesis: thesisOf(doc)?.text ?? "", language: lang } }),
    onSuccess: (r) => edit((d) => ({ ...d, transfer: { case: r.case, explanation: r.explanation, answer: "", revealed: false }, aiUsed: true })),
    onError: (e) => toast.error(e instanceof Error ? e.message : String(e)),
  });

  const title = (thesisOf(doc)?.text || question || l.title).slice(0, 120);
  const save = useMutation({
    mutationFn: () => saveFn({ data: { ...(mapId ? { id: mapId } : {}), title, question, doc: doc as unknown as Record<string, unknown> } }),
    onSuccess: (r) => {
      setDirty(false);
      if (!mapId) {
        setMapId(r.id);
        loaded.current = r.id;
        void navigate({ search: (p) => ({ ...p, id: r.id }), replace: true });
      }
      void qc.invalidateQueries({ queryKey: ["argument-maps"] });
    },
    onError: () => toast.error(lang === "es" ? "No se pudo guardar. Tus cambios siguen aquí." : "Could not save. Your changes are still here."),
  });

  // Autosave saved maps after a pause; never calls the model.
  useEffect(() => {
    if (!dirty || !mapId || save.isPending) return;
    const t = setTimeout(() => save.mutate(), 1500);
    return () => clearTimeout(t);
  }, [dirty, doc, question, mapId]); // eslint-disable-line react-hooks/exhaustive-deps

  const remove = useMutation({
    mutationFn: (id: string) => delFn({ data: { id } }),
    onSuccess: (_r, id) => {
      void qc.invalidateQueries({ queryKey: ["argument-maps"] });
      if (id === mapId) reset();
    },
  });

  const reset = () => {
    setDoc(emptyDoc());
    setMapId(undefined);
    loaded.current = undefined;
    setQuestion("");
    setDirty(false);
    void navigate({ search: {}, replace: true });
  };

  const nameOf = (id: string) => (isPhilosopherId(id) ? PHILOSOPHERS[id as PhilosopherId].name : id);
  const pdf = async () => {
    const { markdownToPdfBlob, downloadBlob, safeFilename } = await import("@/lib/docente/export");
    downloadBlob(await markdownToPdfBlob(labToMarkdown(doc, title, question, lang, nameOf), "A4", title, [], "Kionas"), safeFilename(title, "mapa", "pdf"));
  };

  const signals = useMemo(() => difficulties(doc), [doc]);
  const prod = useMemo(() => productionSummary(doc), [doc]);
  const objectionsByThinker = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const n of doc.nodes) if (n.kind === "objection" && n.author) m.set(n.author, [...(m.get(n.author) ?? []), n.text.split("\n")[0] ?? ""]);
    return m;
  }, [doc]);

  // Prefill the closing's initial thesis from the user's own first thesis.
  const firstThesis = doc.nodes.find((n) => n.kind === "thesis" && n.origin === "user")?.text ?? "";

  return (
    <div className="min-h-dvh">
      <SiteNav />
      <main className="mx-auto max-w-6xl px-5 py-12">
        <header className="mb-8 max-w-3xl">
          <p className="label mb-3">P · {lang === "es" ? "Pensar mejor" : "Think better"}</p>
          <h1 className="font-serif text-4xl font-light md:text-5xl">{l.title}</h1>
          <p className="mt-3 text-muted-foreground">{l.lead}</p>
        </header>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div className="min-w-0 space-y-8">
            <section className="card-editorial space-y-4 p-5">
              <label className="block">
                <span className="label">{l.q}</span>
                <textarea
                  value={question}
                  onChange={(e) => { setQuestion(e.target.value); setDirty(true); }}
                  placeholder={l.qPh}
                  rows={2}
                  className="mt-2 w-full rounded-md border border-border bg-background p-3"
                />
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" className={`${btn} btn-gold`} disabled={!ready || !question.trim() || extract.isPending} onClick={() => extract.mutate("text")}>
                  {extract.isPending ? l.building : l.fromText}
                </button>
                <button
                  type="button"
                  className={btn}
                  disabled={!question.trim()}
                  onClick={() => edit((d) => addNode(d, { kind: "thesis", text: question.trim(), origin: "user", source: question.trim(), stage: userStage() }))}
                >
                  {l.blank}
                </button>
                <span className="text-small text-muted-foreground">·</span>
                <label className="flex flex-wrap items-center gap-2 text-small">
                  {l.fromConv}
                  <select aria-label={l.fromConv} value={convPhil} onChange={(e) => setConvPhil(e.target.value)} className="rounded-md border border-border bg-background px-2 py-1.5">
                    <option value="">{l.choose}</option>
                    {THINKERS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </label>
                <button type="button" className={btn} disabled={!ready || !convPhil || extract.isPending} onClick={() => extract.mutate("conv")}>
                  {l.fromText}
                </button>
              </div>
            </section>

            {doc.nodes.length > 0 && (
              <>
                <section className="card-editorial overflow-x-auto p-4">
                  <ArgumentMapSvg doc={doc} lang={lang} selected={selected} onSelect={setSelected} />
                </section>

                <div className="flex flex-wrap gap-2">
                  <button type="button" className={`${btn} btn-gold`} disabled={save.isPending} onClick={() => save.mutate()}>
                    {dirty ? l.save : l.saved}
                  </button>
                  <button type="button" className={btn} onClick={pdf}>{l.pdf}</button>
                  <button type="button" className={btn} onClick={reset}>{l.newMap}</button>
                </div>

                <section aria-label={l.signals} className="rounded-md border border-border p-4">
                  <h2 className="label mb-2">{l.signals}</h2>
                  {signals.length ? (
                    <ul className="space-y-1 text-small">
                      {signals.map((s, i) => (
                        <li key={i}>
                          <button type="button" className="text-left hover:text-bronze" onClick={() => s.nodeId && setSelected(s.nodeId)}>
                            · {DIFFICULTY_LABEL[s.code]?.[lang] ?? s.code}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="text-small text-muted-foreground">{l.noSignals}</p>}
                </section>

                <section className="space-y-3">
                  {doc.nodes.map((n, i) => {
                    const link = doc.edges.find((e) => e.from === n.id);
                    return (
                      <article
                        key={n.id}
                        aria-label={KIND_LABEL[n.kind][lang]}
                        className={`rounded-md border p-3 ${selected === n.id ? "border-foreground" : n.origin === "user" ? "border-bronze/60" : "border-dashed border-border"}`}
                        onFocus={() => setSelected(n.id)}
                      >
                        <div className="mb-2 flex flex-wrap items-center gap-2 text-micro">
                          <select
                            aria-label="kind"
                            value={n.kind}
                            onChange={(e) => edit((d) => updateNode(d, n.id, { kind: e.target.value as NodeKind }))}
                            className="rounded border border-border bg-background px-1.5 py-1 uppercase tracking-[0.15em] text-bronze"
                          >
                            {KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k][lang]}</option>)}
                          </select>
                          <span className="rounded-full border border-border px-2 py-0.5">
                            {ORIGIN_LABEL[n.origin][lang]}{n.author ? ` · ${nameOf(n.author)}` : ""}{n.confirmed ? " ✓" : ""}
                          </span>
                          <span className="ml-auto flex gap-1">
                            <button type="button" className={btn} aria-label={l.up} disabled={i === 0} onClick={() => edit((d) => moveNode(d, n.id, -1))}>↑</button>
                            <button type="button" className={btn} aria-label={l.down} disabled={i === doc.nodes.length - 1} onClick={() => edit((d) => moveNode(d, n.id, 1))}>↓</button>
                            <button type="button" className={btn} onClick={() => edit((d) => removeNode(d, n.id))}>{l.del}</button>
                          </span>
                        </div>
                        <textarea
                          aria-label={`${KIND_LABEL[n.kind][lang]} text`}
                          value={n.text}
                          rows={2}
                          onChange={(e) => edit((d) => updateNode(d, n.id, { text: e.target.value }))}
                          className="w-full rounded border border-border bg-background p-2 text-small"
                        />
                        {n.origin === "user" && n.source && (
                          <p className="mt-1 text-micro text-muted-foreground">{l.source}: «{n.source.slice(0, 200)}»</p>
                        )}
                        {n.origin !== "user" && n.author && n.source && <p className="mt-1 text-micro text-muted-foreground">↳ {n.source}</p>}
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-micro">
                          {n.origin === "inferred" && !n.confirmed && (
                            <>
                              <button type="button" className={btn} onClick={() => edit((d) => updateNode(d, n.id, { confirmed: true, origin: "user", stage: "assisted" }))}>{l.confirm}</button>
                              <button type="button" className={btn} onClick={() => edit((d) => removeNode(d, n.id))}>{l.reject}</button>
                            </>
                          )}
                          {n.kind !== "thesis" && (
                            <>
                              <select
                                aria-label="relation"
                                value={link?.relation ?? "supports"}
                                onChange={(e) => edit((d) => setLink(d, n.id, link?.to ?? thesisOf(d)?.id ?? null, e.target.value as (typeof RELATIONS)[number]))}
                                className="rounded border border-border bg-background px-1.5 py-1"
                              >
                                {RELATIONS.map((r) => <option key={r} value={r}>{RELATION_LABEL[r][lang]}</option>)}
                              </select>
                              <span>{l.linkTo}</span>
                              <select
                                aria-label="target"
                                value={link?.to ?? ""}
                                onChange={(e) => edit((d) => setLink(d, n.id, e.target.value || null, link?.relation ?? "supports"))}
                                className="max-w-[220px] rounded border border-border bg-background px-1.5 py-1"
                              >
                                <option value="">{l.noLink}</option>
                                {doc.nodes.filter((x) => x.id !== n.id).map((x) => (
                                  <option key={x.id} value={x.id}>{KIND_LABEL[x.kind][lang]}: {x.text.slice(0, 40)}</option>
                                ))}
                              </select>
                            </>
                          )}
                        </div>
                        {n.kind === "objection" && (
                          <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                            <input
                              aria-label={l.answerPh}
                              value={replyTo[n.id] ?? ""}
                              onChange={(e) => setReplyTo((r) => ({ ...r, [n.id]: e.target.value }))}
                              placeholder={l.answerPh}
                              className="min-w-0 rounded border border-border bg-background px-2 py-1.5 text-small"
                            />
                            <button
                              type="button"
                              className={btn}
                              disabled={!(replyTo[n.id] ?? "").trim()}
                              onClick={() => {
                                const text = (replyTo[n.id] ?? "").trim();
                                edit((d) => addNode(d, { kind: "response", text, origin: "user", source: text, stage: userStage() }, n.id));
                                setReplyTo((r) => ({ ...r, [n.id]: "" }));
                              }}
                            >
                              {l.answer}
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                  <div className="flex flex-wrap gap-2">
                    {KINDS.filter((k) => k !== "thesis" || !thesisOf(doc)).map((k) => (
                      <button
                        key={k}
                        type="button"
                        className={btn}
                        onClick={() => edit((d) => addNode(d, { kind: k, text: "", origin: "user", stage: userStage() }))}
                      >
                        + {KIND_LABEL[k][lang]}
                      </button>
                    ))}
                  </div>
                </section>

                <section className="card-editorial space-y-3 p-5">
                  <h2 className="font-serif text-2xl font-light">{l.confront}</h2>
                  <p className="text-small text-muted-foreground">{l.confrontLead}</p>
                  <div className="flex flex-wrap gap-2">
                    <select aria-label={l.confront} value={thinker} onChange={(e) => setThinker(e.target.value)} className="rounded-md border border-border bg-background px-2 py-1.5">
                      {THINKERS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                    <button type="button" className={`${btn} btn-gold`} disabled={confront.isPending} onClick={() => confront.mutate()}>
                      {confront.isPending ? l.building : l.getObj}
                    </button>
                  </div>
                  {objectionsByThinker.size > 1 && (
                    <div>
                      <h3 className="label mb-2">{l.tensions}</h3>
                      <div className="grid gap-3 md:grid-cols-2">
                        {[...objectionsByThinker].map(([who, objs]) => (
                          <div key={who} className="rounded-md border border-border p-3 text-small">
                            <p className="font-serif text-lg">{nameOf(who)}</p>
                            {objs.map((o, i) => <p key={i} className="mt-1 text-muted-foreground">{o}</p>)}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </section>

                <section className="card-editorial space-y-3 p-5">
                  <h2 className="font-serif text-2xl font-light">{l.closing}</h2>
                  {(["initial", "examined", "keep", "missing"] as const).map((k) => (
                    <label key={k} className="block">
                      <span className="label">{l[k]}</span>
                      <textarea
                        rows={2}
                        value={doc.closing[k] || (k === "initial" ? firstThesis : "")}
                        onChange={(e) => edit((d) => ({ ...d, closing: { ...d.closing, [k]: e.target.value } }))}
                        className="mt-1 w-full rounded-md border border-border bg-background p-2 text-small"
                      />
                    </label>
                  ))}
                  <div className="border-t border-border pt-3">
                    {!doc.transfer ? (
                      <button type="button" className={btn} disabled={transfer.isPending} onClick={() => transfer.mutate()}>
                        {transfer.isPending ? l.building : l.transfer}
                      </button>
                    ) : (
                      <div className="space-y-2">
                        <p className="font-serif text-lg">{doc.transfer.case}</p>
                        <label className="block">
                          <span className="label">{l.transferAns}</span>
                          <textarea
                            rows={3}
                            value={doc.transfer.answer}
                            onChange={(e) => edit((d) => ({ ...d, transfer: d.transfer && { ...d.transfer, answer: e.target.value } }))}
                            className="mt-1 w-full rounded-md border border-border bg-background p-2 text-small"
                          />
                        </label>
                        {doc.transfer.revealed ? (
                          <p className="rounded-md border border-bronze/50 p-3 text-small">{doc.transfer.explanation}</p>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              className={btn}
                              disabled={!doc.transfer.answer.trim()}
                              onClick={() => edit((d) => ({ ...d, transfer: d.transfer && { ...d.transfer, revealed: true } }))}
                            >
                              {l.reveal}
                            </button>
                            {!doc.transfer.answer.trim() && <span className="text-micro text-muted-foreground">{l.revealHint}</span>}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <p className="text-micro text-muted-foreground">
                    {l.prod}: {prod.initial} {l.prodInitial} · {prod.assisted} {l.prodAssisted} · {prod.revision} {l.prodRevision} · {prod.independent} {l.prodIndependent}
                  </p>
                </section>
              </>
            )}
          </div>

          <aside className="space-y-3">
            <h2 className="label">{l.mine}</h2>
            {(maps.data ?? []).length === 0 ? (
              <p className="text-small text-muted-foreground">{l.none}</p>
            ) : (
              <ul className="space-y-2">
                {(maps.data ?? []).map((m) => (
                  <li key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-small">
                    <button type="button" className="min-w-0 truncate text-left hover:text-bronze" onClick={() => { loaded.current = undefined; void navigate({ search: { id: m.id } }); }}>
                      {m.title || m.question || "—"}
                    </button>
                    <button type="button" className="text-micro text-muted-foreground hover:text-foreground" onClick={() => confirm(l.confirmDel) && remove.mutate(m.id)}>
                      {l.del}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
