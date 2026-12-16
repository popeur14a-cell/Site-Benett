# Galerie François Benett — site officiel

Galerie numérique bilingue consacrée à l'œuvre de François Benett. Le site présente 94 œuvres réparties en collections, avec recherche visuelle, favoris, visionneuse, mises en situation et formulaire de contact.

- Production : https://www.benett-peintre.fr
- Technologie : React 19, Vite 8 et Vercel
- Langues : français et anglais
- Documentation de reprise : [Dossier du projet](./docs/DOSSIER_PROJET.md)

## Reprendre le projet

Lire d'abord [AGENTS.md](./AGENTS.md), puis le [dossier du projet](./docs/DOSSIER_PROJET.md). Ces deux fichiers contiennent les règles visuelles, l'état technique et les prochaines priorités.

## Développement local

```text
npm.cmd run dev
```

## Formulaire de contact

La fonction serveur `api/contact.js` envoie les demandes avec Resend. Les noms des variables de configuration sont listés dans `.env.example`. `CONTACT_TO_EMAIL` reste le destinataire visible (par défaut `benett.peintre@hotmail.fr`) ; `CONTACT_BCC_EMAIL` reçoit la copie cachée (par défaut `servicebenettgallery@gmail.com`). La confirmation envoyée au visiteur et les réponses rédigées ensuite depuis la boîte principale ne sont pas copiées par ce réglage. Le choix « Autre sujet… » ouvre un champ obligatoire transmis dans le corps et l’objet de l’e-mail.

Pour valider la fonction sans envoyer de courriel ni appeler Resend, exécute `npm run test:contact`. Le transport réseau est intercepté par les tests et les valeurs de configuration sont factices. `npm run dev` sert le site Vite, mais pas la fonction `/api/contact` ; ne teste jamais l’envoi en soumettant un formulaire relié à de vraies variables Resend.

## Contrôle qualité

```text
npm.cmd run lint
npm.cmd run build
npm.cmd run audit:assets
npm.cmd run check
```

La commande `check` vérifie le code, construit les 222 routes statiques et contrôle les 507 fichiers d'image attendus.

## Architecture

- `src/pages/` : pages du site.
- `src/components/` : navigation, recherche, visionneuses et éléments partagés.
- `src/data/` : catalogue et métadonnées de recherche.
- `public/images/` : originaux, variantes WebP, décors et éléments de marque.
- `scripts/` : génération du sitemap, métadonnées statiques et audits.
- `docs/` : dossier de reprise, références des œuvres et décors.

La publication de production est déclenchée par l'envoi de la branche `main` vers GitHub.
