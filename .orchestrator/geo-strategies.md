# Stratégies GEO (Generative Engine Optimization) pour `agent-profile`

Date : 2026-12-01.
Cadre strict : aucun fait, chiffre, tarif, TJM ou disponibilité inventé. Toute proposition reste adossée aux faits existants de `index.md` (`10+ years in IT`, `8+ years in cloud`, `300+ customer environments` chez DoiT International sur la période `2020-2025`, AWS comme cloud principal, Azure et GCP en second, basé à Rennes, ouvert à Rennes, Paris et au télétravail dans l'UE).

---

## 1. État des lieux vérifié (ce qui est déjà en place)

| Couche | État actuel dans le dépôt | Source |
|---|---|---|
| Source agent canonique | `/index.md` servi brut (`.nojekyll`) + `<link rel="alternate" type="text/markdown">` + bloc `<!-- machine-signal -->` | `index.md`, `index.html` |
| Graphe d'entités | JSON-LD `@graph` (`Person`, `ProfilePage`, `WebSite`), 24 `knowsAbout`, 6 `hasCredential` vérifiables, 9 `owns` (`SoftwareSourceCode`), 4 `sameAs`, `alumniOf` (2 écoles) | `index.html` |
| Métadonnées sociales | `og:type=profile`, `og:title`, `og:description`, `og:url`, `og:image` (`1200x630` locale `img/og-card.png`), `profile:*`, `twitter:card=summary_large_image` | `index.html`, `img/og-card.png` |
| Découverte crawl | `robots.txt` (`Allow: /` + `Sitemap:`), `sitemap.xml` (3 URL avec `lastmod` par page), `favicon.ico` local | `robots.txt`, `sitemap.xml` |
| Plan externe préparé | Actions manuelles prêtes pour `/bonjour` (404), Google Search Console, Bing Webmaster Tools, GitHub/DEV/LinkedIn/Hashnode | `.orchestrator/discoverability-plan.md` |

Constat principal : la base technique sur le domaine `https://alexandre.tostivint.bzh/` est propre et statique (aucun JS requis pour lire le texte ou le JSON-LD), mais le site reste jeune face aux moteurs génératifs et manque encore de **corroboration croisée hors site** et de **signaux d'entité désambiguïsés**.

---

## 2. Quatre axes stratégiques actionnables

### Axe 1 : Couche accès et découverte IA (contrôle des crawlers et routage agent)
1. **Déclarer explicitement les user-agents IA de recherche dans `robots.txt` :**
   - Aujourd'hui la section de règles de `robots.txt` contient uniquement `User-agent: *` et `Allow: /` (en plus de `Sitemap:`).
   - Ajouter des directives explicites `Allow: /` pour les bots de recherche et citation IA (`OAI-SearchBot`, `ChatGPT-User`, `GPTBot`, `PerplexityBot`, `ClaudeBot`, `Claude-Web`, `Google-Extended`, `Applebot-Extended`). Cela documente l'intention d'ouverture sans changer le comportement par défaut, et évite tout blocage ambigu si une règle restrictive globale était ajoutée plus tard.
2. **Arbitrer un `/llms.txt` minimal de routage (optionnel, à valider face à `SIMP-1`) :**
   - La décision `SIMP-1` (2026-11-17) avait supprimé `llms.txt` généré pour éviter toute dérive avec `index.md`.
   - Toutefois, si un index court (10-15 lignes statiques, jamais généré) est jugé utile pour les IDE et outils agentiques qui sondent `/llms.txt` par convention, il peut simplement pointer vers `/index.md` (source unique), `/` (page humaine), `/stats.html` et `https://cv.alexandre.tostivint.bzh/resume.pdf` sans dupliquer les faits (donc zéro risque de dérive). À garder strictement optionnel.
3. **Négociation de contenu edge via Cloudflare (`Accept: text/markdown`) :**
   - Si le domaine passe derrière un proxy/Worker Cloudflare, répondre directement avec `/index.md` (`Content-Type: text/markdown; charset=utf-8`, `Vary: Accept`) lorsqu'un client ou crawler envoie `Accept: text/markdown` sur `/`. Les navigateurs humains conservent le HTML, et les agents qui demandent la racine reçoivent le Markdown brut sans étape intermédiaire. (Demande une décision hors GitHub Pages pur, à noter face à `SIMP-1`.)

### Axe 2 : Graphe d'entités Schema.org et sémantique DOM
1. **Lier `og-card.png` dans le JSON-LD (`primaryImageOfPage` et `image`) :**
   - `img/og-card.png` est aujourd'hui dans les balises Open Graph/Twitter mais pas encore référencée dans le JSON-LD `@graph`. Ajouter `"image": "https://alexandre.tostivint.bzh/img/og-card.png"` sur `Person` et `"primaryImageOfPage": { "@type": "ImageObject", "url": "https://alexandre.tostivint.bzh/img/og-card.png", "width": 1200, "height": 630 }` sur `ProfilePage`.
2. **Désambiguïser les entités via `DefinedTerm` / `sameAs` Wikidata et `knowsAbout` typé :**
   - Enrichir `alumniOf` avec les URL officielles et Wikidata des deux établissements (ENSSAT, IUT de Saint-Malo), et typer les compétences clés (`AWS`, `Kubernetes`, `Terraform`, `FinOps`, `MCP`) ou les lier à des URI stables. Les graphes de connaissances résolvent ainsi l'entité "Alexandre Tostivint" sans confusion géographique ni homonymie.
3. **Ajouter un balisage sémantique `<section>`/`<article>` dans `<main>` :**
   - `index.html` possède déjà `<main id="main-content" tabindex="-1">`. Regrouper les blocs principaux de chaque couche sous des `<section aria-labelledby="...">` (et `<article>` pour les études de cas `Selected work`) sans modifier le rendu visuel. Les parseurs DOM des moteurs extractifs segmentent plus fidèlement les extraits cités par section.
4. **Option `FAQPage` factuelle strictement dérivée du texte existant :**
   - Ajouter 4 à 5 paires question/réponse en JSON-LD uniquement (ou alignées sur `Missions`, `Where I fit`, `Availability`) répondant exactement aux requêtes naturelles des recruteurs ("What is Alexandre Tostivint's primary cloud?" -> AWS, Azure/GCP en second ; "Where is he based?" -> Rennes, ouvert à Rennes/Paris/remote UE ; "How to request availability or rates?" -> sur demande via Contact). Zéro nouveau fait.

### Axe 3 : Autorité de citation hors site (Entity Corroboration)
Les moteurs génératifs (Perplexity, ChatGPT Search, Claude, Google AI Overviews) croisent plusieurs domaines indépendants avant de recommander ou citer une personne :
1. **Fermer la boucle `sameAs` bidirectionnelle :**
   - `index.html` pointe déjà vers GitHub, LinkedIn, Hashnode et le CV PDF. Il faut que les profils publics externes pointent en retour vers `https://alexandre.tostivint.bzh/` et `https://alexandre.tostivint.bzh/index.md` avec le même intitulé exact (`Senior Cloud Architect`, `Rennes`, `AWS primary`). Les textes prêts à coller de `.orchestrator/discoverability-plan.md` section C couvrent GitHub (profil), DEV (`/index.md`), LinkedIn et Hashnode.
   - Ajouter ce lien canonique dans les `README.md` et le champ `Homepage` des 9 dépôts GitHub listés dans `owns` (ainsi que dans les fiches publiques du Hermes Marketplace).
2. **Publier 3 retours d'architecture haute densité sur Hashnode (`hashnode.com/@atostivint`) :**
   - Transformer les 3 encadrés "Ask me about" déjà présents dans `index.md` en articles techniques concrets (sans donnée client confidentielle) :
     1. *Well-Architected Reviews, plans de remédiation et FinOps face à un service financier*
     2. *Séquencement de migration datacenter vers AWS, gouvernance avant la première charge et ce qu'il faut refuser de lift-and-shift*
     3. *GKE, conception de plateforme CI/CD et pourquoi Jenkins est moins pénible quand Terraform gère le cluster*
   - Chaque article cite explicitement le profil canonique (`https://alexandre.tostivint.bzh/` + `/index.md`) et les mêmes termes entités (`AWS`, `Landing Zone`, `FinOps`, `Well-Architected`). Les moteurs IA privilégient les retours d'expérience structurés (problème, arbitrages, résultat) par rapport aux pages bio courtes.
3. **Régler le cache `/bonjour` (prioritaire sur Hashnode/Search Console) :**
   - Tant que l'ancien résultat `/bonjour` reste indexé avec une phrase périmée ("7 years"), un moteur de recherche peut le préférer au profil à jour. Appliquer l'un des deux remèdes de `.orchestrator/discoverability-plan.md` section A (suppression URL dans Search Console/Bing ou republication corrigée sur Hashnode).

### Axe 4 : Protocole d'audit GEO trimestriel (mesure reproductible)
Tester manuellement (ou via script de suivi, jamais sur les comptes sans accord) les 6 requêtes suivantes sur ChatGPT Search, Perplexity, Claude et Google AI Overviews, et noter : (a) si `alexandre.tostivint.bzh` est cité, (b) si AWS est bien présenté en cloud principal, (c) si aucune donnée fausse (TJM inventé, "7 years" de `/bonjour`) n'apparaît :
1. `"Alexandre Tostivint" cloud architect`
2. `Who is Alexandre Tostivint AWS Rennes`
3. `Alexandre Tostivint DoiT International Well-Architected FinOps`
4. `Senior Cloud Architect AWS Kubernetes Terraform Rennes Paris`
5. `Alexandre Tostivint GitHub bc250-gateway tronic-printer-app hermes`
6. `Quel architecte cloud AWS FinOps basé à Rennes ou Paris pour une landing zone ou migration ?`

---

## 3. Plan de priorisation

| Priorité | Action | Périmètre | Prérequis / Arbitrage |
|---|---|---|---|
| **P1 (repo, immédiat)** | Ajouter `"image"` / `"primaryImageOfPage"` (`og-card.png`) + `alumniOf` URL/Wikidata + bots IA explicites dans `robots.txt` + `<section>`/`<article>` dans `<main>` | `index.html`, `robots.txt`, `tests.html` | Zéro nouveau fait, statique, vérifiable par `tests.html` |
| **P1 (externe, immédiat)** | Exécuter `.orchestrator/discoverability-plan.md` : retrait/correction `/bonjour`, Search Console, Bing, liens dans GitHub profile README, LinkedIn, Hashnode, DEV | Comptes externes Alexandre | Manuel par Alexandre (hors accès agent) |
| **P2 (repo, optionnel)** | Ajouter `/llms.txt` statique ultra-court de routage (10-15 lignes) et/ou `FAQPage` JSON-LD factuel | `llms.txt`, `index.html`, `tests.html` | Validation utilisateur face à `SIMP-1` (suppression passée de `llms.txt`) |
| **P2 (dépôts GitHub)** | Ajouter le champ `Homepage` (`https://alexandre.tostivint.bzh/`) et un lien auteur dans les 9 dépôts `owns` | 9 dépôts GitHub | Validation par dépôt (ou via Alexandre) |
| **P3 (éditorial)** | Publier 3 articles techniques sur `hashnode.com/@atostivint` issus des encadrés "Ask me about" de `index.md` | Blog Hashnode | Rédaction / relecture par Alexandre |
| **P3 (edge)** | Négociation `Accept: text/markdown` -> `/index.md` avec `Vary: Accept` via Cloudflare Worker | Infra DNS / Edge | Hors GitHub Pages statique ; à arbitrer face à `SIMP-1` |
