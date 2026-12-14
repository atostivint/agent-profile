# Modules du skin Pro

Une carte du board occupe une paire de fichiers et un slot. C'est tout le
contrat : un worker ne touche qu'à sa paire et qu'à son slot, jamais à celle du
voisin, jamais à `pro.css`, jamais à `pro.js`, jamais aux textes de la page.

## La règle

1 ticket = 1 paire `pro/css/<nom>.css` + `pro/js/<nom>.js`, chargée par
`pro/index.html`, plus 1 slot (3 pour `certs-coco`). Un slot est un `div` qui
porte une classe `.pro-slot`, un id `#slot-<nom>` et un `data-slot` nommant son
module. Vide, il ne produit aucune boîte : `.pro-slot { display: contents }` en
fin de `pro/pro.css`. Un module qui veut une boîte (fenêtre, panneau, barre
fixe, voile) la déclare dans son propre CSS, plus loin dans la cascade.

Un worker a le droit de remplir son slot depuis son JS, de styler ce qu'il y met
depuis son CSS, et de déplacer sa seule ligne de slot dans la section qui lui
appartient, à condition de garder le même id et de la laisser vide dans le HTML.
Il n'a pas le droit de modifier `pro.css`, `pro.js`, les slots des autres, les
lignes de `<head>`, ni un texte du document.

## Table

| Carte | Sujet | CSS et JS | Slot | Emplacement du slot |
| ----- | ----- | --------- | ---- | ------------------- |
| #27 | navigation rapide flottante | `css/nav.css`, `js/nav.js` | `#slot-nav` | fin de `<body>`, avant `#slot-retro-boot` : hors du flux, barre fixe à dessiner |
| #28 | donut équilibré et liste à survol | `css/domains.css`, `js/domains.js` | `#slot-domains` | fin de `<section id="domaines">`, après les sources de la couche machine |
| #32 | frise Parcours verticale | `css/timeline.css`, `js/timeline.js` | `#slot-timeline` | fin de `<section id="parcours">`, après les sources : le `<ol class="timeline">` reste la source des entrées |
| #33 | repères animés, cartes de certifications, fenêtre Coco | `css/certs-coco.css`, `js/certs-coco.js` | `#slot-reperes`, `#slot-certs`, `#slot-coco` | fin de `<section id="reperes">`, fin de `<section id="certifications">`, pied juste après `<p class="coco">` |
| #34 | visuels et animations cas par cas dans l'explorateur | `css/explorer-anim.css`, `js/explorer-anim.js` | `#slot-explorer-anim` | dernier enfant de `.explorer`, après `.explorer-preview` : dans la fenêtre, sans item de grille |
| #6 | pop-up et démarrage Windows XP | `css/retro-boot.css`, `js/retro-boot.js` | `#slot-retro-boot` | fin de `<body>`, juste avant `.boot-veil` |

## Chargement

Les six CSS sont liés dans le `<head>` après `pro.css` et avant le garde-fou de
langue inline, qui reste la dernière feuille lue. Les six JS sont en `defer`,
après `pro.js`, dans l'ordre de la table : quand un module démarre, `pro.js` a
fini d'habiller la page et le document est complet. Un module absent, ou un slot
absent, ne casse rien : chaque fichier sort sans bruit.

Aucun module ne lit ni n'écrit le DOM d'un autre. Pour coopérer, passer par un
événement sur `document`.

Le rendu sans JavaScript reste complet : les slots sont vides, donc invisibles.
