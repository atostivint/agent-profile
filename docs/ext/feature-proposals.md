# Propositions de features originales (lane ext)

Ces quatre propositions sont pensées pour l'identité Windows XP / Explorer du site tout en apportant une utilité directe aux recruteurs, clients et profils techniques. Elles sont **disjointes** de la file `AT-*` en cours (aucun menu Démarrer global, aucune barre des tâches globale, aucune boîte Exécuter).

---

## 1. XP Role Fit Wizard ("Assistant de compatibilité")

- **Concept** : Une boîte de dialogue style Assistant Windows XP (3 étapes : `< Précédent | Suivant > | Terminer`) accessible depuis la section "Où je me situe" ou une icône bureau. Le visiteur choisit 3 critères (Cloud principal, Localisation / Télétravail, Type de rôle) et obtient un verdict immédiat (Strong fit / Weak fit / Not a fit) basé uniquement sur les règles réelles de `index.md`.
- **Pertinence pro** : Transforme la section statique `Where I fit` en outil d'auto-qualification ludique et mémorable pour un recruteur ou un ESN/client final en 15 secondes.
- **Coût estimé** : Faible (~150 lignes HTML/CSS/JS autonomes, zéro dépendance, zéro appel réseau).
- **Contraintes respectées** : Aucune invention de faits, aucun taux/salaire/date de disponibilité affiché.
- **Maquette interactive** : [`docs/ext/mockups/xp-fit-wizard.html`](mockups/xp-fit-wizard.html).

---

## 2. XP Certificate Viewer (`certmgr.msc` / Propriétés de certificat)

- **Concept** : Au clic sur une certification AWS ou Microsoft dans la section Certifications, ou via un bouton dédié, ouvrir une modale fidèle au dialogue "Propriétés du certificat" de Windows XP (onglets `Général` et `Détails`), affichant l'émetteur, les dates exactes de validité, l'ID de certification et un bouton direct vers l'URL de vérification officielle (`cp.certmetrics.com` / `learn.microsoft.com`).
- **Pertinence pro** : Met en valeur les 6 certifications actives avec une preuve vérifiable en un clic, dans un format nativement Windows XP.
- **Coût estimé** : Faible (~120 lignes HTML/CSS/JS, données lues depuis le DOM ou JSON-LD existant).
- **Contraintes respectées** : Dates et URLs copiées mot pour mot depuis `index.md`.
- **Maquette interactive** : [`docs/ext/mockups/xp-cert-viewer.html`](mockups/xp-cert-viewer.html).

---

## 3. Feuille de style d'impression 1 page ("IE6 Print Preview" / `@media print`)

- **Concept** : Ajouter un bloc `@media print` soigné dans `index.html` qui masque le fond Vortec Space, le chrome IE6, la rail latérale, les icônes bureau et Minos, et formate le contenu en document A4 sobre et lisible (en-tête identité + coordonnées + résumé + expériences + certifications, sans URLs brutes qui débordent), activable via `Ctrl+P` ou `Fichier -> Imprimer`.
- **Pertinence pro** : Les recruteurs et managers impriment ou exportent souvent en PDF une page profil avant un entretien.
- **Coût estimé** : Très faible (~50 lignes de CSS pur dans `index.html`).
- **Contraintes respectées** : Zéro impact sur le rendu écran, zéro nouvelle dépendance.

---

## 4. Quick Search Companion (`Ctrl+K` / `/`)

- **Concept** : Raccourci clavier `Ctrl+K` (ou `/`) ouvrant un petit champ de filtre rapide (ou focalisant `#xp-search` déjà présent dans la barre IE6) pour filtrer en direct les compétences, certifications et projets open source, avec mise en surbrillance et compteur de résultats (`aria-live="polite"`).
- **Pertinence pro** : Permet à un profil technique ou un recruteur cherchant un mot-clé précis (`FinOps`, `Flux`, `Terraform`, `MCP`) de vérifier la présence immédiate sur la page.
- **Coût estimé** : Faible (~60 lignes JS, réutilise `#xp-search` et `#xp-search-status` existants).
- **Contraintes respectées** : Fonctionne dans tous les thèmes (XP Luna, XP sombre, Mandriva KDE 3.5), navigation clavier `Échap` incluse.
