# Espace Staff — François Benett

Application indépendante du site public, préparée pour Cloudflare Workers + D1 + R2 privé + Cloudflare Access.

## État de cette copie

- L’interface et le Worker sont développés localement dans `staff/`.
- `wrangler.example.jsonc` est uniquement un modèle avec des placeholders. Il ne constitue pas une configuration de déploiement prête à l’emploi.
- Aucun compte, bucket, base Cloudflare ou application Access n’a été créé ni configuré.
- Aucun moyen de paiement, déploiement, envoi d’e-mail, push ou commit n’a été utilisé.
- Le site public et son formulaire ne sont pas modifiés. Les sept changements locaux préexistants du site sont préservés.
- En développement, ouvrir `http://127.0.0.1:5173/?preview=1` pour essayer l’interface. Les saisies et fichiers de cet aperçu sont en mémoire uniquement et sont perdus au rechargement. Le serveur Vite n’envoie aucune donnée à une API.

## Lancer et vérifier localement

Node.js et Vite proviennent des dépendances déjà installées à la racine du dépôt; ce dossier n’ajoute aucune dépendance.

Depuis `staff/` :

```sh
npm run dev
npm run build
npm test
```

Vite écoute seulement sur `127.0.0.1`. L’aperçu est un prototype d’interface, pas une synchronisation ni une authentification Cloudflare simulée. Les tests d’authentification signent des jetons fictifs et interceptent localement la récupération des clés JWKS; ils ne contactent pas Cloudflare.

## Données

- `migrations/0001_initial.sql` : galeries, contacts, messages, tâches, documents (métadonnées), historique d’échanges et journal d’activité.
- Les messages du formulaire sont saisis manuellement dans le Staff à ce stade. La boîte Resend reste la source des demandes existantes. Leur ingestion automatique requerrait une modification distincte et autorisée de la fonction publique `api/contact.js`; elle est donc hors de cette passe.
- Les statistiques privées décrivent la prospection. Les statistiques Vercel du site public ne sont pas importées.
- Le JSON d’export comprend toutes les tables et les métadonnées documentaires, mais les fichiers R2 se téléchargent séparément depuis leur fiche.

## Modèle de sécurité

1. Cloudflare Access doit être activé sur le Worker **avant de publier une version** et n’autoriser que l’adresse unique de l’utilisateur.
2. Le Worker vérifie également la signature RS256 du JWT `Cf-Access-Jwt-Assertion`, l’émetteur, l’audience, l’expiration et l’adresse exacte autorisée. L’API refuse les appels sans identité valide ou sans configuration.
3. Les écritures exigent l’origine exacte de l’application. Il n’y a pas d’API CORS publique. Les requêtes SQL utilisent des paramètres; identifiants de table et champs proviennent de listes fixes.
4. `DOCUMENTS` doit être un bucket R2 privé, sans URL publique. Les téléchargements et suppressions passent par le Worker après authentification. Limite applicative : 10 Mo; types autorisés définis dans `worker/index.js`.
5. L’interface n’enregistre aucun secret. Les valeurs de `wrangler.example.jsonc` sont des noms ou placeholders non secrets. Aucun `wrangler.jsonc` réel ni `.dev.vars` n’est présent.
6. Les réponses API sont `no-store`; la page utilise CSP restrictive, `noindex`, `X-Frame-Options: DENY`, `nosniff`, `no-referrer` et limite Permissions-Policy.

## Sauvegardes indépendantes et récupération

- Dans l’interface, **Exporter les données** télécharge un JSON des tables D1. Ce fichier contient des informations de contact et doit être conservé sur un disque chiffré, avec accès limité.
- Les documents doivent aussi être téléchargés un par un depuis leurs fiches et conservés dans une sauvegarde chiffrée indépendante. Le JSON seul ne contient pas le contenu binaire des fichiers.
- Après la mise en service, une copie SQL complète peut être créée avec `wrangler d1 export <nom-bdd> --remote --output=./sauvegardes/staff.sql`. Les fichiers peuvent être récupérés via `wrangler r2 object get <nom-bucket>/<clé> --remote --file=<chemin-local>`. Ces commandes nécessitent un accès Cloudflare, n’ont pas été exécutées et ne seront utilisées qu’après approbation distincte.
- D1 Free garde une restauration temporelle intégrée jusqu’à 7 jours; ce n’est pas une copie indépendante. Les exports locaux réguliers sont nécessaires pour réduire la perte lors d’une fermeture ou indisponibilité de compte.
- La restauration requiert un compte Cloudflare valide, une base et un bucket reconfigurés, puis l’import du SQL et des objets. Si le compte est perdu ou suspendu avant ces copies, l’accès aux données peut être perdu.

## Limites gratuites et risques

Le modèle vise strictement les offres Free : Workers (100 000 requêtes/jour, 10 ms CPU par invocation), D1 (500 Mo par base, 5 millions de lignes lues/jour, 100 000 écrites/jour), R2 (10 Go-mois, quotas d’opérations gratuits). Quand les limites Workers/D1/R2 gratuites sont atteintes, des requêtes ou opérations échouent jusqu’à la réinitialisation plutôt que d’être automatiquement converties en opérations payantes. Aucun plan payant ou moyen de paiement ne doit être ajouté.

Un dépassement bloque donc les créations, recherches ou téléchargements concernés jusqu’à la remise à zéro quotidienne ou mensuelle. Les limites et conditions peuvent évoluer. L’offre gratuite ne promet pas de disponibilité de production, de support ni de SLA; une indisponibilité ou suspension Cloudflare rendrait l’espace Staff indisponible. D1 Free permet une restauration temporelle de 7 jours; les objets R2 ne disposent pas ici d’une version historique configurée.

## Étapes externes, non effectuées

Avant toute configuration nécessitant un compte ou un accès distant, il faudra obtenir une autorisation distincte pour : créer/choisir le compte Cloudflare, créer D1/R2, configurer l’application Access et sa politique d’identité, renseigner les quatre variables non secrètes, établir l’origine exacte, préparer et vérifier les exports, puis éventuellement autoriser un déploiement. La clé secrète d’une application Access (si nécessaire à une autre méthode d’authentification) ne doit jamais être stockée dans Git ou dans le navigateur.
