# Registry — agent-profile

Deux domaines. `session` est le `sessionID` rendu par l'outil subagent : le repasser au worker suivant pour garder le contexte, en ouvrir un neuf si le fournisseur bloque ou si le contexte ne correspond plus.

| domain | session | last item | files in play | status |
|---|---|---|---|---|
| content | ses_dd1bffc3effePsvoGAqVi6clO4 | GEO-3 passe GEO P1/P2 (robots, llms.txt, JSON-LD, DOM) | `robots.txt`, `llms.txt`, `sitemap.xml`, `index.html`, `tests.html` | done |
| agent-docs | ses_dd66ab719ffe1KHvfwzWzlfS0I | GEO-4 trames Hashnode et checklists P2/P3 | `.orchestrator/hashnode-drafts.md` | done |

## Historique des sessions

- `ses_e197da042ffeNtGBy95KR2mI6q` — scaffolding initial, deux réponses bloquées. Morte.
- `ses_e197807efffehZ6UR7McNydL21` — correctifs du scaffolding, appliqués malgré les blocages.
- `ses_e19768117ffe0HPWIIw2SwSPaU` — reviewer, lecture seule, réutilisable.
- `ses_e196c61d3ffe2fLevsmIcMwHzp` — CI-1, workflow supprimé depuis. Morte.
- `ses_e1966539affeAMf700bj0rCssA` — SIMP-1, retrait de la mécanique.
- `ses_de2746c98ffex4N4QclVVTm7UB` — HOME-1, accueil pleine largeur, pastilles, handshake. Réutilisable pour `content`.
- `ses_de26f9f1fffeJ7zTgEDuH8DiQm` — reviewer historique, lecture seule.
- `ses_ddce728dfffe7WEMbN6qIUhEVa` — reviewer indépendant post-worker (modèle pro GPT-6 Luna pour la première passe), lecture seule. Modèle fixé depuis : `opencode-go/glm-5.3`.

Règle ajoutée : un reviewer indépendant passe après **chaque** worker avant acceptation/commit (voir `POLICY.md`). Le modèle configuré ici est gratuit, donc pas de réutilisation de session pour économiser un cache : ouvrir un reviewer neuf à chaque item.

## Règles

- Un seul item actif par domaine, les autres attendent dans `inbox.md`.
- Mettre la ligne à jour avant de répondre à l'utilisateur.
- Après une compaction, ce tableau et l'inbox sont la mémoire : les relire en premier.
