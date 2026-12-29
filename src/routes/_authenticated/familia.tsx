import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { Paywall } from "@/components/paywall";
import { DocMarkdown } from "@/components/docente/doc-markdown";
import { useI18n } from "@/lib/i18n";
import { SITE_NAME } from "@/lib/site";
import {
  acceptFamilyInvite,
  deleteFamilyActivity,
  inviteSecondAdult,
  leaveFamily,
  listFamilyActivities,
  shareFamilyActivity,
} from "@/lib/billing/billing.functions";
import { billingErrorText, useBilling } from "@/lib/billing/use-billing";
import { listMaterials } from "@/lib/docente/docente.functions";

export const Route = createFileRoute("/_authenticated/familia")({
  head: () => ({
    meta: [
      { title: `Familia — ${SITE_NAME}` },
      { name: "description", content: "Familia Plus: segundo adulto, actividades compartidas e historiales privados." },
      { property: "og:title", content: `Familia — ${SITE_NAME}` },
      { property: "og:description", content: "Segundo adulto, actividades compartidas e historiales privados." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: FamilyPage,
});

const SHAREABLE = ["guide", "class", "rubric", "exam"];

function FamilyPage() {
  const { lang } = useI18n();
  const es = lang === "es";
  const qc = useQueryClient();
  const billing = useBilling();
  const state = billing.data;
  const [email, setEmail] = useState("");
  const [materialId, setMaterialId] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const inviteFn = useServerFn(inviteSecondAdult);
  const acceptFn = useServerFn(acceptFamilyInvite);
  const leaveFn = useServerFn(leaveFamily);
  const listFn = useServerFn(listFamilyActivities);
  const shareFn = useServerFn(shareFamilyActivity);
  const removeFn = useServerFn(deleteFamilyActivity);
  const materialsFn = useServerFn(listMaterials);

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["billing"] });
    void qc.invalidateQueries({ queryKey: ["family-activities"] });
    void qc.invalidateQueries({ queryKey: ["docente-access"] });
  };
  const opts = { onMutate: () => setError(null), onSuccess: refresh, onError: (e: unknown) => setError(billingErrorText(e, es)) };
  const invite = useMutation({ mutationFn: () => inviteFn({ data: { email } }), ...opts });
  const accept = useMutation({ mutationFn: () => acceptFn(), ...opts });
  const leave = useMutation({ mutationFn: () => leaveFn(), ...opts });
  const share = useMutation({ mutationFn: () => shareFn({ data: { materialId } }), ...opts });
  const remove = useMutation({ mutationFn: (id: string) => removeFn({ data: { id } }), ...opts });

  const hasPlus = Boolean(state?.plans.includes("familia_plus"));
  const linked = state?.family.status === "active" && hasPlus;
  const activities = useQuery({
    queryKey: ["family-activities", state?.family.role ?? "none"],
    queryFn: () => listFn(),
    enabled: linked,
  });
  const materials = useQuery({
    queryKey: ["family-materials"],
    queryFn: () => materialsFn({ data: { activeOnly: true, limit: 100 } }),
    enabled: linked,
  });
  const shareable = (materials.data ?? []).filter((m) => SHAREABLE.includes(m.kind));

  return (
    <>
      <SiteNav />
      <main className="route-enter relative z-10 mx-auto min-h-dvh max-w-3xl px-5 py-16 md:px-8 md:py-24">
        <p className="label">{es ? "Familia Plus" : "Family Plus"}</p>
        <h1 className="mt-4 font-serif text-title font-light text-foreground">
          {es ? "Dos adultos, una misma conversación en casa" : "Two adults, one conversation at home"}
        </h1>
        <p className="mt-4 max-w-xl text-small leading-relaxed text-muted-foreground">
          {es
            ? "Cada adulto conserva su propio historial y su mapa: nadie ve los diálogos del otro. Solo se comparten las actividades que cada uno decide compartir."
            : "Each adult keeps their own history and map: nobody sees the other's dialogues. Only the activities each one chooses to share are shared."}
        </p>

        {error && (
          <p role="alert" className="mt-6 text-small text-destructive">
            {error}
          </p>
        )}

        {!state ? (
          <p role="status" className="mt-10 text-small text-muted-foreground">
            {es ? "Cargando…" : "Loading…"}
          </p>
        ) : (
          <>
            {state.family.pendingInvite && state.family.status !== "active" && (
              <section className="card-editorial mt-10 p-6">
                <h2 className="font-serif text-subtitle font-light text-foreground">
                  {es ? "Te invitaron como segundo adulto" : "You were invited as the second adult"}
                </h2>
                <p className="mt-2 text-small text-muted-foreground">
                  {es ? "Al aceptar tendrás Familia Plus con tu propia cuenta." : "By accepting you get Family Plus on your own account."}
                </p>
                <button type="button" disabled={accept.isPending} onClick={() => accept.mutate()} className="btn-gold focus-mist mt-4 px-5 py-2.5 text-small disabled:opacity-50">
                  {es ? "Aceptar invitación" : "Accept invitation"}
                </button>
              </section>
            )}

            {!hasPlus && !state.family.pendingInvite && <Paywall capability="family_second_adult" className="mt-10" />}

            {hasPlus && (
              <section className="card-editorial mt-10 p-6">
                <h2 className="font-serif text-subtitle font-light text-foreground">{es ? "Segundo adulto" : "Second adult"}</h2>
                {state.family.role === "owner" ? (
                  <>
                    <p className="mt-2 text-small text-foreground">
                      {state.family.otherEmail} ·{" "}
                      {state.family.status === "active" ? (es ? "activo" : "active") : es ? "invitación pendiente" : "invitation pending"}
                    </p>
                    {state.family.status === "invited" && (
                      <p className="mt-2 text-small text-muted-foreground">
                        {es
                          ? "Pídele que entre en Kionas con ese correo de Google y abra esta página para aceptar."
                          : "Ask them to sign in to Kionas with that Google email and open this page to accept."}
                      </p>
                    )}
                    <button type="button" disabled={leave.isPending} onClick={() => leave.mutate()} className="btn-ghost-gold focus-mist mt-4 px-4 py-2 text-small disabled:opacity-50">
                      {es ? "Quitar segundo adulto" : "Remove second adult"}
                    </button>
                  </>
                ) : state.family.role === "member" ? (
                  <>
                    <p className="mt-2 text-small text-foreground">
                      {es ? "Formas parte de un plan Familia Plus." : "You are part of a Family Plus plan."}
                    </p>
                    <button type="button" disabled={leave.isPending} onClick={() => leave.mutate()} className="btn-ghost-gold focus-mist mt-4 px-4 py-2 text-small disabled:opacity-50">
                      {es ? "Salir de la familia" : "Leave the family"}
                    </button>
                  </>
                ) : (
                  <form
                    className="mt-4 flex flex-wrap items-end gap-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      invite.mutate();
                    }}
                  >
                    <label className="grid flex-1 gap-1 text-small text-muted-foreground" htmlFor="family-email">
                      {es ? "Correo de Google del otro adulto" : "The other adult's Google email"}
                      <input
                        id="family-email"
                        type="email"
                        required
                        maxLength={255}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="focus-mist min-w-56 rounded-md border border-border bg-background px-3 py-2 text-small text-foreground"
                      />
                    </label>
                    <button type="submit" disabled={invite.isPending} className="btn-gold focus-mist px-5 py-2.5 text-small disabled:opacity-50">
                      {es ? "Invitar" : "Invite"}
                    </button>
                  </form>
                )}
              </section>
            )}

            {linked && (
              <section className="mt-12">
                <h2 className="font-serif text-subtitle font-light text-foreground">{es ? "Actividades compartidas" : "Shared activities"}</h2>
                <p className="mt-2 max-w-xl text-small text-muted-foreground">
                  {es
                    ? "Comparte una copia para trabajar en casa de una guía, clase, rúbrica o evaluación tuya. Se comparte la versión sin pauta."
                    : "Share a home copy of one of your guides, classes, rubrics or assessments. The version without the answer key is shared."}
                </p>
                {shareable.length > 0 ? (
                  <form
                    className="mt-4 flex flex-wrap items-end gap-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (materialId) share.mutate();
                    }}
                  >
                    <label className="grid flex-1 gap-1 text-small text-muted-foreground" htmlFor="family-material">
                      {es ? "Material" : "Material"}
                      <select
                        id="family-material"
                        value={materialId}
                        onChange={(e) => setMaterialId(e.target.value)}
                        className="focus-mist min-w-56 rounded-md border border-border bg-background px-3 py-2 text-small text-foreground"
                      >
                        <option value="">{es ? "Elige un material" : "Choose a material"}</option>
                        {shareable.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.title || (es ? "Sin título" : "Untitled")}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button type="submit" disabled={!materialId || share.isPending} className="btn-gold focus-mist px-5 py-2.5 text-small disabled:opacity-50">
                      {es ? "Compartir" : "Share"}
                    </button>
                  </form>
                ) : (
                  <p className="mt-4 text-small text-muted-foreground">
                    {es ? "Aún no tienes materiales para compartir. " : "You have no materials to share yet. "}
                    <Link to="/docente" className="text-primary underline-offset-4 hover:underline">
                      {es ? "Crear uno en Kionas Docente" : "Create one in Kionas for teachers"}
                    </Link>
                  </p>
                )}
                <ul className="mt-6 grid gap-3">
                  {(activities.data ?? []).map((a) => (
                    <li key={a.id} className="card-editorial p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <button type="button" onClick={() => setOpen(open === a.id ? null : a.id)} aria-expanded={open === a.id} className="focus-mist text-left font-serif text-lg font-light text-foreground">
                          {a.title}
                        </button>
                        <span className="text-micro text-muted-foreground">
                          {a.mine ? (es ? "Compartida por ti" : "Shared by you") : es ? "Compartida contigo" : "Shared with you"}
                        </span>
                      </div>
                      {open === a.id && <DocMarkdown text={a.contentMd} className="mt-4" />}
                      {a.mine && (
                        <button type="button" onClick={() => remove.mutate(a.id)} className="focus-mist mt-3 text-micro text-muted-foreground underline-offset-4 hover:underline">
                          {es ? "Dejar de compartir" : "Stop sharing"}
                        </button>
                      )}
                    </li>
                  ))}
                  {activities.data?.length === 0 && (
                    <li className="text-small text-muted-foreground">{es ? "Todavía no hay actividades compartidas." : "No shared activities yet."}</li>
                  )}
                </ul>
              </section>
            )}
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
