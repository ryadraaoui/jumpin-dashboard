import { ButtonLink } from "@/components/ui/Button";
import { getDictionary } from "@/i18n";

/** Locale-agnostic 404 (Next does not pass params to not-found). */
export default function NotFound() {
  const fr = getDictionary("fr");
  const en = getDictionary("en");
  return (
    <section className="container-site flex min-h-[70vh] flex-col justify-center pb-20 pt-40">
      <p className="t-eyebrow">404</p>
      <h1 className="t-h1 mt-5">{fr.notFound.title}</h1>
      <p className="t-lead mt-5 max-w-xl">{fr.notFound.text}</p>
      <p lang="en" className="mt-2 text-muted">
        {en.notFound.text}
      </p>
      <div className="mt-10 flex flex-wrap gap-3">
        <ButtonLink href="/" arrow>
          {fr.common.home}
        </ButtonLink>
        <ButtonLink href="/formations" variant="secondary">
          {fr.nav.programs}
        </ButtonLink>
      </div>
    </section>
  );
}
