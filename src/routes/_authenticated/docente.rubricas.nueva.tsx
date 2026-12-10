import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { DocenteShell, PageHeading } from "@/components/docente/shell";
import { BaseConfigFields, Field, GenerationStatus, inputCls } from "@/components/docente/config-fields";
import { useSeededConfig, validateCreateSearch } from "@/components/docente/use-seeded-config";
import { createCriticalInstrument } from "@/lib/docente/docente-ai.functions";
import {
  CT_DIMENSIONS,
  CT_DIMENSION_LABELS,
  FORMS,
  FORM_IDS,
  OPERATIONS,
  OPERATION_DIMENSIONS,
  OPERATION_LABELS,
  type CtDimension,
  type FormId,
  type Operation,
} from "@/lib/docente/critical";
import { errorText, useTr } from "@/lib/docente/use-docente";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/docente/rubricas/nueva")({
  validateSearch: validateCreateSearch,
  head: () => ({
    meta: [
      { title: "Rúbricas de pensamiento crítico — Kionas Docente" },
      { name: "description", content: "Diseña actividades alineadas y rúbricas analíticas de seis dimensiones del pensamiento crítico." },
      { property: "og:title", content: "Rúbricas de pensamiento crítico — Kionas Docente" },
      { property: "og:description", content: "Actividades alineadas, rúbricas editables y formas A–D para pretest y postest." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NewRubric,
});

function NewRubric() {
  const tr = useTr();
  const { lang } = useI18n();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { config, setConfig } = useSeededConfig(search);
  const [operation, setOperation] = useState<Operation>("argue");
  const [dims, setDims] = useState<CtDimension[]>(["coherence", "evidence", "objections", "metacognition"]);
  const [product, setProduct] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const create = useServerFn(createCriticalInstrument);

  async function run(mode: "template" | "form" | "ai", form: FormId | null = null) {
    const concept = config.concept.trim() || (form ? FORMS[form].title[lang] : tr("Decisión argumentada", "Argued decision"));
    if (dims.length === 0) return setErr(tr("Elige al menos una dimensión.", "Choose at least one dimension."));
    setBusy(true);
    setErr(null);
    try {
      const { id } = await create({ data: { ...config, concept, mode, form, operation, product, dimensions: dims, durationMin: config.durationMin || 15 } });
      await qc.invalidateQueries({ queryKey: ["docente-materials"] });
      await navigate({ to: "/docente/material/$id", params: { id } });
    } catch (e) {
      setErr(errorText(e, lang));
      setBusy(false);
    }
  }
  const toggle = (d: CtDimension) => setDims((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d]));

  return (
    <DocenteShell>
      <PageHeading
        eyebrow={tr("Rúbricas de pensamiento crítico", "Critical-thinking rubrics")}
        title={tr("Diseñar una actividad con su rúbrica", "Design an activity and its rubric")}
        lead={tr(
          "Elige la operación intelectual y solo las dimensiones que la tarea permite observar. Kionas propone; tú editas, apruebas y exportas. La rúbrica es un instrumento local pendiente de calibración.",
          "Choose the intellectual operation and only the dimensions the task lets you observe. Kionas proposes; you edit, approve and export. The rubric is a local instrument pending calibration.",
        )}
      />
      <form onSubmit={(e) => { e.preventDefault(); void run("ai"); }} className="space-y-10">
        <BaseConfigFields value={config} onChange={setConfig} conceptLabel={tr("Tema o problema de la actividad", "Topic or problem of the activity")} />
        <div className="grid gap-5 md:grid-cols-2">
          <Field label={tr("Operación intelectual", "Intellectual operation")} htmlFor="rb-op">
            <select id="rb-op" className={inputCls} value={operation} onChange={(e) => { const o = e.target.value as Operation; setOperation(o); setDims([...OPERATION_DIMENSIONS[o], "metacognition"]); }}>
              {OPERATIONS.map((o) => <option key={o} value={o}>{OPERATION_LABELS[o][lang]}</option>)}
            </select>
          </Field>
          <Field label={tr("Producto observable", "Observable product")} htmlFor="rb-prod">
            <input id="rb-prod" className={inputCls} value={product} onChange={(e) => setProduct(e.target.value)} placeholder={tr("Respuesta escrita, explicación oral, decisión razonada…", "Written response, oral explanation, reasoned decision…")} />
          </Field>
        </div>
        <fieldset>
          <legend className="label mb-3">{tr("Dimensiones observables", "Observable dimensions")}</legend>
          <div className="grid gap-2 md:grid-cols-2">
            {CT_DIMENSIONS.map((d) => (
              <label key={d} className="flex items-start gap-2 rounded-md border border-border p-3 text-small">
                <input type="checkbox" checked={dims.includes(d)} onChange={() => toggle(d)} className="mt-1" />
                <span><span className="text-foreground">{CT_DIMENSION_LABELS[d].letter}. {CT_DIMENSION_LABELS[d].name[lang]}</span><br /><span className="text-muted-foreground">{CT_DIMENSION_LABELS[d].scope[lang]}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="space-y-4">
          <GenerationStatus busy={busy} error={err} onRetry={() => void run("ai")} />
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={busy || !config.concept.trim()} className="btn-gold focus-mist px-5 py-2.5 text-small disabled:opacity-50">
              {tr("Proponer actividad alineada", "Propose aligned activity")}
            </button>
            <button type="button" disabled={busy} onClick={() => void run("template")} className="btn-ghost-gold focus-mist px-5 py-2.5 text-small disabled:opacity-50">
              {tr("Usar plantilla de decisión argumentada", "Use argued-decision template")}
            </button>
          </div>
        </div>
      </form>

      <section aria-labelledby="forms" className="mt-16 space-y-5">
        <h2 id="forms" className="font-serif text-2xl text-foreground">{tr("Banco de formas para evaluación", "Assessment forms bank")}</h2>
        <p className="text-small text-muted-foreground">
          {tr("A y B sirven para pretest y postest en secuencias contrabalanceadas (A→B / B→A). C y D son reservadas: no las uses como ejemplo resuelto ni en demostraciones públicas.", "A and B serve as counterbalanced pre/post-tests (A→B / B→A). C and D are reserved: never use them as worked examples or in public demos.")}
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          {FORM_IDS.map((f) => (
            <article key={f} className="card-editorial flex flex-col p-5">
              <p className="label">{FORMS[f].use[lang]}{FORMS[f].reserved ? ` · ${tr("Reservada", "Reserved")}` : ""}</p>
              <h3 className="mt-1 font-serif text-xl text-foreground">{FORMS[f].title[lang]}</h3>
              {FORMS[f].reserved ? (
                <p className="mt-2 grow text-small text-muted-foreground">{FORMS[f].restriction?.[lang]}</p>
              ) : (
                <p className="mt-2 grow text-small text-foreground">{FORMS[f].caseText[lang]}</p>
              )}
              <button type="button" disabled={busy} onClick={() => void run("form", f)} className="btn-ghost-gold focus-mist mt-4 self-start px-4 py-2 text-small disabled:opacity-50">
                {tr("Usar y adaptar", "Use and adapt")}
              </button>
            </article>
          ))}
        </div>
      </section>
    </DocenteShell>
  );
}
