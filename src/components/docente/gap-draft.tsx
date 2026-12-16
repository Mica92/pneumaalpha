import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { createMaterial } from "@/lib/docente/docente.functions";
import { DocEditor } from "./doc-editor";
import { ExamEditor } from "./exam-editor";
import type { Entry, Block, Mark } from "@/lib/docente/course-map";
import type { Lang } from "@/lib/docente/model";
import {
  buildDraft,
  directions,
  finalContent,
  preset,
  reason,
  valueOfEntry,
  type Draft,
  type Format,
  type Mode,
} from "@/lib/docente/gap-draft";

const button =
  "focus-mist rounded-md border border-border px-4 py-2 text-small aria-pressed:underline";
const field =
  "focus-mist block w-full rounded border border-border bg-background p-3 text-foreground";
export function GapDraft({
  examFirst = false,
  program,
  subject,
  discipline,
  entry,
  entries,
  blocks,
  mark,
  lang,
  cancel,
  linked,
}: {
  examFirst?: boolean;
  program: string;
  subject: string;
  discipline: string;
  entry: Entry;
  entries: Entry[];
  blocks: Block[];
  mark: Mark;
  lang: Lang;
  cancel: () => void;
  linked: (id: string) => void;
}) {
  const [s, set] = useState(() => {
    const seed = preset(entry, entries, blocks, subject, lang);
    if (examFirst) seed.format = "exam";
    return seed;
  });
  const es = s.lang === "es";
  const [draft, edit] = useState<Draft | null>(null);
  const [mode, switchMode] = useState<Mode>("classroom");
  const [instructions, setInstructions] = useState(() => ({
    classroom: directions("classroom", s.lang),
    home: directions("home", s.lang),
  }));
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState("");
  const [error, fail] = useState(false);
  const lock = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const save = useServerFn(createMaterial);
  const qc = useQueryClient();
  const stage = saved ? "saved" : draft ? "edit" : "setup";
  useEffect(() => {
    heading.current?.focus();
  }, [stage]);
  const formats = es
    ? { class: "Clase", guide: "Guía", exam: "Examen" }
    : { class: "Class", guide: "Guide", exam: "Exam" };
  const labels = es
    ? {
        question: "Pregunta central",
        objective: "Objetivo",
        source: "Fuente pendiente de verificar",
      }
    : {
        question: "Central question",
        objective: "Objective",
        source: "Source pending verification",
      };
  const meta = {
    concept: s.topic,
    subject: s.subject,
    discipline,
    language: s.lang,
    level: s.age + (es ? " años" : " years"),
  };
  const commit = async () => {
    if (!draft || lock.current) return;
    lock.current = true;
    setBusy(true);
    fail(false);
    try {
      const { id } = await save({
        data: {
          ...meta,
          title: (formats[draft.format] + " · " + s.topic).slice(0, 240),
          kind: draft.format,
          sourceMaterialId: program,
          config: { courseDraft: true, mode, age: s.age, originNode: entry.id },
          content: finalContent(draft, mode, instructions[mode], s.lang) as unknown as Record<
            string,
            unknown
          >,
        },
      });
      setSaved(id);
      void qc.invalidateQueries({ queryKey: ["docente-materials"] });
      linked(id);
    } catch {
      fail(true);
      lock.current = false;
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="my-6 space-y-4 rounded-lg border border-border p-4">
      <h3 tabIndex={-1} ref={heading} className="font-serif text-2xl">
        {saved
          ? es
            ? "Material guardado"
            : "Material saved"
          : draft
            ? formats[draft.format]
            : es
              ? "Preparar un material"
              : "Prepare a resource"}
      </h3>
      {saved ? (
        <div className="flex flex-wrap gap-3">
          <Link className={button} to="/docente/material/$id" params={{ id: saved }}>
            {es ? "Abrir para editar o imprimir" : "Open to edit or print"}
          </Link>
          <button type="button" className={button} onClick={cancel}>
            {es ? "Volver al mapa" : "Back to map"}
          </button>
        </div>
      ) : (
        <>
          <p className="text-small">
            {entry.label} ·{" "}
            {examFirst
              ? es
                ? "Sin evaluación vinculada directamente."
                : "No directly linked assessment."
              : reason(mark, s.lang)}
          </p>
          <fieldset disabled={busy} className="min-w-0 space-y-4">
            {!draft ? (
              <>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(formats) as Format[]).map((f) => (
                    <button
                      key={f}
                      className={button}
                      type="button"
                      aria-pressed={s.format === f}
                      onClick={() => set({ ...s, format: f })}
                    >
                      {formats[f]}
                    </button>
                  ))}
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <label>
                    {es ? "Asignatura" : "Subject"}
                    <input
                      className={field}
                      value={s.subject}
                      maxLength={160}
                      onChange={(e) => set({ ...s, subject: e.target.value })}
                    />
                  </label>
                  <label>
                    {es ? "Tema" : "Topic"}
                    <input
                      className={field}
                      value={s.topic}
                      maxLength={200}
                      onChange={(e) => set({ ...s, topic: e.target.value })}
                    />
                  </label>
                </div>
                <label className="block">
                  {es ? "Edad" : "Age"}
                  <select
                    className={field}
                    value={s.age}
                    onChange={(e) => set({ ...s, age: Number(e.target.value) })}
                  >
                    {[12, 13, 14, 15, 16, 17, 18].map((age) => (
                      <option key={age}>{age}</option>
                    ))}
                  </select>
                </label>
                {(["objective", "question", "source"] as const).map((k) => {
                  const options = entries.filter((x) => x.type === k);
                  return (
                    <div key={k}>
                      <label htmlFor={"draft-" + k}>{labels[k]}</label>
                      {!!options.length && (
                        <select
                          className={field}
                          aria-label={labels[k] + " · " + (es ? "Mapa" : "Map")}
                          value=""
                          onChange={(e) => {
                            const match = options.find((x) => x.id === e.target.value);
                            if (match) set({ ...s, [k]: valueOfEntry(match, blocks) });
                          }}
                        >
                          <option value="">
                            {es ? "Elegir desde el mapa" : "Choose from map"}
                          </option>
                          {options.map((x) => (
                            <option key={x.id} value={x.id}>
                              {x.label}
                            </option>
                          ))}
                        </select>
                      )}
                      <textarea
                        id={"draft-" + k}
                        className={field}
                        value={s[k]}
                        onChange={(e) => set({ ...s, [k]: e.target.value })}
                      />
                    </div>
                  );
                })}
                <button
                  className={button}
                  type="button"
                  disabled={![s.subject, s.topic, s.question, s.objective].every((x) => x.trim())}
                  onClick={() => edit(buildDraft(s))}
                >
                  {es ? "Abrir borrador sin IA" : "Open draft without AI"}
                </button>
              </>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  {(["classroom", "home"] as const).map((m) => (
                    <button
                      type="button"
                      className={button}
                      key={m}
                      aria-pressed={mode === m}
                      onClick={() => switchMode(m)}
                    >
                      {m === "home" ? (es ? "En casa" : "At home") : es ? "Aula" : "Classroom"}
                    </button>
                  ))}
                </div>
                <label className="block">
                  {es ? "Consigna de esta modalidad" : "Instructions for this setting"}
                  <textarea
                    className={field}
                    value={instructions[mode]}
                    onChange={(e) => setInstructions({ ...instructions, [mode]: e.target.value })}
                  />
                </label>
                {mode === "home" && (
                  <p>
                    {es
                      ? "Para el adulto · Pide una razón antes de opinar. Pregunta qué ejemplo cambiaría la respuesta."
                      : "Adult guidance · Ask for a reason before giving your view. Ask what example would change the answer."}
                  </p>
                )}
                {draft.format === "exam" ? (
                  <ExamEditor
                    meta={meta}
                    content={draft.content}
                    setContent={(u) =>
                      edit((p) => (p?.format === "exam" ? { ...p, content: u(p.content) } : p))
                    }
                  />
                ) : (
                  <DocEditor
                    meta={{ ...meta, kind: draft.format }}
                    content={draft.content}
                    setContent={(u) =>
                      edit((p) => (p && p.format !== "exam" ? { ...p, content: u(p.content) } : p))
                    }
                  />
                )}
                {error && (
                  <p role="alert">
                    {es
                      ? "No se confirmó el guardado. Revisa la biblioteca antes de repetir."
                      : "Save not confirmed. Check the library before retrying."}
                  </p>
                )}
                <button
                  className="btn-gold focus-mist"
                  type="button"
                  disabled={!instructions[mode].trim()}
                  onClick={() => void commit()}
                >
                  {es ? "Guardar como material nuevo" : "Save as new material"}
                </button>
              </>
            )}
            <button className={button} type="button" onClick={cancel}>
              {es ? "Cancelar sin guardar" : "Cancel without saving"}
            </button>
          </fieldset>
        </>
      )}
    </section>
  );
}
