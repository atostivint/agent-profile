# Outils du skin Pro

Rien de ce dossier n'est chargé par `pro/index.html`. Ces fichiers servent à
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
(cd . && python -m http.server 8973 --bind 127.0.0.1 &)

# 3. les prises, puis le manifeste
BASE=http://127.0.0.1:8973/pro/index.html \
CHROME="/chemin/vers/chrome.exe" \
NODE_PATH="$TEMP/ap-outils/node_modules" \
OUT=./captures \
node pro/tools/captures.mjs
```

Le script écrit ses images et un `skinpro-captures.json` à côté, avec le poids et
le sha256 de chacune. Il sort en code 1 si une face manque, plutôt que de livrer
une prise trompeuse.

`captures-manifest.json` est le manifeste de référence : les vingt-cinq prises du
commit `bf4703f`, sha256 recalculés sur les fichiers eux-mêmes. Les corrections
ultérieures ne changent aucun pixel de ces vues.

## Licences des tiers embarqués

- `pro/fonts/OFL-SpaceGrotesk.txt` : Space Grotesk, SIL Open Font License 1.1.
- `pro/fonts/OFL-OpenMono.txt` : OpenMono, SIL Open Font License 1.1.
- `pro/PHOSPHOR-MIT.txt` : Phosphor Icons, style Duotone, licence MIT. Les
  tracés sont dans le HTML, aucun fichier d'icône n'est distribué.
