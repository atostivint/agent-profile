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
| #39 | registre de compétences et fiche partagée | `css/skills-registry.css`, `js/skills-registry.js` | `#slot-skills-parcours`, `#slot-skills-projets` | fin de `<section id="parcours">`, après `#slot-timeline` ; fin de `<section id="projets">`, après le `xray-note` qui cite `data/projects.json` |
| #6 | pop-up et démarrage Windows XP | `css/retro-boot.css`, `js/retro-boot.js` | `#slot-retro-boot` | fin de `<body>`, juste avant `.boot-veil` |

## Chargement, événements, empilement

Les sept CSS sont liés dans le `<head>` après `pro.css` et avant le garde-fou inline, dernière feuille
lue ; les sept JS en `defer`, après `pro.js`, dans l'ordre de la table. Un slot absent ne casse rien :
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
déplacée sur la puce soeur. Les trois sont des mutants du banc, qui les fait
tourner sur une copie de `pro/index.html` que le gate lit par la variable
`MODEL_GATE_PAGE` : la page du dépôt n'est jamais touchée.

Les deux figures du registre (116 entrées, 86 sans définition) vivent dans
`meta.compteurs` ; `SCALAIRES` les lit au lieu de les écrire, comme les quatre
figures que la carte #37 y a déplacées.

Conséquence de lecture, écrite ici parce qu'elle surprend : les vingt-neuf
infobulles de `#domaines` **restent** dans `pro/index.html`, et le panneau de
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

Le module tient un panneau par section servie, avec une région vivante par
panneau, vide au chargement, et une annonce qui ne se répète jamais : deux
gestes qui donnent la même phrase n'écrivent qu'une fois. La page porte neuf
`role="status"`, donc neuf régions vivantes, et quatre d'entre elles annoncent
une définition : les deux de ce module dans Parcours et Projets, et les deux que
#28 tient dans Domaines.

Ce module peint dans deux slots et n'annonce pourtant qu'une fois : la règle de
la table vaut pour un module, pas pour un slot. Le `detail` garde ses deux clés,
`module` et `slot`, et `slot` porte le premier slot peint dans l'ordre du
document, `#slot-skills-projets` aujourd'hui, calculé par
`compareDocumentPosition` et non supposé par l'ordre du tableau : dans cette page
la section Projets précède la section Parcours. Il n'y a pas de liste des slots,
et c'est une décision, pas un oubli : le contrat dit qu'aucun module ne lit le
DOM d'un autre, donc aucun consommateur n'a besoin de savoir que l'écriture est
allée dans deux slots, et une liste ouvrirait une forme que personne ne lit en
laissant croire qu'on peut s'y fier. Le jour où un consommateur en aura besoin,
ce sera une décision de contrat, avec sa porte. Même raison pour le `title` des
puces inertes : un `title` n'accepte pas de paire fr/en, donc il est réécrit à
chaque bascule de langue, et pas seulement au chargement.

Un panneau unique pour les deux sections obligerait à lire une définition à
l'autre bout de la page : le panneau de Parcours reste donc dans Parcours, celui
de Projets dans Projets, et #domaines garde le sien, celui de #28, que ce module
ne touche ni en lecture ni en écriture. Le premier élément actif affiche sa fiche
dès le chargement : c'est ce qui dit qu'une puce se lit.

`tests.html` charge `/index.html`, la page rétro, et **aucun fichier de `pro/`** : une porte verte y prouve
la non-régression de l'autre page, jamais le comportement d'un module. C'est pourquoi `pro/` a la sienne.

## Porte

```
node tests/pro-gate.mjs
```

Elle couvre, mesuré sur `pro/index.html` servi en local : tous les slots que la page porte, leur
`data-slot`, leur `display: contents` quand ils sont vides, les enfants exacts de chacun, et la feuille qui
pose une boîte quand un slot rempli en porte une ; un
`pro:module-ready` par module qui peint et aucun pour une coquille ; l'idempotence du rejeu de chaque
`pro/js/<nom>.js` de la table de ce fichier ; l'absence de `.l-fr`, `.l-en`, `.fr-only`, `.en-only` dans le
CSSOM de toutes les feuilles de module, et la langue de ce qu'un module écrit après la bascule ; l'échelle
d'empilement ; les neuf codepoints interdits ; la page sans JavaScript, comparée à la référence sans
JavaScript ; l'invariance au pixel hors des slots peints, à hauteur égale (la référence est la page servie
sans les paires de modules, code et feuilles, tout le reste actif).

La référence du contrôle sans JavaScript n'est plus un commit figé : la porte lit `git rev-parse HEAD^`,
c'est-à-dire HEAD privé des fichiers de la carte, et l'affiche en entête. Une carte livre un commit qui ne
touche que ses propres fichiers, donc ce parent est l'état juste avant elle, et la constante ne se périme
plus à chaque fusion. Si un besoin de comparaison ponctuel se présente, `PRO_GATE_REF=<commit>` remplace la
référence sans toucher au fichier. Une carte qui change le rendu sans JavaScript hors de son périmètre ne
se contente pas de déplacer un SHA : elle casse sa propre porte au contrôle 8, et c'est là qu'il faut lire
la ligne, pas dans une constante.

Le contrôle 1 sépare deux choses que le contrat distingue : un slot vide reste en `display: contents`
et ne crée aucune boîte ; un slot rempli peut porter une boîte, mais seulement si la règle qui la pose
vient de `pro/css/<module>.css`, la feuille du module que son `data-slot` nomme. La porte lit la feuille
gagnante dans le CSSOM, pas la valeur calculée seule, et refuse une boîte posée par `pro.css` ou par la
feuille d'un autre. Un enfant de slot masqué volontairement (attribut `hidden`, ou `display: none`
calculé) est exempté de la règle de peinture et cité dans le résumé du contrôle ; il reste soumis à la
déclaration dans `RACINES`, sinon la porte ne saurait pas dire ce qu'elle n'a pas mesuré.

Les marqueurs du contrôle 8 (`#copy-profile`, `.cc-card`, `.sr-root`, `ul.bars` et leurs voisins) ne sont
pas jugés légitimes par une liste écrite à la main : chacun est compté dans la page et dans la référence
sans JavaScript, et seul un écart est une trace. Sans ça, la carte #38 qui a posé `#copy-profile` en HTML
statique faisait refuser la page pour une raison qui n'a rien à voir avec les modules.

Elle ne couvre pas : le rendu d'une section qu'un module repeint (elle porte un slot peint, la porte
l'écarte et le dit), les images rasterisées (masquées de la comparaison, leurs boîtes restent comparées),
les gestes, le clavier et le focus, ni l'accessibilité au-delà de ce que les contrôles nomment. Le banc
`node tests/pro-gate.mjs --mutants` casse une règle par contrôle dans une copie temporaire hors du dépôt
et exige une porte rouge qui la nomme.

Un module nouveau est une ligne dans la table de ce fichier et, si sa racine est inconnue de la porte, une
ligne dans `RACINES` de `tests/pro-gate.mjs` : même friction que la table des scalaires de
`tests/model-gate.mjs`, et c'est elle qui empêche un slot de changer de forme sans que personne le voie.

Le manifeste de `pro/tools/captures-manifest.json` a été refait sur l'état de la carte #42, et la phrase
de `pro/tools/README.md` qui disait que les vingt-cinq prises ne bougeaient aucun pixel est corrigée : elle
était vraie slots vides, fausse dès la première carte qui peint.
