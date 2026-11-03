import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/PageHeader";
import { ProvisionalNote } from "@/components/ui/Provisional";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ lang: Locale }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  const t = getDictionary(lang);
  return pageMetadata(lang, "/confidentialite", t.privacy.title, t.privacy.title);
}

const body = {
  fr: [
    ["Données collectées", "Lorsque vous remplissez un formulaire, nous collectons votre nom, votre numéro de téléphone, et le cas échéant votre e-mail, la formation qui vous intéresse et votre message."],
    ["Finalité", "Ces données servent uniquement à répondre à votre demande, à organiser un rendez-vous et à suivre votre candidature."],
    ["Consentement", "Votre accord explicite est recueilli avant tout envoi ; la date et le texte du consentement sont conservés."],
    ["Mesure d'audience", "Les statistiques de navigation ne contiennent aucune donnée personnelle issue des formulaires."],
    ["Vos droits", "Vous pouvez demander l'accès, la rectification ou la suppression de vos données en contactant l'établissement. Au Maroc, le traitement des données personnelles est encadré par la loi n° 09-08."],
  ],
  en: [
    ["Data collected", "When you submit a form we collect your name, phone number and, where provided, your email, program of interest and message."],
    ["Purpose", "This data is used only to answer your request, arrange an appointment and follow up on your application."],
    ["Consent", "Your explicit consent is collected before submission; the date and wording of the consent are kept."],
    ["Analytics", "Audience measurement never includes personal data from forms."],
    ["Your rights", "You may request access to, correction or deletion of your data by contacting the school. In Morocco, personal data processing is governed by Law No. 09-08."],
  ],
} as const;

export default async function PrivacyPage({ params }: Props) {
  const { lang } = await params;
  const t = getDictionary(lang);
  return (
    <>
      <PageHeader title={t.privacy.title} crumbs={[{ label: t.common.home, href: localePath(lang, "/") }, { label: t.privacy.title }]} />
      <div className="container-site max-w-3xl pb-28">
        <ProvisionalNote text={t.privacy.provisional} />
        <div className="mt-10 space-y-10">
          {body[lang].map(([h, p]) => (
            <section key={h}>
              <h2 className="t-h3">{h}</h2>
              <p className="t-body mt-3 text-[1.05rem]">{p}</p>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
