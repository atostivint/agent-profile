# MANIFEST - images de la fenetre Projets (depots atostivint/*, AT-PROJ-3 et AT-PROJ-5)

Le volet droit de la fenetre Projets affiche, en haut, l'image header que le depot
GitHub publie lui-meme. Chaque image ci-dessous est un fichier reel du depot
`atostivint/<projet>`, telecharge a l'URL indiquee, puis redimensionne a 640 px de
large au plus et reencode en WebP qualite 82 (aucune retouche de contenu, aucun
pixel invente). Les onze autres depots ne publient pas d'image header : le volet
droit y affiche la grande icone du projet.

## Images header (sept depots)

| Projet | Fichier servi | Dimensions | Octets | SHA-256 du fichier servi |
| ------ | ------------- | ---------- | ------ | ------------------------ |
| hermes-adaptive-effort | `img/projects/headers/hermes-adaptive-effort.webp` | 640x320 | 10410 | `35f451d470641bc1dc5610a24a9799547efb57cc7bcb89bea627c2c11d7e5adc` |
| hermes-vitals-light | `img/projects/headers/hermes-vitals-light.webp` | 640x360 | 4896 | `ecd8c42043acbba6e0bafaf2b7c758dfcc8a46ff88a7b99809bd498fae2930f1` |
| hermes-whoami | `img/projects/headers/hermes-whoami.webp` | 640x360 | 3800 | `1af6dc830f7cc61ce1811d074a43dc68ab75307b70b18719fd97d290cf038559` |
| hermes-compute-priority | `img/projects/headers/hermes-compute-priority.webp` | 640x320 | 17498 | `56fac5d331e72c5b5f5ba40373ca7e908ddc356121cd3325aa6aadcc10883877` |
| tronic-printer-app | `img/projects/headers/tronic-printer-app.webp` | 640x510 | 23178 | `83d54adc31d9417ef7a4c503b3d212129f56b70fdde5eac7cd41f37b27de5699` |
| offpeak | `img/projects/headers/offpeak.webp` | 640x320 | 7272 | `ea558dc4ae8da3680856af8e55ef675577e0788ddf47e0d7cb44d69e958125c5` |
| busybar-apps-dev | `img/projects/headers/busybar-apps-dev.webp` | 640x168 | 8414 | `46ef06d78182d6fbfb426325a23b748d1477794f0787fc05181c506d43dd362d` |

## Sources exactes (originaux des depots)

Les cinq premieres lignes ont ete telechargees le 2026-12-06 (AT-PROJ-3), les deux
dernieres le 2026-12-07 (AT-PROJ-5). Toutes repondent en HTTP 200.

| Projet | Chemin dans le depot | URL source (HTTP 200) | Original | Dimensions | SHA-256 de l'original |
| ------ | -------------------- | --------------------- | -------- | ---------- | --------------------- |
| hermes-adaptive-effort | `assets/illustrations/plugin-card-2x1@2x.png` | `https://raw.githubusercontent.com/atostivint/hermes-adaptive-effort/master/assets/illustrations/plugin-card-2x1@2x.png` | PNG 298127 o | 3200x1600 | `f7fc0091f5071434370b9488b757ca469dc8913dffe71c4994c0379a09f90552` |
| hermes-vitals-light | `assets/mockups/vitals-light.png` | `https://raw.githubusercontent.com/atostivint/hermes-vitals-light/master/assets/mockups/vitals-light.png` | PNG 87001 o | 3200x1800 | `94466a52d25fe09dc4c495bbe50838ca3be152fc2c7cbd420fe6b036e5c3a5ac` |
| hermes-whoami | `docs/hero.png` | `https://raw.githubusercontent.com/atostivint/hermes-whoami/master/docs/hero.png` | PNG 657672 o | 3200x1800 | `147b3889a8f9a58820425aecb52317bc8d2667c481ae78e5c0e85cf13c189cee` |
| hermes-compute-priority | `docs/images/banner.png` | `https://raw.githubusercontent.com/atostivint/hermes-compute-priority/master/docs/images/banner.png` | PNG 47303 o | 1200x600 | `26f27356211a50aa7df840844800cd1845e8c4c09936aa22adf6ce9f84a2daa4` |
| tronic-printer-app | `docs/img/app-receipt.png` | `https://raw.githubusercontent.com/atostivint/tronic-printer-app/master/docs/img/app-receipt.png` | PNG 76436 o | 1200x956 | `a3e5049cbb2c4c018636ce3702b48ddb686e74c05d04afa9ec7ca5abf7698ae6` |
| offpeak | `docs/banner.png` | `https://raw.githubusercontent.com/atostivint/offpeak/main/docs/banner.png` | PNG 31042 o | 1200x600 | `711245844d4358053408a4ddacd7bcfdd0b8cf3b2320a41f6a322924bf59f19e` |
| busybar-apps-dev | `docs/banner.png` | `https://raw.githubusercontent.com/atostivint/busybar-apps-dev/master/docs/banner.png` | PNG 183450 o | 1600x420 | `2957505d7961104b7249ea83d6c35fc04bafb5d86b075c5ad5315835ada0baaa` |

## Icones des projets (vingt-deux fichiers servis)

Chaque entree de la fenetre Projets affiche l'icone du projet, en 32x32 depuis un
fichier de 64x64. Deux des neuf projets ajoutes par AT-PROJ-5 publient leur propre
icone : elle est telechargee, recadree au centre quand elle n'est pas carree, puis
ramenee a 64x64 (aucun pixel invente). Les sept autres ne publient aucune image
utilisable a cette taille, leur icone est donc dessinee pour cette page.

| Projet | Fichier servi | Dimensions | Octets | SHA-256 du fichier servi | Origine |
| ------ | ------------- | ---------- | ------ | ------------------------ | ------- |
| offpeak | `img/projects/offpeak.png` | 64x64 | 2303 | `aaa9e1632b12680f47c7ff66d77f4faa6ab3a4e1410a5652f75245336cc072c0` | icone du depot, reduite |
| busybar-apps-dev | `img/projects/busybar-apps-dev.png` | 64x64 | 4729 | `60f5a793d5f99f5f23a9b92c43e3f0908e3576a284c2cfffa375249c8f6bdb0d` | icone du depot, reduite |
| opencode-new-session | `img/projects/opencode-new-session.svg` | 64x64 | 683 | `957e058b76b1422044c8fea13ccf0afed95c4bad7d5e7dfeeb46f0f0e5eebd47` | dessinee |
| bc250-ansible | `img/projects/bc250-ansible.svg` | 64x64 | 650 | `d41ee0099da42331ca5887d0b3c1eeed962373f3c6f69525adf4448909119ea0` | dessinee |
| hermes-model-presets | `img/projects/hermes-model-presets.svg` | 64x64 | 723 | `16198235ee0bae7fa155c970829723bc80ffb3c00d2fbf37ab5c4a10d685e654` | dessinee |
| opencode-model-presets | `img/projects/opencode-model-presets.svg` | 64x64 | 611 | `e717f9239f3906dc032280139639e17ff4b5ab7b2dc1ab341f35120e6253b61d` | dessinee |
| hermes-plugin-lanes | `img/projects/hermes-plugin-lanes.svg` | 64x64 | 715 | `80b02ea763f8841c0da3747822a559b57fdcf9bf97f1f626bad872c54e7d3521` | dessinee |
| opencode-a2a | `img/projects/opencode-a2a.svg` | 64x64 | 621 | `729a8f6cc9f71397ee4009137deda447f6c674dba5d44fe45e776266a0bcb362` | dessinee |
| busybar-halloween-clock | `img/projects/busybar-halloween-clock.svg` | 64x64 | 993 | `ffd1789e3cf136e06f4302757fbbea08ffd0c07b468ce1b79537d7342b9ed3ba` | dessinee |

Sources des deux icones telechargees, HTTP 200 verifie le 2026-12-07 :

| Projet | Chemin dans le depot | URL source (HTTP 200) | Original | Dimensions | SHA-256 de l'original |
| ------ | -------------------- | --------------------- | -------- | ---------- | --------------------- |
| offpeak | `docs/icon.png` | `https://raw.githubusercontent.com/atostivint/offpeak/main/docs/icon.png` | PNG 7077 o | 512x512 | `bbc6c3dc92d2bb238a70a6fbebcc57c2714c7e9d9b7dc25b0f7a61ca8748aa0a` |
| busybar-apps-dev | `docs/icons/icon-96.png` | `https://raw.githubusercontent.com/atostivint/busybar-apps-dev/master/docs/icons/icon-96.png` | PNG 8146 o | 96x96 | `b650c6f32a6ad7cc18e04c91338c8b3ee28694bf624e82f86c5d369b0a90374d` |

## Pourquoi ces sept images header

- `hermes-compute-priority` publie `docs/images/banner.png`, un vrai bandeau, et l'ouvre
  en tete de son README.
- `hermes-whoami` publie `docs/hero.png`, l'image hero de son README.
- `hermes-adaptive-effort` publie la carte 2:1 de sa fiche marketplace dans
  `assets/illustrations/plugin-card-2x1@2x.png`.
- `offpeak` ouvre son README sur `docs/banner.png` et publie aussi `docs/icon.png`.
- `busybar-apps-dev` publie un bandeau `docs/banner.png` (1600x420) et un jeu
  d'icones `docs/icons/icon-16.png` a `icon-512.png` ; la version 96 px sert d'icone.
- `hermes-vitals-light` et `tronic-printer-app` n'ont pas de bandeau : leur README
  s'ouvre sur leur visuel de demonstration, `assets/mockups/vitals-light.png` et
  `docs/img/app-receipt.png`, qui servent donc d'image header.

## Pourquoi sept icones dessinees

Ces sept depots ne publient aucune image au format exploitable :

- `opencode-new-session`, `bc250-ansible`, `hermes-model-presets`,
  `opencode-model-presets`, `hermes-plugin-lanes` et `opencode-a2a` ne publient ni
  icone ni image : l'arbre Git du depot ne contient que du README et du code, et
  leur eventuelle icone locale (`assets/icon.png`) n'est pas suivie par Git, donc
  pas servie par GitHub.
- `busybar-halloween-clock` publie deux bitmaps d'ecran de l'appareil,
  `src/appmeta/icon_front_8x8.png` (8x8) et `src/appmeta/icon_back_11x11.png`
  (11x11). Affiches en 32x32, ils ne montrent rien : l'icone de la fenetre est donc
  dessinee, comme les huit SVG deja servis pour les neuf premiers projets.

Aucune de ces sept icones ne porte d'information sur Alexandre ou sur le contenu du
depot : ce sont des reperes visuels, au meme format que les icones deja en place
(64x64, fond arrondi, `role="img"` et `aria-label`).

## Verification

Les vingt-deux fichiers servis repondent en HTTP 200 depuis ce depot, et les
assertions de `tests.html` recomptent les icones des nouveaux projets ainsi que les
deux images header ajoutees. URL et SHA-256 des originaux ci-dessus, SHA-256 des
fichiers servis dans les deux premiers tableaux.
