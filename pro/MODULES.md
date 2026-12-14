# Modules du skin Pro

Une carte occupe une paire de fichiers et ses slots : un par module, trois pour #33.

## La règle

1 carte = 1 paire `pro/css/<nom>.css` + `pro/js/<nom>.js` chargée par `pro/index.html`, plus ses slots.
Un slot est un `div` `.pro-slot` avec un id `#slot-<nom>`, ou `#slot-<sous-partie>` quand un module en a
plusieurs, et un `data-slot` nommant le module. Vide, il ne crée aucune boîte : `.pro-slot { display:
contents }` en fin de `pro/pro.css`, aucun pixel ne bouge, mais il reste un noeud `generic` sans nom dans
l'arbre d'accessibilité : il n'annonce rien, il ne disparaît pas. Rempli, ses enfants suivent le flux du
parent et comptent comme items de sa grille si elle en a une ; un module qui veut une boîte la déclare
dans son propre CSS, plus loin dans la cascade.

Un worker remplit ses slots depuis son JS, les style depuis son CSS, et ne touche ni `pro.css`, ni
`pro.js`, ni les slots d'un autre, ni un texte. Il ne style jamais `.l-fr`, `.l-en`, `.fr-only`,
`.en-only` : `#slot-certs .l-en { display: inline }` battrait par spécificité la feuille inline qui
masque la mauvaise langue. Pour un état de langue, lire `document.documentElement.lang`, écouter
`profile-langchange` (`detail.lang`), et styler ses propres classes. Cet événement part de `pro.js`
**à chaque application de la langue**, pas à chaque bascule : il tombe aussi à l'initialisation de la
page et sur un clic de la langue déjà active. Conséquence pour tout auditeur : il est **idempotent** et
compare `detail.lang` à sa propre valeur avant d'agir, sinon il annoncera une bascule qui n'a pas eu
lieu ou se mordra la queue en écrivant `lang` pendant le dispatch. Il est dispatché sur `document`,
avec `bubbles: false` : un auditeur posé sur `window` ne reçoit rien. La carte #28 a ajouté ce dispatch
dans `pro.js`, parce que la page ne le faisait pas : c'est une réparation de contrat, faite une fois, et
pas un droit d'entrée dans `pro.js`.

Écrire hors de son slot est permis dans trois cas, et trois seulement. Un module pose une **classe d'état
sur sa propre section** pour masquer l'ancienne présentation, sans `:has()` : un moteur qui rejette ce
sélecteur afficherait les deux présentations au lieu de retomber sur l'ancienne, et #28 l'a mesuré sur six
règles, 2 684 px devenus 4 839 en Humain et 9 531 en Administrateur. Il peut poser une **classe d'état ou
un style transitoire sur l'élément racine** quand sa fonction l'exige, et il les retire en fermant : #33
pose `scroll-behavior: auto` sur `<html>` le temps de son voile, et l'attribut `style` a disparu quand la
fenêtre est refermée. Et il peut **retirer du document un élément de sa section**, close par la liste sous
la table.

Le retrait, donc. Un module peut retirer du document un
élément de sa section **si et seulement si cet élément figure dans cette liste**. Le déclencheur n'est
pas ce que la carte affirme, c'est une ligne de la liste, écrite ici par l'intégrateur : un retrait
nouveau s'y ajoute avant d'être codé, comme un ancrage qui ne convient pas se demande. Quatre
conditions l'accompagnent. L'information portée par l'élément est clonée **avant** le retrait, **dans
les deux langues** (`l-fr` et `l-en`, comme le reste de la page), et la cible du clone reste **dans
l'arbre d'accessibilité** : un compteur lisible à l'œil et annonçable. Le retrait se fait **après la
peinture**, jamais avant. Et **rejouer le module ne doit rien changer** : la garde d'idempotence est
dans le fichier, pas dans la clause. Sans JavaScript le retrait n'a pas lieu : le repli garde tout, et
c'est la feuille qui masque l'ancienne présentation, sous la classe d'état de la phrase précédente.

Retraits autorisés, et il n'y en a qu'un :

| Carte | Élément retiré | Cloné où | Pourquoi |
| ----- | -------------- | -------- | -------- |
| #28 | `ul.bars` de `#domaines` | les quatre compteurs, dans les touches de légende (`#slot-domains`) | la carte demande qu'aucune barre de progression ne subsiste |

Les lignes de slot de `pro/index.html` sont figées : #35 les a posées là où chaque carte en a besoin, et
six tickets sur ce fichier sont six conflits. Un ancrage qui ne convient pas se demande à l'intégrateur,
qui réordonne une fois, après les six lots.

## Table

| Carte | Sujet | CSS et JS | Slots | Emplacement |
| ----- | ----- | --------- | ----- | ----------- |
| #27 | navigation rapide flottante | `css/nav.css`, `js/nav.js` | `#slot-nav` | fin de `<body>`, avant `#slot-retro-boot` : hors du flux, barre fixe à dessiner |
| #28 | donut équilibré et liste à survol | `css/domains.css`, `js/domains.js` | `#slot-domains` | fin de `<section id="domaines">`, après les sources de la couche machine |
| #32 | frise Parcours verticale | `css/timeline.css`, `js/timeline.js` | `#slot-timeline` | fin de `<section id="parcours">`, après les sources : le `<ol class="timeline">` reste la source des entrées |
| #33 | repères animés, cartes de certifications, fenêtre Coco | `css/certs-coco.css`, `js/certs-coco.js` | `#slot-reperes`, `#slot-certs`, `#slot-coco` | fin de `<section id="reperes">`, fin de `<section id="certifications">`, pied juste après `<p class="coco">` |
| #34 | visuels et animations dans l'explorateur | `css/explorer-anim.css`, `js/explorer-anim.js` | `#slot-explorer-anim` | dernier enfant de `.explorer`, après `.explorer-preview` : les enfants ajoutés comptent dans la grille de `.explorer` |
| #6 | pop-up et démarrage Windows XP | `css/retro-boot.css`, `js/retro-boot.js` | `#slot-retro-boot` | fin de `<body>`, juste avant `.boot-veil` |

## Chargement, événements, empilement

Les six CSS sont liés dans le `<head>` après `pro.css` et avant le garde-fou inline, dernière feuille
lue ; les six JS en `defer`, après `pro.js`, dans l'ordre de la table. Un slot absent ne casse rien :
chaque fichier sort sans bruit si l'un de ses slots manque. Entre modules, un seul événement,
`pro:module-ready`, dispatché sur `document` à la fin d'une init, avec `detail = { module: 'nav', slot:
'#slot-nav' }`. Personne ne l'annule, personne ne dépend de l'ordre, aucun module ne lit le DOM d'un autre.

Empilement, valeurs posées dans `pro.css` : `.skip` 10, `.uac-overlay` 40, `.boot-veil` 60, tous en
`fixed` sauf le lien d'évitement. `#slot-nav` se place à 20, le voile d'un module à 25 et
`#slot-retro-boot` à 30 : la modale gagne sur les trois, parce qu'elle piège le focus, le voile gagne sur
tout, et aucun module ne passe devant `.uac-overlay`. Un module pose son voile **au-dessus de
`#slot-nav` et sous `#slot-retro-boot`**, jamais devant les deux suivants, et la règle ne dépend pas de la
présence de la barre : un voile sous une barre fixe laisse le clic traverser, or une modale dont le clic
traverse n'est plus une modale, le piège de focus ne tenant plus contre la souris alors qu'il tient contre
le clavier. La carte #33 a mesuré les deux : à 15, `elementFromPoint` au point de la barre rend la barre,
le clic l'atteint et la fenêtre reste ouverte ; à 25, le clic atteint le voile et la fenêtre se ferme.

Le défilement d'une page sous une modale ne se verrouille pas avec `overflow: hidden`. Mesuré sur #33 :
la feuille tient alors le contenu en flux, mais pas les éléments `fixed`, et la barre de #27 se décale de
7,50 px à chaque ouverture ; `scrollbar-gutter: stable` corrige ce décalage et en crée un autre, une couche
`fixed` ne peint rien dans la gouttière réservée (`elementFromPoint` y rend `null`), donc le bord droit de
la page cesse d'être assombri. La seule voie qui tienne est de ne pas toucher à la géométrie et de
verrouiller les gestes : molette, clavier, glisser de la barre et rappel d'une position programmée, puis de
rendre la main à la fermeture. C'est ce que fait #33, et le retour du focus sur le déclencheur, lui,
déplace la page, ce qui est le comportement attendu.

Prouver une non-régression au pixel demande de comparer **à hauteur de page égale**. Le fond du `body`
porte un `radial-gradient` ancré en pourcentage de la hauteur du document : un module qui ajoute 78 px de
talon (#27) ou 178 px de cartes (#33) déplace ce dégradé et produit des différences d'un cran sur 255 sur
une bande entière. Mesuré : 79 899 pixels pour #27, 55 255 pour #33, tous à delta 1, aucun déplacement de
texte. Une cale de même hauteur ajoutée à la référence, ou la neige de hauteur neutralisée, ramène la
comparaison à zéro.

Une région vivante, si un module en pose une, est **vide au chargement** (aucune annonce gratuite), vit
dans son slot, et se réécrit dans la langue courante à `profile-langchange` **seulement si une annonce a
déjà eu lieu**. Une seule région parle par geste : ne mettez pas une invite dans la région qui annonce le
résultat, sinon un même geste fait dire deux choses. Sur une bascule de langue, plusieurs régions de la
page parlent ensemble ; c'est le cas depuis #28 et ce n'est pas à un module de le résoudre.

Un garde de touche, du type "la touche `X` ne fait rien tant que mon voile est ouvert", ne vaut que pour
**son propre voile**, et il se pose à l'ouverture puis se retire à la fermeture. Deux voiles ouverts, c'est
le plus haut qui gagne, et l'état n'a pas à être couvert : mesuré sur l'arbre de fusion de #38 et #33, la
touche `X` ne fait rien quand `.uac-overlay` (40) et `.cc-veil` (25) sont ouverts ensemble, parce que le
garde du module en phase de capture avale la touche avant le gestionnaire de `pro.js`. Cet état n'est pas
atteignable au pointeur, le voile de l'UAC couvrant le déclencheur ; il est donc documenté plutôt que codé,
et `Échap` ferme alors le voile du dessus.

`tests.html` charge `/index.html`, la page rétro, et **aucun fichier de `pro/`** : une porte verte y prouve
la non-régression de l'autre page, jamais le comportement d'un module. Tant que la carte #42 n'a pas livré
sa porte, chaque PROOF de module porte ses propres mesures.

Dette : `pro/tools/README.md` dit que les vingt-cinq prises de référence ne changent aucun pixel, vrai
tant que les slots sont vides ; la première carte qui peint refait ce manifeste et corrige cette phrase.
Quatre cartes ont peint depuis (#32, #28, #27, #33), donc le manifeste et cette phrase sont périmés, et la
carte #42 les reprend avec la porte de `pro/`.
