# Audit Accessibilité, Contraste, SEO et Performance (`index.html`, `stats.html`)

Audit réalisé sur `main` (commit `2ddc878`), sans modification des fichiers lockés par la lane `vibe`. Chaque point inclut la mesure exacte observée et un correctif prêt à appliquer par l'orchestrateur.

---

## 1. Contrastes WCAG AA (mesurés sur les variables CSS de `index.html`)

Calculs selon la luminance relative WCAG 2.1 (`ratio >= 4.5:1` pour texte normal, `>= 3.0:1` pour grand texte / composants UI) :

| Thème | Paire mesurée | Hex | Ratio | Verdict WCAG AA |
| ----- | ------------- | --- | ----- | --------------- |
| `:root` (défaut) | `--ink` sur `--panel` | `#333a43` / `#ffffff` | 11.49:1 | PASS (AAA) |
| `:root` (défaut) | `--dim` sur `--rail` | `#5b6470` / `#f7f8fa` | 5.64:1 | PASS (AA) |
| `:root` (défaut) | `--accent` sur `--rail` | `#1f4fd8` / `#f7f8fa` | 6.24:1 | PASS (AA) |
| `xp` (Luna) | `--ink` sur `--panel` | `#1b1b1b` / `#ffffff` | 17.22:1 | PASS (AAA) |
| `xp` (Luna) | `--dim` sur `--rail` | `#465770` / `#ece9d8` | 6.02:1 | PASS (AA) |
| **`xp` (Luna)** | **`--mark` sur `--rail`** | **`#6b7280` / `#ece9d8`** | **3.96:1** | **FAIL (< 4.5:1)** |
| `xp` (Luna) | `--mark` sur `--panel` | `#6b7280` / `#ffffff` | 4.83:1 | PASS (juste) |
| `kde3` | `--ink` sur `--panel` | `#000000` / `#fefefc` | 20.80:1 | PASS (AAA) |
| `kde3` | `--mark` sur `--rail` | `#5a5a5a` / `#efefef` | 6.00:1 | PASS (AA) |
| `highcontrast` | `--accent` sur `--bg` | `#ffff00` / `#000000` | 19.56:1 | PASS (AAA) |

### Correctif recommandé (1 ligne CSS)
Dans `html[data-theme="xp"]`, passer `--mark` de `#6b7280` à `#535b67` :
- `#535b67` sur `#ece9d8` = **5.53:1** (PASS AA).
- `#535b67` sur `#ffffff` = **6.73:1** (PASS AA).

### Point d'attention visuel : `.desk-lbl` sur fond Vortec Space
Les libellés d'icônes bureau (`.desk-lbl`) sont en blanc avec `text-shadow` sur `vortec-space.jpg` (bleu vif/noir). Pour garantir la lisibilité même au-dessus des zones claires du faisceau bleu, ajouter une ombre portée double ou un léger halo sombre derrière le texte au focus/survol (`text-shadow: 0 1px 2px #000, 0 0 4px rgba(0,0,0,.85)`).

---

## 2. Images : attributs HTML et poids

Inspection des 70 balises `<img>` dans `index.html` :
- `alt=` manquant : **0** (très bien, toutes les icônes décoratives ont `alt=""`).
- `width=` ou `height=` manquant : **12** balises (risque mineur de CLS si non dimensionnées en CSS). Ajouter `width` et `height` explicites sur ces 12 balises.
- `loading="lazy"` manquant : **52** balises (acceptable pour les petites icônes locales < 3 Ko, utile à conserver sur les vignettes de projets déjà en `loading="lazy"`).
- **Poids des PNG** : traité dans la branche disjointe `ext/perf-images` (-444 364 octets au total sur `spritesheet.png`, `azure_logo.png` et `aws_logo.png`).

---

## 3. ARIA, landmarks et clavier

- `main` : 1 (`#main-content`, avec `tabindex="-1"` pour le skip link, conforme).
- `h1` : 2 dans le DOM (1 par couche de langue EN/FR). La couche inactive porte l'attribut HTML `hidden`, ce qui la retire de l'arbre d'accessibilité.
- `nav` : 2 (`nav.rail` / tiroir + `nav#desk`). Chaque `<nav>` devrait porter un `aria-label` distinct (ex. `aria-label="Section navigation"` / `aria-label="Desktop shortcuts"`) pour que les lecteurs d'écran les différencient dans la liste des landmarks.
- **Minos assistant (`#minos-assistant`)** : `role="dialog"`, `role="radiogroup"` et `role="radio"` bien structurés avec `aria-describedby="minos-assistant-prompt"`.

---

## 4. SEO / Open Graph / JSON-LD

1. **`hreflang="x-default"` manquant** dans `<head>` de `index.html` :
   Actuellement :
   ```html
   <link rel="alternate" hreflang="en" href="https://alexandre.tostivint.bzh/" />
   <link rel="alternate" hreflang="fr" href="https://alexandre.tostivint.bzh/?lang=fr" />
   ```
   Ajouter :
   ```html
   <link rel="alternate" hreflang="x-default" href="https://alexandre.tostivint.bzh/" />
   ```
2. **Meta `theme-color`** : absent. Ajouter `<meta name="theme-color" content="#0054e3" />` (bleu Luna XP par défaut, cohérent avec `data-theme="xp"`).
3. **JSON-LD `@graph`** : déjà très complet (`Person`, `ProfilePage`, `WebSite`, `FAQPage`, `alumniOf` Wikidata, `hasCredential`, `owns`). Penser à maintenir `dateModified` aligné sur le dernier commit de contenu de `index.md` lors des mises à jour futures.
