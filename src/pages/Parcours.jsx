import { useState } from "react";
import { Helmet } from "../components/Helmet";
import { Link } from "react-router-dom";
import useLanguage from "../context/useLanguage";
import { ArrowIcon } from "../components/Icons";
import { ArtistLink, ArtistText } from "../components/ArtistName";
import { getLocalizedPath } from "../utils/localizedPath";

const SITE_URL = "https://www.benett-peintre.fr";
const SITE_NAME = "Galerie François Benett";
const PAGE_URL = `${SITE_URL}/parcours`;
const PORTRAIT_URL = `${SITE_URL}/images/portraits/portrait.jpg`;

const DESCRIPTION =
  "Découvrez le parcours, les expositions et les critiques consacrées à François Benett, peintre contemporain diplômé des Beaux-Arts.";
const DESCRIPTION_EN =
  "Explore the career, exhibitions and critical writing devoted to François Benett, a contemporary painter and Fine Arts graduate.";

const expositions = [
  ["1974", ["Hôtel de Ville de Sablé"]],
  ["1975", ["Musée Tessé — Le Mans"]],
  ["1976", ["Abbaye de L’Épau — Le Mans"]],
  ["1978", ["Hôtel de Ville de Bückeburg — Allemagne"]],
  ["1983", ["Galerie de l’Orangerie — Nantes"]],
  ["1987", ["Mairie de Sauzon — Belle-Île", "Galerie Moyon Avenard — Nantes"]],
  ["1989", ["Galerie Moyon Avenard — Nantes"]],
  ["1991", ["Galerie Moyon Avenard — Nantes"]],
  ["1993", ["Galerie Moyon Avenard — Nantes", "Galerie La Palette d’Or — Strasbourg", "Galerie Vendôme — Paris"]],
  ["1995", ["Galerie La Palette d’Or — Strasbourg"]],
  ["1996", ["Galerie Moyon Avenard — Nantes"]],
  ["1997", ["Galerie Arcadie — Le Mans"]],
  ["1998", ["Galerie Titren — Beaune", "Galerie des Salines Royales — Arc-et-Senans", "Galerie Moyon Avenard — Nantes", "Galerie Vendôme — Paris"]],
  ["1999", ["Galerie La Palette d’Or — Strasbourg", "Galerie Val — Béthune"]],
  ["2000", ["Centre culturel d’Ancenis"]],
  ["2001", ["Galerie Moyon Avenard — Nantes", "Galerie La Palette d’Or — Strasbourg"]],
  ["2002", ["Galerie JCB — Colmar"]],
  ["2003", ["Galerie Nadine Moineau — Nantes"]],
  ["2005", ["Galerie JCB — Colmar", "Galerie Nadine Moineau — Nantes"]],
  ["2006", ["Galerie Modus — Paris", "Centre d’art contemporain — Briançon"]],
  ["2007", ["Galerie JCB — Colmar", "Galerie Nadine Moineau — Nantes", "Galerie Art Présent — Paris"]],
  ["2009", ["Galerie Nadine Moineau — Nantes"]],
  ["2011", ["Grand Hôtel de Cabourg"]],
  ["2016", ["Galerie Art Symbol — Place des Vosges, Paris"]],
  [
    "2017",
    [
      {
        fr: "Saint-Arnoult-en-Yvelines — Invité d’honneur",
        en: "Saint-Arnoult-en-Yvelines — Guest of honour",
      },
    ],
  ],
  ["2023", ["Collégiale Saint-André — Chartres"]],
];

const expositionHighlights = new Set([
  "1975",
  "1993",
  "2000",
  "2007",
  "2011",
  "2016",
  "2017",
  "2023",
]);

const bibliographie = [
  "Préface de Raymond Chelet, directeur de l’École des Beaux-Arts du Mans, pour son exposition au Musée de Tessé au Mans (1975).",
  "Intervention sur France 3 dans l’émission « Midi cocktail », aux côtés de Benoîte Groult, sur le thème « Femme éternelle » (1993).",
  "Préface d’Yves Cosson de l’Académie de Bretagne pour son exposition au Salon du Mans (1995).",
  "Pratique des Arts n° 4 — « BENETT, la peinture idéale ? » (2000).",
  "Préface de Jean-Louis Avril, Univers des Arts, pour son exposition au Centre d’art contemporain de Briançon (2007).",
];

const regards = [
  {
    titre: "Le petit théâtre de Benett",
    auteur: "Yves Cosson",
    paragraphes: [
      "Quand on parle portraits, on s’attend à pouvoir admirer, selon la tradition classique, une galerie de personnages distingués, bien situés socialement, portraits dont la qualité et la richesse se découvrent essentiellement dans la vérité du sujet, les manières, le port de tête, le bel ovale du visage, le sourire de circonstance ou la raideur naturelle et, par-dessus tout, la profondeur d’un regard étrange ou charmeur. On va voir, en troupeau, le fameux sourire de la Joconde.",
      "On mesurera, ici, l’énorme surprise de l’amateur à qui l’on offre un étonnant spectacle, multiple et changeant et, cependant, apparemment répétitif puisque, d’une image à l’autre, on retrouve les mêmes jeunes femmes aux formes sveltes et pures, singulièrement statiques, au repos ou dans une sorte d’attente mystérieuse, rencontrées là, par hasard, le plus souvent sur une place ou dans une rue d’Espagne ou encore dans l’intimité familière d’un salon ou d’une chambre. Elles sont andalouses, choisies pour leur réputation populaire de beauté, de charme et de séduction.",
      "En réalité, le peintre évite de recourir aux procédés pittoresques et anecdotiques. Son ambition, son audace et sa réserve l’incitent à élaborer une sorte d’hommage fervent à la femme, signe de son admiration secrète, hommage du cœur qui exalte la tendresse et la douceur de ces êtres de chair, donneuses de vie et d’amour. Dans l’épanouissement de la jeunesse, toutes les femmes paraissent semblables et, cependant, uniques car elles tissent avec les hommes de leur vie des liens mystérieux.",
      "Mais ces adorables créatures gardent d’abord les yeux baissés, semblent indifférentes, car les jeux de la séduction sont encore à venir.",
      "Ainsi, à travers la profusion de scènes apparemment banales, s’organise un petit théâtre silencieux mais ardent, chaque mise en scène étant un arrêt sur image — même les danseuses de flamenco ou les gracieuses amazones — qui saisit le secret d’un boudoir, la chaleur d’une rencontre entre amies sur une place qu’une sorte de blason suffit à identifier, ou encore ces belles de Montmartre.",
      "Plus subtile encore est la mise en scène symbolique où intervient l’oiseau de l’amour sur le rebord de la fenêtre. Serait-ce le chant du roitelet ou celui du rossignol des pures nuits d’été ?",
      "Et cependant, ces jeunes femmes au port hiératique, toujours secrètes, rayonnent d’une fine et merveilleuse sensualité que le peintre, avec virtuosité, colore. Les costumes vaporeux et légers étalent une richesse délicate de tons et de couleurs qui pourraient rappeler la somptuosité lumineuse des robes andalouses ; même quelques pointes écarlates n’auraient-elles pas quelque parenté avec la tauromachie ?",
      "En contrepoint, BENETT nous rappelle son goût raffiné pour ses superbes camaïeux dans les bleus et les jaunes, qui restent liés à sa fréquentation poétique des gens du cirque et des clowns musiciens dans les tons froids.",
      "Le charme opère. Ces jeunes femmes prennent en nous une place forte dans le jardin de la beauté, fascinantes et mystérieuses, tellement étranges et cependant si proches. BENETT est bien un peintre subtil, amoureux de la femme.",
    ],
  },
  {
    titre: "Le Moniteur de Strasbourg",
    auteur: "Novembre 1997",
    paragraphes: [
      "Original parce qu’il associe la représentation figurative à un style moderne élégamment maîtrisé. Chaque tableau de BENETT a son propre rythme et son intense poésie.",
      "En jouant avec les transparences comme l’ombre et la lumière, en accordant à la couleur sa propre magie par le choix d’une dominante, qu’elle soit bleue, rouge ou autre, la femme elle-même épouse ce rythme avec toute sa grâce et son charme.",
    ],
  },
  {
    titre: "Le Maine Libre",
    auteur: "J. Guichard — 1994",
    paragraphes: [
      "François BENETT possède une rigoureuse technique qu’il met au service d’un style qui, effaçant les détails auxquels on s’attend, met en exergue les accessoires que l’on se prend à découvrir.",
      "Le peintre évite le maniérisme tout en donnant l’impression d’un symbolisme ouvragé. Il crée un nouveau baroque très personnel que seuls surchargent les regards qu’on y appuie.",
    ],
  },
  {
    titre: "Les Dernières Nouvelles d’Alsace",
    auteur: "Décembre 2001",
    paragraphes: [
      "Une technique personnelle d’une grande richesse de matière, un travail en épaisseur qui conserve une réelle fraîcheur, une certaine liberté du geste, rendant les compositions de BENETT fascinantes. Une femme stylisée, mêlée à des jeux de lumière et de couleur évoquant la vision au travers d’un prisme ou d’un filtre coloré.",
      "BENETT nous donne à voir un monde aux formes épurées, aux atmosphères raffinées évoquant l’âge d’or vénitien. Un univers féérique, alchimique, reflet de la vision intérieure du peintre.",
    ],
  },
  {
    titre: "Univers des Arts",
    auteur: "J.-L. Avril — Novembre 2007",
    paragraphes: [
      "Dans sa peinture, BENETT alterne les contraires : la spontanéité de l’expression que permet l’acrylique et la subjectivité de ses compositions.",
      "Son art est polymorphe. Les personnages apparaissent souvent dédoublés, à facettes, androgynes… L’ambiguïté, le mystère lui permettent de parler de lui et de nous, d’exprimer des dualités, d’instaurer le doute, le trouble, l’inquiétude tout autant que la quiétude ou la joie.",
      "Pour cet artiste, une toile doit être interprétée sous tous ses aspects : sous sa phase figurée et, au-delà de la composition du sujet, dans la trace, la pose et le travail de la matière et des couleurs. Sa palette s’ajuste de façon cyclique, souvent en camaïeu de bleus ou en réponses de rouges et de jaunes, avec quelques accents toniques en contraste fort. BENETT sait retenir l’œil afin de mieux nous déstabiliser pour nous retenir mieux encore et toujours.",
    ],
  },
];

const bibliographieEn = [
  "Foreword by Raymond Chelet, director of the Le Mans School of Fine Arts, for the exhibition at the Musée de Tessé in Le Mans (1975).",
  "Appearance on France 3 in the programme “Midi cocktail”, alongside Benoîte Groult, on the theme “Eternal Woman” (1993).",
  "Foreword by Yves Cosson of the Académie de Bretagne for the exhibition at the Salon du Mans (1995).",
  "Pratique des Arts no. 4 — “BENETT, the ideal painting?” (2000).",
  "Foreword by Jean-Louis Avril, Univers des Arts, for the exhibition at the Briançon Centre for Contemporary Art (2007).",
];

const regardsEn = [
  {
    titre: "Benett’s Little Theatre",
    auteur: "Yves Cosson",
    paragraphes: [
      "Benett offers the viewer an astonishing, shifting spectacle populated by slender young women, suspended in stillness or mysterious expectation in the streets of Spain or the intimacy of a room.",
      "Avoiding picturesque anecdote, the painter creates a heartfelt tribute to women, tenderness and gentleness. Behind apparently ordinary scenes lies a silent yet ardent theatre, each composition capturing a secret, a meeting or a suspended moment.",
      "His refined blue and yellow harmonies recall the poetic world of circus performers and musicians. The charm takes hold: these figures are fascinating and mysterious, distant yet deeply familiar.",
    ],
  },
  {
    titre: "Le Moniteur de Strasbourg",
    auteur: "November 1997",
    paragraphes: [
      "Original in the way it combines figurative representation with an elegantly controlled modern style, each Benett painting possesses its own rhythm and intense poetry.",
      "Through transparency, shadow, light and dominant colours, the female figure embraces that rhythm with grace and charm.",
    ],
  },
  {
    titre: "Le Maine Libre",
    auteur: "J. Guichard — 1994",
    paragraphes: [
      "François Benett places rigorous technique at the service of a personal style, removing expected details while drawing attention to carefully chosen accessories.",
      "He avoids mannerism while suggesting an elaborate symbolism and creates a highly personal new baroque.",
    ],
  },
  {
    titre: "Les Dernières Nouvelles d’Alsace",
    auteur: "December 2001",
    paragraphes: [
      "A richly textured personal technique and a free gesture give Benett’s compositions their freshness and fascination. Stylised women mingle with plays of light and colour, as though seen through a prism.",
      "Benett reveals a world of purified forms and refined atmospheres recalling Venice’s golden age: an enchanting, alchemical reflection of the painter’s inner vision.",
    ],
  },
  {
    titre: "Univers des Arts",
    auteur: "J.-L. Avril — November 2007",
    paragraphes: [
      "In his painting, Benett brings opposites together: the spontaneity allowed by acrylic and the subjectivity of his compositions.",
      "His polymorphic figures, ambiguity and mystery express our dualities, from doubt and unease to peace and joy.",
      "His palette moves cyclically through blue harmonies and responses of red and yellow. Benett holds the eye, unsettles it and invites it to remain.",
    ],
  },
];

export default function Parcours() {
  const { language } = useLanguage();
  const en = language === "en";
  const [showAllExhibitions, setShowAllExhibitions] = useState(false);
  const pageUrl = en ? `${SITE_URL}/en/parcours` : PAGE_URL;
  const pageTitle = en
    ? "About François Benett | Contemporary painter"
    : "Parcours de François Benett | Peintre contemporain";
  const pageDescription = en ? DESCRIPTION_EN : DESCRIPTION;
  const critiques = en ? regardsEn : regards;
  const bibliographieActive = en ? bibliographieEn : bibliographie;
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    name: en ? "About François Benett" : "Parcours de François Benett",
    description: pageDescription,
    url: pageUrl,
    inLanguage: en ? "en-GB" : "fr-FR",
    mainEntity: {
      "@type": "Person",
      name: "François Benett",
      jobTitle: en ? "Contemporary painter" : "Peintre contemporain",
      image: PORTRAIT_URL,
      url: SITE_URL,
      homeLocation: { "@type": "Place", name: "Région nantaise, France" },
      alumniOf: { "@type": "EducationalOrganization", name: "École des Beaux-Arts" },
    },
  };

  return (
    <>
      <Helmet>
        <html lang={language} />
        <title>{pageTitle}</title>
        <meta name="description" content={pageDescription} />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href={pageUrl} />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={pageDescription} />
        <meta property="og:image" content={PORTRAIT_URL} />
        <meta property="og:image:alt" content={en ? "Portrait of François Benett, contemporary painter" : "Portrait de François Benett, peintre contemporain"} />
        <meta property="og:url" content={pageUrl} />
        <meta property="og:type" content="profile" />
        <meta property="og:locale" content={en ? "en_GB" : "fr_FR"} />
        <meta property="og:site_name" content={SITE_NAME} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={pageTitle} />
        <meta name="twitter:description" content={pageDescription} />
        <meta name="twitter:image" content={PORTRAIT_URL} />
        <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
      </Helmet>

      <main className="parcours-page">
        <header className="parcours-header">
          <span className="parcours-kicker">{en ? "About" : "Parcours"}</span>
          <h1 className="parcours-title"><ArtistLink /></h1>
          <p className="parcours-subtitle">{en ? "Contemporary painter" : "Peintre contemporain"}</p>
        </header>

        <section className="parcours-introduction" aria-labelledby="presentation-artiste">
          <div className="parcours-text">
            <h2 id="presentation-artiste">{en ? "A painting of light, poetry and emotion" : "Une peinture de lumière, de poésie et d’émotion"}</h2>
            <p><ArtistText>{en ? "François Benett lives and works in the Nantes region. A graduate of the École des Beaux-Arts, he has spent several decades developing a personal artistic world built around light, poetry and emotion." : "François Benett vit et travaille dans la région nantaise. Diplômé des Beaux-Arts, il développe depuis plusieurs décennies un univers artistique personnel, construit autour de la lumière, de la poésie et de l’émotion."}</ArtistText></p>
            <p>{en ? "His work belongs to contemporary figurative painting, where figures, landscapes and scenes of everyday life become spaces of expression and sensitivity." : "Son œuvre s’inscrit dans une peinture figurative contemporaine où les personnages, les paysages et les scènes de vie deviennent des espaces d’expression et de sensibilité."}</p>
            <p><ArtistText>{en ? "Through his paintings, François Benett invites viewers to travel between reality and imagination. His work reflects a constant exploration of colour, material and atmosphere." : "À travers ses tableaux, François Benett invite le spectateur à voyager entre réalité et imaginaire. Son travail est marqué par une recherche constante autour de la couleur, de la matière et des atmosphères."}</ArtistText></p>
            <p>{en ? "Over the years, he has developed a distinctive style that makes his works recognisable even without seeing his signature." : "Au fil des années, il a construit un style qui lui est propre, permettant de reconnaître ses œuvres sans même voir sa signature."}</p>
            <p><ArtistText>{en ? "François Benett has exhibited in numerous galleries and art fairs in France and has been guest of honour at several artistic events." : "François Benett a exposé dans de nombreuses galeries et salons en France. Il a également été invité d’honneur dans différents salons artistiques."}</ArtistText></p>
          </div>
          <figure className="parcours-portrait parcours-portrait-main">
            <img src="/images/portraits/portrait.jpg" alt={en ? "Portrait of François Benett, contemporary painter" : "Portrait de François Benett, peintre contemporain"} fetchPriority="high" decoding="async" width="800" height="1000" />
            <figcaption><ArtistText>{en ? "François Benett — Studio portrait" : "François Benett — Portrait d’atelier"}</ArtistText></figcaption>
          </figure>
        </section>

        <section className="parcours-section parcours-formation" aria-labelledby="formation-reconnaissance">
          <div>
            <h2 id="formation-reconnaissance">{en ? "Education and recognition" : "Formation et reconnaissance"}</h2>
            <p><ArtistText>{en ? "A graduate of the École des Beaux-Arts, François Benett has held numerous solo exhibitions and been invited as guest of honour at art events. His work has been presented in French galleries and to collectors in France and abroad." : "Diplômé des Beaux-Arts, François Benett a présenté son travail dans de nombreuses expositions personnelles et a été invité d’honneur dans plusieurs salons artistiques. Ses œuvres ont également été présentées dans des galeries françaises et auprès de collectionneurs en France et à l’étranger."}</ArtistText></p>
          </div>
          <figure className="parcours-portrait parcours-portrait-studio">
            <img src="/images/portraits/portrait-2.jpg" alt={en ? "François Benett painting in his studio" : "François Benett dans son atelier"} loading="lazy" decoding="async" width="500" height="700" />
            <figcaption><ArtistText>{en ? "François Benett — At work" : "François Benett — Au travail"}</ArtistText></figcaption>
          </figure>
        </section>

        <section className="parcours-section parcours-expositions" aria-labelledby="expositions-personnelles">
          <header className="parcours-expositions-header">
            <div>
              <span className="parcours-kicker">
                {en ? "Selected dates" : "Dates choisies"}
              </span>
              <h2 id="expositions-personnelles">
                {en ? "Solo exhibitions" : "Expositions personnelles"}
              </h2>
            </div>
            <p>
              <ArtistText>{en
                ? "A selection of exhibitions, gallery presentations and invitations that have shaped François Benett’s career."
                : "Une sélection d’expositions, de présentations en galerie et d’invitations qui jalonnent le parcours de François Benett."}</ArtistText>
            </p>
          </header>
          <div className={`parcours-timeline${showAllExhibitions ? " is-expanded" : ""}`}>
            {[...expositions]
              .reverse()
              .filter(([annee]) => showAllExhibitions || expositionHighlights.has(annee))
              .map(([annee, lieux]) => (
              <article className="parcours-event" key={annee}>
                <time dateTime={annee}>{annee}</time>
                <ul>
                  {lieux.map((lieu) => {
                    const libelle =
                      typeof lieu === "string" ? lieu : en ? lieu.en : lieu.fr;
                    return <li key={libelle}>{libelle}</li>;
                  })}
                </ul>
              </article>
            ))}
          </div>
          <button
            className="parcours-expositions-toggle"
            type="button"
            aria-expanded={showAllExhibitions}
            onClick={() => setShowAllExhibitions((current) => !current)}
          >
            {showAllExhibitions
              ? en
                ? "Show selected dates"
                : "Réduire la chronologie"
              : en
                ? "View the full chronology"
                : "Voir toute la chronologie"}
            <ArrowIcon direction={showAllExhibitions ? "up" : "down"} />
          </button>
        </section>

        <section className="parcours-section parcours-two-columns" aria-label={en ? "Collections and bibliography" : "Collections et bibliographie"}>
          <div>
            <h2>{en ? "Private collections and museums" : "Collections particulières et musées"}</h2>
            <p><ArtistText>{en ? "François Benett’s works are held in private collections in France, Germany, Belgium, Italy, the United States and Japan." : "Les œuvres de François Benett sont présentes dans des collections particulières en France, en Allemagne, en Belgique, en Italie, aux États-Unis et au Japon."}</ArtistText></p>
            <p>{en ? "His works have also been presented in public collections and museums:" : "Ses œuvres ont également été présentées dans plusieurs collections publiques et musées :"}</p>
            <ul className="parcours-list">
              <li>Musée de Tessé — Le Mans</li>
              <li>Musée de Cholet</li>
              <li>Musée d’Angers</li>
            </ul>
          </div>
          <div>
            <h2>{en ? "Bibliography" : "Bibliographie"}</h2>
            <p>{en
              ? "François Benett’s work has also been featured in publications including Le Maine Libre, Ouest-France and Arts Actualités Magazine."
              : "Le travail de François Benett a également été présenté dans des publications comme Le Maine Libre, Ouest-France et Arts Actualités Magazine."}</p>
            <ul className="parcours-list">
              {bibliographieActive.map((item) => <li key={item}><ArtistText>{item}</ArtistText></li>)}
            </ul>
          </div>
        </section>

        <section className="parcours-section parcours-regards" aria-labelledby="regards-oeuvre">
          <header>
            <span className="parcours-kicker">{en ? "Reviews and publications" : "Critiques et publications"}</span>
            <h2 id="regards-oeuvre"><ArtistText>{en ? "Perspectives on François Benett’s work" : "Regards sur l’œuvre de François Benett"}</ArtistText></h2>
          </header>
          {critiques.map((regard) => (
            <article className="parcours-critique" key={regard.titre}>
              <h3><ArtistText>{regard.titre}</ArtistText></h3>
              {regard.paragraphes.map((paragraphe) => <p key={paragraphe}><ArtistText>{paragraphe}</ArtistText></p>)}
              <footer>{regard.auteur}</footer>
            </article>
          ))}
        </section>

        <section className="parcours-collections-cta">
          <p><ArtistText>{en ? "Continue through the worlds and works of François Benett." : "Poursuivez la découverte des univers et des œuvres de François Benett."}</ArtistText></p>
          <Link to={getLocalizedPath("/collections", en)}>
            {en ? "Explore the collections" : "Découvrir les collections"}
            <ArrowIcon />
          </Link>
        </section>
      </main>
    </>
  );
}
