import { Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { PHILOSOPHERS, type PhilosopherId } from "@/lib/philosophers";
import { profileOf } from "@/lib/portraits";

/** Optional reading fields use the same profile schema for every thinker. */
export function PhilosopherReadings({ id }: { id: PhilosopherId }) {
  const { lang, t } = useI18n();
  const profile = profileOf(id);
  if (!profile?.works?.length) return null;
  return (
    <div className="space-y-5 text-small leading-relaxed">
      {profile.thesis && <section>
        <h3 className="label">{t("profile.thesis")}</h3>
        <p className="mt-3 text-muted-foreground">{profile.thesis[lang]}</p>
      </section>}
      <details className="border-t border-border pt-4">
        <summary className="focus-mist cursor-pointer text-bronze-bright">{t("profile.readings")}</summary>
        <ul className="mt-4 space-y-2 text-muted-foreground">
          {profile.works.map((work) => <li key={work.en}>{work[lang]}</li>)}
        </ul>
        <ul className="mt-4 space-y-2">
          {profile.sources?.map((source) => <li key={source.url}>
            <a href={source.url} target="_blank" rel="noopener noreferrer" className="focus-mist text-bronze-bright underline underline-offset-4">{source.label} ↗</a>
          </li>)}
        </ul>
      </details>
      {Boolean(profile.relations?.length) && <details className="border-t border-border pt-4">
        <summary className="focus-mist cursor-pointer text-bronze-bright">{t("profile.connections")}</summary>
        <ul className="mt-4 space-y-4">
          {profile.relations?.map((relation) => <li key={relation.id}>
            <Link to="/filosofos/$id" params={{ id: relation.id }} className="focus-mist text-foreground underline underline-offset-4">{PHILOSOPHERS[relation.id].name}</Link>
            <p className="mt-1 text-muted-foreground">{relation.note[lang]}</p>
          </li>)}
        </ul>
      </details>}
    </div>
  );
}