# Dossier de reprise et de maintenance — Galerie François Benett

Dernière mise à jour : 17 août 2026

## À lire en premier

Ce document permet à une nouvelle conversation Codex de reprendre le projet sans relire l'ancien historique.

Message de reprise conseillé :

> Ouvre le projet `C:\Users\popeu\Documents\francois-benett`, lis `AGENTS.md` puis `docs/DOSSIER_PROJET.md` entièrement. Vérifie ensuite `git status` avant toute modification. Ne publie rien tant que je ne te le demande pas explicitement.

## Projet

- Site officiel : https://www.benett-peintre.fr
- Dépôt GitHub : https://github.com/popeur14a-cell/francois-benett
- Hébergement : Vercel, projet `francois-benett`, équipe `benett`
- Technologie : React 19, Vite 8, React Router 7
- Langues : français et anglais
- Formulaire : fonction Vercel dans `api/contact.js`, envoi par Resend
- Mesure : Vercel Web Analytics et Speed Insights
- Catalogue actuel : 94 œuvres, 220 URL dans le sitemap et 222 routes statiques générées

## Présentation rapide à un tiers

Le site est une galerie numérique bilingue consacrée à François Benett. Il associe une présentation éditoriale sobre à un catalogue consultable par collection, couleur, sujet et format. Les œuvres disposent de fiches détaillées, d'une visionneuse, de favoris et de mises en situation respectant autant que possible leurs dimensions réelles. Le projet est hébergé sur Vercel, suivi avec Web Analytics et Speed Insights, et son formulaire utilise Resend.

## Commandes de travail

Sous Windows/PowerShell :

```text
npm.cmd run dev
npm.cmd run lint
npm.cmd run build
npm.cmd run audit:assets
npm.cmd run check
```

Sur le Mac de travail, l’environnement Codex ne fournissait pas npm et son Node intégré refusait le module Rolldown non signé. Node v24.22.3 et npm v11.19.1 ont été installés uniquement dans `~/Library/Developer/francois-benett-node-v24.22.3`, après vérification du SHA-256 de l’archive officielle. Pour les commandes du projet dans un terminal zsh, activer ce runtime dans le terminal courant :

```sh
export PATH="$HOME/Library/Developer/francois-benett-node-v24.22.3/bin:$PATH"
npm run check
npm run test:contact
```

Cette installation est locale à l’utilisateur ; aucune dépendance du projet n’a été réinstallée ou mise à jour.

Le serveur local utilise généralement `http://localhost:5173/`, mais Vite peut choisir 5174, 5175, etc. si le port est déjà occupé. Ce changement est normal.

## Structure importante

- `src/data/collectionsData.js` : catalogue, titres, formats, disponibilités et ordre des œuvres.
- `src/data/collectionMeta.js` : textes et informations des collections.
- `src/data/artworkSearchMetadata.js` et `src/data/artworkColorMetadata.js` : recherche par sujet, couleur, format et ambiance.
- `src/pages/CollectionDetail.jsx` : pages de collection.
- `src/pages/ArtworkDetail.jsx` : fiches d'œuvre, visionneuse, intérieur et œuvres associées.
- `src/pages/Home.jsx` : accueil et carrousel principal.
- `src/components/InteriorViewer.jsx` : mise en situation des tableaux.
- `src/index.css` : point d'entrée des styles. La grande feuille historique a déjà été découpée dans `src/styles/` (`foundation`, `experience`, `gallery`, `contact-and-legal`, `polish`).
- `public/images/<collection>/` : originaux rangés par collection.
- `public/images/responsive/<collection>/` : variantes WebP générées.
- `scripts/optimize-images.py` : optimisation des images.
- `scripts/generate-sitemap.mjs` : sitemap.
- `scripts/generate-static-meta.mjs` : métadonnées statiques pour les routes.
- `docs/artwork-reference.json` : référence détaillée des œuvres et de leur contenu visuel.
- `docs/interior-scenes.md` : références des décors intérieurs.

## Principes visuels validés

- Identité de galerie claire, minimaliste, raffinée et chaleureuse.
- Titres élégants, boutons fins et arrondis, palette cohérente vert sauge/noir/crème.
- Les œuvres ne doivent jamais être arrondies comme les boutons.
- Les portraits de l'artiste peuvent être arrondis.
- Le cœur des favoris est sans cercle et devient vert sauge lorsqu'il est actif.
- Sur mobile : flèches et loupe parfaitement centrées, navigation précédente/suivante alignée.
- Le diptyque « Le secret de Guémené-Penfao » doit pouvoir être vu ensemble ou panneau par panneau.
- Les dimensions réelles doivent guider l'échelle des œuvres dans les intérieurs.
- Une collection particulière ne propose pas « Demander des informations ».
- La navigation et le changement FR/EN doivent conserver autant que possible la page et la position utiles.

## Contenu récent important

- « La Découverte » : collection Venise, 156 × 116 cm, disponible sur demande.
- « Miroir » : collection Venise, 41 × 33 cm.
- « Adagio » : collection Clowns, 80 × 80 cm.
- « La Marionnettiste » : disponible sur demande.
- « Passionata » : anciennement « Attente 2 », 80 × 80 cm.
- « Tango in the night 2 » : 130 × 97 cm.
- « Les Joueurs » : 80 × 80 cm, version noir et blanc.
- « Jeu de cartes » a été retiré comme doublon de « Les Joueurs ».

## SEO et Google Search Console

- `robots.txt`, `sitemap.xml`, URL canoniques, versions FR/EN et données structurées sont en place.
- Le sitemap contient environ 220 URL et a été accepté par Google.
- Dernier état observé avant le 17 août 2026 : 21 pages indexées et environ 200 pages détectées mais pas encore indexées.
- Le test en direct d'une œuvre récente était vert : Google pouvait accéder à la page et l'indexer. Le principal délai venait donc de l'exploration de Google, pas d'un blocage technique.
- Ne pas demander manuellement l'indexation de toutes les œuvres. Prioriser l'accueil, Collections, Parcours, les grandes collections et quelques œuvres majeures ; laisser ensuite le sitemap faire son travail.

L'indexation sert à permettre à une page d'apparaître dans les résultats Google. Une page publiée mais non indexée reste accessible par son adresse, mais Google ne la propose généralement pas dans ses résultats.

## Vercel et sécurité

- Le déploiement de production suit la branche `main` du dépôt GitHub.
- Un envoi sur `main` peut déclencher automatiquement une nouvelle publication.
- Variables attendues dans Vercel, sans stocker leurs valeurs ici : `RESEND_API_KEY`, `RESEND_EMAIL_DOMAIN`, `CONTACT_FROM_EMAIL`, `CONTACT_TO_EMAIL`, `CONTACT_BCC_EMAIL`.
- Le domaine d'envoi Resend a été vérifié.
- Ne jamais afficher, copier dans le dépôt ou communiquer les valeurs des variables sensibles.

### Destinataires du formulaire et suivi des réponses

- `CONTACT_TO_EMAIL` demeure l'unique destinataire visible du message envoyé par le formulaire.
- `CONTACT_BCC_EMAIL` est facultatif. Quand il est défini, Resend envoie une copie cachée de la demande à cette adresse. S'il est vide ou absent, le fonctionnement antérieur reste inchangé. Le champ `bcc` fait partie de l'API [Resend Send Email](https://resend.com/docs/api-reference/emails/send-email).
- La confirmation envoyée au visiteur n'est pas copiée à l'adresse BCC.
- La copie cachée d'une demande n'est pas propagée automatiquement aux réponses faites ensuite depuis la boîte principale. Le formulaire définit `reply_to` sur l'adresse du visiteur ; « Répondre » lui adresse donc la réponse. Un en-tête BCC du message initial ne s'applique pas aux nouveaux messages de réponse.
- Solution la plus fiable pour suivre aussi les réponses : configurer une règle d'envoi côté serveur chez le fournisseur de la boîte principale, limitée à cette boîte et ajoutant l'adresse de suivi en BCC. Pour une organisation Microsoft 365 avec Exchange Online, une [règle de flux de courrier](https://learn.microsoft.com/en-us/exchange/security-and-compliance/mail-flow-rules/mail-flow-rules) peut appliquer l'action [Ajouter des destinataires au champ Bcc](https://learn.microsoft.com/en-us/exchange/security-and-compliance/mail-flow-rules/mail-flow-rule-actions). Cette règle est appliquée par le service, quel que soit l'appareil utilisé, mais nécessite les droits d'administration Exchange. Une règle automatique dans Outlook classique est une solution côté client : elle dépend de l'application et de l'ordinateur où elle est configurée et ne constitue pas une copie cachée fiable sur tous les appareils ; la documentation Microsoft précise aussi qu'elle ajoute les destinataires en Cc, visibles par les autres destinataires ([règle automatique Outlook](https://support.microsoft.com/en-us/outlook/automatically-cc-carbon-copy-someone-on-every-email-you-send)). Pour une boîte personnelle Hotmail/Outlook.com sans règle serveur administrable, centraliser les réponses dans une boîte d'équipe ou un outil de support qui ajoute le BCC à l'envoi est préférable ; sinon, ajouter la copie manuellement à chaque réponse.
- Aucune règle de boîte mail n'est configurée par le code du site. Il faut aussi déclarer `CONTACT_BCC_EMAIL` dans les environnements Vercel concernés pour obtenir la copie cachée en production.

## Audit qualité du 17 août 2026

- `npm audit --omit=dev` : aucune vulnérabilité connue.
- `npm run check` : lint, construction, métadonnées et audit des ressources réussis.
- 94 œuvres, 507 fichiers d'image attendus, aucun fichier manquant, inutilisé ou dupliqué à l'identique.
- 220 URL uniques dans le sitemap, chacune avec ses variantes `fr`, `en` et `x-default`.
- 222 routes statiques disposent de métadonnées dédiées.
- Le JavaScript initial compressé pèse environ 81 Ko et la feuille de styles environ 16 Ko ; le découpage par page est actif.
- Les liens internes anglais pointent désormais directement vers `/en/...`, sans redirection intermédiaire.
- Les dates `lastmod` artificielles ont été retirées du sitemap : Google préfère leur absence à une date inexacte renouvelée à chaque construction.
- Le contrôle Chrome reste bloqué tant que le plugin Browser/Chrome n'a pas été réinstallé depuis l'interface Codex. Après reconnexion, demander l'indexation de quatre pages prioritaires : accueil, Collections, Parcours et collection Venise, en remplaçant toute page déjà indexée par une autre collection importante.

## Dernier état connu

- Le 22 novembre 2026, les liens du nom François Benett dans la phrase d’appel à l’action conservent leur typographie et leur rendu de texte courant ; seul le bouton voisin garde un encadrement, et le lien se distingue au survol et au focus clavier. Les rayons de cartes, commandes et fenêtres utilisent désormais des variables communes, avec la forme squircle activée uniquement dans les navigateurs qui la prennent en charge. Les préférences de mouvement réduit neutralisent les animations et défilements fluides.
- La page Parcours corrige la formulation « diplômé National des Beaux-Arts » en « diplômé des Beaux-Arts » et harmonise sa version anglaise. Les attributions muséales restent à confirmer par l’artiste. Le profil public Singulart de François Benett cite « Musée des Arts – Cholet » et « Musée Tessé » parmi les collections permanentes, mais pas Angers ; ce profil n’est pas une preuve fournie par les musées eux-mêmes. Les catalogues officiels consultables n’ont pas permis de confirmer les trois notices. « Les Musées d’Angers » regroupe plusieurs établissements, donc le nom actuel ne précise pas lequel. L’absence d’une notice en ligne ne prouve pas l’absence d’une œuvre dans une collection.
- Les contrôles de cette passe restent locaux. Aucun commit, push ou déploiement n’a été effectué.
- Le titre H1 masqué de la page d’accueil est traduit en anglais comme le titre visible et les métadonnées, ce qui évite une annonce d’écran lecteur français sur la page anglaise.
- Le 22 novembre 2026, le formulaire affiche un champ de sujet personnalisé pour « Autre sujet… ». L’objet, limité et nettoyé côté serveur, apparaît dans l’objet technique et dans la fiche reçue par le propriétaire et son BCC. Les catégories habituelles et la confirmation visiteur restent distinctes ; aucun score ni avertissement interne n’est transmis au visiteur.
- Le message propriétaire dispose d’une fiche HTML à tableaux et styles en ligne, avec une version texte brut, les détails organisés, les paragraphes conservés et les contenus visiteurs échappés. Les liens de fiches ne sont rendus cliquables que s’ils pointent vers le domaine officiel.
- Le score anti-spam est une heuristique explicable (honeypot, rapidité, répétition par IP, sollicitation SEO, liens raccourcis/multiples, répétitions et quelques incohérences de contexte), plafonnée entre 0 et 100. Un lien isolé, la langue anglaise, les fautes et les messages courts ne reçoivent pas de points à eux seuls. Le score n’est jamais un motif de rejet : même le honeypot rempli est transmis avec une alerte à 100 %. L’analyse défaillante est signalée « Analyse indisponible » et l’envoi continue.
- Les contrôles anti-spam incluent le honeypot, la preuve de travail SHA-256, les validations serveur et une alerte de score pour les délais courts. La limite distincte de cinq demandes par quinze minutes utilise une mémoire par instance serverless : elle reste locale à chaque instance et n'offre pas une limite globale garantie. Aucun stockage payant ni service de limitation externe n'est ajouté.
- `npm run test:contact` intercepte tous les appels d’e-mail et utilise uniquement des adresses et une clé fictives ; aucun courriel n’est envoyé.
- Le 22 novembre 2026, les dépendances de développement vulnérables dans le verrouillage ont été mises à jour dans les plages de versions majeures déjà autorisées. `npm audit` et `npm audit --omit=dev` indiquent zéro vulnérabilité connue ; les dépendances directes de production n'ont pas été remplacées.
- Après ces changements, `npm run check`, `npm run test:contact`, le contrôle du diff, le sitemap et l'audit des 94 œuvres / 507 images ont réussi. Aucun e-mail réel n'a été envoyé pendant ces contrôles.
- Les encadrés d’appel à l’action et de chronologie ont des coins arrondis et des zones de texte adaptatives ; sur le carrousel, chaque flèche apparaît séparément au survol de son propre côté et reste visible au focus clavier.

- Le 22 novembre 2026, le message de demande envoyé par le formulaire accepte le destinataire BCC facultatif `CONTACT_BCC_EMAIL`, sans changer le destinataire visible ni la confirmation au visiteur. `.env.example`, le README et ce dossier de reprise décrivent la configuration et les limites du suivi des réponses. Ces changements sont locaux et ne sont pas publiés.

- Production publiée le 17 août 2026 depuis la branche `main`, avec le dossier de reprise, les redirections historiques et les optimisations de qualité.
- Déploiement Vercel vérifié `READY`, sans erreur d'exécution observée après publication.
- Le dépôt était propre au début de la session du 17 août 2026.
- Les derniers contrôles connus de lint et de build étaient réussis.
- Le site fonctionnait en production ; aucun incident de sécurité connu.
- Cette session a créé la mémoire durable et publié les corrections. L'accès automatique à Search Console reste bloqué par la liaison de l'extension Chrome ; aucune demande d'indexation n'a donc encore été envoyée.
- Une erreur SEO a été trouvée : les anciennes URL en majuscules sans `.html` aboutissaient en 404 après le nettoyage automatique de Vercel. Des redirections intermédiaires ont été ajoutées dans `vercel.json`; elles doivent être publiées avant de demander les quatre indexations prioritaires.

## Priorités futures raisonnables

1. Suivre l'évolution de l'indexation après quelques jours, sans multiplier les demandes manuelles.
2. Utiliser Speed Insights avec suffisamment de visites réelles avant d'optimiser davantage.
3. Continuer à simplifier les styles déjà répartis dans `src/styles/` en supprimant seulement les règles réellement redondantes, après contrôle visuel.
4. Continuer à produire les variantes WebP pour chaque nouvelle œuvre.
5. Mettre à jour ce document après chaque ajout majeur, publication ou changement d'infrastructure.
