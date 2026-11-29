# Découvrabilité: actions externes à appliquer par Alexandre

Statut: préparation seule, 2026-11-30. Aucune action n'a été tentée sur un compte, un dépôt ou un service tiers. Chaque fait utilisé ci-dessous renvoie à `index.md` (ligne indiquée). Aucun tarif, salaire, TJM ni date de disponibilité n'est proposé.

## A. Correction de la page `/bonjour`

### Constat

- La page `/bonjour` a disparu de son URL publique après le basculement DNS du domaine vers GitHub Pages. Le domaine servait auparavant le blog Hashnode; depuis la migration, `https://alexandre.tostivint.bzh/` sert le profil statique et l'article n'a pas suivi.
- Contrôles du 2026-11-30, tous en lecture seule:
  - GET `https://alexandre.tostivint.bzh/bonjour`: 404.
  - HEAD `https://alexandre.tostivint.bzh/bonjour`: 404.
  - HEAD `https://alexandre.tostivint.bzh/bonjour/` (slash final): 404.
  - Conséquence: aucune variante d'URL ne sert la page, donc le texte ne peut être ni relu ni corrigé à cette adresse.
- La phrase "a Cloud Architect with 7 years of experience, or 10 years in IT" ne survit que dans le cache d'un moteur de recherche, sous forme de résultat indexé; elle n'existe plus sur le site.
- `atostivint.hashnode.dev` n'est pas une cible: HEAD renvoie 307 vers `https://alexandre.tostivint.bzh/`, donc vers le profil GitHub Pages, et non vers l'article.

### Cible vivante unique

`https://hashnode.com/@atostivint` est la seule adresse vivante du compte et des articles Hashnode (déjà référencée dans `index.md` ligne 197).

### Deux remèdes possibles, à choisir par Alexandre

1. Republier ou rediriger l'article dans Hashnode. Soit republier le contenu sur le blog Hashnode, soit créer une redirection depuis l'ancien article vers une URL vivante. Un article Hashnode vit sous `hashnode.com/@atostivint`, pas sous le domaine du profil.
2. Demander le retrait ou la réindexation de l'URL périmée. Dans Search Console, utiliser le rapport "Suppressions" pour retirer `https://alexandre.tostivint.bzh/bonjour` des résultats si le retrait est voulu, ou demander une réindexation après republication. Bing Webmaster Tools propose l'outil équivalent (URL Removal). Le cache du moteur disparaît ensuite de lui-même.

### Phrase de remplacement

Si l'article est republié, proposition à utiliser telle quelle (anglais):

> Senior cloud architect with 10+ years in IT and 8+ years in cloud, across AWS (primary), Azure and GCP. Between 2020 and 2025 I worked across 300+ customer environments at DoiT International.

Traçabilité:
- "10+ years in IT" et "8+ years in cloud": `index.md` ligne 28.
- "AWS (primary), Azure and GCP": `index.md` ligne 28, et `primary_cloud=AWS` ligne 10.
- "300+ customer environments" avec la période 2020 à 2025: `index.md` ligne 29, ligne 3 et ligne 216.

Variante française, si la page est en français:

> Architecte cloud senior, plus de 10 ans dans l'IT et plus de 8 ans dans le cloud, sur AWS (principalement), Azure et GCP. Entre 2020 et 2025, j'ai travaillé dans plus de 300 environnements clients chez DoiT International.

### Paragraphe à ajouter juste après

> Profil complet: https://alexandre.tostivint.bzh/ (page pour les humains). Version lisible par un agent: https://alexandre.tostivint.bzh/index.md.

### Qui applique

La modification doit être faite par Alexandre, à la main, dans l'éditeur Hashnode. La page Hashnode est hors de portée de cette tâche: aucun accès n'a été demandé, aucune connexion n'a été tentée. Ce fichier prépare seulement le texte.

## B. Indexation

### URLs de contenu à soumettre

Contrôle HEAD effectué le 2026-11-30:

| URL | Statut | Content-Type |
|---|---|---|
| `https://alexandre.tostivint.bzh/` | 200 | text/html |
| `https://alexandre.tostivint.bzh/index.md` | 200 | text/markdown |
| `https://alexandre.tostivint.bzh/stats.html` | 200 | text/html |

### Sitemap, en cours d'ajout

- `robots.txt` et `sitemap.xml` sont en cours d'ajout dans le dépôt (tâche SITEMAP-1). Les deux fichiers existent dans l'arbre de travail le 2026-11-30 mais ne sont pas publiés: les deux répondent 404 sur le domaine.
- Ils doivent être publiés et répondre 200 avant toute soumission de sitemap. Soumettre `sitemap.xml` avant sa publication fait échouer la validation.
- Le `robots.txt` local déclare déjà `Sitemap: https://alexandre.tostivint.bzh/sitemap.xml`; la déclaration ne sert à rien tant que les deux fichiers ne sont pas en ligne.
- Une fois publié, `https://alexandre.tostivint.bzh/sitemap.xml` se soumet après les trois URLs de contenu ci-dessus.

### Google Search Console

1. Ouvrir Search Console et sélectionner la propriété `https://alexandre.tostivint.bzh/`. Si elle n'existe pas, la créer puis la vérifier (propriété Domaine par enregistrement DNS TXT, ou propriété Préfixe d'URL par fichier HTML ou balise meta). Sans propriété vérifiée, la demande d'indexation n'est pas disponible.
2. Coller une URL de contenu dans le champ "Inspecter une URL" en haut de la page, puis valider.
3. Attendre le résultat, puis cliquer sur "Demander une indexation". Le bouton peut être absent si l'URL est déjà indexée ou si le quota de demandes est atteint; dans ce cas, réessayer plus tard sans insister.
4. Contrôler que "Page est indexable" est affiché avant de demander l'indexation.
5. Répéter pour les trois URLs de contenu.
6. Seulement après publication de `sitemap.xml` (200): ouvrir le rapport "Sitemaps", saisir `sitemap.xml` puis envoyer. Le sitemap se soumet dans ce rapport, pas dans l'inspection d'URL.

### Bing Webmaster Tools

1. Se connecter à Bing Webmaster Tools, puis ajouter ou sélectionner le site `https://alexandre.tostivint.bzh/`. La vérification se fait par fichier XML, balise meta ou import depuis Search Console. Sans site vérifié, la soumission d'URL n'est pas disponible.
2. Ouvrir "Soumission d'URL" (URL Submission).
3. Coller une URL de contenu par ligne (les trois URLs), puis envoyer.
4. Contrôler le statut dans "URL Submission" ou "Index Explorer" après quelques jours.
5. Seulement après publication de `sitemap.xml` (200): ouvrir "Sitemaps", saisir `https://alexandre.tostivint.bzh/sitemap.xml` puis envoyer.

### Cadre

- Aucune automatisation n'est tentée: ni API, ni script, ni connexion à un compte.
- Aucune propriété n'a été créée ni vérifiée.
- Les confirmations et captures d'écran restent à faire par Alexandre.

## C. Textes à coller

Règle commune: uniquement des faits de `index.md`, AWS reste le cloud principal, aucun chiffre nouveau, aucune disponibilité ni aucun tarif.

### README du profil GitHub

> Senior cloud architect based in Rennes. AWS primary, Azure and GCP. 10+ years in IT and 8+ years in cloud. Profile: https://alexandre.tostivint.bzh/ and https://alexandre.tostivint.bzh/index.md for agents.

### Bio DEV

> Senior cloud architect in Rennes. AWS primary, with Azure and GCP. 10+ years in IT and 8+ years in cloud. Multi-cloud design, security and governance, FinOps, migration strategy. Profile: https://alexandre.tostivint.bzh/index.md

### Champ site web LinkedIn

> https://alexandre.tostivint.bzh/

Si un second lien est souhaité, mettre `https://alexandre.tostivint.bzh/index.md` dans la section "À propos" du profil, pas dans le champ site web.

### Page auteur Hashnode

> Senior cloud architect, Rennes. AWS primary, Azure and GCP. 10+ years in IT, 8+ years in cloud, 300+ customer environments at DoiT International between 2020 and 2025. Full profile: https://alexandre.tostivint.bzh/ and https://alexandre.tostivint.bzh/index.md

### Traçabilité des textes

| Élément | Source |
|---|---|
| Senior cloud architect, Rennes | `index.md` ligne 27 |
| AWS primary, Azure and GCP | `index.md` ligne 28, ligne 10 |
| 10+ years in IT, 8+ years in cloud | `index.md` ligne 28 |
| Multi-cloud design, security and governance, FinOps, migration strategy | `index.md` ligne 30 |
| 300+ customer environments, DoiT International 2020 à 2025 | `index.md` ligne 3, ligne 29, ligne 216 |
| Liens vers `/index.md` | `index.md` ligne 22, ligne 208 |
| Racine `https://alexandre.tostivint.bzh/` | pas un fait de `index.md`: URL canonique du site, `rel="canonical"` dans `index.html` ligne 9 et CNAME du domaine |

## D. Ordre conseillé

1. Publier `robots.txt` et `sitemap.xml` (tâche SITEMAP-1, domaine `content`), puis vérifier que les deux répondent 200 sur le domaine.
2. Choisir le remède Hashnode de la section A, puis appliquer le texte de remplacement (Alexandre).
3. Vérifier la propriété Search Console, soumettre les trois URLs de contenu, puis le sitemap une fois publié (Alexandre).
4. Vérifier le site Bing, soumettre les trois URLs de contenu, puis le sitemap (Alexandre).
5. Coller les textes de la section C sur chaque plateforme (Alexandre).
6. Après quelques jours, contrôler l'indexation par une recherche `site:alexandre.tostivint.bzh` dans Google et Bing.
