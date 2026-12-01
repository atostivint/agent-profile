# Préparation P2/P3 externe : trames Hashnode, dépôts GitHub et option Edge

Date : 2026-12-01.
Cadre strict : aucun fait, chiffre, client, tarif, TJM ou disponibilité inventé. Les trames ci-dessous reprennent uniquement les faits publics de `index.md` et laissent des emplacements `[À compléter par Alexandre]` pour tes retours terrain personnels avant publication sur `https://hashnode.com/@atostivint`.

---

## 1. Trois trames d'articles techniques Hashnode (issues des encadrés "Ask me about" de `index.md`)

### Article 1 : Well-Architected Reviews, plans de remédiation et FinOps face à un service financier
- **Source dans `index.md` :** `Security and governance at scale` (`DoiT International · Nov 2020 to May 2025`, 10+ AWS Well-Architected Reviews en EMEA, Security Hub, Inspector, IAM Access Analyzer, AWS MAP).
- **Titre proposé (EN) :** *AWS Well-Architected Reviews and FinOps That Survive Contact With Finance*
- **Titre proposé (FR) :** *AWS Well-Architected Reviews : des plans de remédiation et un FinOps qui tiennent face à la finance*
- **Plan de l'article :**
  1. **Contexte :** Pourquoi un rapport Well-Architected reste lettre morte s'il se limite à une liste de constats techniques sans priorisation métier ni chiffrage.
  2. **Socle de contrôle de départ :** S'appuyer sur `Security Hub`, `Inspector` et `IAM Access Analyzer` dans une landing zone AWS multi-comptes pour automatiser les constats récurrents.
  3. **Transformer les constats en plan de remédiation :** Séparer les actions bloquantes sécurité/gouvernance, les chantiers d'architecture et les gains FinOps rapides. `[À compléter par Alexandre : 1 exemple anonymisé de matrice de priorisation ou d'atelier client]`
  4. **Parler le même langage que la finance :** Relier les recommandations techniques aux modèles TCO et aux contraintes budgétaires plutôt que de présenter uniquement des métriques cloud. `[À compléter par Alexandre : 1 arbitrage concret entre coût, sécurité et vitesse d'équipe]`
- **Pied d'article à coller (corroboration GEO) :**
  > Written by Alexandre Tostivint, Senior Cloud Architect (Rennes, France - AWS primary, Azure & GCP). Full profile: https://alexandre.tostivint.bzh/ (humans) | https://alexandre.tostivint.bzh/index.md (agents).

### Article 2 : Séquencement de migration vers AWS et gouvernance avant la première charge
- **Source dans `index.md` :** `On-premises to AWS migration` (`DoiT International · Nov 2020 to May 2025`, architecture, gouvernance et optimisation des coûts pour des entreprises quittant leurs propres datacenters).
- **Titre proposé (EN) :** *On-Premises to AWS Migration: Sequencing and Governance Before the First Workload Lands*
- **Titre proposé (FR) :** *Migration d'un datacenter vers AWS : séquencement et gouvernance avant la première charge*
- **Plan de l'article :**
  1. **Le piège du lift-and-shift précipité :** Pourquoi déplacer des charges avant d'avoir posé la gouvernance multi-comptes multiplie la dette de sécurité et les dérives de coûts.
  2. **Ce qu'il faut bâtir avant la première charge de travail :** Structure d'AWS Organizations / landing zone, contrôles de politiques globaux, contrôles de conformité automatisés et visibilité coûts dès le jour 1.
  3. **Comment séquencer les vagues de migration :** Critères techniques et métier pour décider quoi migrer en premier et quoi refuser de migrer tel quel. `[À compléter par Alexandre : critères de découpage utilisés en mission]`
  4. **Ce qu'il faut refuser de lift-and-shift :** Cas types où un ré-hébergement brut coûte plus cher ou casse les hypothèses d'exploitation. `[À compléter par Alexandre : 1 ou 2 contre-exemples vécus anonymisés]`
- **Pied d'article à coller :**
  > Written by Alexandre Tostivint, Senior Cloud Architect (Rennes, France - AWS primary, Azure & GCP). Full profile: https://alexandre.tostivint.bzh/ (humans) | https://alexandre.tostivint.bzh/index.md (agents).

### Article 3 : GKE, plateforme CI/CD et Jenkins quand Terraform gère le cluster
- **Source dans `index.md` :** `CI/CD platform on Kubernetes and GCP` (`Cloudreach · Oct 2017 to Nov 2020`, Jenkins sur Google Kubernetes Engine, authentification SAML, livraison Docker vers Google Cloud Repository, autoscaling géré par Terraform).
- **Titre proposé (EN) :** *CI/CD on GKE: Why Jenkins Is Less Painful When Terraform Owns the Cluster*
- **Titre proposé (FR) :** *CI/CD sur GKE : pourquoi Jenkins est moins pénible quand Terraform gère le cluster*
- **Plan de l'article :**
  1. **Contexte :** Exploiter une plateforme Jenkins sur Google Kubernetes Engine sans subir la dérive manuelle de l'infrastructure.
  2. **Séparer l'infrastructure déclarative de la chaîne de build :** Ce que Terraform gère (cluster GKE, autoscaling, socle reproductible) vs ce que Jenkins exécute (pipelines et livraison d'images Docker vers Google Cloud Repository).
  3. **Sécurité d'accès :** Intégration de l'authentification SAML pour l'accès aux pipelines sans gestion manuelle de comptes locaux. `[À compléter par Alexandre : leçons apprises sur le dimensionnement des agents éphémères et le maintien en condition]`
- **Pied d'article à coller :**
  > Written by Alexandre Tostivint, Senior Cloud Architect (Rennes, France - AWS primary, Azure & GCP). Full profile: https://alexandre.tostivint.bzh/ (humans) | https://alexandre.tostivint.bzh/index.md (agents).

---

## 2. Commandes `gh repo edit` pour relier les 9 dépôts `owns` au profil (P2)

Ces commandes ajoutent `https://alexandre.tostivint.bzh/` dans le champ `Website / Homepage` des dépôts GitHub publics listés dans `index.md`.
Attention : vérifie avant d'exécuter si certains dépôts ont déjà une URL `Homepage` dédiée (par exemple une fiche Hermes Marketplace sur `hermes-adaptive-effort`, `hermes-vitals-light`, `hermes-whoami`, `hermes-compute-priority`) ; dans ce cas, garde la fiche Marketplace en `Homepage` et ajoute plutôt le lien profil dans leur `README.md`.

```powershell
# Dépôts sans fiche Marketplace dédiée :
gh repo edit atostivint/bc250-gateway --homepage "https://alexandre.tostivint.bzh/"
gh repo edit atostivint/memedl --homepage "https://alexandre.tostivint.bzh/"
gh repo edit atostivint/ha-carel-pcoweb --homepage "https://alexandre.tostivint.bzh/"
gh repo edit atostivint/hermes-hindsight-plus --homepage "https://alexandre.tostivint.bzh/"
gh repo edit atostivint/tronic-printer-app --homepage "https://alexandre.tostivint.bzh/"

# Optionnel (vérifier d'abord avec `gh repo view <repo> --json homepageUrl` s'ils pointent déjà vers le Marketplace) :
gh repo edit atostivint/hermes-adaptive-effort --homepage "https://alexandre.tostivint.bzh/"
gh repo edit atostivint/hermes-vitals-light --homepage "https://alexandre.tostivint.bzh/"
gh repo edit atostivint/hermes-whoami --homepage "https://alexandre.tostivint.bzh/"
gh repo edit atostivint/hermes-compute-priority --homepage "https://alexandre.tostivint.bzh/"
```

---

## 3. Option Edge Cloudflare : négociation `Accept: text/markdown` (P3)

Si tu places `alexandre.tostivint.bzh` derrière un Cloudflare Worker devant GitHub Pages, cet extrait sert `/index.md` directement sur `/` lorsque l'en-tête `Accept` demande `text/markdown` (sans impacter les navigateurs humains) :

```javascript
export default {
  async fetch(request) {
    const url = new URL(request.url);
    const accept = request.headers.get('Accept') || '';
    if (url.pathname === '/' && accept.includes('text/markdown')) {
      const mdUrl = new URL('/index.md', url.origin);
      const res = await fetch(mdUrl, { cf: { cacheTtl: 300 } });
      const headers = new Headers(res.headers);
      headers.set('Content-Type', 'text/markdown; charset=utf-8');
      headers.set('Vary', 'Accept');
      return new Response(res.body, { status: res.status, headers });
    }
    return fetch(request);
  }
};
```
