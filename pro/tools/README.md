# Outils du skin Pro

Rien de ce dossier n est charge par `index.html` (la page Pro, racine du site). Ces fichiers servent à
rejouer les mesures et les prises du skin, pas à faire fonctionner la page.

## Captures

`captures.mjs` reprend les vingt-cinq vues du skin : FR et EN en 360 et 1440,
clair et sombre, la boîte du mode ouverte, le mode Administrateur, l'explorateur
et l'en-tête. Chaque prise attend `document.fonts.ready` et vérifie que les trois
faces sont chargées avant de fotografier : Space Grotesk et OpenMono ne sont pas
des fontes système, une prise trop tôt montre un repli et ferait conclure à une
différence qui n'existe pas.

```sh
# 1. une dépendance, hors du dépôt (le dépôt n'a pas de package.json)
npm install --prefix "$TEMP/ap-outils" puppeteer-core@23

# 2. un serveur local sur la racine du dépôt
(cd . && python -m http.server 9352 --bind 127.0.0.1 &)

# 3. les prises, puis le manifeste
BASE=http://127.0.0.1:9352/index.html \
CHROME="/chemin/vers/chrome.exe" \
NODE_PATH="$TEMP/ap-outils/node_modules" \
OUT=./captures \
node pro/tools/captures.mjs
```

Le script écrit ses images et un `skinpro-captures.json` à côté, avec le poids et
le sha256 de chacune. Il sort en code 1 si une face manque, plutôt que de livrer
une prise trompeuse.

`captures-manifest.json` est le manifeste de référence, refait sur l'arbre de la
carte #54, base `fa1cc94` : les vingt-cinq prises, le poids et le sha256 de
chacune, et l'empreinte sha256 de chaque source de la page (`index.html`,
`pro/pro.css`, `pro/pro.js`, les sept paires `css` et `js` de la table de
`pro/MODULES.md`, `img/profile.jpg`). Une carte qui peint recalcule ce manifeste
dans son commit ; une empreinte qui ne correspond plus dit que la référence n'est
plus la sienne.

La carte #54 en a trouvé quatre périmées sur dix-huit, pas trois : `index.html`,
`pro/pro.css` et `pro/pro.js` depuis #49 et #43, et `pro/js/domains.js` depuis #50
qui a réécrit une écriture par geste dans la région vivante. Les prises ont été
refaites deux fois, sur `72502b1` puis sur `fa1cc94` quand #63, arrivée sur main
pendant la carte, a redéplacé `pro/pro.css` et `pro/pro.js` : un manifeste ne vaut
que pour l'arbre de son commit, et une carte fusionnée après la sienne le périme.
Elles ne sont pas recopiées, et deux d'entre elles sortent identiques octet pour
octet : `skinpro-hero-fr-1440-clair` et `skinpro-hero-fr-1440-sombre`. C'est une
observation, pas une correction. Depuis #43 le thème est mémorisé et posé en sombre
par défaut, alors que `captures.mjs` ne pilote que `prefers-color-scheme` ; les vues
pleine page et la modale diffèrent encore, la bande du hero non. Faire basculer les
prises claires par le thème stocké est un changement de `captures.mjs`, hors du
périmètre de cette carte, et il est laissé en l'état plutôt que masqué.

Ce fichier disait auparavant que les vingt-cinq prises du commit `bf4703f` ne
changeaient aucun pixel. C'était vrai tant que les slots étaient vides, et faux
dès la première carte qui peint : sept cartes peignent désormais (#27, #28, #32,
#33, #34 par son seul slot, #39, #6), et le manifeste ne décrivait plus la page.
La phrase est retirée, pas corrigée en silence.

`captures.mjs` tourne encore : mesuré sur cet arbre pour la carte #54, vingt-cinq
prises, code de sortie 0, le serveur local ouvert sur la racine du dépôt en 9352,
en 127.0.0.1, et refermé aussitôt (`curl` rend 000 et `netstat` ne montre plus
d'écouteur). Il demande
`puppeteer-core`, qui n'est pas dans le dépôt et n'y sera pas : la version
utilisée est 23.11.1, installée hors du dépôt comme le montrent les trois
commandes ci-dessus, et `NODE_PATH` la lui donne. Ce n'est pas une dépendance du
site ni de la porte `tests/pro-gate.mjs`, qui parle le protocole de débogage de
Chromium et n'importe rien.

## Licences des tiers embarqués

- `pro/fonts/OFL-SpaceGrotesk.txt` : Space Grotesk, SIL Open Font License 1.1.
- `pro/fonts/OFL-OpenMono.txt` : OpenMono, SIL Open Font License 1.1.
- `pro/PHOSPHOR-MIT.txt` : Phosphor Icons, style Duotone, licence MIT. Les
  tracés sont dans le HTML, aucun fichier d'icône n'est distribué.
