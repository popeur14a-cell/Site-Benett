import { Helmet } from "../components/Helmet";
import useLanguage from "../context/useLanguage";
import { ArtistLinkedText } from "../components/ArtistName";

const PAGE_URL = "https://www.benett-peintre.fr/confidentialite";

export default function PrivacyPolicy() {
  const { language } = useLanguage();
  const en = language === "en";
  const pageUrl = en ? "https://www.benett-peintre.fr/en/confidentialite" : PAGE_URL;

  return (
    <>
      <Helmet>
        <html lang={language} />
        <title>{en ? "Privacy policy | Benett Gallery" : "Politique de confidentialité | Galerie Benett"}</title>
        <meta
          name="description"
          content={en ? "How the François Benett website protects and uses personal data." : "Comment le site de François Benett protège et utilise les données personnelles."}
        />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href={pageUrl} />
      </Helmet>

      <main className="legal-page">
        <header className="legal-header">
          <span>{en ? "Your data" : "Vos données"}</span>
          <h1>{en ? "Privacy policy" : "Politique de confidentialité"}</h1>
          <p>{en ? "Last updated: 16 December 2026" : "Dernière mise à jour : 16 décembre 2026"}</p>
        </header>

        <div className="legal-content">
          <section>
            <h2>{en ? "Data controller" : "Responsable du traitement"}</h2>
            <p>
              <ArtistLinkedText>{en ? "François Benett is responsible for the processing of personal data collected through this website." : "François Benett est responsable du traitement des données personnelles collectées par ce site."}</ArtistLinkedText>
            </p>
            <p>
              {en ? "For any privacy enquiry: " : "Pour toute question relative à vos données : "}
              <a href="mailto:servicebenettgallery@gmail.com">servicebenettgallery@gmail.com</a>.
            </p>
            <p>
              {en ? "Postal address: " : "Adresse postale : "}
              8 rue Alphonse Daudet, 44130 Blain, France.
            </p>
          </section>

          <section>
            <h2>{en ? "Contact form" : "Formulaire de contact"}</h2>
            <p>
              {en
                ? "When you use the contact form, the website collects your name, email address, subject and message; these fields are required to process and answer the enquiry. Artwork details and the language used are included when relevant. Technical signals, including the request IP address and form completion time, are processed temporarily to limit abuse and assess suspected spam. The spam score is an internal warning for the recipient only: it does not automatically block a valid enquiry, and a person reviews the message."
                : "Lorsque vous utilisez le formulaire de contact, le site collecte votre nom, votre adresse e-mail, le sujet et le message ; ces champs sont nécessaires au traitement et à la réponse. Les informations sur une œuvre et la langue sont ajoutées lorsqu’elles sont pertinentes. Des éléments techniques, notamment l’adresse IP de la requête et le temps de remplissage, sont traités temporairement pour limiter les abus et évaluer les soupçons de spam. Le score de spam est un avertissement interne destiné au destinataire : il ne bloque pas automatiquement une demande valide et le message est examiné par une personne."}
            </p>
            <p>
              <ArtistLinkedText>{en
                ? "The processing is based on François Benett’s legitimate interest in answering enquiries and preventing automated abuse. Where your request concerns a possible purchase or project, it is also based on steps taken at your request before entering into a contract. Your data is not used for advertising and is not sold."
                : "Le traitement repose sur l’intérêt légitime de François Benett à répondre aux demandes et à prévenir les abus automatisés. Lorsqu’une demande concerne un éventuel achat ou projet, il repose également sur les démarches précontractuelles effectuées à votre demande. Vos données ne sont pas utilisées à des fins publicitaires et ne sont pas vendues."}</ArtistLinkedText>
            </p>
          </section>

          <section>
            <h2>{en ? "Recipients and service providers" : "Destinataires et prestataires"}</h2>
            <p>
              <ArtistLinkedText>{en
                ? "Contact form messages are sent to benett.peintre@hotmail.fr as the visible primary recipient. A concealed BCC copy is also sent to servicebenettgallery@gmail.com. The BCC address is not shown to the visitor. The website is hosted by Vercel and messages are transmitted using Resend (Plus Five Five, Inc.); both act as technical service providers. Resend states that its data processing terms provide safeguards for transfers from the European Union. The service providers’ own technical logs and retention periods may differ from the retention period applied to the correspondence in the recipient mailboxes."
                : "Les messages du formulaire sont envoyés à benett.peintre@hotmail.fr, destinataire principal visible. Une copie en Cci est également envoyée à servicebenettgallery@gmail.com ; cette adresse n’est pas affichée au visiteur. Le site est hébergé par Vercel et les messages sont transmis à l’aide de Resend (Plus Five Five, Inc.), qui interviennent comme prestataires techniques. Resend indique prévoir des garanties pour les transferts depuis l’Union européenne. Les journaux techniques et durées propres aux prestataires peuvent différer de la durée appliquée aux échanges conservés dans les boîtes de réception."}</ArtistLinkedText>
            </p>
            <p className="legal-inline-links">
              <a href="https://vercel.com/legal/privacy-notice" target="_blank" rel="noopener noreferrer">{en ? "Vercel privacy notice" : "Confidentialité de Vercel"}</a>
              <a href="https://resend.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">{en ? "Resend privacy policy" : "Confidentialité de Resend"}</a>
            </p>
          </section>

          <section>
            <h2>{en ? "Retention" : "Durée de conservation"}</h2>
            <p>
              {en
                ? "Contact requests and related correspondence are normally retained for up to 12 months after the last exchange, unless a longer period is needed to manage a contractual relationship, establish or defend legal claims, or comply with a legal obligation. Data required for accounting or other statutory records is kept for the period required by law. Service providers may retain limited technical records under their own retention policies."
                : "Les demandes de contact et les échanges associés sont normalement conservés jusqu’à 12 mois après le dernier échange, sauf si une durée plus longue est nécessaire à la gestion d’une relation contractuelle, à la constatation ou à la défense de droits en justice, ou au respect d’une obligation légale. Les données nécessaires à la comptabilité ou à d’autres obligations légales sont conservées pendant la durée imposée par les textes. Les prestataires peuvent conserver des journaux techniques limités selon leurs propres règles."}
            </p>
          </section>

          <section>
            <h2>{en ? "Audience, performance and cookies" : "Audience, performance et cookies"}</h2>
            <p>
              {en
                ? "The website uses Vercel Web Analytics to obtain anonymous, aggregated audience statistics and Vercel Speed Insights to measure technical performance. These services do not use advertising cookies and do not retain an IP address or any identifier that can track a visitor between different days or websites. The website does not use advertising trackers. Therefore, no consent banner is displayed at this time."
                : "Le site utilise Vercel Web Analytics pour obtenir des statistiques d’audience anonymes et agrégées, ainsi que Vercel Speed Insights pour mesurer ses performances techniques. Ces services n’utilisent pas de cookies publicitaires et ne conservent ni adresse IP ni identifiant permettant de suivre un visiteur entre différents jours ou différents sites. Le site n’utilise aucun traceur publicitaire. Aucun bandeau de consentement n’est donc affiché actuellement."}
            </p>
            <p>
              <a href="https://vercel.com/docs/analytics/privacy-policy" target="_blank" rel="noopener noreferrer">
                {en ? "Learn about Web Analytics privacy" : "Consulter les informations de confidentialité de Web Analytics"}
              </a>{" · "}
              <a href="https://vercel.com/docs/speed-insights/privacy-policy" target="_blank" rel="noopener noreferrer">
                {en ? "Learn about Speed Insights privacy" : "Consulter les informations de confidentialité de Speed Insights"}
              </a>
            </p>
          </section>

          <section>
            <h2>{en ? "Your rights" : "Vos droits"}</h2>
            <p>
              {en
                ? "Depending on the applicable legal basis, you may request access to, rectification or deletion of your data, restriction of processing, or object to processing. To exercise your rights, write to "
                : "Selon la base légale applicable, vous pouvez demander l’accès à vos données, leur rectification ou leur effacement, la limitation de leur traitement, ou vous opposer à ce traitement. Pour exercer vos droits, écrivez à "}
              <a href="mailto:servicebenettgallery@gmail.com">servicebenettgallery@gmail.com</a>.
            </p>
            <p>
              {en ? "If, after contacting us, you believe your rights have not been respected, you may submit a complaint to the French data protection authority (CNIL)." : "Si vous estimez, après nous avoir contactés, que vos droits ne sont pas respectés, vous pouvez adresser une réclamation à la Commission nationale de l’informatique et des libertés (CNIL)."}
            </p>
            <p>
              <a href="https://www.cnil.fr/fr/adresser-une-plainte" target="_blank" rel="noopener noreferrer">
                {en ? "Submit a complaint to the CNIL" : "Adresser une réclamation à la CNIL"}
              </a>
            </p>
          </section>

          <section>
            <h2>{en ? "Changes" : "Modifications"}</h2>
            <p>
              {en
                ? "This policy may be updated if the website, its service providers or the applicable rules change. The date shown at the top identifies the latest version."
                : "Cette politique pourra être mise à jour si le site, ses prestataires ou les règles applicables évoluent. La date indiquée en haut de page permet d’identifier la dernière version."}
            </p>
          </section>
        </div>
      </main>
    </>
  );
}
