import { Field, inputCls } from "@/components/docente/config-fields";
import {
  ABSENCE_KINDS,
  ABSENCE_LABELS,
  ALIGNMENT_TEXT,
  CT_DIMENSIONS,
  CT_DIMENSION_LABELS,
  CT_LEVELS,
  CT_LEVEL_LABELS,
  FORMS,
  FORM_IDS,
  MOMENTS,
  MOMENT_LABELS,
  NOT_OBSERVABLE,
  OPERATIONS,
  OPERATION_LABELS,
  alignmentIssues,
  counterbalanced,
  defaultRow,
  newApplication,
  type CtActivity,
  type CtApplication,
  type CtContent,
  type CtDimension,
  type FormId,
  type Moment,
  type Operation,
  type RubricRow,
} from "@/lib/docente/critical";
import { useTr } from "@/lib/docente/use-docente";
import { useI18n } from "@/lib/i18n";

type Props = { content: CtContent; setContent: (u: (c: CtContent) => CtContent) => void; language: "es" | "en" };

export function CriticalEditor({ content, setContent, language }: Props) {
  const tr = useTr();
  const { lang } = useI18n();
  const a = content.activity;
  const setA = (patch: Partial<CtActivity>) => setContent((c) => ({ ...c, activity: { ...c.activity, ...patch } }));
  const setRow = (i: number, patch: Partial<RubricRow>) =>
    setContent((c) => ({ ...c, rubric: c.rubric.map((r, j) => (j === i ? { ...r, ...patch } : r)) }));
  const setApp = (id: string, patch: Partial<CtApplication>) =>
    setContent((c) => ({ ...c, applications: c.applications.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
  const used = new Set(content.rubric.map((r) => r.dimension));
  const missing = CT_DIMENSIONS.filter((d) => !used.has(d));
  const issues = alignmentIssues(content);

  return (
    <div className="space-y-12">
      {content.form && (
        <div
          className={
            content.reserved
              ? "rounded-md border border-bronze/60 bg-bronze/10 p-4"
              : "rounded-md border border-border p-4"
          }
        >
          <p className="label">{FORMS[content.form].title[lang]}</p>
          {FORMS[content.form].restriction && (
            <p className="mt-1 text-small text-foreground">
              {FORMS[content.form].restriction![lang]}
            </p>
          )}
        </div>
      )}
      <label className="flex items-center gap-2 text-small text-foreground">
        <input
          type="checkbox"
          checked={content.reserved}
          onChange={(e) => setContent((c) => ({ ...c, reserved: e.target.checked }))}
        />
        {tr(
          "Instrumento reservado (no usar como ejemplo resuelto ni en demostraciones)",
          "Reserved instrument (never as a worked example or in demos)",
        )}
      </label>

      <section aria-labelledby="ct-act" className="space-y-5">
        <h2 id="ct-act" className="font-serif text-2xl text-foreground">
          {tr("Actividad alineada", "Aligned activity")}
        </h2>
        <div className="grid gap-5 md:grid-cols-3">
          <Field
            label={tr(
              "Objetivo: ¿qué debe demostrar el estudiante?",
              "Objective: what must the student demonstrate?",
            )}
            htmlFor="ct-obj"
            className="md:col-span-3"
          >
            <textarea
              id="ct-obj"
              rows={2}
              className={inputCls}
              value={a.objective}
              onChange={(e) => setA({ objective: e.target.value })}
            />
          </Field>
          <Field label={tr("Operación intelectual", "Intellectual operation")} htmlFor="ct-op">
            <select
              id="ct-op"
              className={inputCls}
              value={a.operation}
              onChange={(e) => setA({ operation: e.target.value as Operation })}
            >
              {OPERATIONS.map((o) => (
                <option key={o} value={o}>
                  {OPERATION_LABELS[o][lang]}
                </option>
              ))}
            </select>
          </Field>
          <Field label={tr("Producto observable", "Observable product")} htmlFor="ct-prod">
            <input
              id="ct-prod"
              className={inputCls}
              value={a.product}
              onChange={(e) => setA({ product: e.target.value })}
            />
          </Field>
          <Field label={tr("Tiempo orientativo (min)", "Suggested time (min)")} htmlFor="ct-min">
            <input
              id="ct-min"
              type="number"
              min={5}
              max={600}
              className={inputCls}
              value={a.minutes}
              onChange={(e) =>
                setA({ minutes: Math.max(5, Math.min(600, Number(e.target.value) || 15)) })
              }
            />
          </Field>
          <Field
            label={tr("Caso o expediente", "Case or case file")}
            htmlFor="ct-case"
            className="md:col-span-3"
          >
            <textarea
              id="ct-case"
              rows={4}
              className={inputCls}
              value={a.caseText}
              onChange={(e) => setA({ caseText: e.target.value })}
            />
          </Field>
          {content.transfer && (
            <Field
              label={tr("Caso de transferencia", "Transfer case")}
              htmlFor="ct-transfer"
              className="md:col-span-3"
            >
              <textarea
                id="ct-transfer"
                rows={4}
                className={inputCls}
                value={content.transfer.second}
                onChange={(e) => {
                  const second = e.target.value;
                  setContent((c) =>
                    c.transfer ? { ...c, transfer: { ...c.transfer, second } } : c,
                  );
                }}
              />
            </Field>
          )}
          <Field label={tr("Consigna", "Prompt")} htmlFor="ct-prompt" className="md:col-span-3">
            <textarea
              id="ct-prompt"
              rows={4}
              className={inputCls}
              value={a.prompt}
              onChange={(e) => setA({ prompt: e.target.value })}
            />
          </Field>
          <Field
            label={tr(
              "Dónde se observa cada dimensión (solo docente)",
              "Where each dimension is observed (teacher only)",
            )}
            htmlFor="ct-ev"
            className="md:col-span-3"
          >
            <textarea
              id="ct-ev"
              rows={3}
              className={inputCls}
              value={a.evidence}
              onChange={(e) => setA({ evidence: e.target.value })}
            />
          </Field>
          <Field
            label={tr("Operación esperada (solo docente)", "Expected operation (teacher only)")}
            htmlFor="ct-exp"
            className="md:col-span-3"
          >
            <textarea
              id="ct-exp"
              rows={3}
              className={inputCls}
              value={a.expected}
              onChange={(e) => setA({ expected: e.target.value })}
            />
          </Field>
        </div>
        <div className="rounded-md border border-border p-4" aria-live="polite">
          <p className="label">{tr("Revisión de alineación", "Alignment check")}</p>
          {issues.length === 0 ? (
            <p className="mt-2 text-small text-foreground">
              {tr(
                "Objetivo, consigna, producto, criterios y evidencia están conectados. Revisa tú mismo si la actividad es válida: una rúbrica no la valida por sí sola.",
                "Objective, prompt, product, criteria and evidence are connected. Judge validity yourself: a rubric alone does not make an activity valid.",
              )}
            </p>
          ) : (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-small text-foreground">
              {issues.map((i, k) => (
                <li key={k}>
                  {i.dimension ? `${CT_DIMENSION_LABELS[i.dimension].name[lang]}: ` : ""}
                  {ALIGNMENT_TEXT[i.code][lang]}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {content.transfer ? (
        <section className="space-y-4">
          <h2 className="font-serif text-2xl">
            {tr("Rúbrica de transferencia", "Transfer rubric")}
          </h2>
          <p>
            {tr(
              "Si la tarea no permite observar una dimensión, marca Sin evidencia. Queda fuera de la escala de 1 a 4.",
              "If the task does not elicit a dimension, mark No evidence. It is outside the 1–4 scale.",
            )}
          </p>
          {content.transfer.rows.map((row, index) => (
            <fieldset key={index} className="card-editorial space-y-3 p-4">
              <legend className="font-serif text-xl">{row.name}</legend>
              <label>
                <input
                  type="checkbox"
                  checked={row.noEvidence}
                  onChange={(e) => {
                    const noEvidence = e.target.checked;
                    setContent((c) =>
                      c.transfer
                        ? {
                            ...c,
                            transfer: {
                              ...c.transfer,
                              rows: c.transfer.rows.map((r, i) =>
                                i === index ? { ...r, noEvidence } : r,
                              ),
                            },
                          }
                        : c,
                    );
                  }}
                />{" "}
                {tr("Sin evidencia", "No evidence")}
              </label>
              <div className="grid gap-3 md:grid-cols-2">
                {row.levels.map((text, j) => (
                  <label key={j}>
                    {tr("Nivel", "Level")} {j + 1}
                    <textarea
                      className={inputCls}
                      rows={3}
                      value={text}
                      onChange={(e) => {
                        const value = e.target.value;
                        setContent((c) =>
                          c.transfer
                            ? {
                                ...c,
                                transfer: {
                                  ...c.transfer,
                                  rows: c.transfer.rows.map((r, i) =>
                                    i === index
                                      ? {
                                          ...r,
                                          levels: r.levels.map((old, k) => (k === j ? value : old)),
                                        }
                                      : r,
                                  ),
                                },
                              }
                            : c,
                        );
                      }}
                    />
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <label className="block">
            {tr(
              "Observación docente del grupo · Sin nombres ni respuestas individuales",
              "Group observation · No names or individual responses",
            )}
            <textarea
              className={inputCls}
              maxLength={350}
              rows={3}
              value={content.transfer.observation}
              onChange={(e) => {
                const observation = e.target.value;
                setContent((c) =>
                  c.transfer ? { ...c, transfer: { ...c.transfer, observation } } : c,
                );
              }}
            />
          </label>
          <p className="text-small">
            {tr(
              "Para compartir esta observación con el mapa, abre la clase en el mapa de la asignatura y confirma la evidencia.",
              "To share this observation, open the class in the course map and confirm the evidence.",
            )}
          </p>
        </section>
      ) : (
        <section aria-labelledby="ct-rub" className="space-y-5">
          <h2 id="ct-rub" className="font-serif text-2xl text-foreground">
            {tr("Rúbrica de pensamiento crítico", "Critical-thinking rubric")}
          </h2>
          <p className="text-small text-muted-foreground">
            {tr(
              "Usa solo las dimensiones que la tarea permite observar.",
              "Use only the dimensions the task lets you observe.",
            )}{" "}
            {NOT_OBSERVABLE[lang]}{" "}
            {tr("no equivale a cero. Ausencias distintas:", "is not zero. Distinct absences:")}{" "}
            {ABSENCE_KINDS.map((k) => ABSENCE_LABELS[k][lang]).join(" · ")}.
          </p>
          {content.rubric.map((r, i) => (
            <div key={r.dimension} className="card-editorial space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-serif text-xl text-foreground">
                  {CT_DIMENSION_LABELS[r.dimension].letter}.{" "}
                  {CT_DIMENSION_LABELS[r.dimension].name[lang]}
                </h3>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="btn-ghost-gold focus-mist px-3 py-1 text-small"
                    onClick={() =>
                      setRow(i, { descriptors: defaultRow(r.dimension, language).descriptors })
                    }
                  >
                    {tr("Restaurar anclas", "Restore anchors")}
                  </button>
                  <button
                    type="button"
                    className="btn-ghost-gold focus-mist px-3 py-1 text-small"
                    onClick={() =>
                      setContent((c) => ({ ...c, rubric: c.rubric.filter((_, j) => j !== i) }))
                    }
                  >
                    {tr("Quitar", "Remove")}
                  </button>
                </div>
              </div>
              <Field
                label={tr(
                  "Criterio (ajustado a la disciplina)",
                  "Criterion (adapted to the discipline)",
                )}
                htmlFor={`ct-c-${r.dimension}`}
              >
                <input
                  id={`ct-c-${r.dimension}`}
                  className={inputCls}
                  value={r.criterion}
                  onChange={(e) => setRow(i, { criterion: e.target.value })}
                />
              </Field>
              <div className="grid gap-3 md:grid-cols-4">
                {CT_LEVELS.map((lv) => (
                  <Field
                    key={lv}
                    label={`${lv} · ${CT_LEVEL_LABELS[lv][lang]}`}
                    htmlFor={`ct-${r.dimension}-${lv}`}
                  >
                    <textarea
                      id={`ct-${r.dimension}-${lv}`}
                      rows={4}
                      className={inputCls}
                      value={r.descriptors[String(lv) as "1"]}
                      onChange={(e) =>
                        setRow(i, {
                          descriptors: { ...r.descriptors, [String(lv)]: e.target.value },
                        })
                      }
                    />
                  </Field>
                ))}
              </div>
              <Field
                label={tr("Ejemplos de desempeño", "Performance examples")}
                htmlFor={`ct-x-${r.dimension}`}
              >
                <textarea
                  id={`ct-x-${r.dimension}`}
                  rows={2}
                  className={inputCls}
                  value={r.examples}
                  onChange={(e) => setRow(i, { examples: e.target.value })}
                />
              </Field>
            </div>
          ))}
          {missing.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {missing.map((d) => (
                <button
                  key={d}
                  type="button"
                  className="btn-ghost-gold focus-mist px-3 py-1.5 text-small"
                  onClick={() =>
                    setContent((c) => ({
                      ...c,
                      rubric: [...c.rubric, defaultRow(d, language)].sort(
                        (x, y) =>
                          CT_DIMENSIONS.indexOf(x.dimension) - CT_DIMENSIONS.indexOf(y.dimension),
                      ),
                    }))
                  }
                >
                  + {CT_DIMENSION_LABELS[d].name[lang]}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      <section aria-labelledby="ct-app" className="space-y-5">
        <h2 id="ct-app" className="font-serif text-2xl text-foreground">
          {tr("Plan de aplicación (pretest / postest)", "Application plan (pre / post)")}
        </h2>
        <p className="text-small text-muted-foreground">
          {tr(
            "Documenta el protocolo. Kionas no guarda respuestas ni resultados de estudiantes, y registrar mediciones pre/post no permite inferir un efecto causal.",
            "Document the protocol. Kionas stores no student responses or results, and recording pre/post measurements does not support a causal inference.",
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-ghost-gold focus-mist px-3 py-1.5 text-small"
            onClick={() =>
              setContent((c) => ({
                ...c,
                applications: [...c.applications, newApplication(language, { form: c.form ?? "" })],
              }))
            }
          >
            {tr("Añadir aplicación", "Add application")}
          </button>
          <button
            type="button"
            className="btn-ghost-gold focus-mist px-3 py-1.5 text-small"
            onClick={() =>
              setContent((c) => ({
                ...c,
                applications: [
                  ...c.applications,
                  ...counterbalanced().flatMap((s) => [
                    newApplication(language, {
                      sequence: s.sequence,
                      form: s.pre,
                      moment: "pretest",
                    }),
                    newApplication(language, {
                      sequence: s.sequence,
                      form: s.post,
                      moment: "posttest",
                    }),
                  ]),
                ],
              }))
            }
          >
            {tr("Secuencias contrabalanceadas A→B / B→A", "Counterbalanced A→B / B→A")}
          </button>
        </div>
        {content.applications.map((p) => (
          <div key={p.id} className="grid gap-3 rounded-md border border-border p-4 md:grid-cols-5">
            <Field label={tr("Grupo", "Group")} htmlFor={`g-${p.id}`}>
              <input
                id={`g-${p.id}`}
                className={inputCls}
                value={p.group}
                onChange={(e) => setApp(p.id, { group: e.target.value })}
              />
            </Field>
            <Field label={tr("Secuencia", "Sequence")} htmlFor={`s-${p.id}`}>
              <input
                id={`s-${p.id}`}
                className={inputCls}
                value={p.sequence}
                onChange={(e) => setApp(p.id, { sequence: e.target.value })}
              />
            </Field>
            <Field label={tr("Forma", "Form")} htmlFor={`f-${p.id}`}>
              <select
                id={`f-${p.id}`}
                className={inputCls}
                value={p.form}
                onChange={(e) => setApp(p.id, { form: e.target.value as FormId | "" })}
              >
                <option value="">—</option>
                {FORM_IDS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={tr("Momento", "Moment")} htmlFor={`m-${p.id}`}>
              <select
                id={`m-${p.id}`}
                className={inputCls}
                value={p.moment}
                onChange={(e) => setApp(p.id, { moment: e.target.value as Moment })}
              >
                {MOMENTS.map((m) => (
                  <option key={m} value={m}>
                    {MOMENT_LABELS[m][lang]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={tr("Fecha", "Date")} htmlFor={`d-${p.id}`}>
              <input
                id={`d-${p.id}`}
                type="date"
                className={inputCls}
                value={p.date}
                onChange={(e) => setApp(p.id, { date: e.target.value })}
              />
            </Field>
            <Field label={tr("Minutos", "Minutes")} htmlFor={`t-${p.id}`}>
              <input
                id={`t-${p.id}`}
                type="number"
                className={inputCls}
                value={p.minutes}
                onChange={(e) => setApp(p.id, { minutes: Number(e.target.value) || 0 })}
              />
            </Field>
            <Field label={tr("Condiciones de ayuda", "Aid conditions")} htmlFor={`a-${p.id}`}>
              <input
                id={`a-${p.id}`}
                className={inputCls}
                value={p.aids}
                onChange={(e) => setApp(p.id, { aids: e.target.value })}
              />
            </Field>
            <Field label={tr("Adaptaciones", "Adaptations")} htmlFor={`ad-${p.id}`}>
              <input
                id={`ad-${p.id}`}
                className={inputCls}
                value={p.adaptations}
                onChange={(e) => setApp(p.id, { adaptations: e.target.value })}
              />
            </Field>
            <Field label={tr("Versión de rúbrica", "Rubric version")} htmlFor={`rv-${p.id}`}>
              <input
                id={`rv-${p.id}`}
                className={inputCls}
                value={p.rubricVersion}
                onChange={(e) => setApp(p.id, { rubricVersion: e.target.value })}
              />
            </Field>
            <Field
              label={tr("Condiciones de corrección", "Scoring conditions")}
              htmlFor={`sc-${p.id}`}
            >
              <input
                id={`sc-${p.id}`}
                className={inputCls}
                value={p.scoring}
                onChange={(e) => setApp(p.id, { scoring: e.target.value })}
              />
            </Field>
            <div className="md:col-span-5">
              <button
                type="button"
                className="text-small text-muted-foreground underline"
                onClick={() =>
                  setContent((c) => ({
                    ...c,
                    applications: c.applications.filter((x) => x.id !== p.id),
                  }))
                }
              >
                {tr("Eliminar aplicación", "Remove application")}
              </button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

export type { CtDimension };
