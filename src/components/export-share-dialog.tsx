import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { createShare, listShares, prepareExport, revokeShare } from "@/lib/share.functions";
import { shareIsActive, type ExpiryOption, type ShareKind } from "@/lib/conversation-export";
import type { PhilosopherId } from "@/lib/philosophers";

type Lang = "es" | "en";

const T = {
  es: {
    title: "Exportar o compartir",
    desc: "Tu conversación es privada. Solo se comparte lo que confirmes aquí, como una copia fija.",
    conversation: "Conversación completa",
    synthesis: "Síntesis",
    prepare: "Ver vista previa",
    preparing: "Preparando…",
    empty: "Todavía no hay mensajes en esta conversación.",
    pdf: "Descargar PDF",
    expiry: "El enlace caduca",
    d7: "En 7 días",
    d30: "En 30 días",
    never: "Nunca",
    create: "Crear enlace con esta vista previa",
    copy: "Copiar",
    copied: "Enlace copiado",
    links: "Tus enlaces de esta conversación",
    noLinks: "No has compartido nada todavía.",
    revoke: "Revocar",
    revoked: "Revocado",
    expired: "Caducado",
    active: "Activo",
    until: "hasta",
    confirmRevoke: "¿Revocar este enlace? Dejará de funcionar para quien lo tenga.",
    error: "Algo falló. Inténtalo de nuevo.",
  },
  en: {
    title: "Export or share",
    desc: "Your conversation is private. Only what you confirm here is shared, as a fixed copy.",
    conversation: "Full conversation",
    synthesis: "Synthesis",
    prepare: "Show preview",
    preparing: "Preparing…",
    empty: "This conversation has no messages yet.",
    pdf: "Download PDF",
    expiry: "Link expires",
    d7: "In 7 days",
    d30: "In 30 days",
    never: "Never",
    create: "Create link with this preview",
    copy: "Copy",
    copied: "Link copied",
    links: "Your links for this conversation",
    noLinks: "You haven't shared anything yet.",
    revoke: "Revoke",
    revoked: "Revoked",
    expired: "Expired",
    active: "Active",
    until: "until",
    confirmRevoke: "Revoke this link? It will stop working for anyone who has it.",
    error: "Something went wrong. Please try again.",
  },
} as const;

const shareUrl = (token: string) => `${window.location.origin}/c/${token}`;

export function ExportShareDialog({
  open,
  onOpenChange,
  philosopher,
  philosopherName,
  lang,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  philosopher: PhilosopherId;
  philosopherName: string;
  lang: Lang;
}) {
  const l = T[lang];
  const qc = useQueryClient();
  const prepareFn = useServerFn(prepareExport);
  const createFn = useServerFn(createShare);
  const listFn = useServerFn(listShares);
  const revokeFn = useServerFn(revokeShare);
  const [kind, setKind] = useState<ShareKind>("conversation");
  const [expiry, setExpiry] = useState<ExpiryOption>("30");
  const [preview, setPreview] = useState<{ kind: ShareKind; markdown: string } | null>(null);
  const [created, setCreated] = useState<string | null>(null);

  const sharesKey = ["conversation-shares", philosopher];
  const shares = useQuery({ queryKey: sharesKey, queryFn: () => listFn({ data: { philosopher } }), enabled: open });

  const prep = useMutation({
    mutationFn: (k: ShareKind) => prepareFn({ data: { philosopher, kind: k, language: lang } }),
    onSuccess: (r, k) => {
      setCreated(null);
      setPreview(r.empty ? null : { kind: k, markdown: r.markdown });
      if (r.empty) toast.message(l.empty);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : l.error),
  });

  const docTitle = `${preview?.kind === "synthesis" ? l.synthesis : l.conversation} · ${philosopherName}`;

  const create = useMutation({
    mutationFn: () =>
      createFn({
        data: { philosopher, kind: preview!.kind, language: lang, title: docTitle, content_md: preview!.markdown, expiry },
      }),
    onSuccess: (r) => {
      setCreated(shareUrl(r.token));
      void qc.invalidateQueries({ queryKey: sharesKey });
    },
    onError: () => toast.error(l.error),
  });

  const revoke = useMutation({
    mutationFn: (id: string) => revokeFn({ data: { id } }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: sharesKey }),
    onError: () => toast.error(l.error),
  });

  const downloadPdf = async () => {
    if (!preview) return;
    try {
      const { markdownToPdfBlob, downloadBlob, safeFilename } = await import("@/lib/docente/export");
      const blob = await markdownToPdfBlob(preview.markdown, "A4", docTitle, [], "Kionas");
      downloadBlob(blob, safeFilename(`${philosopherName}`, preview.kind === "synthesis" ? "sintesis" : "conversacion", "pdf"));
    } catch {
      toast.error(l.error);
    }
  };

  const copy = async (url: string) => {
    await navigator.clipboard.writeText(url);
    toast.success(l.copied);
  };

  const now = new Date();
  const btn = "focus-mist rounded-md border border-border px-3 py-2 text-small transition-colors hover:border-bronze hover:text-foreground disabled:opacity-50";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl font-light">{l.title}</DialogTitle>
          <DialogDescription>{l.desc}</DialogDescription>
        </DialogHeader>

        <div role="radiogroup" aria-label={l.title} className="flex flex-wrap gap-2">
          {(["conversation", "synthesis"] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              onClick={() => setKind(k)}
              className={`${btn} ${kind === k ? "border-bronze text-foreground" : "text-muted-foreground"}`}
            >
              {l[k]}
            </button>
          ))}
          <button type="button" className={`${btn} btn-gold ml-auto`} disabled={prep.isPending} onClick={() => prep.mutate(kind)}>
            {prep.isPending ? l.preparing : l.prepare}
          </button>
        </div>

        {preview && (
          <div className="space-y-4">
            <article
              aria-label="preview"
              className="ontology-response max-h-[40dvh] min-w-0 overflow-y-auto rounded-md border border-border bg-card/60 p-4 text-small"
            >
              <ReactMarkdown>{preview.markdown}</ReactMarkdown>
            </article>
            <div className="flex flex-wrap items-end gap-3">
              <button type="button" className={btn} onClick={downloadPdf}>
                {l.pdf}
              </button>
              <label className="flex flex-col gap-1 text-micro text-muted-foreground">
                {l.expiry}
                <select
                  value={expiry}
                  onChange={(e) => setExpiry(e.target.value as ExpiryOption)}
                  className="rounded-md border border-border bg-background px-2 py-2 text-small text-foreground"
                >
                  <option value="7">{l.d7}</option>
                  <option value="30">{l.d30}</option>
                  <option value="never">{l.never}</option>
                </select>
              </label>
              <button type="button" className={btn} disabled={create.isPending} onClick={() => create.mutate()}>
                {l.create}
              </button>
            </div>
            {created && (
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md border border-bronze/50 p-2">
                <input readOnly value={created} aria-label="link" className="min-w-0 truncate bg-transparent text-small" />
                <button type="button" className={btn} onClick={() => copy(created)}>
                  {l.copy}
                </button>
              </div>
            )}
          </div>
        )}

        <section className="border-t border-border pt-4">
          <h3 className="label mb-2">{l.links}</h3>
          {(shares.data ?? []).length === 0 ? (
            <p className="text-small text-muted-foreground">{l.noLinks}</p>
          ) : (
            <ul className="space-y-2">
              {(shares.data ?? []).map((s) => {
                const active = shareIsActive(s, now);
                const status = s.revoked_at ? l.revoked : active ? l.active : l.expired;
                return (
                  <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-small">
                    <div className="min-w-0">
                      <p className="truncate">{s.title}</p>
                      <p className="text-micro text-muted-foreground">
                        {status}
                        {active && s.expires_at ? ` · ${l.until} ${new Date(s.expires_at).toLocaleDateString(lang)}` : ""}
                      </p>
                    </div>
                    {active && (
                      <div className="flex shrink-0 gap-2">
                        <button type="button" className={btn} onClick={() => copy(shareUrl(s.token))}>
                          {l.copy}
                        </button>
                        <button
                          type="button"
                          className={btn}
                          onClick={() => {
                            if (confirm(l.confirmRevoke)) revoke.mutate(s.id);
                          }}
                        >
                          {l.revoke}
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </DialogContent>
    </Dialog>
  );
}
