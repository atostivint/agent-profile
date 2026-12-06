# MANIFEST-additions - correctif AT-LANG-1 (branche vibe/at-lang-1-fix)

Deux nouveaux fichiers : de vraies icônes bitmap `.ico` de drapeau, multi-frames
16/32/48, utilisées par le bouton `#desk-lang` à la place des SVG
(`img/flags/*.svg`) qui produisaient le glitch de bord blanche.

## Nouveaux fichiers ajoutes par AT-LANG-1 fix

| fichier | SHA-256 | contenu | source exacte |
|---|---|---|---|
| `img/icons/xp/flag-fr.ico` | `6bd4f66f88a0c2480c2969880d3b4cbd58b5e3212d99bcf9341c14bbe1803ffe` | ICO magic `00 00 01 00`, 3 frames 16x16 / 32x32 / 48x48, 32 bpp, frames PNG, 568 octets | rasterisé depuis `img/flags/fr.svg` du dépôt (lui-même téléchargé depuis Wikimedia Commons, `File:Flag_of_France.svg`, commit `7f8e38b`) |
| `img/icons/xp/flag-us.ico` | `bf02297bde8a44dc9a026f757c3e05567daca2183b540e5eade332d6ef1098f9` | ICO magic `00 00 01 00`, 3 frames 16x16 / 32x32 / 48x48, 32 bpp, frames PNG, 2222 octets | rasterisé depuis `img/flags/us.svg` du dépôt (lui-même téléchargé depuis Wikimedia Commons, `File:Flag_of_the_United_States.svg`, commit `7f8e38b`) |

## Choix de sourcing retenu : option (b), avec justification

L'option (a) (extraction depuis un binaire Windows d'époque authentique du dépôt
`bartekl1/windows-ui-assets`) est **impossible** pour les drapeaux :

- la section `Icons/Windows XP` du dépôt ne contient qu'un seul binaire,
  `shell32.dll` (8 461 312 octets, SHA-256
  `7c201e812138e2b9cbc2aa94e41d5573775d893b8104833a997acc79486d9a3a`, vérifié
  localement) ; aucun `intl.cpl`, `moricons.dll` ni `browseui.dll` n'existe
  nulle part dans le dépôt (arbre git complet listé via l'API GitHub,
  5486 chemins, 2026-12-06) ;
- ce `shell32.dll` XP a été épuisé : les 238 ressources `RT_GROUP_ICON`
  (1484 `RT_ICON`) ont été énumérées, rendues en planches-contact visuelles et
  soumises à des détecteurs programmatiques de drapeau FR (tricolore vertical
  bleu/blanc/rouge) et US (canton bleu + bandes horizontales rouges/blanches) :
  **aucune ressource drapeau pays** (les seuls candidats étaient de faux
  positifs : presse-papiers, écran couleur, etc.) ;
- scan complémentaire des `shell32.dll` Vista / 7 / 8.1 et `imageres.dll` 7 / 8.1
  du même dépôt : aucun drapeau non plus.

Repli donc sur l'option (b) prévue par la tâche : rasterisation des SVG
existants du dépôt `img/flags/fr.svg` et `img/flags/us.svg` (eux-mêmes sourcés
Wikimedia Commons, voir `.orchestrator/decisions.md` entrée 2026-11-28,
commit `7f8e38b`). **Aucun dessin manuel.**

## Pipeline de rasterisation

1. Rendu des SVG à leur résolution native par Chromium headless
   (`chromium-1228/chrome.exe --headless=new --screenshot`) depuis le serveur de
   branche `http://127.0.0.1:8770/` : `fr.svg` -> 900x600, `us.svg` -> 1235x650.
2. Mise à l'échelle LANCZOS puis letterbox centré sur canvas carré transparent
   de 48, 32 et 16 px (le drapeau occupe la largeur, bandes transparentes en
   haut et en bas, comme `object-fit: contain` l'affichait déjà).
3. Encodage ICO multi-frames 16/32/48, frames PNG 32 bpp (même convention que
   `favicon.ico` du dépôt, lui-même un SVG Wikimedia rasterisé en 16/32/48).

Scripts et intermédiaires conservés dans
`C:/Users/elekt/AppData/Local/Temp/xp-icons/_lang1-work/`
(`build_ico.py`, `shots/fr-hi.png`, `shots/us-hi.png`, `frames_*.png`,
`groups.json`, planches `sheet_*.png` du scan shell32).

Copies des deux `.ico` déposées dans le staging
`C:/Users/elekt/AppData/Local/Temp/xp-icons/xp-authentic/`
(SHA-256 identiques après copie).

## Vérifications effectuées

- En-tête ICO lu en brut : `reserved=0, type=1, count=3`, frames 16x16, 32x32,
  48x48, `wBitCount=32`, données PNG (`89 50 4E 47`) pour chaque frame.
- SHA-256 recalculés après écriture dans ce worktree (valeurs ci-dessus).
- HTTP 200 pour chaque fichier servi depuis la racine du dépôt (serveur de
  branche `python3 -m http.server 8770 --bind 127.0.0.1`) :
  `/img/icons/xp/flag-fr.ico` et `/img/icons/xp/flag-us.ico` -> 200.
- `tests.html` : la boucle `deskServed` fetch chaque `<img>` du bureau (drapeau
  `.ico` compris) et exige 200 ; `flagsOk` exige le chemin
  `/img/icons/xp/flag-*.ico` selon la langue affichée, plus aucune bordure et
  aucun fond sur `#desk-lang` et son image.

Licence : drapeaux nationaux en domaine public ; SVG servis depuis
Wikimedia Commons (voir commit `7f8e38b`).
