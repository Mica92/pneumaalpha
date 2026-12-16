import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { askMap } from "@/lib/map-context.functions";
import type { Answer } from "@/lib/map-dialogue.server";

type Props = {
  node: string;
  lang: "es" | "en";
  course?: string;
  open: (id: string) => void;
  compare?: (text: string) => void;
  prepare?: (id: string) => void;
  available: (id: string) => boolean;
};
export function MapQuestion({ node, lang, course, open, prepare, compare, available }: Props) {
  const es = lang === "es";
  const ask = useServerFn(askMap);
  const [query, setQuery] = useState(
    course
      ? es
        ? "¿Qué objetivo me falta evaluar?"
        : "Which objective is missing an assessment?"
      : node.startsWith("note:")
        ? es
          ? "¿Qué cambió entre mis notas?"
          : "What changed between my notes?"
        : "",
  );
  const [edited, setEdited] = useState(false);
  const [ai, setAI] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, show] = useState<Answer | null>(null);
  const [failed, fail] = useState(false);
  const sent = useRef("");
  const signature = JSON.stringify([node, course, lang, query.trim(), ai]);
  async function submit() {
    if (!query.trim() || busy || sent.current === signature) return;
    sent.current = signature;
    setBusy(true);
    fail(false);
    show(null);
    try {
      const answer = await ask({ data: { node, query: query.trim(), lang, course, allowAI: ai } });
      show(answer);
    } catch {
      fail(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <details className="my-2 rounded-lg border border-border bg-background p-3 text-small text-foreground">
        <summary className="focus-mist cursor-pointer py-2">
          {es ? "Preguntar al mapa" : "Ask the map"}
        </summary>
        <label className="block">
          {es ? "Tu pregunta" : "Your question"}
          <textarea
            rows={3}
            maxLength={1200}
            disabled={busy}
            value={query}
            onChange={(e) => {
              setEdited(true);
              setQuery(e.target.value);
              show(null);
              fail(false);
              sent.current = "";
            }}
            className="focus-mist mt-1 w-full rounded border border-border bg-background p-2"
          />
        </label>
        <label className="my-2 block">
          <input
            type="checkbox"
            disabled={busy}
            checked={ai}
            onChange={(e) => {
              setAI(e.target.checked);
              show(null);
              sent.current = "";
              fail(false);
            }}
          />{" "}
          {es ? "Permitir IA si hace falta" : "Allow AI if needed"}
        </label>
        {ai && (
          <p className="mb-2 text-micro">
            {es
              ? "La pregunta y hasta cinco fragmentos pueden enviarse al proveedor y consumir cuota."
              : "The question and up to five excerpts may be sent to the provider and use quota."}
          </p>
        )}
        <button
          type="button"
          className="btn-ghost-gold focus-mist p-2"
          disabled={busy || !query.trim() || !!result || failed}
          onClick={() => void submit()}
        >
          {busy ? "…" : es ? "Consultar" : "Ask"}
        </button>
        <div role="status" className="mt-3 space-y-2">
          {failed && (
            <p>
              {es
                ? "No se pudo consultar el nodo. Comprueba que sigue disponible."
                : "Cannot query this node. Check whether it is still available."}
            </p>
          )}
          {result && (
            <>
              <p className="text-micro">
                {result.generated
                  ? es
                    ? "Interpretación de IA"
                    : "AI interpretation"
                  : es
                    ? "Registros del mapa"
                    : "Map records"}
              </p>
              <p className="whitespace-pre-wrap break-words">{result.text}</p>
              {result.refs.map((ref) =>
                available(ref.id) ? (
                  <button
                    key={ref.id}
                    type="button"
                    className="focus-mist block break-words py-2 text-left underline"
                    onClick={() => open(ref.id)}
                  >
                    {ref.label}
                  </button>
                ) : (
                  <p key={ref.id}>
                    {es ? "Referencia fuera de la vista actual." : "Reference outside this view."}
                  </p>
                ),
              )}
              {result.action && prepare && available(result.action) && (
                <button
                  type="button"
                  className="btn-ghost-gold focus-mist p-2"
                  onClick={() => prepare(result.action!)}
                >
                  {es ? "Preparar evaluación editable" : "Prepare editable assessment"}
                </button>
              )}
            </>
          )}
          {(result || failed) && (
            <button
              type="button"
              className="focus-mist block py-2 underline"
              onClick={() => {
                sent.current = "";
                show(null);
                fail(false);
              }}
            >
              {es ? "Nueva consulta" : "New question"}
            </button>
          )}
        </div>
      </details>
      {compare && (
        <button
          type="button"
          disabled={busy}
          className="focus-mist mb-2 min-h-11 w-full rounded-lg border border-bronze/50 px-3 py-2 text-small text-foreground hover:bg-bronze/10 disabled:opacity-60"
          onClick={() => compare(edited || sent.current ? query.trim() : "")}
        >
          {es ? "Comparar filósofos" : "Compare philosophers"}
        </button>
      )}
    </>
  );
}
