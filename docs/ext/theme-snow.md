# Thème Neige / Hiver XP (`data-theme="snow"`)

Proposition d'un nouveau thème hivernal en CSS pur + chute de neige légère (désactivée automatiquement si `prefers-reduced-motion: reduce`, ou via un toggle).

## Aperçu rapide
- Maquette interactive : [`docs/ext/mockups/theme-snow-preview.html`](mockups/theme-snow-preview.html) (basculer `FR/EN`, `Day Frost / Alpine Night`, `Neige: ON/OFF`).
- Captures headless :
  - Desktop `1370x900` : [`docs/ext/previews/theme-snow-1370.png`](previews/theme-snow-1370.png)
  - Mobile `390x900` : [`docs/ext/previews/theme-snow-390.png`](previews/theme-snow-390.png)

## Contraste WCAG AA+ vérifié (variante Day Frost)
- `--ink` (`#132236`) sur `--panel` (`#ffffff`) : **15.8:1** (AAA)
- `--head` (`#0b2d5c`) sur `--panel` (`#ffffff`) : **13.5:1** (AAA)
- `--dim` (`#3d526b`) sur `--rail` (`#edf4fa`) : **7.1:1** (AAA)
- `--mark` (`#475d75`) sur `--rail` (`#edf4fa`) : **6.0:1** (AA+)
- `--accent` (`#0f4c9a`) sur `--panel` (`#ffffff`) : **8.6:1** (AAA)

## Guide d'intégration pour l'orchestrateur
1. Copier les règles `html[data-theme="snow"]` depuis `docs/ext/themes/snow-theme.css` dans `index.html`, `stats.html` et `projects.html`.
2. Ajouter `'snow'` dans la liste des thèmes autorisés du script inline `<head>` et du sélecteur de thème dans `index.html` / `stats.html`.
3. Ajouter l'entrée "Neige / Snow" dans le sous-menu `Thème` de `#xp-menu`.
4. Aucun asset image externe n'est requis : le ciel hivernal et les reflets glacés sont en CSS pur.
