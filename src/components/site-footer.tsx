import { WEBSITE_URL } from "@/lib/site";
import { Link } from "@tanstack/react-router";
import { PneumaMark } from "@/components/pneuma-mark";
import { useI18n } from "@/lib/i18n";

import { validateQid } from "@/lib/question-handoff";

const GROUPS = [
  {
    es: "Plataforma",
    en: "Platform",
    links: [
      { to: "/explorar", es: "Explorar ideas", en: "Explore ideas" },
      { to: "/filosofos", es: "Filósofos", en: "Philosophers" },
      { to: "/mi-mapa", es: "Mi mapa de ideas", en: "My idea map" },
      { to: "/planes", es: "Planes", en: "Plans" },
    ],
  },
  {
    es: "Educación",
    en: "Education",
    links: [{ to: "/docente", es: "Kionas Docente", en: "Kionas for teachers" }],
  },
  {
    es: "Información",
    en: "Information",
    links: [
      { href: WEBSITE_URL, es: "Acerca de Kionas", en: "About Kionas" },
      { href: "mailto:soporte@kionas.app", es: "Soporte", en: "Support" },
    ],
  },
  {
    es: "Legal",
    en: "Legal",
    links: [
      { to: "/privacy", es: "Privacidad", en: "Privacy" },
      { to: "/terminos", es: "Términos", en: "Terms" },
      { to: "/uso-de-ia", es: "Uso de IA", en: "AI use" },
      { href: "mailto:privacy@kionas.app", es: "Consultas de privacidad", en: "Privacy inquiries" },
    ],
  },
] as const;

const linkStyle =
  "focus-mist inline-flex min-h-11 items-center py-1 text-small text-foreground underline-offset-4 hover:underline md:min-h-8";
export function SiteFooter() {
  const { lang } = useI18n();
  return (
    <footer className="relative mt-14 border-t border-border bg-card pb-16 md:pb-0">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-5 gap-y-6 px-5 py-8 md:grid-cols-4 md:px-8 lg:grid-cols-[1.5fr_repeat(4,minmax(0,1fr))]">
        <div className="col-span-full lg:col-span-1">
          <PneumaMark size={24} withWordmark />
          <p className="mt-3 max-w-sm text-small leading-relaxed text-muted-foreground">
            {lang === "es"
              ? "Explora preguntas y contrasta ideas en diálogo con la filosofía."
              : "Explore questions and examine ideas through philosophical dialogue."}
          </p>
          <p className="mt-3 text-micro text-muted-foreground">
            © {new Date().getFullYear()} Kionas IA · Santiago, Chile
          </p>
        </div>
        {GROUPS.map((group) => (
          <nav className="min-w-0" key={group.en} aria-label={group[lang]}>
            <h2 className="mb-2 text-small font-semibold text-foreground">{group[lang]}</h2>
            <ul>
              {group.links.map((item) => (
                <li key={item.en}>
                  {"href" in item ? (
                    <a className={linkStyle} href={item.href}>
                      {item[lang]}
                    </a>
                  ) : (
                    <Link
                      to={item.to}
                      search={
                        item.to === "/filosofos" || item.to === "/mi-mapa" ? validateQid : undefined
                      }
                      className={linkStyle}
                    >
                      {item[lang]}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}
