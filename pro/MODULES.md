# Modules du skin Pro

Note at-agent-profile#152 (2026-12-18) : la page Pro est desormais servie a la
racine du site (`index.html`, URL `/`) ; le skin Windows XP vit dans `legacy/`.
Les chemins `pro/css/`, `pro/js/`, `pro/fonts/`, `pro/visuels/` de cette table
n ont pas bouge : seuls la page et ses liens ont change de place. `pro/index.html`
n est plus qu un repli qui redirige vers `/`.

Une carte occupe une paire de fichiers et ses slots : un par module, trois pour #33.

## La règle

1 carte = 1 paire `pro/css/<nom>.css` + `pro/js/<nom>.js` chargée par `index.html`, plus ses slots.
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

La carte #155 a de même touché `pro/pro.js` (+228) et `pro/pro.css` (+11) pour y loger le helper
partagé `window.proFenetreDeplacable` : le drag des quatre fenêtres du mode pro par leur barre de
titre, UAC, Coco, Explorateur et Réalisations. Le helper est la fonction `rendreDeplacable`
(`pro/pro.js:530`), exposée sur `window` en `pro/pro.js:702` ; `pro.js` l'applique lui-même à la
boîte UAC (`pro/pro.js:705`), et les trois modules l'attrapent derrière un `if` avec dégradation
gracieuse, `: null` quand il manque : `pro/js/certs-coco.js:1484`, `pro/js/explorer-anim.js:584`
et `pro/js/realisations.js:286`. Le côté `pro.css` de l'exception est mince : `position: relative`
sur la boîte UAC pour que le décalage en `left`/`top` ne la sorte pas du centrage de la grille du
voile, et `cursor: move`, `touch-action: none`, `user-select: none` sur `.uac-titlebar`. Quatre
raisons justifient l'emplacement, une phrase chacune. La carte #155 plaçait elle-même la fenêtre
UAC et sa logique dans `pro/pro.js`, où vit son `ouvrirBoite` (`pro/pro.js:720`), et demandait le
curseur de drag sur `.uac-titlebar`, que `pro.css` peint. Un helper logé dans un fichier de module
créerait une dépendance de travers entre modules : les trois appelants sont trois modules
distincts, et le contrat leur interdit de dépendre l'un de l'autre. Un nouveau fichier partagé
exigerait une balise `script` de plus dans `index.html`, hors scope déclaré et aux lignes figées,
et c'est précisément le cas où le contrôle 8 cesse d'exiger l'égalité géométrique à la référence
(`changementDePage`, `tests/pro-gate.mjs`) : la preuve ne reposerait plus que sur le contrôle 9.
Enfin `pro.js` est chargé en `defer` avant tous les modules (`index.html:2001`, puis
`index.html:2005` à `index.html:2015`) : seul point partagé sans toucher la page, comme le
commentaire du helper le dit (`pro/pro.js:700`). Comme pour #28, c'est une exception écrite ici,aite une fois, et pas un droit d'entrée dans `pro.js`.

Exception #218 (sous-projets BUSY Bar dans l'arbre de gauche) : les sept
sous-projets de `busybar-apps-dev` sont écrits statiquement dans
`index.html` comme feuilles `aria-level="3"` dans un `<ul role="group">`
enfant du `<li>` parent, et `pro/pro.js` a reçu une modification de quatre
lignes dans `afficher` : le filtre de `aria-selected` passe de
`aria-level === '2'` à `aria-level !== '1'`, pour que l'unicité de la
sélection couvre les vingt-six feuilles (dix-neuf projets et sept
sous-projets) sans toucher aux dossiers `aria-level="1"`. Le reste de
`pro.js` (clic, flèches, Home/End, Entrée/Espace, `aria-expanded`, repli des
dossiers) vaut tel quel pour les feuilles de niveau 3 : `estDossier` ne
reconnaît que le niveau 1, `noeuds()` respecte le repli du dossier parent,
et `articles` ne trouvent aucun `<article class="projet">` pour un
sous-projet, donc le panneau d'aperçu est servi par `#slot-explorer-anim`.
`pro/pro.css` porte le retrait et le trait de liaison de `.leaf.sous-projet`,
et `explorer-anim.js` lit la sélection sans écrire hors de son slot : le
panneau de détail ne contient plus ni titre de sous-projets ni rangée de
boutons. Comme #28 et #155, c'est une exception documentée ici, pas un
droit d'entrée dans `pro.js`.

Écrire hors de son slot est permis dans quatre cas. Un module pose une **classe d'état
sur sa propre section** pour masquer l'ancienne présentation, sans `:has()` : un moteur qui rejette ce
sélecteur afficherait les deux présentations au lieu de retomber sur l'ancienne, et #28 l'a mesuré sur six
règles, 2 684 px devenus 4 839 en Humain et 9 531 en Administrateur. Il peut poser une **classe d'état ou
un style transitoire sur l'élément racine** quand sa fonction l'exige, et il les retire en fermant : #33
pose `scroll-behavior: auto` sur `<html>` le temps de son voile, et l'attribut `style` a disparu quand la
fenêtre est refermée. Et il peut **retirer du document un élément de sa section**, close par la liste sous
la table. Il peut enfin porter un **attribut d'état permanent sur `<html>`** quand la feuille partagée doit
peindre ce que lui seul sait, `data-rythme="1"` pour le rythme de lecture (#74) et `data-nav="1"` pour le
retrait d'ancre de la barre (#27) : posé à l'init, jamais retiré, donc lu par `pro.css` sous ce nom.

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

Les lignes de slot de `index.html` sont figées : #35 les a posées là où chaque carte en a besoin, et
six tickets sur ce fichier sont six conflits. Un ancrage qui ne convient pas se demande à l'intégrateur,
qui réordonne une fois, après les six lots.

## Table

| Carte | Sujet | CSS et JS | Slots | Emplacement |
| ----- | ----- | --------- | ----- | ----------- |
| #27 | navigation rapide flottante | `css/nav.css`, `js/nav.js` | `#slot-nav` | début de `<body>`, juste après `<a class="skip">` : hors du flux, barre fixe à dessiner |
| #28 | donut équilibré et liste à survol | `css/domains.css`, `js/domains.js` | `#slot-domains` | fin de `<section id="domaines">`, après les sources de la couche machine |
| #32 | frise Parcours verticale | `css/timeline.css`, `js/timeline.js` | `#slot-timeline` | fin de `<section id="parcours">`, après les sources : le `<ol class="timeline">` reste la source des entrées |
| #33 | repères animés, cartes de certifications, fenêtre Coco | `css/certs-coco.css`, `js/certs-coco.js` | `#slot-reperes`, `#slot-certs`, `#slot-coco` | fin de `<section id="reperes">`, fin de `<section id="certifications">`, pied juste après `<p class="coco">` |
| #34 | visuels et animations dans l'explorateur | `css/explorer-anim.css`, `js/explorer-anim.js` | `#slot-explorer-anim` | dernier enfant de `.explorer-preview`, sous les liens du projet : flux de la colonne APERÇU, ni `grid-column: 1/-1` ni rangée vide |
| #39 | registre de compétences et fiche partagée | `css/skills-registry.css`, `js/skills-registry.js` | `#slot-skills-parcours`, `#slot-skills-projets` | fin de `<section id="parcours">`, après `#slot-timeline` ; fin de `<section id="projets">`, après le `xray-note` qui cite `data/projects.json` |
| #6 | pop-up et démarrage Windows XP | `css/retro-boot.css`, `js/retro-boot.js` | `#slot-retro-boot` | fin de `<body>`, juste avant `.boot-veil` |

Les visuels de `pro/visuels/` ne sont pas peints par `pro/css/explorer-anim.css`. Chaque SVG porte sa propre feuille `<style>` scopee a ses classes : ses `@keyframes`, ses jetons de `pro.css` (appeles par `var(--...)` avec une valeur de repli) et son repli `prefers-reduced-motion` vivent dans le fichier. `explorer-anim.js` injecte le fichier tel quel, parse par un template, et ne retire que les `<script>` : la feuille `<style>` reste intacte, `importNode` la conserve. Seuls les deux schemas historiques `d3` et `d8` dependent encore des neuf classes partagees de la feuille du module.

Le boitier de la fausse BUSY Bar est le SVG officiel `busybar-device.svg` (viewBox `356 -8 1208 392`), pas un cadre CSS. Le `<picture>` se cale sur l'ecran 72 x 16 du boitier en `left: 5.30%`, `top: 23.98%`, `width: 89.40%`, `height: 61.22%`, avec `image-rendering: pixelated` ; le `<source>` `-poster.webp` couvre `prefers-reduced-motion: reduce`. Les bandes `bb-scan-1` et `bb-scan-2` du SVG s'effacent des qu'un WebP est reellement monte, et l'attribut `hidden` reste sobre en cas de 404.

## Page hors modules

La table ci-dessus ne retient que les modules à slot : la porte la lit comme la liste des modules,
exige de chaque ligne une paire `css/<nom>.css` puis `js/<nom>.js` et au moins un slot, et une ligne qui
ne les porte pas sort en constat "ligne de table illisible", donc en porte rouge. Tout ce qu'une page
charge sans être un module de cette table est tracé ici, à part, et n'ouvre ni slot ni
`pro:module-ready` : `pro/ia.html` est une page, et #87, #95, #96, #97 et #88 sont des paires css/js
hors slots, dans le flux de leur section ou de leur page.

| Carte | Page | CSS | JS | Slots | Emplacement |
| ----- | ---- | --- | -- | ----- | ----------- |
| #60, branchée par #75, refondue par #154 | `pro/ia.html`, la page "Comment je travaille avec l'IA" (le bloc sorti de Missions, refondu par #154 ; télémétrie de `data/stats.json`) | `css/ia.css`, le design FUI complet de la page depuis #154 (cadre à quatre équerres, barres proportionnelles, jauges segmentées, grilles responsive, jetons `--ia-2`/`--ia-3`), plus le lien de retour et l'espace du titre | aucun, `pro.js` pour la langue et le thème | aucun | page autonome sous `pro/`, ouverte par la pastille du hero de `index.html`, qui ne lie pas `css/ia.css` |
| #87 | `pro/ia.html`, les quatre boutons de la sandbox WebMCP | `css/ia-sandbox.css` | `js/ia-sandbox.js` | aucun | page autonome sous `pro/`, chargée par `ia.html` seulement : `index.html` ne lie ni l'un ni l'autre |
| #95 | `index.html`, section `#competences`, l'inventaire filtrable | `css/competences.css` | `js/competences.js` | aucun | feuille liée dans le `<head>`, JS en `defer` après `pro.js` ; vit dans le flux de sa section |
| #96 | `index.html`, section `#realisations`, les cartes data-driven | `css/realisations.css` | `js/realisations.js` | aucun | feuille liée dans le `<head>`, JS en `defer` après `pro.js` ; vit dans le flux de sa section |
| #97 | `index.html`, section `#fit`, le bloc `#fit-matrix` | `css/fit-matrix.css` | `js/fit-matrix.js` | aucun | feuille liée dans le `<head>`, JS en `defer` après `pro.js` ; vit dans le flux de sa section |
| #88 | `index.html`, section `#contact`, la carte `#contact-card` et la vCard | `css/contact-card.css` | `js/contact-card.js` | aucun | feuille liée dans le `<head>`, JS en `defer` après `pro.js` ; vit dans le HTML statique de sa section |

Les scripts d'hydratation du modele (at-agent-profile#159, puis #165). `index.html` charge
aussi cinq scripts `js/model-pro-hero.js`, `js/model-pro-missions.js`,
`js/model-pro-fit.js`, `js/model-pro-contact.js` et `js/model-pro-dispo.js`, poses apres
`pro/js/contact-card.js` et avant `js/webmcp.js`, pour que les numeros de
lignes cites dans ce fichier ne bougent pas. Ce ne sont pas des modules de la
table ci-dessus : aucun slot, aucun `pro:module-ready`, aucune feuille, et ils
ne touchent ni `pro.css` ni `pro.js` (la regle et ses exceptions #28 et #155
restent ce qu'elles etaient). Sur le pattern de `js/model-content.js` pour la
page retro, chacun fetche `data/content-model.json` une fois en derivant l'URL
de son propre `src`, echoue ferme par bloc (le HTML statique reste si le fetch
echoue ou si la structure de la page ne correspond plus), est idempotent
(garde sur `<html>`, etats `chargement` / `pret` / `repli` dans
`data-model-pro-*`), ecrit les deux couches de langue independamment (spans
`.l-fr` / `.l-en`, une langue absente du modele laisse le span statique) et
n'ecrit que du `textContent`, plus des `href` comme `model-content.js` le fait
pour ses liens ; la phrase Coco garde son lien inline, que `certs-coco.js` a
branche au chargement. Ils hydratent `hero.nom` et `hero.titre`,
`missions[].titre` et `missions[].description`, `fitCheck[].points` (la
correspondance cle du modele -> `data-sig` de la matrice est de la presentation
Pro : table `FIT_SIG` declaree dans `js/model-pro-fit.js` et dans
`tests/model-gate.mjs`, qui rougit sur une cle inconnue), `contact` (email
des deux ancres mailto, URLs des deux listees de liens, colonnes d'appels,
noteCoco du pied de page) et `disponibilite` (la puce `.status-dispo` du hero
et le bloc `#disponibilite` de `#contact`, #165). Ne sont pas hydrates, et pourquoi : les libelles
des liens (aria-label et infobulles, carte #149) et le libelle du bouton de
chat (`contact.chatDirect`, carte #143) sont de la presentation que le modele
ne porte pas sous cette forme ; `missions[].cta` n'est pas rendu par la page
Pro (le renvoi vit dans `legacy/`, la page mene a `ia.html` par la pastille du
hero) ; `disponibilite` a desormais sa contrepartie sur la page Pro : la
decision Sidetone #165 a ajoute le bloc `#disponibilite` de `#contact` et
aligne la puce `.status-dispo` sur `disponibilite.statut`. Le HTML
statique de ces blocs reste le repli sans JavaScript : les controles 11 a 15
de `tests/model-gate.mjs` (`pro_hero`, `pro_missions`, `pro_fitcheck`,
`pro_contact`, `pro_dispo`) le comparent au modele via le meme protocole de lecture de page
que le controle 10, et le banc `--mutants` prouve que chacun sait rougir.

Ce que la page emprunte à la page Pro, et ce qu'elle ne partage pas. Depuis la refonte #154, elle ne
reprend plus les classes de `#missions` : `.facts`, `.fact-num`, `.fact-label`, `.fact-meta`, `.fact-note`,
`.tags` et `.tag` n'y apparaissent plus (zéro occurrence dans `pro/ia.html`). Elle emprunte à `pro/pro.css`
ses classes de structure (`.skip`, `.hero`, `.lede`, `.switches`, `.switch-lang`, `.switch-btn`, `.sr-only`,
`.sub-title`, `.xray-sources`, `.pied`, `.pied-links`), et `css/ia.css` porte désormais le design FUI
complet de la page, pas seulement sa coquille : le commentaire d'en-tête de `pro/css/ia.css` (ligne 1) le
déclare, le cadre à quatre équerres est peint par huit dégradés sur le pseudo-élément `.ia-fui::before`
(ligne 150, cadre lui-même ligne 143), les barres sont proportionnelles (`.ia-plat-fill` ligne 325,
`.ia-bar-f` ligne 454, largeurs posées en ligne dans la page contre le maximum de chaque série), les jauges
sont segmentées (`.ia-seg` ligne 474), le schéma de workflow SVG est stylé (`.ia-wf-svg` ligne 364), les
grilles replient à 880 px puis 560 px (lignes 645 et 670), et les jetons `--ia-2`/`--ia-3` sont définis
pour les quatre rendus clair/sombre croisés avec Humain/Administrateur, plus le repli sans JavaScript
(lignes 34, 40, 46, 58 et 63), en plus du lien de retour et de l'espace du titre que la feuille portait
déjà. La feuille ne porte aucun chiffre : les valeurs affichées sont celles de `data/stats.json`, source de
vérité unique (instantané vérifié au 2026-12-18). Elle porte la même feuille de garde inline que
`index.html`, dernière lue, et ne style aucun `.l-fr`, `.l-en`, `.fr-only`, `.en-only` : la règle de langue
de ce fichier vaut aussi pour elle. La porte de `tests/pro-gate.mjs` mesure `index.html`
(`PAGE = 'index.html'`, `tests/pro-gate.mjs:113`) : elle ne voit donc ni cette feuille, ni cette page, et
une capture reste la preuve du rendu de la page, comme pour toute page qui n'a pas de porte.

## Chargement, événements, empilement

Les onze CSS sont liés dans le `<head>` après `pro.css` et avant le garde-fou inline, dernière feuille
lue ; les onze JS en `defer`, après `pro.js`. Les sept paires de la table y sont, ainsi que les quatre
paires hors slots tracées plus haut (#95, #96, #97, #88) : celles-ci vivent dans le flux de leur
section, n'ouvrent aucun slot et ne dispatchent aucun événement. La page `pro/ia.html` charge sa propre
paire #87, et `index.html` ne la lit pas. Un slot absent ne casse rien : chaque fichier de table
sort sans bruit si l'un de ses slots manque. Entre modules de table, un seul événement,
`pro:module-ready`, dispatché sur `document` à la fin d'une init, avec `detail = { module: 'nav', slot:
'#slot-nav' }` : sept annonces pour sept modules, aucune des quatre paires hors slots, aucune de la page
IA. Personne ne l'annule, et aucun module ne dépend de l'ordre de chargement des fichiers.
Une seule lecture croisée est écrite au contrat, celle du vivier de compétences dans les étapes de la
frise (#65), et elle ne passe que par ce que la frise publie pour lui : l'accroche `div.fr-puces` et
l'identité `data-etape`, décrites dans la section du registre plus bas. Hors de cette exception écrite,
aucun module ne lit le DOM d'un autre.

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

## Le registre de compétences (#39)

Une compétence n'a qu'une définition, et elle vit dans `data/content-model.json`,
sous `competences.registre` : une entrée par compétence, `cle` stable, `libelle`
et `definition` en paires fr/en, `definition: null` quand aucune phrase du dépôt
ne la définit. Les trois sections citent cette clé, jamais un texte :
`competences.entrees[].tags[].competence` pour #domaines,
`parcours.experiences[].competences` et `parcours.formation[].competences` pour
Parcours, `projetsOpenSource.entrees[].competences` pour Projets. Le dixième
contrôle de `tests/model-gate.mjs`, `registre_competences`, tient cinq règles :
clés uniques, aucune définition en double, aucune référence morte, aucune
compétence du registre que personne n'affiche, et la page qui ne dit pas autre
chose que le registre. Ce dernier point compare huit choses, une par une : le
nombre de puces de `#domaines` égal au nombre d'étiquettes du modèle, un
`data-skill` sur chaque puce, aucune clé de puce absente du registre, le libellé
du corps entier de la puce, infobulle retirée, le texte de cette infobulle,
aucune infobulle sur une puce dont la définition est nulle, aucune clé définie
sans infobulle, et le nombre d'éléments `.tag-tip-text` égal au nombre de clés
définies. Deux règles de composition s'y ajoutent, apprises en revue : une puce
ne porte qu'une infobulle, et pour une clé citée deux fois c'est la première
puce de cette clé, dans l'ordre du document, qui porte la sienne. Sans elles,
trois casses passaient au vert : une deuxième infobulle dans une puce déjà
servie, une puce retirée compensée par une autre doublée, et une infobulle
déplacée sur la puce soeur. Les trois sont des mutants du banc. Depuis #51, aucune variable
d'environnement ne désigne la page lue : `MODEL_GATE_PAGE` est refusée, code 2, avec un message qui la
nomme. Le dixième contrôle lit `index.html` du dépôt, sauf les octets que le banc fait entrer par
l'entrée standard quand `MODEL_GATE_BANC` porte leur empreinte sha256, donc un jeton ne peut pas nommer
une page qu'il ne décrit pas. Le rapport imprime `page : <origine>, sha256 <empreinte>` à chaque
exécution, verte ou rouge, et une page hors dépôt s'y lit au lieu d'y passer inaperçue.

Les deux figures du registre (116 entrées, 86 sans définition) vivent dans
`meta.compteurs` ; `SCALAIRES` les lit au lieu de les écrire, comme les quatre
figures que la carte #37 y a déplacées.

Conséquence de lecture, écrite ici parce qu'elle surprend : les vingt-neuf
infobulles de `#domaines` **restent** dans `index.html`, et le panneau de
#28 n'est **pas** alimenté par le registre. `pro/js/domains.js` ne lit pas
`data/content-model.json` : à sa propre initialisation, il décide qu'une puce est
un bouton et ce qu'elle dit en lisant les `.tag-tip-text` de la page, qu'il clone.
Les retirer laisserait ses vingt-neuf puces muettes et son panneau sur son invite,
mesuré : 0 puce bouton, 100 libellés plats, et l'annonce `0 compétence affichée
sur 0` au premier filtrage. Le gate interdit donc la divergence au lieu de
déplacer le texte : la définition est en double, 29 fois, à l'identique, soit
6 511 caractères français et anglais recopiés dans la page, et
`registre_competences` rougit à la première virgule qui diffère, dans l'une ou
l'autre langue. Le registre est la source de ce que le module affiche ; la page
en garde une copie conforme, sous contrôle.

Trois puces de `#domaines` partagent une définition sans porter d'infobulle
propre : IAM dans Sécurité et gouvernance, Lambda dans Serverless et
événementiel, Well-Architected dans FinOps et conseil disent la même chose que
leur puce soeur du premier domaine. La page ne leur publie aucun texte, et le
module n'en invente pas : elles restent des libellés, et le compte est écrit par
le gate (3, à ce jour) plutôt que promis ici.

Le module ne tient plus de panneau par section : depuis #57, les puces vivent
dans l'entrée qu'elles décrivent, et la fiche d'une puce s'ouvre sous les puces
de cette même entrée, dans la même boîte. Le slot de chaque section ne porte donc
que sa région vivante `.sr-live`, vide au chargement, sans ligne d'aide. L'annonce
ne se répète jamais : deux gestes qui donnent la même phrase
n'écrivent qu'une fois.

La page porte **dix** `role="status"`, donc dix régions vivantes, et **trois**
d'entre elles annoncent une définition : les deux de ce module, dans Parcours et
Projets, et celle de #28 dans Domaines. Le compte a été écrit deux fois avant
d'être juste, alors les voici nommées, une ligne chacune, avec ce que chacune
annonce, mesuré sur la page servie :

| Région vivante | Où elle vit | Ce qu'elle annonce |
| -------------- | ----------- | ------------------ |
| `#mode-annonce` | en-tête de `index.html`, écrite par `pro.js` | le nom du mode appliqué à la bascule, Humain ou Administrateur |
| `#copie-annonce` | en-tête, écrite par `pro.js` | le résultat de la copie du profil, copié ou copie impossible |
| `#langue-annonce` | en-tête, écrite par `pro.js` | la langue appliquée, Français ou English |
| `#apercu-annonce` | aperçu de l'explorateur, écrite par `pro.js` | le projet affiché dans l'aperçu, projet n sur total |
| `.dm-detail-live` | Domaines, #28 | le nom et la définition de la compétence lue (une définition) |
| `.dm-sr` | Domaines, #28 | le compte de compétences affichées, après un filtrage |
| `.sr-live` de Parcours | slot Parcours, #39 | la définition de la puce active de Parcours (une définition) |
| `.sr-live` de Projets | slot Projets, #39 | la définition de la puce active de Projets (une définition) |
| `.cc-sr` | fenêtre Coco, #33 | l'ouverture et la fermeture de la fenêtre |
| `.rb-annonce` | pop-up de démarrage, #6 | l'ouverture de la version rétro |

Depuis #65, le vivier n'écrit plus dans la frise par déduction. La frise ouvre,
par étape, une accroche vide (`div.fr-puces`, dans le corps de l'étape) et nomme
l'étape qu'elle a identifiée (`data-etape="<id>"`, l'id que
`parcours.experiences[]` ou `parcours.formation[]` porte dans le modèle). Le
vivier écrit les puces dans l'accroche de l'étape que l'id nomme, et nulle part
ailleurs, donc une étape déplacée dans le document n'emporte plus les puces de sa
voisine. La frise n'identifie que si l'appariement avec le modèle est exact :
deux listes de même longueur, un titre et une période qui se lisent pareil dans
les deux langues, un id unique de chaque côté. Sinon aucune étape n'est nommée,
et le vivier, en échec fermé, ne pose aucune puce : une étape retirée du document
laisse la frise entière et zéro puce dans la section, plutôt que vingt puces dont
quatre au mauvais endroit.

Depuis #177, la frise pose aussi un tronçon repliable sur son axe. Les entrées
dont la période se termine à l'année seuil ou avant restent dans la liste sous
`data-fold="true"` : repliées par `display: none` au chargement, elles ne sont
ni visibles ni dans l'arbre d'accessibilité. Un bouton natif `fr-fold-toggle`,
posé dans une rangée `fr-fold` à l'endroit de la première, porte
`aria-expanded` vers les identifiants des étapes repliées ; un clic, Entrée ou
Espace déplie ou replie en place. L'état vit sur `data-fold-open` de la racine
`fr-frise`, et la couture pointillée de l'axe masque localement le fil continu
tant que le tronçon est replié. Les étapes gardent leurs noeuds, leurs boutons
de détail et leurs accroches `fr-puces` / `data-etape` : le vivier leur écrit
les mêmes puces, repliées ou non. Le libelle du bouton tire ses années et son
compte des entrées repliées ; aucun fait nouveau n'entre dans le modèle.

L'identité demande la lecture du modèle, donc elle arrive après la peinture : la
frise n'annonce son `pro:module-ready` qu'à ce moment-là, une seule fois, dans la
branche où le modèle se lit comme dans celle où il échoue. Le vivier remplit
Parcours sur ce signal, ou dès que son propre modèle arrive, et son remplissage
est rejouable : l'ordre des deux lectures ne déplace aucune puce, et un second
passage ne double rien. Son propre `pro:module-ready` continue de dire que ses
deux slots sont servis, pas que chaque puce est peinte, et la porte de `pro/`
compte les annonces, pas leur heure.

Ce module peint dans deux slots et n'annonce pourtant qu'une fois : la règle de
la table vaut pour un module, pas pour un slot. Le `detail` garde ses deux clés,
`module` et `slot`, et `slot` porte le premier slot peint dans l'ordre du
document, `#slot-skills-projets` aujourd'hui, calculé par
`compareDocumentPosition` et non supposé par l'ordre du tableau : dans cette page
la section Projets précède la section Parcours. Il n'y a pas de liste des slots,
et c'est une décision, pas un oubli : le contrat dit qu'aucun module ne lit le
DOM d'un autre, hors la lecture écrite de #65, donc aucun consommateur n'a besoin
de savoir que l'écriture est allée dans deux slots, et une liste ouvrirait une forme que personne ne lit en
laissant croire qu'on peut s'y fier. Le jour où un consommateur en aura besoin,
ce sera une décision de contrat, avec sa porte. Même raison pour le `title` des
puces inertes : un `title` n'accepte pas de paire fr/en, donc il est réécrit à
chaque bascule de langue, et pas seulement au chargement.

Une fiche par entrée, et chacune reste dans sa section : lire une définition de
Projets depuis Parcours obligerait à traverser la page. La fiche de Parcours vit
sous les puces de l'étape, celle de Projets sous les puces du projet, et
#domaines garde la sienne, celle de #28, que ce module ne touche ni en lecture ni
en écriture. Aucune ne s'ouvre au chargement, mesuré : zéro fiche ouverte et zéro
puce active tant qu'aucun geste n'a eu lieu. C'est le geste qui ouvre la fiche,
et c'est lui qui dit qu'une puce se lit.

`tests.html` charge `/index.html`, la page rétro, et **aucun fichier de `pro/`** : une porte verte y prouve
la non-régression de l'autre page, jamais le comportement d'un module. C'est pourquoi `pro/` a la sienne.

## Porte

```
node tests/pro-gate.mjs
```

Elle couvre, mesuré sur `index.html` servi en local : tous les slots que la page porte, leur
`data-slot`, leur `display: contents` quand ils sont vides, les enfants exacts de chacun, et la feuille qui
pose une boîte quand un slot rempli en porte une ; un
`pro:module-ready` par module qui peint et aucun pour une coquille ; l'idempotence du rejeu de chaque
`pro/js/<nom>.js` de la table de ce fichier ; l'absence de `.l-fr`, `.l-en`, `.fr-only`, `.en-only` dans le
CSSOM de toutes les feuilles de module, et la langue de ce qu'un module écrit après la bascule ; l'échelle
d'empilement ; les neuf codepoints interdits ; la page sans JavaScript, dont les invariants structurels
sont mesurés sur toutes les cartes, et comparée à la référence sans JavaScript quand la carte ne change pas
la page ; l'invariance au pixel hors des slots peints, à hauteur égale (la référence est la page servie
sans les paires de modules, code et feuilles, tout le reste actif).

La référence du contrôle sans JavaScript n'est pas un commit figé, et ce n'est pas non plus le commit
parent : c'est la **base de la branche**, lue par `git merge-base <base> <commit mesuré>`, où la base est la
première branche d'intégration lisible (`main`, puis `origin/main`) et le commit mesuré `HEAD`, ou celui que
`--commit <sha>` désigne quand la porte mesure un arbre extrait. `PRO_GATE_BASE=<branche>` remplace la base
pour une intégration qui ne s'appelle pas `main`. Le résultat ne dépend donc pas du nombre de commits de la
branche : une branche de trois commits se compare à son point de départ, pas à son avant-dernier commit.
L'entête imprime la référence retenue et son origine (`merge-base de main et <sha>`), donc ce que la porte a
lu se vérifie sans lire le fichier.

Deux cas dégénérés sont nommés au lieu d'être tus. Si le merge-base est le commit mesuré lui-même, la
branche n'a plus de divergence avec sa base : il n'y a pas d'état avant, la référence ne compare rien, et le
contrôle 8 le dit au lieu de rendre un vert qui ne prouve rien. Si aucune branche d'intégration n'est
lisible, le repli est le commit parent, et l'entête dit que c'en est un.

Le contrôle 8 porte deux assertions, et la carte #54 les a séparées. Les invariants structurels se mesurent
sur toutes les cartes, contre la page elle-même : aucune trace de module (chaque marqueur compté des deux
côtés), slots sans enfant, `ul.certs` affichée et non vide, compteur de Réperes à sa valeur finale.
L'égalité géométrique et au pixel à la référence, elle, ne s'applique qu'à une carte qui ne change pas la
page. Une carte dont le livrable est du texte ne peut pas la satisfaire : #46 a posé du texte statique dans
`#missions`, la porte l'a refusée sur `section#missions 676x1718 contre 676x836` alors que le contrôle 9
rendait 0 pixel, et aucune carte de contenu n'aurait pu passer. La porte lit donc ce que la branche a changé
dans la page (`git diff --name-only <référence> <commit mesuré>`) et, quand `index.html` est du lot,
remplace l'égalité par une ligne qui nomme le fichier et rappelle que le contrôle 9 (modules bloqués, 0 pixel)
reste la preuve que l'ajout est statique. Cette ligne sort aussi en entête, avant les neuf contrôles, pour
que le contrôle 8 ne puisse pas l'effacer en échouant sur autre chose. Quand la porte mesure un arbre que
le commit ne décrit pas (`--racine` d'une copie ou d'une extraction, banc de mutants), le signal devient la
page elle-même, comparée à celle de la référence, fins de ligne mises à part.

Ce que ce choix laisse passer, dit franchement. Un commit qui touche `index.html` n'est plus comparé à la
référence du tout : y casser le rendu statique, par exemple masquer le titre du header, rend la porte verte
sur ce point, et le contrôle 9 ne le rattrape pas, puisqu'il ne compare que la page à elle-même modules
bloqués. Une casse statique dans un commit qui touche la page se lit dans une prise
(`pro/tools/captures-manifest.json`), dans une passe visuelle, ou dans une revue. Une revue qui veut malgré
tout l'écart géométrique d'une telle branche force l'égalité : `PRO_GATE_EGALITE=1` la rétablit, et sur la
branche d'essai de cette carte, titre masqué et page touchée, elle rend `KO 8 header 7375 pixels a delta 241`,
soit le même chiffre que la comparaison à la base. Ce levier ne peut que durcir le verdict : il n'y a rien à
y gagner en le posant, et c'est pour ça qu'il n'est pas un tampon.

`PRO_GATE_REF` non plus n'est pas un tampon, mais il ne faut pas lui demander plus qu'il ne peut. Il choisit
l'arbre de référence, et il ne peut pas empêcher un lanceur de le pointer sur la page qu'il mesure : posé à
`HEAD`, il fait comparer la page à elle-même. Ce cas est détecté et nommé, l'égalité y est déclarée non
concluante au lieu d'être verte, mais un lanceur décidé à se tromper a le dernier mot. C'est pour ça que
l'origine de la référence est imprimée à chaque exécution, et qu'une revue la lit.

La porte prend une minute, pas trente-cinq secondes : 65,8 s au mur sur cette machine, dont 40,0 s dans les
neuf contrôles, le reste en démarrage de Chromium, chargement des fontes et prises. Un push qui la déclenche
coûte ce qu'elle coûte, plus l'extraction de l'arbre.

La porte est branchée, et le banc ne l'est pas. Le hook `pre-push` local vit dans `.orchestrator/install-hooks.sh`,
à côté du `post-commit` du filigrane : un push qui touche `pro/` ou `tests/pro-gate.mjs` paie la porte, un
push de documentation ne paie rien, et le banc de mutants (16 minutes) reste à la demande. Le hook ne mesure
pas le checkout : il extrait la **réf poussée** avec `git archive` dans un dossier temporaire et lance la
porte dessus avec `--commit <sha>`, donc il répond de ce qui part, pas de ce qui traîne. Deux conséquences,
toutes deux mesurées en revue : une retouche non commitée dans le checkout ne refuse plus un push propre
(le hook dit qu'il ne la mesure pas), et un push d'une branche pendant qu'une autre est extraite se mesure
sur la branche poussée, pas sur celle qui est ouverte. Si l'arbre poussé ne peut pas être extrait, le push
est refusé plutôt que mesuré sur un autre arbre. Les deux hooks se posent séparément (`--install-push`,
`--install-commit`), donc brancher la porte ne pose pas le filigrane. Ils vivent dans le répertoire git,
partagé par tous les worktrees : l'installation vaut pour tout le dépôt, un `pre-push` déjà présent est
conservé en `pre-push.at-pro-gate.prev` et continue de tourner, et le retrait rend l'état d'avant. Le
contournement existe en deux formes et il est bruyant, parce qu'une porte qu'on ne peut pas franchir en
connaissance de cause finit contournée en silence : `PRO_GATE_SKIP=1 git push` l'annonce en clair,
`git push --no-verify` saute le hook sans le dire.

```sh
./.orchestrator/install-hooks.sh --install-push    # pose le pre-push de la porte, et rien d'autre
./.orchestrator/install-hooks.sh --status          # ce qui est posé, et ce qui a été conservé
./.orchestrator/install-hooks.sh --print-push      # le corps du hook, sans rien poser
./.orchestrator/install-hooks.sh --uninstall-push  # rend l'état d'avant
node tests/pro-gate.mjs                            # la porte, à la main, une minute
node tests/pro-gate.mjs --commit <sha>             # la porte sur un commit, HEAD par défaut
PRO_GATE_EGALITE=1 node tests/pro-gate.mjs         # force l'égalité, ne peut que durcir
node tests/pro-gate.mjs --mutants                  # le banc, à la demande, 16 min
```

Le contrôle 1 sépare deux choses que le contrat distingue : un slot vide reste en `display: contents`
et ne crée aucune boîte ; un slot rempli peut porter une boîte, mais seulement si la règle qui la pose
vient de `pro/css/<module>.css`, la feuille du module que son `data-slot` nomme. La porte lit la feuille
gagnante dans le CSSOM, pas la valeur calculée seule, et refuse une boîte posée par `pro.css` ou par la
feuille d'un autre. Un enfant de slot masqué volontairement (attribut `hidden`, ou `display: none`
calculé) est exempté de la règle de peinture et cité dans le résumé du contrôle ; il reste soumis à la
déclaration dans `RACINES`, sinon la porte ne saurait pas dire ce qu'elle n'a pas mesuré.

Les marqueurs du contrôle 8 (`#copy-profile`, `.cc-root-certs`, `.cc-hex`, `.sr-root`, `ul.bars` et leurs
voisins) ne sont pas jugés légitimes par une liste écrite à la main : chacun est compté dans la page et dans
la référence sans JavaScript, et seul un écart est une trace. Sans ça, la carte #38 qui a posé
`#copy-profile` en HTML statique faisait refuser la page pour une raison qui n'a rien à voir avec les
modules.

Un marqueur vaut par la classe que le module peint, pas par son nom d'origine : compté zéro des deux côtés,
il sort en "absent des deux côtés" et se lit comme une mesure faite alors qu'il ne surveille rien. La carte
#84 a corrigé ce cas sur `#slot-certs`, où le marqueur citait `.cc-card`, la carte de la présentation
d'avant, que la carte #72 remplace par un nid d'hexagones. Le slot porte donc deux marqueurs, un par rang,
parce qu'une fuite peut prendre l'un ou l'autre : `div.cc-root.cc-root-certs`, la racine, et `.cc-hex`, la
feuille du nid. Mesuré dans le DOM de l'arbre livré, avec exécution : un élément pour la racine, six pour
`.cc-hex`, et zéro `li.cc-card`.

Ce que le contrôle 8 compte est la page sans exécution, où ces deux classes valent zéro des deux côtés :
un marqueur ne s'y allume que si une fuite les écrit dans le HTML statique. C'est un canari de fuite, pas un
témoin de peinture. La peinture, elle, est tenue par deux contrôles qui ne nomment chacun qu'une des deux
classes, et la distinction compte : le contrôle 1 déclare l'enfant du slot, `div.cc-root.cc-root-certs` dans
`RACINES`, donc la racine seule ; le contrôle 3 compte `.cc-root` et `.cc-hex`, donc le garde et la feuille,
jamais `.cc-root-certs`. Aucun des deux ne nomme les deux.

Le rang de la racine est le seul stable : il est déclaré dans `RACINES`, donc une racine renommée rougit au
contrôle 1 au lieu de s'éteindre en silence. Le garde d'idempotence du module, lui, est `.cc-root`
(`pro/js/certs-coco.js:44`), pas `.cc-root-certs` : la racine du slot n'est pas ce qui empêche un rejeu de
peindre deux fois. La feuille, elle, rougit au contrôle 3 depuis #84, qui refuse désormais une classe
comptée à zéro avant le rejeu, et c'est ce que le témoin du renommage mesure. Une feuille que personne ne
compte ne rougit nulle part : c'est pour ça que les deux rangs sont dans la table et non un seul.

Ce que #84 gagne est là, et pas ailleurs : une fuite statique de `.cc-hex` dans le HTML est attrapée par le
contrôle 8, et le contrôle 3 nomme la feuille réellement peinte au lieu d'une classe morte. Ce n'est pas une
détection nouvelle du contrôle 3, qui mordait déjà sur le garde : c'est une maille plus fine, et un compte
qui ne peut plus être vrai à zéro.

Elle ne couvre pas : une casse statique introduite dans un commit qui touche `index.html`, puisque
l'égalité y est remplacée par une ligne (c'est écrit plus haut, et c'est ce qui laisse passer un titre
masqué) ; le rendu d'une section qu'un module repeint (elle porte un slot peint, la porte
l'écarte et le dit), les images rasterisées (masquées de la comparaison, leurs boîtes restent comparées),
les gestes, le clavier et le focus, ni l'accessibilité au-delà de ce que les contrôles nomment. Le banc
`node tests/pro-gate.mjs --mutants` casse une règle par contrôle dans une copie temporaire hors du dépôt
et exige une porte rouge qui la nomme.

Le registre des angles morts connus porte, depuis #84, une ligne de plus : `display: none` sur une classe
marquée ne fait rougir aucun contrôle. Le contrôle 1 exempte un enfant de slot masqué volontairement et le
cite dans son résumé au lieu de le refuser, et le contrôle 8 lit une page sans exécution où la feuille ne
crée rien. C'est un choix du contrat, pas un oubli, mais la porte ne le mesure pas.

Un module nouveau est une ligne dans la table de ce fichier et, si sa racine est inconnue de la porte, une
ligne dans `RACINES` de `tests/pro-gate.mjs` : même friction que la table des scalaires de
`tests/model-gate.mjs`, et c'est elle qui empêche un slot de changer de forme sans que personne le voie.

Le manifeste de `pro/tools/captures-manifest.json` a été refait sur l'état de la carte #42, et la phrase
de `pro/tools/README.md` qui disait que les vingt-cinq prises ne bougeaient aucun pixel est corrigée : elle
était vraie slots vides, fausse dès la première carte qui peint.
