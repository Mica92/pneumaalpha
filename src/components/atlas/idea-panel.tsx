import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { readMapDialogue } from "@/lib/atlas/map-ideas.functions";
import { ideaId, pairKey, type Idea } from "@/lib/atlas/idea-evidence";
import { KIND_LABEL, type ThoughtKind } from "@/lib/workspace.shared";

export function IdeaPanel({
  note,
  owner,
  lang,
  earlier,
  choices,
  tensions,
  toggle,
  select,
  remove,
  busy,
  failed,
}: {
  note: Idea;
  owner: string;
  lang: "es" | "en";
  earlier?: Idea;
  choices: Idea[];
  tensions: Set<string>;
  toggle: (key: string) => void;
  select: (id: string | null) => void;
  remove: () => void;
  busy: boolean;
  failed: boolean;
}) {
  const [open, setOpen] = useState(false);
  const es = lang === "es";
  const read = useServerFn(readMapDialogue);
  const source = note.source;
  const history = useQuery({
    queryKey: ["map-dialogue", owner, note.id, source?.id],
    enabled: open && !!source,
    queryFn: () => read({ data: { note: note.id, reflection: source!.id } }),
    gcTime: 0,
    retry: false,
  });
  const date = (n: Idea) => new Date(n.created_at).toLocaleString(es ? "es-CL" : "en-GB");
  const action =
    "focus-mist py-2 text-left text-small text-foreground underline underline-offset-4";
  const cite = (n: Idea) => (
    <button type="button" className={action} onClick={() => select(ideaId(n.id))}>
      {n.text}
      <span className="block text-micro text-muted-foreground">
        {n.source?.title} · {date(n)}
      </span>
    </button>
  );
  return (
    <article className="card-editorial space-y-4 break-words p-5 text-small text-foreground">
      <button type="button" className={action} onClick={() => select(null)}>
        {es ? "Cerrar" : "Close"}
      </button>
      <h2 className="label">
        {KIND_LABEL[note.kind as ThoughtKind]?.[lang] ?? (es ? "Nota" : "Note")}
      </h2>
      <p className="whitespace-pre-wrap font-serif text-xl">{note.text}</p>
      <section>
        <h3 className="font-medium">{es ? "¿De dónde viene?" : "Where did this come from?"}</h3>
        <p>
          {es ? "Guardado" : "Saved"} · {date(note)}
        </p>
        {!source ? (
          <p>{es ? "Diálogo no disponible." : "Dialogue unavailable."}</p>
        ) : (
          <>
            <p>{source.title}</p>
            <button
              className={action}
              type="button"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {open
                ? es
                  ? "Ocultar diálogo"
                  : "Hide dialogue"
                : es
                  ? "Ver diálogo de origen"
                  : "View original dialogue"}
            </button>
            {open &&
              (history.isPending ? (
                <p role="status">…</p>
              ) : history.isError || !history.data?.length ? (
                <p>{es ? "No hay mensajes disponibles." : "No messages available."}</p>
              ) : (
                <div className="space-y-3">
                  <p>{es ? "Hasta 40 mensajes recientes" : "Up to 40 recent messages"}</p>
                  {history.data.map((m) => (
                    <p key={m.id} className="whitespace-pre-wrap">
                      <strong>
                        {m.role === "user"
                          ? es
                            ? "Tú"
                            : "You"
                          : es
                            ? "Interlocutor"
                            : "Assistant"}
                      </strong>{" "}
                      · {m.content}
                    </p>
                  ))}
                </div>
              ))}
          </>
        )}
      </section>
      <section>
        <h3 className="font-medium">{es ? "Evolución" : "Evolution"}</h3>
        {earlier ? (
          <>
            <p>
              {es
                ? "Registro anterior del mismo tipo en este diálogo"
                : "Earlier entry of the same kind in this dialogue"}
            </p>
            {cite(earlier)}
            <p>
              {es
                ? "¿Qué mantendrías y qué revisarías hoy?"
                : "What would you keep or reconsider today?"}
            </p>
          </>
        ) : (
          <p>
            {es
              ? "¿Qué ejemplo pondría a prueba esta idea?"
              : "What example would put this idea to the test?"}
          </p>
        )}
      </section>
      {!!choices.length && (
        <details>
          <summary className="focus-mist cursor-pointer py-2">
            {es ? "Contrastar posiciones del diálogo" : "Compare positions in this dialogue"}
          </summary>
          <p>
            {es
              ? "Tú decides si hay tensión. Las marcas duran esta sesión del mapa."
              : "You decide if there is tension. Marks last for this map session."}
          </p>
          {choices.map((other) => {
            const key = pairKey(note.id, other.id);
            const marked = tensions.has(key);
            return (
              <div key={other.id} className="mt-2 border-t border-border">
                {cite(other)}
                <button
                  type="button"
                  className={action}
                  aria-pressed={marked}
                  onClick={() => toggle(key)}
                >
                  {marked
                    ? es
                      ? "Descartar tensión"
                      : "Dismiss tension"
                    : es
                      ? "Marcar tensión"
                      : "Mark tension"}
                </button>
              </div>
            );
          })}
        </details>
      )}
      <button type="button" className={action} disabled={busy} onClick={remove}>
        {es ? "Quitar del mapa y conservar la nota" : "Remove from map and keep note"}
      </button>
      {failed && <p role="alert">{es ? "No se pudo quitar la nota." : "Could not remove note."}</p>}
    </article>
  );
}
