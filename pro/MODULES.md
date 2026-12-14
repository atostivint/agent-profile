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
`profile-langchange` (`detail.lang`), et styler ses propres classes. Cet événement part de `pro.js` à
chaque bascule, y compris la bascule en session : un module qui écrit un nom accessible ou une annonce
en JavaScript n'a pas d'autre source. La carte #28 l'y a ajouté, parce que la page ne le dispatchait
pas : c'est une réparation de contrat, faite une fois, et pas un droit d'entrée dans `pro.js`.

Une exception, et une seule : quand la carte exige qu'un élément de la section ne subsiste plus (la
carte #28 et ses barres de progression), le module peut le retirer du document à condition de cloner
d'abord l'information qu'il porte là où elle reste lisible, de le faire après la peinture, et de le
commenter dans son fichier. Sans JavaScript le retrait n'a pas lieu : le repli garde tout, et c'est la
feuille qui masque l'ancienne présentation, sous une classe d'état que le module pose sur sa propre
section. Pas de `:has()` pour ce masquage : un moteur qui rejette ce sélecteur afficherait les deux
présentations à la fois au lieu de retomber sur l'ancienne.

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
`fixed` sauf le lien d'évitement. `#slot-nav` se place à 20 et `#slot-retro-boot` à 30 : la modale gagne
sur les deux, parce qu'elle piège le focus, le voile gagne sur tout, et aucun module ne passe devant
`.uac-overlay`.

Dette : `pro/tools/README.md` dit que les vingt-cinq prises de référence ne changent aucun pixel, vrai
tant que les slots sont vides ; la première carte qui peint refait ce manifeste et corrige cette phrase.
