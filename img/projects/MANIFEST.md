# MANIFEST - images header des depots atostivint/* (fenetre Projets, AT-PROJ-3)

Le volet droit de la fenetre Projets affiche, en haut, l'image header que le depot
GitHub publie lui-meme. Chaque image ci-dessous est un fichier reel du depot
`atostivint/<projet>`, telecharge a l'URL indiquee le 2026-12-06, puis redimensionne
a 640 px de large au plus et reencode en WebP qualite 82 (aucune retouche de contenu,
aucun pixel invente). Les quatre autres depots ne publient pas d'image header (seulement
`docs/icon.svg`, leur icone) : le volet droit y affiche la grande icone du projet.

| Projet | Fichier servi | Dimensions | Octets | SHA-256 du fichier servi |
| ------ | ------------- | ---------- | ------ | ------------------------ |
| hermes-adaptive-effort | `img/projects/headers/hermes-adaptive-effort.webp` | 640x320 | 10410 | `35f451d470641bc1dc5610a24a9799547efb57cc7bcb89bea627c2c11d7e5adc` |
| hermes-vitals-light | `img/projects/headers/hermes-vitals-light.webp` | 640x360 | 4896 | `ecd8c42043acbba6e0bafaf2b7c758dfcc8a46ff88a7b99809bd498fae2930f1` |
| hermes-whoami | `img/projects/headers/hermes-whoami.webp` | 640x360 | 3800 | `1af6dc830f7cc61ce1811d074a43dc68ab75307b70b18719fd97d290cf038559` |
| hermes-compute-priority | `img/projects/headers/hermes-compute-priority.webp` | 640x320 | 17498 | `56fac5d331e72c5b5f5ba40373ca7e908ddc356121cd3325aa6aadcc10883877` |
| tronic-printer-app | `img/projects/headers/tronic-printer-app.webp` | 640x510 | 23178 | `83d54adc31d9417ef7a4c503b3d212129f56b70fdde5eac7cd41f37b27de5699` |

## Sources exactes (originaux des depots)

| Projet | Chemin dans le depot | URL source (HTTP 200) | Original | Dimensions | SHA-256 de l'original |
| ------ | -------------------- | --------------------- | -------- | ---------- | --------------------- |
| hermes-adaptive-effort | `assets/illustrations/plugin-card-2x1@2x.png` | `https://raw.githubusercontent.com/atostivint/hermes-adaptive-effort/master/assets/illustrations/plugin-card-2x1@2x.png` | PNG 298127 o | 3200x1600 | `f7fc0091f5071434370b9488b757ca469dc8913dffe71c4994c0379a09f90552` |
| hermes-vitals-light | `assets/mockups/vitals-light.png` | `https://raw.githubusercontent.com/atostivint/hermes-vitals-light/master/assets/mockups/vitals-light.png` | PNG 87001 o | 3200x1800 | `94466a52d25fe09dc4c495bbe50838ca3be152fc2c7cbd420fe6b036e5c3a5ac` |
| hermes-whoami | `docs/hero.png` | `https://raw.githubusercontent.com/atostivint/hermes-whoami/master/docs/hero.png` | PNG 657672 o | 3200x1800 | `147b3889a8f9a58820425aecb52317bc8d2667c481ae78e5c0e85cf13c189cee` |
| hermes-compute-priority | `docs/images/banner.png` | `https://raw.githubusercontent.com/atostivint/hermes-compute-priority/master/docs/images/banner.png` | PNG 47303 o | 1200x600 | `26f27356211a50aa7df840844800cd1845e8c4c09936aa22adf6ce9f84a2daa4` |
| tronic-printer-app | `docs/img/app-receipt.png` | `https://raw.githubusercontent.com/atostivint/tronic-printer-app/master/docs/img/app-receipt.png` | PNG 76436 o | 1200x956 | `a3e5049cbb2c4c018636ce3702b48ddb686e74c05d04afa9ec7ca5abf7698ae6` |

## Pourquoi ces cinq-la

- `hermes-compute-priority` publie `docs/images/banner.png`, un vrai bandeau, et l'ouvre
  en tete de son README.
- `hermes-whoami` publie `docs/hero.png`, l'image hero de son README.
- `hermes-adaptive-effort` publie la carte 2:1 de sa fiche marketplace dans
  `assets/illustrations/plugin-card-2x1@2x.png`.
- `hermes-vitals-light` et `tronic-printer-app` n'ont pas de bandeau : leur README
  s'ouvre sur leur visuel de demonstration, `assets/mockups/vitals-light.png` et
  `docs/img/app-receipt.png`, qui servent donc d'image header.
- `bc250-gateway`, `memedl`, `ha-carel-pcoweb` et `hermes-hindsight-plus` ne publient
  aucune image header, seulement `docs/icon.svg` : la fenetre affiche leur icone en
  grand, sans rien fabriquer.

Verification : les cinq fichiers servis repondent en HTTP 200 depuis ce depot, et
l'assertion de `tests.html` les recompte. URL et SHA-256 des originaux ci-dessus,
SHA-256 des fichiers servis dans le premier tableau.
