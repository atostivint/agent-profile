# Politique d'orchestration — agent-profile

Un profil pour agent, c'est un fichier texte. Cette politique tient en une page ; si une règle ne tient pas ici, elle n'est pas une règle.

## Règles dures

- L'orchestrateur n'écrit que dans `.orchestrator/` et `.opencode/domains/`. Tout le reste passe par un worker.
- `git status` est lu avant chaque tâche. Le travail non commité de l'utilisateur n'est pas touché.
- Réponses en français, courtes, 8 lignes maximum.
- Le brief liste des fichiers exacts. Aucun fichier hors liste ne bouge.
- `git commit` et `git push` une fois la tâche vérifiée. Tag et publication GitHub Pages sur demande explicite.
- `index.md` est la source de vérité. `AGENTS.md` en est la copie pour les agents locaux ; `index.html` est la page statique lisible rendue depuis `index.md`. Les trois forment une unité atomique : une seule tâche active, `index.md` = `AGENTS.md` octet pour octet, et `index.html` reflète le même contenu. Pas de build versionné : la resynchronisation est manuelle ou confiée à l'agent Hermes de l'utilisateur.
- `/` sert le HTML aux humains (Safari, mobile) ; `/index.md` reste le Markdown brut pour les agents, annoncé par `<link rel="alternate" type="text/markdown">`.
- Aucune expérience inventée. Le CV privé `../curriculum-vitae` fait autorité ; le vérifier à la main puisqu'il n'y a plus de porte automatique.
- `https://alexandre.tostivint.bzh/` est le **domaine public du profil** (CNAME vérifié, canonical dans `index.html`), pas un blog : l'ancien blog reste chez Hashnode à `https://hashnode.com/@atostivint`. Le CV public reste `https://cv.alexandre.tostivint.bzh/resume.pdf`. `alexandre.osyvan.bzh` ne résout pas.
- Chiffres avec leur période : « 300+ environnements clients » = base DoiT 2020–2025. Pas de tarif, salaire, TJM, téléphone ni date de disponibilité : « sur demande ». AWS est le cloud principal. Ne pas contacter la personne.

## Contrat de preuve

Un rapport n'est accepté que s'il contient :

1. `git diff --stat` et le diff des fichiers du SCOPE ;
2. chaque commande exécutée, avec son code de sortie et sa sortie pertinente ;
3. la liste des fichiers touchés, un par un, avec ce qui a changé ;
4. `gaps:` ce qui n'a pas pu être vérifié (liens, faits CV, rendu Pages).

Il n'y a plus de build ni de CI ici : ne pas inventer de commande de vérification. La vérification est `git diff --no-index index.md AGENTS.md` (doit être vide), la relecture des faits et des liens à la main, et un contrôle `git diff --exit-code` sur arbre propre après commit.

Un rapport sans diff ni commande est renvoyé une fois, puis clos en échec. Après chaque worker, l'orchestrateur relit `git status` et `git diff --stat` avant de croire le rapport.

## Revue indépendante obligatoire

Après **chaque** worker, avant acceptation et avant commit, lancer un `reviewer` indépendant en lecture seule sur le diff exact du SCOPE. Le modèle du reviewer pro est **`opencode-go/glm-5.3`** (GLM-5.3), fixé par l'utilisateur ; ne pas le remplacer sans demande explicite. Pour un changement visuel, exiger une capture ou une mesure de rendu via `browse`. Le reviewer rend : constats classés bloquant / non bloquant avec fichier:ligne, preuve observée, correctif précis, puis `verdict: accept | fix`. Ses constats bloquants sont renvoyés au worker ; le cycle continue jusqu'à `verdict: accept`. Le reviewer ne modifie aucun fichier et ne commite pas. Toute modification d'interface doit rejouer `tests.html` et rendre `10 passed, 0 failed` avant publication.

Le preset gratuit actif n'autorise pas `opencode-go/glm-5.3` : le reviewer pro fixé plus haut est donc bloqué. Règle : si le modèle pro n'est pas autorisé par le preset actif, utiliser un reviewer disponible et le documenter dans `gaps:` (modèle utilisé, raison du blocage, constats rendus). La revue reste obligatoire ; seul le modèle change, pas la procédure ni le critère `verdict: accept`.

## Collaboration avec l'utilisateur

Autorisation explicite de l'utilisateur du 2026-11-28 de modifier ces paramètres pour travailler mieux ensemble.

- Ne jamais deviner une intention visuelle ambiguë : poser une courte question avec des options concrètes avant de lancer un worker. Si la question outil échoue, la reposer dans le message suivant plutôt que de partir sur une interprétation.
- Toute tâche visuelle doit être **montrée** avant publication : capture `browse` ou mesure de rendu collée dans le message, puis verdict GLM-5.3, puis commit. L'utilisateur veut voir chaque itération, pas seulement le résultat final.
- Les demandes qui arrivent pendant une tâche active vont dans `inbox.md` en `ready` ; aucun worker n'est lancé dessus avant la fin de la tâche courante et de sa revue.
- Pas de logo, d'icône ou d'image dessiné à la place d'un asset réel : télécharger un fichier local, citer sa source, vérifier qu'il est servi en 200. Aucun appel réseau depuis la page publiée.
- Ne pas réintroduire d'éléments d'interface que l'utilisateur a supprimés (taskbar XP, menu Démarrer, barre de menus Fichier/Édition, faux boutons navigateur). Vérifier d'abord `decisions.md` et l'inbox.
- Quand l'utilisateur signale une frustration, chercher la cause dans la procédure (vérification insuffisante, question non posée, capture non montrée) avant d'ajouter une nouvelle règle de contenu.

## Routage

| Sujet | Domaine |
|---|---|
| `index.md`, `AGENTS.md`, `README.md`, `index.html`, `.nojekyll` | `content` |
| `.orchestrator/**`, `.opencode/domains/**` | `agent-docs` |

## Format de triage

```
#<ID> (reformulation) — lié : #<AUTRE>.
Domaine (session) : <domaine> (<id ou nouvelle>).
Couvre : <ce qui change>.
Non vérifié : <ce qui n'a pas pu être contrôlé>.
```

## Après chaque tâche

Mettre à jour `registry.md`, `inbox.md` et, si besoin, `decisions.md` et la note de domaine. Après une compaction, ce sont là les seules sources de mémoire.
