# Copywriting FR/EN : propositions de réécriture naturelle

Ce document propose des améliorations de ton pour les sections visibles de `index.html` (couches FR et EN).
Objectifs :
- Sonner humain et direct, sans tournures "générées par IA" ni jargon creux.
- Rester 100 % fidèle aux faits de `index.md` (aucun chiffre, client, taux, salaire ou date de disponibilité inventé).
- Conserver les périodes associées aux chiffres (ex. 300+ environnements chez DoiT entre 2020 et 2025).
- Respecter la règle zéro ponctuation interdite (pas de tirets cadratins/demi-cadratins, points de suspension ou guillemets typographiques).

---

## 1. Hero / Intro (paragraphes 2 et 3)

### Constat actuel
- **FR** : "Mon objectif est d'aligner les besoins et contraintes métier sur les bonnes technologies, pour permettre aux équipes d'innover sans obstacle."
  -> Formulation un peu générique ("innover sans obstacle" fait brochure corporate).
- **FR** : "Je recherche un poste d'architecte senior pour mettre en œuvre les technologies de demain que je maîtrise déjà : DevOps, systèmes agentiques (MCP, RAG) et développement assisté par IA."
  -> "les technologies de demain que je maîtrise déjà" sonne un peu grandiloquent.
- **EN** : "My goal is to align business needs and constraints with the right technology so teams can innovate without friction." / "building tomorrow's technologies with expertise I already have" -> même effet.

### Propositions
- **FR (naturel, ancré terrain)** :
  > Mon rôle : choisir des architectures qui tiennent la route face aux contraintes métier, de sécurité et de budget, pour que les équipes livrent sans friction.
  >
  > Je cherche un poste d'architecte senior (cloud, plateforme ou solution) autour de ce que je construis au quotidien : DevOps, systèmes agentiques (MCP, RAG) et outillage IA. Basé à Rennes, je suis ouvert aux postes hybrides ou en télétravail sur Rennes et Paris.
- **EN (concise, matter-of-fact)** :
  > My job is to match business, security and budget constraints with practical architecture so engineering teams can ship without friction.
  >
  > I am looking for a senior architect role (cloud, platform or solution) focused on what I already build and run: DevOps, agentic systems (MCP, RAG) and AI-assisted tooling. Based in Rennes, I am open to hybrid or remote roles in Rennes and Paris.

---

## 2. Missions (intro + intitulés)

### Constat actuel
- La section `Missions` liste 5 offres factuelles, mais l'accroche "I can help with the following, based on work already described below and on my CV:" / équivalent FR est un peu administrative.

### Propositions
- **FR** : "Concrètement, voici ce que je sais livrer, sur la base de mes réalisations ci-dessous et de mon CV :"
- **EN** : "In practice, here is where I can step in, based on the work below and my CV:"

---

## 3. Selected work / Projets sélectionnés (encadrés "Ask me about")

### Constat actuel
Les encadrés "Ask me about" ont déjà un bon ton direct (notamment "why Jenkins is less painful when Terraform owns the cluster"). Quelques formulations peuvent être encore plus nettes en FR :
- **FR** : "Les plans de remédiation Well-Architected, et le FinOps qui résiste à une discussion avec la direction financière." (très bien, à garder tel quel).
- **FR (Migration)** : si le mot "datacenter" est utilisé, préférer "hors de leurs datacenters" ou "sortie de datacenter" plutôt que des tournures passives.

---

## 4. Where I fit / Où je me situe

### Constat actuel
Le ton franc ("Blunt fit check") fonctionne très bien. Pour le rendre encore plus lisible par un recruteur en 10 secondes :
- **FR intro** : "En clair : là où je suis pertinent, là où il faut en discuter, et là où je ne suis pas le bon profil."
- **EN intro** : "In short: where I am a strong match, where we should talk it through, and where I am not the right fit."

---

## 5. Contact & Disponibilité

### Constat actuel
- **FR** : "Ouvert aux postes d'architecte et de tech lead, ainsi qu'aux missions de conseil. Demandez-moi ma situation actuelle, mon préavis et ma date de disponibilité."
  -> Très clair et conforme aux règles (aucune date ni tarif avancé).
- **Proposition d'allègement du bloc "Si vous recrutez"** :
  - **FR** : "Pour gagner du temps dès le premier message, merci d'indiquer : 1. Le poste, le périmètre, et s'il s'agit d'un recrutement direct ou en cabinet. 2. La politique de télétravail et le lieu (pas de mobilité hors de France). 3. La fourchette de rémunération. 4. Le nom du client final le cas échéant."
  - **EN** : "To save time on both sides, please include in your first message: 1. The role, scope, and whether it is direct or via an agency. 2. Remote policy and location (no relocation outside France). 3. The salary range. 4. The end client name, if applicable."

---

## 6. Bulle Assistant Minos (thème XP)

### Constat actuel (`index.html`)
- **EN** : "It looks like you're reading a cloud architect profile. Need help?"
- **FR** : "On dirait que vous lisez le profil d'un architecte cloud. Besoin d'aide ?"

### Propositions (clin d'œil Clippy plus vif, tout en restant pro)
- **EN** : "It looks like you're evaluating a cloud architect. Want to jump straight to:"
- **FR** : "On dirait que vous évaluez un profil d'architecte cloud. Aller directement vers :"

Options associées (inchangées) : `Missions` / `Projets` / `Contact`.

---

## 7. Pied de page (estampille)

### Constat actuel
- `Last updated: 2026-11-28 · Commit: b0d9091 · alexandre.tostivint.bzh/index.md`
- Aucune retouche nécessaire sur la forme ; conserver le lien vers `stats.html` ("Propriétés du système" / "System Properties") tel que vérifié par `tests.html`.
