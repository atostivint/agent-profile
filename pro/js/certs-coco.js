/* Module certs-coco : reperes, nid d'hexagones de certifications, fenetre
   Coco. Cartes #33, #72, #73, #121 et #134, et elles seules. Slots : #slot-reperes,
   #slot-certs, #slot-coco. Charge par pro/index.html en defer, apres pro.js.

   Trois responsabilites, et rien d'autre.
   1. Les quatre chiffres de la section Reperes deviennent la vue de la carte
      #73 dans #slot-reperes : dessin anime par chiffre, chiffre en gros, et
      periode et contexte dans une infobox flottante au survol, au focus et au
      tap. Les quatre entrees sont lues dans ul.facts, la liste du document :
      aucun chiffre, aucune periode et aucune note ne sont ecrits ici. Les
      compteurs s'incrementent une seule fois, a la premiere entree du bloc
      dans le viewport, puis gardent leur valeur finale, qui est celle du
      document. Moins de mouvement : rien n'est anime et la valeur finale est
      la d'emblee.
   2. Les certifications du modele de contenu deviennent six hexagones en nid
      d'abeille (#72) : grand logo de l'emetteur, titre court et niveau dans
      l'hexagone, et une carte HUD qui donne le titre complet, la periode, le
      statut, les competences liees du vivier en puces compactes dont la
      definition s'ouvre dans une infobox flottante au survol, au focus et au
      tap (#119), et le lien de verification du modele. Sur petit ecran la
      premiere certification est selectionnee et son panneau visible des le
      chargement (#119, retour F06). Depuis #134 la carte ne change qu'au clic,
      a Entree ou a Espace : ni le survol ni le focus ne selectionnent un
      hexagone, pour que le lien de verification reste stable sous le curseur
      quand la souris traverse le nid. Aucune donnee n'est ecrite ici : tout est
      lu dans data/content-model.json, et a defaut dans la liste de la section,
      qui vient du meme modele.
   3. Le mot Coco de la phrase du pied, lien inline pose par le HTML statique
      (carte #121), ouvre la mini-fenetre Windows XP Luna avec la photo de
      Coco. Sans JavaScript le lien mene a la photo. Le focus est deplace
      dedans a l'ouverture, piege tant qu'elle est ouverte, et rendu au
      declencheur a la fermeture. Aucun champ de saisie.

   Aucune reference a packet-capture n'est ecrite ici, et ce fichier n'en efface
   aucune : les textes du document ne sont pas a moi (pro/MODULES.md).

   Les libelles du module sont ecrits dans les slots par paires .l-fr / .l-en, et
   cette feuille ne les style pas : le garde-fou inline de la page reste la seule
   autorite sur la langue. Les attributs qui ne peuvent pas porter deux langues
   (title, aria-label, alt) vivent en data-* sur mes propres noeuds et sont
   poses ici, a l'init puis sur profile-langchange, sans jamais agir deux fois
   pour la meme langue. */
(function () {
  'use strict';

  var slots = {
    reperes: document.getElementById('slot-reperes'),
    certs: document.getElementById('slot-certs'),
    coco: document.getElementById('slot-coco')
  };

  /* Garde d'idempotence, deuxieme instruction : un rejeu du module trouvait ses
     slots remplis et posait une deuxieme racine. Le marqueur est ma propre
     racine, dans les trois slots qui en portent une. */
  if (document.querySelector('#slot-reperes .cc-root, #slot-certs .cc-root, #slot-coco .cc-root')) {
    return;
  }

  if (!slots.reperes || !slots.certs || !slots.coco) {
    return;
  }

  /* #slot-reperes porte la vue de la carte #73 : c'est le seul endroit d'ou ce
     module ecrit, comme pour ses deux autres slots. La liste ul.facts de la
     section n'est pas retirees du DOM, elle est masquee par la feuille sous la
     classe d'etat .cc-rep-on, donc sans JavaScript elle reste entiere et
     annoncee : un seul des deux chemins peint et parle a la fois. */

  var racine = document.documentElement;
  var langue = racine.lang === 'en' ? 'en' : 'fr';
  var pret = false;

  var CIBLE_REPERES = '#reperes .facts';
  var CLE_COMPTE = 'data-cc-compte';
  var FICHIER_MODELE = '../data/content-model.json';

  /* Les deux emetteurs du modele. Un emetteur sans marque connue n'en recoit
     pas : mieux vaut pas d'image qu'une image fausse.

     Azure garde son PNG du depot, pose tel quel : son bleu se lit sur le fond
     du nid dans les quatre rendus. AWS n'a pas de PNG pose : depuis #134 son
     logo est le vrai fichier officiel, visuels/aws-logo-transparent.svg
     (Wikimedia Commons), que la feuille peint par masque en deux tons, le mot
     dans la couleur du texte du theme et le sourire dans l'orange de la marque.
     Un fichier vide ici dit que la marque ne charge aucune image, et le
     modificateur de classe suffit a la feuille pour choisir le bon trace. */
  var LOGOS = [
    { motif: /^aws$/i, fichier: '', marque: 'aws' },
    { motif: /^(microsoft|azure)/i, fichier: '../img/azure_logo.png', marque: 'azure' }
  ];

  /* --------------------------------------------------------- outils communs */

  /* Les blancs courants sont ramasses en une espace, mais les espaces
     insecables (U+00A0) et fines insecables (U+202F) sont preservees : le
     document s'en sert comme separateur de milliers dans le chiffre 2 000+
     (F21), et les reduire a une espace standard l'elargirait a l'ecran. C'est
     ce net qui lisait le document et reposait le chiffre dans la vue : sans
     cette preservation, la vue affichait "2 000+" avec une espace large alors
     que la liste source porte deja l'espace fine. */
  function net(texte) {
    return (texte || '').replace(/[^\S\u00a0\u202f]+/g, ' ').trim();
  }

  function noeud(balise, classe) {
    var e = document.createElement(balise);
    if (classe) {
      e.className = classe;
    }
    return e;
  }

  /* Une paire de libelles : les deux langues sont dans le DOM, la feuille
     inline de la page montre celle du document. Aucune phrase n'est ecrite
     deux fois ailleurs qu'ici, et rien ne depend de la langue au chargement. */
  function paire(fr, en) {
    var fragment = document.createDocumentFragment();
    var spanFr = noeud('span', 'l-fr');
    spanFr.setAttribute('lang', 'fr');
    spanFr.textContent = fr;
    var spanEn = noeud('span', 'l-en');
    spanEn.setAttribute('lang', 'en');
    spanEn.textContent = en;
    fragment.appendChild(spanFr);
    fragment.appendChild(spanEn);
    return fragment;
  }

  function pairOuMeme(objet) {
    if (!objet) {
      return { fr: '', en: '' };
    }
    var fr = net(objet.fr);
    return { fr: fr, en: objet.en ? net(objet.en) : fr };
  }

  /* ------------------------------------------- 1. reperes : la vue (#73) */

  /* La carte #73 demande une vue, et plus seulement des compteurs : quatre
     chiffres plus grands, un micro-SVG anime par chiffre, et la periode et la
     note de contexte deportees dans une infobox flottante qui s'ouvre au
     survol, au focus et au tap. La source ne change pas : les quatre entrees
     sont lues dans ul.facts, la liste que pro/index.html porte deja, donc
     aucun chiffre, aucune periode et aucune note ne sont ecrits ici. Sans
     JavaScript la liste reste entiere ; c'est la feuille qui la masque, sous
     la classe d'etat .cc-rep-on que ce fichier pose sur la section.

     Le slot #slot-reperes porte la vue, et lui seul. La carte #33 l'avait
     laisse vide pour ne pas doubler les compteurs : elle animait la liste sur
     place. La #73 change la presentation et pas seulement l'animation, donc
     elle remplit son slot et masque la liste par la classe d'etat, comme #72
     l'a fait pour ul.certs. Une seule vue est peinte et une seule est
     annoncee : c'est la condition du remplissage, et la porte ne compare plus
     le bloc #reperes au pixel des que ce slot a des enfants.

     Le clavier et le doigt font la meme chose partout : choisir un chiffre.
     Ce que le choix montre depend de la largeur, et de la largeur seule : sur
     une colonne large, l'infobox flottante, au survol comme au focus comme au
     clic qui l'epingle ; sous 900 px, le panneau pose sous la bande de quatre
     onglets, qui porte le dessin, le libelle et le contexte du chiffre choisi,
     sans jamais une grille de deux sur deux. */

  /* Le micro-SVG de chaque chiffre, choisi par la valeur du chiffre et non par
     son rang dans la liste : un nombre que cette table ne connait pas ne recoit
     aucun dessin, plutot qu'un dessin qui parlerait d'autre chose. Les quatre
     valeurs sont celles du document, lues a l'execution.

     Ce que chaque dessin a le droit de dire, et ce qu'il ne dit pas :
     - la matrice de 300+ est une population, pas un compte : douze noeuds ne
       font pas trois cents environnements, et aucun texte ne le suggere ;
     - le radar de 10+ est un instrument : ses trois cercles sont des cercles
       de portee, pas une echelle, et il n'y a ni axe ni graduation ; ses trois
       barres a droite n'en ont pas davantage ;
     - le nid de 6 compte, lui, pour de vrai : six hexagones pour six
       certifications, et c'est la geometrie exacte du nid de #72 ;
     - la courbe de 2 000+ est un cumul trace, sans axe, sans graduation et
       sans point date : on ne peut pas y lire un rythme, seulement le trace. */
  var VIZ = {
    300: 'matrice',
    10: 'radar',
    6: 'nid',
    2000: 'courbe'
  };

  var SVG_OUVRANT = '<svg class="cc-rep-svg" viewBox="0 0 58 28" aria-hidden="true" focusable="false">';

  /* Douze noeuds, quatre colonnes de trois, allumes en vague par un delai qui
     se decale le long de la diagonale. Aucun d'eux n'est un environnement :
     c'est une population qui s'allume, rien de plus. */
  function svgMatrice() {
    var sortie = [SVG_OUVRANT];
    var colonnes = [2, 15, 28, 41];
    var lignes = [3.5, 11.5, 19.5];
    lignes.forEach(function (y, l) {
      colonnes.forEach(function (x, c) {
        var delai = Math.round((c + l) * 0.12 * 100) / 100;
        sortie.push('<rect class="cc-rep-dot" x="' + x + '" y="' + y + '" width="5" height="5"'
          + ' fill="currentColor" style="animation-delay:' + delai + 's"/>');
      });
    });
    sortie.push('</svg>');
    return sortie.join('');
  }

  /* Le radar de la maquette, passe a gauche : trois cercles de portee qui
     pulsent en decalage, le balayage autour du cercle de gauche, et trois
     barres a droite. Les rayons sont ceux du trace, pas une mesure : 12, 7,6
     et 3,2 dans une boite de 58 sur 28. Les barres vont de 54 a 42 en
     ordonnee 9, 15 et 21 : trois traits sans axe ni graduation, donc aucune
     valeur ne peut s'y lire. Le balayage tourne autour du cercle de gauche,
     d'ou le changement d'origine dans la feuille. */
  function svgRadar() {
    return [
      SVG_OUVRANT,
      '<circle class="cc-rep-rang" cx="14" cy="14" r="12" fill="none" stroke="currentColor" stroke-width="1.2"/>',
      '<circle class="cc-rep-rang" cx="14" cy="14" r="7.6" fill="none" stroke="currentColor" stroke-width="1.2"/>',
      '<circle class="cc-rep-rang" cx="14" cy="14" r="3.2" fill="none" stroke="currentColor" stroke-width="1.2"/>',
      '<g class="cc-rep-balayage">',
      '<path d="M14,14 L14,2 A12,12 0 0,1 24.4,8 Z" fill="currentColor" fill-opacity="0.26"/>',
      '<line x1="14" y1="14" x2="14" y2="2" stroke="currentColor" stroke-width="1.6"/>',
      '</g>',
      '<circle cx="14" cy="14" r="1.7" fill="currentColor"/>',
      '<line class="cc-rep-barre" x1="30" y1="9" x2="54" y2="9" stroke="currentColor" stroke-width="1.6" style="animation-delay:0s"/>',
      '<line class="cc-rep-barre" x1="30" y1="15" x2="48" y2="15" stroke="currentColor" stroke-width="1.6" style="animation-delay:.6s"/>',
      '<line class="cc-rep-barre" x1="30" y1="21" x2="42" y2="21" stroke="currentColor" stroke-width="1.6" style="animation-delay:1.2s"/>',
      '</svg>'
    ].join('');
  }

  /* Six hexagones, pointe en haut, hauteur = largeur fois 2 sur racine de 3 :
     la geometrie du badge AWS, celle du nid de #72, a l'echelle du pictogramme.
     Trois en haut, trois decales d'un demi-pas et remontes de trois quarts de
     hauteur, donc emboites par les aretes obliques. Ici le compte est le
     sujet : six hexagones, six certifications. */
  function svgNid() {
    var largeur = 13;
    var hauteur = Math.round((largeur * 2 / Math.sqrt(3)) * 1000) / 1000;
    var pas = largeur + 1.6;
    var quart = hauteur / 4;

    function sommet(x, y) {
      var points = [
        [x + largeur / 2, y], [x + largeur, y + quart], [x + largeur, y + 3 * quart],
        [x + largeur / 2, y + hauteur], [x, y + 3 * quart], [x, y + quart]
      ];
      return points.map(function (p) {
        return (Math.round(p[0] * 100) / 100) + ',' + (Math.round(p[1] * 100) / 100);
      }).join(' ');
    }

    var sortie = [SVG_OUVRANT];
    var rang = 0;
    [[3, 1.5], [3 + pas / 2, 1.5 + 0.75 * hauteur]].forEach(function (ligne) {
      for (var i = 0; i < 3; i += 1) {
        var delai = Math.round(rang * 0.32 * 100) / 100;
        sortie.push('<polygon class="cc-rep-hex" points="' + sommet(ligne[0] + i * pas, ligne[1])
          + '" style="animation-delay:' + delai + 's"/>');
        rang += 1;
      }
    });
    sortie.push('</svg>');
    return sortie.join('');
  }

  /* Le cumul de 2 000+ : le meme trace deux fois, une fois en repoussoir et une
     fois dessine par le trait qui se pose. pathLength donne une longueur de
     100 au trace, donc le tiret n'a pas a etre recalcule a la main si un point
     bouge. Aucun axe, aucune graduation, aucun point date.

     L'ordonnee descend a chaque pas, 24 puis 19 puis 15 puis 9 puis 4 : a
     l'ecran cela monte, et c'est ce qu'un cumul fait. La version precedente
     remontait entre le deuxieme et le troisieme point, donc descendait a
     l'ecran : une courbe de cumul qui redescend est un dessin faux, meme sans
     axe pour le dire. */
  function svgCourbe() {
    var trace = '2,24 15,19 28,15 41,9 54,4';
    return [
      SVG_OUVRANT,
      '<polyline points="' + trace + '" fill="none" stroke="currentColor" stroke-opacity="0.22"'
        + ' stroke-width="1.5" stroke-linejoin="round"/>',
      '<polyline class="cc-rep-trace" points="' + trace + '" pathLength="100" fill="none"'
        + ' stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
      '<circle class="cc-rep-noeud" cx="54" cy="4" r="2.4" fill="currentColor"/>',
      '</svg>'
    ].join('');
  }

  function svgDe(sorte) {
    if (sorte === 'matrice') {
      return svgMatrice();
    }
    if (sorte === 'radar') {
      return svgRadar();
    }
    if (sorte === 'nid') {
      return svgNid();
    }
    if (sorte === 'courbe') {
      return svgCourbe();
    }
    return '';
  }

  function mouvementReduit() {
    return !!(window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* Une paire de langues lue dans le document, dans l'ordre ou elle s'y trouve.
     Les quatre chiffres ne portent pas tous une paire (3 00+ et 10+ sont deux
     fois les memes chaines, 2 000+ vaut 2K+ en anglais) : un noeud sans .l-en
     donne deux fois son texte, et c'est bien ce que la page dit. */
  function pairesDe(el) {
    if (!el) {
      return { fr: '', en: '' };
    }
    var fr = el.querySelector('.l-fr');
    var en = el.querySelector('.l-en');
    if (fr || en) {
      return {
        fr: net(fr ? fr.textContent : (en ? en.textContent : '')),
        en: net(en ? en.textContent : (fr ? fr.textContent : ''))
      };
    }
    var seul = net(el.textContent);
    return { fr: seul, en: seul };
  }

  /* La valeur d'un chiffre, telle que le document l'ecrit : "300+" vaut 300,
     "2 000+" vaut 2000, "2K+" vaut 2000 aussi. Le K est le seul multiplicateur
     que la page emploie, et l'espace insecable des milliers est retire. */
  function cibleDe(texte) {
    var t = net(texte).replace(/[\s\u00a0\u202f]/g, '');
    var chiffres = t.replace(/[^0-9]/g, '');
    if (!chiffres) {
      return 0;
    }
    var valeur = parseInt(chiffres, 10);
    return /k/i.test(t) ? valeur * 1000 : valeur;
  }

  /* Les quatre entrees de la section, lues dans le document. Rien n'est
     suppose : une liste plus courte donne moins de chiffres, et un chiffre
     sans periode n'a pas de periode. */
  function lireReperes() {
    var sortie = [];
    Array.prototype.forEach.call(
      document.querySelectorAll(CIBLE_REPERES + ' > li'),
      function (item) {
        var nombre = item.querySelector('.fact-num');
        if (!nombre) {
          return;
        }
        var num = pairesDe(nombre);
        var cible = cibleDe(num.fr) || cibleDe(num.en);
        var note = item.querySelector('.fact-note');
        sortie.push({
          num: num,
          cible: cible,
          viz: VIZ[cible] || '',
          label: pairesDe(item.querySelector('.fact-label')),
          periode: pairesDe(item.querySelector('.fact-meta')),
          note: note ? pairesDe(note) : null
        });
      }
    );
    return sortie;
  }

  /* L'etat de la vue. numeros porte les noeuds de chiffre a animer, entrees la
     donnee de chaque colonne, pour les noms accessibles et pour la langue. */
  var vue = {
    rail: null,
    hits: [],
    viz: [],
    lbl: [],
    ctx: [],
    choisi: 0,
    epingle: false
  };
  var numeros = [];
  var minuteurFermeture = null;

  /* Sous 900 px, la feuille empile : la bande de quatre onglets en haut, et le
     panneau du chiffre choisi dessous. Au-dessus, les quatre colonnes et
     l'infobox flottante. Le seuil est lu ici et dans la feuille, mot pour mot. */
  var sousRail = window.matchMedia ? window.matchMedia('(max-width: 899px)') : null;

  function enPetit() {
    return !!(sousRail && sousRail.matches);
  }

  /* Le placement de l'infobox : sous la cellule, a huit pixels de son bas, et
     recalee dans la fenetre quand elle deborderait a droite ou en bas.

     La carte #90 a renverse le sens d'ouverture, et c'est une mesure qui l'a
     demande : ouverte au-dessus, la boite recouvrait le micro-SVG de la cellule
     et le titre de la section a 1440 px. Elle ne s'ouvre donc plus jamais
     au-dessus, meme quand la place manque en dessous : la branche de repli qui
     la renvoyait en haut a ete retiree apres la revue, parce qu'elle
     reintroduisait le defaut pour un geste banal, defiler la section vers le bas
     puis survoler une puce. Mesure sur une puce a 815-859 dans une fenetre de
     900 : avant, la boite sortait en 709-807, donc au-dessus, et recouvrait le
     titre (719-747) et le micro-SVG (769-815) ; apres, elle est ramenee dans la
     fenetre et sort en 790-888, le titre reste degage.

     Ce que ce choix coute, dit franchement, et mesure. Dans le cas ordinaire, ou
     la puce est au milieu de la fenetre, la boite ouverte dessous couvre le
     libelle de la colonne survolee : mesure a 1440 px, une boite de 498 a 596
     sur un libelle de 490 a 581. C'est le transfert d'occlusion constate en
     revue, et il est assume : le libelle du chiffre survole n'est plus lisible
     en entier tant que la boite est ouverte, mais il reste le nom accessible du
     bouton, donc il est annonce, et la boite dit la periode et la note de ce
     meme chiffre. Dans le cas extreme, ou la puce est a quarante pixels du bas
     de la fenetre, aucune position ne peut satisfaire les deux contraintes a la
     fois : tenir sous la puce demande de commencer a 815, tenir dans la fenetre
     demande de finir a 888 au plus, et la boite mesure 98 px ; la derniere
     branche garde donc le bas de la fenetre et le bas du micro-SVG est couvert
     sur ces vingt-cinq pixels. Le titre, lui, ne l'est jamais, et c'est le
     critere de la carte : un en-tete de section masque coute plus qu'un dessin
     dont le chiffre et le libelle restent lisibles. Ce cas ne survit pas au
     geste : le defilement ferme la boite (voir l'ecouteur pose avec les deux
     autres gestes, plus bas).

     L'appelant a pose une position provisoire sous l'ancre avant l'affichage :
     ce n'est qu'une frame, la pose exacte suit. */
  var ECART_TIP = 8;

  function placer(ctx, ancre) {
    var r = ancre.getBoundingClientRect();
    var vw = racine.clientWidth || window.innerWidth;
    var vh = racine.clientHeight || window.innerHeight;
    var marge = 12;
    var largeur = ctx.offsetWidth;
    var hauteur = ctx.offsetHeight;
    var gauche = Math.max(marge, Math.min(r.left, vw - largeur - marge));
    var haut = r.bottom + ECART_TIP;
    if (haut + hauteur > vh - marge) {
      haut = Math.max(marge, vh - hauteur - marge);
    }
    ctx.style.left = Math.round(gauche) + 'px';
    ctx.style.top = Math.round(haut) + 'px';
  }

  function ouvrirTip(i) {
    if (enPetit() || !vue.ctx[i]) {
      return;
    }
    window.clearTimeout(minuteurFermeture);
    var ancre = vue.hits[i];
    var r = ancre.getBoundingClientRect();
    vue.ctx.forEach(function (ctx, j) {
      if (j !== i) {
        ctx.classList.remove('is-ouvert');
      }
    });
    var ctx = vue.ctx[i];
    /* Une position provisoire sous l'ancre, posee avant l'affichage : la boite
       n'a pas encore de largeur, et une boite qui parait au coin haut gauche
       pendant une frame se voit. Provisoire veut dire du meme cote que la pose
       finale, sinon la boite saute d'un bord a l'autre d'une frame a l'autre. La
       pose exacte suit, puis une seconde apres la frame suivante, pour une mise
       en page qui se stabilise. */
    ctx.style.left = Math.round(r.left) + 'px';
    ctx.style.top = Math.round(r.bottom + ECART_TIP) + 'px';
    ctx.classList.add('is-ouvert');
    placer(ctx, ancre);
    if (window.requestAnimationFrame) {
      window.requestAnimationFrame(function () {
        if (ctx.classList.contains('is-ouvert')) {
          placer(ctx, ancre);
        }
      });
    }
  }

  function fermerTip() {
    window.clearTimeout(minuteurFermeture);
    vue.ctx.forEach(function (ctx) {
      ctx.classList.remove('is-ouvert');
    });
    vue.epingle = false;
  }

  /* Le survol d'une colonne passe d'un noeud a l'autre (le dessin, le chiffre,
     le libelle) : la fermeture est donc differee d'un dixieme de seconde, sinon
     la boite clignote au passage d'un noeud au suivant. Meme motif que la carte
     #67. */
  function planifierFermeture() {
    window.clearTimeout(minuteurFermeture);
    minuteurFermeture = window.setTimeout(function () {
      if (!vue.epingle) {
        fermerTip();
      }
    }, 120);
  }

  /* Choisir, c'est le meme geste au clavier, a la souris et au doigt : la
     colonne choisie est celle dont l'infobox parle, et celle que la bande
     mobile deplie. */
  function choisirRepere(i) {
    vue.choisi = i;
    vue.hits.forEach(function (hit, j) {
      hit.classList.toggle('is-selection', j === i);
      hit.setAttribute('aria-pressed', j === i ? 'true' : 'false');
    });
    vue.viz.forEach(function (viz, j) {
      viz.classList.toggle('is-selection', j === i);
    });
    vue.lbl.forEach(function (lbl, j) {
      lbl.classList.toggle('is-selection', j === i);
    });
    vue.ctx.forEach(function (ctx, j) {
      ctx.classList.toggle('is-selection', j === i);
    });
  }

  /* Le nom accessible du bouton, qui est la phrase entiere du chiffre : le
     chiffre, son libelle, sa periode et son contexte, dans une langue et une
     seule. Il est ecrit en data-cc-label-fr / -en sur le bouton et pose par
     poserAttributsLangue().

     C'est le seul chemin d'annonce, et il l'est devenu par la correction de la
     revue : le libelle et la boite de contexte portent aria-hidden, donc le
     lecteur d'ecran qui tabule entend la phrase une fois, par le bouton, et
     n'a pas a la retrouver dans l'echo visuel. Avant, le paragraphe du libelle
     la redisait sous le bouton, et la boite en ajoutait une de plus par champ
     quand elle s'ouvrait. */
  function nomDe(entree, suffixe) {
    var num = entree.num[suffixe] || '';
    var label = entree.label[suffixe] || '';
    var periode = entree.periode[suffixe] || '';
    var note = entree.note ? (entree.note[suffixe] || '') : '';
    /* Le point median separe trois champs de donnee, dans les deux langues,
       sans une ponctuation qui changerait de sens d'une langue a l'autre. */
    return net([num + ' ' + label, periode, note].filter(Boolean).join(' · '));
  }

  /* --------------------------------------------- les compteurs de la vue */

  /* Un compteur porte un seul nombre : "300+", "10+", "6", "2 000+", "2K+". Le
     prefixe, le suffixe et le separateur de milliers sont gardes tels quels, et
     c'est la chaine du document qui les donne. */
  function morceaux(texte) {
    var trouve = /^(\D*)([0-9][0-9 .\u00a0\u202f]*[0-9]|[0-9])(.*)$/.exec(net(texte));
    if (!trouve) {
      return null;
    }
    var separateur = /\D/.exec(trouve[2]);
    return {
      avant: trouve[1],
      apres: trouve[3],
      cible: parseInt(trouve[2].replace(/\D/g, ''), 10),
      separateur: separateur ? separateur[0] : '',
      groupe: separateur ? 3 : 0
    };
  }

  function formater(valeur, m) {
    var t = String(Math.round(valeur));
    if (m.groupe) {
      var groupes = '';
      for (var i = 0; i < t.length; i += 1) {
        if (i > 0 && (t.length - i) % m.groupe === 0) {
          groupes += m.separateur;
        }
        groupes += t.charAt(i);
      }
      t = groupes;
    }
    return m.avant + t + m.apres;
  }

  /* Suite du correctif 01 (retour Alexandre) : dans OpenMono l'espace fine
     insecable avance de 0,3 em, la moitie de la chasse d'un chiffre (mesure :
     13,2 px contre 26,4 px a 44 px), encore large pour un separateur de
     milliers, et le 2 000+ s'ouvrait. Le separateur est enferme dans un span
     .cc-rep-sp qui lui donne une chasse fixe (la regle vit dans la feuille,
     pres de .cc-rep-num). Le caractere reste dans le DOM, a l'octet pres :
     le texte copie, lu et annonce ne change pas, seule la chasse change.
     word-spacing n'y suffit pas, mesure a l'appui : il ne s'applique pas a
     U+202F. Chaque frame du compteur passe par ici, puisque textContent
     detruirait le span. */
  function ecrireNombre(noeudNombre, texte) {
    var parts = String(texte).split(/([\u00a0\u202f])/);
    if (parts.length < 3) {
      noeudNombre.textContent = texte;
      return;
    }
    noeudNombre.textContent = '';
    parts.forEach(function (part) {
      if (!part) {
        return;
      }
      if (/^[\u00a0\u202f]$/.test(part)) {
        var chasse = noeud('span', 'cc-rep-sp');
        chasse.textContent = part;
        noeudNombre.appendChild(chasse);
      } else {
        noeudNombre.appendChild(document.createTextNode(part));
      }
    });
  }

  function animerCompteurs() {
    if (!numeros.length) {
      return;
    }
    var duree = 900;
    var depart = null;

    function pas(temps) {
      if (depart === null) {
        depart = temps;
      }
      var t = Math.min(1, (temps - depart) / duree);
      var avance = 1 - Math.pow(1 - t, 3);
      numeros.forEach(function (c) {
        if (t >= 1) {
          ecrireNombre(c.noeud, c.final);
          return;
        }
        /* Le premier pas peint deja 1, jamais 0 : l'ease part de zero, donc la
           frame d'ouverture d'un decompte ecrivait 0, 0 et 0K. Une frame de
           zero par compteur, et la phrase de la carte devenait fausse. Le
           dernier pas, lui, repose la chaine du document a l'octet pres. */
        var valeur = Math.round(c.m.cible * avance);
        if (c.m.cible > 0 && valeur < 1) {
          valeur = 1;
        }
        ecrireNombre(c.noeud, formater(valeur, c.m));
      });
      if (t < 1) {
        window.requestAnimationFrame(pas);
      }
    }

    window.requestAnimationFrame(pas);
  }

  /* Une seule entree dans le viewport, une seule animation. L'observateur est
     debranche des la premiere fois et un drapeau garde la porte fermee : un
     defilement aller-retour ne relance rien. Le compte est ecrit sur la section
     pour que la preuve lise le nombre de departs, pas seulement le resultat.
     Moins de mouvement : le document n'est jamais touche, la valeur finale est
     celle de la premiere peinture, et rien n'est observe. */
  function suivreCompteurs() {
    var section = document.getElementById('reperes');
    if (!section || !vue.rail || !numeros.length) {
      return;
    }
    if (mouvementReduit() || !('IntersectionObserver' in window)) {
      return;
    }
    var departs = 0;
    var observateur = new window.IntersectionObserver(function (entrees) {
      if (departs) {
        return;
      }
      var visible = entrees.some(function (e) {
        return e.isIntersecting;
      });
      if (!visible) {
        return;
      }
      departs += 1;
      section.setAttribute(CLE_COMPTE, String(departs));
      observateur.unobserve(vue.rail);
      observateur.disconnect();
      animerCompteurs();
    }, { threshold: 0.25 });
    observateur.observe(vue.rail);
  }

  /* ------------------------------------------------- dessin de la vue */

  function dessinerReperes() {
    if (!slots.reperes) {
      return;
    }
    var liste = lireReperes();
    if (!liste.length) {
      return;
    }

    var racineRep = noeud('div', 'cc-root cc-root-rep');
    /* Le cadre FUI porte le rail : quatre equerres, un filet et le fond du
       panneau, comme dans la maquette. C'est un noeud de plus sous la racine
       du module, pas un enfant de plus dans le slot : la porte ne declare
       qu'une seule racine par slot. */
    var cadre = noeud('div', 'fui-frame');
    var coins = noeud('div', 'fui-corners');
    coins.setAttribute('aria-hidden', 'true');
    cadre.appendChild(coins);
    var rail = noeud('div', 'cc-rep');
    rail.setAttribute('role', 'group');
    /* Le nom du groupe change avec la langue, comme les autres attributs du
       module : data-cc-label est pose par poserAttributsLangue(). */
    rail.setAttribute('data-cc-label-fr', 'Rep\u00e8res, quatre chiffres et leur p\u00e9riode');
    rail.setAttribute('data-cc-label-en', 'Highlights, four figures and their period');

    liste.forEach(function (entree, i) {
      var colonne = '--cc-i:' + (i + 1);
      var bord = i === 0 ? ' cc-rep-premier' : (i === liste.length - 1 ? ' cc-rep-dernier' : '');

      /* Le dessin. Il precede le chiffre dans la colonne large, et le dessin du
         chiffre choisi se pose sous la bande mobile. */
      var svg = svgDe(entree.viz);
      if (svg) {
        var viz = noeud('div', 'cc-rep-viz' + bord);
        viz.setAttribute('style', colonne);
        viz.innerHTML = svg;
        rail.appendChild(viz);
        vue.viz.push(viz);
      }

      /* Le chiffre. C'est un bouton, partout : c'est le seul noeud qui prend le
         focus, et c'est lui qui choisit. aria-pressed dit quel chiffre la vue
         montre, ce qui est la meme chose sur les deux largeurs. */
      var hit = noeud('button', 'cc-rep-hit' + bord);
      hit.type = 'button';
      hit.setAttribute('style', colonne);
      hit.setAttribute('aria-pressed', 'false');
      hit.setAttribute('data-cc-label-fr', nomDe(entree, 'fr'));
      hit.setAttribute('data-cc-label-en', nomDe(entree, 'en'));
      var num = noeud('span', 'cc-rep-num');
      num.appendChild(paire(entree.num.fr, entree.num.en));
      hit.appendChild(num);
      rail.appendChild(hit);
      vue.hits.push(hit);

      /* Les deux langues d'un meme chiffre sont animees ensemble : seule celle
         que la feuille inline montre se voit, et la valeur reposee est celle du
         document, a l'octet pres. La premiere ecriture enferme le separateur
         de milliers dans sa chasse fixe, comme chaque frame du compteur. */
      Array.prototype.forEach.call(num.querySelectorAll('.l-fr, .l-en'), function (noeudNombre) {
        ecrireNombre(noeudNombre, noeudNombre.textContent);
        var m = morceaux(noeudNombre.textContent);
        if (m) {
          numeros.push({ noeud: noeudNombre, final: noeudNombre.textContent, m: m });
        }
      });

      /* Le libelle est peint, jamais annonce : le nom du bouton le porte deja
         en entier, avec la periode et la note. Deux noeuds pour une phrase,
         c'est une double annonce, et la carte #73 en avait une : le bouton
         nommait le libelle et le paragraphe le redisait. aria-hidden dit
         lequel des deux parle, et le seul qui parle est celui qui prend le
         focus. */
      var lbl = noeud('p', 'cc-rep-lbl' + bord);
      lbl.setAttribute('aria-hidden', 'true');
      lbl.setAttribute('style', colonne);
      lbl.appendChild(paire(entree.label.fr, entree.label.en));
      rail.appendChild(lbl);
      vue.lbl.push(lbl);

      /* Le contexte : la periode, puis la note quand la section en porte une.
         C'est le meme noeud qui sert d'infobox flottante sur une colonne large
         et de panneau sous la bande mobile, donc la periode et la note ne sont
         ecrites qu'une fois par chiffre. */
      var ctx = noeud('div', 'cc-rep-ctx' + bord);
      /* Meme raison que le libelle : la periode et la note sont dans le nom du
         bouton, donc la boite les peint sans les redire. Elle reste dans le
         flux et lisible a l'oeil dans les quatre rendus et sous 900 px ; c'est
         l'annonce qui ne passe que par le bouton. */
      ctx.setAttribute('aria-hidden', 'true');
      var periode = noeud('p', 'cc-rep-per');
      periode.appendChild(paire(entree.periode.fr, entree.periode.en));
      ctx.appendChild(periode);
      if (entree.note && (entree.note.fr || entree.note.en)) {
        var note = noeud('p', 'cc-rep-note');
        note.appendChild(paire(entree.note.fr, entree.note.en));
        ctx.appendChild(note);
      }
      rail.appendChild(ctx);
      vue.ctx.push(ctx);

      /* Le survol, le focus et le clic. Le survol et le focus ouvrent, le clic
         epingle, et un clic ailleurs ou Echap referme. Sous 900 px, ouvrir ne
         fait rien : le panneau est deja la. */
      [viz, hit, lbl].forEach(function (cible) {
        if (!cible) {
          return;
        }
        cible.addEventListener('mouseenter', function () {
          window.clearTimeout(minuteurFermeture);
          ouvrirTip(i);
        });
        cible.addEventListener('mouseleave', planifierFermeture);
      });

      hit.addEventListener('focus', function () {
        choisirRepere(i);
        ouvrirTip(i);
      });
      hit.addEventListener('blur', function () {
        if (!vue.epingle) {
          planifierFermeture();
        }
      });
      hit.addEventListener('click', function () {
        choisirRepere(i);
        if (enPetit()) {
          return;
        }
        if (vue.epingle && vue.ctx[i].classList.contains('is-ouvert')) {
          fermerTip();
          return;
        }
        vue.epingle = true;
        ouvrirTip(i);
      });
    });

    cadre.appendChild(rail);
    racineRep.appendChild(cadre);
    slots.reperes.appendChild(racineRep);
    vue.rail = rail;

    choisirRepere(0);

    /* Le defilement ferme l'infobox, au survol comme au focus, et sans delai :
       la boite est en position fixed, donc elle resterait peinte a l'ecran par
       dessus les sections suivantes pendant que la page defile dessous. La revue
       de la carte #73 l'a mesuree flottant seule au-dessus de 06 Parcours.

       L'ecouteur est passif, pose une fois avec les deux autres gestes, et
       fermerTip() reste le seul point de sortie : un etat ouvert se ferme par la
       meme porte, quelle qu'en soit la cause. */
    window.addEventListener('scroll', fermerTip, { passive: true });

    /* Echap referme l'infobox epinglee, et un clic hors de la vue aussi. Les
       deux ecouteurs sont poses une fois, sur document, et ne font rien quand
       rien n'est ouvert. */
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' || ev.key === 'Esc') {
        fermerTip();
      }
    });
    document.addEventListener('click', function (ev) {
      if (!vue.epingle) {
        return;
      }
      if (racineRep.contains(ev.target)) {
        return;
      }
      fermerTip();
    });

    if (sousRail) {
      var basculer = function () {
        fermerTip();
      };
      if (sousRail.addEventListener) {
        sousRail.addEventListener('change', basculer);
      } else if (sousRail.addListener) {
        sousRail.addListener(basculer);
      }
    }

    /* Classe d'etat sur la section qui porte le slot : c'est la feuille du
       module qui masque l'ancienne liste, et sans JavaScript la classe n'existe
       pas, donc les quatre chiffres du document restent entiers. Aucun retrait
       du DOM. */
    var section = document.getElementById('reperes');
    if (section) {
      section.classList.add('cc-rep-on');
    }

    poserAttributsLangue();
  }

  /* ------------------------------- 2. nid d'abeille des certifications */

  /* Les quatre niveaux que portent les noms du modele. Le niveau affiche par un
     hexagone est le mot du nom de la certification, jamais une table a moi : une
     certification dont le nom n'en porte aucun n'affiche aucun niveau, et la
     carte HUD garde alors son seul emetteur. */
  var NIVEAUX = ['Professional', 'Associate', 'Practitioner', 'Expert'];

  /* Les prefixes commerciaux que les noms du modele portent deja. Ils sont
     retires du titre court de l'hexagone, ou ils mangeraient la place du grand
     logo, et jamais du titre complet de la carte HUD, qui est le nom du modele
     a l'octet pres. */
  var PREFIXES = [/^AWS Certified\s+/i, /^Microsoft Certified:\s*/i];

  /* Les competences liees a chaque certification, par l'id du modele.

     Ce que le modele ne porte pas, et qu'il faut dire ici : ses six entrees de
     certifications n'ont que id, nom, emetteur, periode, statut, verification et
     source. Aucun champ ne relie une certification a une competence ; le vivier
     (competences.registre) est une liste plate, et ce sont les entrees de
     parcours et de projets qui portent leurs cles. Le lien ci-dessous est donc
     une association editoriale de ce module, pas une donnee du modele. Trois
     garde-fous pour qu'elle ne puisse pas mentir :
       - une cle absente du registre charge est retiree a l'affichage, donc
         aucune competence qui n'existe pas dans le vivier ne peut etre peinte ;
       - le libelle et la definition affiches viennent du registre seul, jamais
         de cette table ;
       - si le modele ne se lit pas, la liste est vide et le bloc de puces
         disparait entierement, plutot que d'afficher des libelles sans source.
     La piste pour que cette table n'existe plus un jour : un champ
     certifications[].competences dans data/content-model.json, lu comme le font
     deja parcours.experiences[].competences. Ce fichier n'est pas a moi.

     La carte #119 a enrichi chaque entree de trois a six cles, toutes prises
     dans le vivier : la grille de puces compactes a de la place pour plus de
     noms qu'un paragraphe empile, et le survol d'une puce donne sa definition
     dans une infobox flottante plutot que de l'etaler sous le nom. */
  var LIENS = {
    'solutions-architect-professional': ['iam', 'organizations', 'landing-zones', 'well-architected', 'conception-vpc-vnet', 'strategie-de-migration'],
    'devops-engineer-professional': ['terraform', 'github-actions', 'ci-cd', 'kubernetes-eks-gke', 'flux-cd', 'cloudwatch'],
    'developer-associate': ['lambda', 'python', 'cdk', 'step-functions', 'sns-sqs', 'dynamodb'],
    'ai-practitioner': ['bedrock', 'rag', 'llmops', 'serveurs-mcp', 'harnais-d-agents', 'gouvernance-et-couts-de-l-ia'],
    'azure-devops-engineer-expert': ['azure-devops', 'ci-cd', 'azure-arm', 'terraform', 'docker', 'github-actions'],
    'azure-security-engineer-associate': ['entra-id', 'key-vault', 'chiffrement', 'active-directory', 'gestion-des-secrets', 'durcissement']
  };

  function niveauDe(nom) {
    for (var i = 0; i < NIVEAUX.length; i += 1) {
      if (new RegExp('(^|[\\s-])' + NIVEAUX[i] + '\\s*$', 'i').test(nom)) {
        return NIVEAUX[i];
      }
    }
    return '';
  }

  /* La teinte du niveau : le mot du modele, pas une table de couleurs ici.
     Les deux certifications Microsoft sont azure, quel que soit leur niveau,
     comme dans la maquette ; les AWS se repartissent entre pro, assoc et
     found. Un niveau sans teinte connue garde pro, la plus neutre. */
  function tierDe(cert, marque) {
    if (marque === 'azure' || /azure/i.test(cert.nom.fr + ' ' + cert.nom.en)) {
      return 'azure';
    }
    if (cert.niveau === 'Professional') {
      return 'pro';
    }
    if (cert.niveau === 'Associate') {
      return 'assoc';
    }
    if (cert.niveau === 'Practitioner') {
      return 'found';
    }
    return 'pro';
  }

  /* Le titre court : le nom du modele, moins le prefixe commercial et moins le
     niveau, qui est deja ecrit sous le titre dans l'hexagone. Un nom qui ne
     laisse rien apres ces deux retraits garde son nom entier : mieux vaut un
     titre long qu'un hexagone vide. */
  function sujetDe(nom, niveau) {
    var texte = nom;
    PREFIXES.forEach(function (motif) {
      texte = texte.replace(motif, '');
    });
    if (niveau) {
      texte = texte.replace(new RegExp('[\\s-]*' + niveau + '\\s*$', 'i'), '');
    }
    texte = net(texte);
    /* Un sujet d'une ou deux lettres ne nomme rien a lui seul : "AI" devient
       "AI Practitioner", titre court de la maquette. Le titre complet de la
       carte HUD reste le nom du modele, a l'octet pres. */
    if (niveau && texte && texte.length < 4) {
      return texte + ' ' + niveau;
    }
    return texte || nom;
  }

  /* Le vivier centralise, en lecture seule, indexe par sa cle stable. Une entree
     sans definition dans les deux langues vaut null : c'est l'etat que le brief
     de la carte #72 decrit, 86 des 116 entrees du registre n'ont aucune phrase,
     et la puce doit le dire sans disparaitre. */
  function lireRegistre(modele) {
    var brut = modele && modele.competences && modele.competences.registre;
    var parCle = {};
    if (!Array.isArray(brut)) {
      return parCle;
    }
    brut.forEach(function (entree) {
      if (!entree || typeof entree.cle !== 'string') {
        return;
      }
      var def = entree.definition;
      parCle[entree.cle] = {
        libelle: pairOuMeme(entree.libelle),
        definition: def && def.fr ? pairOuMeme(def) : null
      };
    });
    return parCle;
  }

  /* Les puces d'une certification, dans l'ordre de la table, et seulement celles
     que le vivier connait. Une cle inconnue est retiree sans bruit : la carte
     n'affiche jamais une competence qu'elle ne peut pas sourcer. */
  function pucesDe(cle, registre) {
    var sortie = [];
    (LIENS[cle] || []).forEach(function (k) {
      var entree = registre[k];
      if (!entree) {
        return;
      }
      sortie.push({ nom: entree.libelle, definition: entree.definition });
    });
    return sortie;
  }

  function normaliserModele(modele) {
    var liste = (modele && modele.certifications) || [];
    var registre = lireRegistre(modele);
    var actives = [];
    liste.forEach(function (c) {
      if (!c || !c.verification || !c.nom) {
        return;
      }
      var statut = pairOuMeme(c.statut);
      /* Une certification retiree ne se presente pas comme active : le statut
         du modele dit lequel des deux cas on lit. */
      if (/expir|p[ée]rim|obsolet|retir/i.test(statut.fr + ' ' + statut.en)) {
        return;
      }
      var nom = pairOuMeme(c.nom);
      var niveau = niveauDe(nom.fr) || niveauDe(nom.en);
      var debut = pairOuMeme(c.periode && c.periode.debut);
      var fin = pairOuMeme(c.periode && c.periode.fin);
      actives.push({
        cle: typeof c.id === 'string' ? c.id : '',
        nom: nom,
        emetteur: pairOuMeme(c.emetteur),
        niveau: niveau,
        sujet: { fr: sujetDe(nom.fr, niveau), en: sujetDe(nom.en, niveau) },
        periode: {
          fr: net(debut.fr + ' \u00e0 ' + fin.fr),
          en: net(debut.en + ' to ' + fin.en)
        },
        statut: statut,
        verification: String(c.verification),
        puces: pucesDe(c.id, registre)
      });
    });
    return actives;
  }

  /* Repli : la liste de la section vient du meme modele, et ses paires de
     langues y sont deja. Si le modele ne se lit pas (fichier absent, page
     ouverte en file://), les cartes se dessinent quand meme, avec le document
     comme source. */
  function normaliserDom() {
    var sortie = [];
    Array.prototype.forEach.call(
      document.querySelectorAll('#certifications ul.certs > li'),
      function (item) {
        var lien = item.querySelector('h3 a[href]');
        var meta = item.querySelector('.cert-meta');
        if (!lien || !meta) {
          return;
        }
        var nom = net(lien.textContent);
        var paires = meta.querySelectorAll('.l-fr, .l-en');
        var premier = net(meta.firstChild ? meta.firstChild.textContent : '');
        var niveau = niveauDe(nom);
        sortie.push({
          /* Sans modele, il n'y a pas de vivier : la carte n'affiche aucune
             puce plutot que d'en inventer une. Le repli est deja un cas de
             panne, il ne doit pas en ajouter un second. */
          cle: '',
          nom: { fr: nom, en: nom },
          emetteur: { fr: premier.replace(/[\/\s]+$/, ''), en: premier.replace(/[\/\s]+$/, '') },
          niveau: niveau,
          sujet: { fr: sujetDe(nom, niveau), en: sujetDe(nom, niveau) },
          periode: {
            fr: paires[0] ? net(paires[0].textContent) : '',
            en: paires[1] ? net(paires[1].textContent) : ''
          },
          statut: {
            fr: paires[2] ? net(paires[2].textContent) : '',
            en: paires[3] ? net(paires[3].textContent) : ''
          },
          verification: lien.getAttribute('href'),
          puces: []
        });
      }
    );
    return sortie;
  }

  function logoEmetteur(nom) {
    for (var i = 0; i < LOGOS.length; i += 1) {
      if (LOGOS[i].motif.test(nom)) {
        return LOGOS[i];
      }
    }
    return null;
  }

  /* Le seul SVG du module, ecrit une fois : la geometrie du badge AWS, pointe en
     haut, dans une boite de 100 sur 115,47 (la largeur fois deux sur racine de
     trois). Le trait interieur est decale de 5 unites, comme la maquette de
     reference, et la facette haute est le losange de cette maquette, points
     communs avec le trait : aucune valeur inventee. Les trois polygones ne
     portent aucun texte : ils sont decoratifs et sortent de l'arbre
     d'accessibilite. */
  var HEX_SVG = '<svg class="cc-hex-svg" viewBox="0 0 100 115.47" aria-hidden="true" focusable="false">' +
    '<polygon class="cc-hex-fond" points="50,2 98,30 98,85 50,113 2,85 2,30" />' +
    '<polygon class="cc-hex-cap" points="50,7 84,27 50,40 16,27" />' +
    '<polygon class="cc-hex-trait" points="50,7 93,32 93,83 50,108 7,83 7,32" />' +
    '</svg>';

  /* Un hexagone : le selecteur de la carte HUD, le grand logo de l'emetteur
     sur sa pastille, le titre court et le niveau. Le lien garde l'adresse du
     modele telle quelle, comme les six liens de la liste du document, et ne
     l'ouvre pas dans un onglet neuf : la page ne change pas la facon dont un
     lien sortant se comporte. Depuis #134 le clic simple ne la suit plus, il
     selectionne l'hexagone et met a jour la carte, ou le lien de verification
     porte la navigation ; un clic modifie suit l'adresse, comme avant.

     aria-expanded dit si la carte HUD montre cet hexagone ; sur mobile, ou la
     carte est repliee, il dit aussi qu'un geste la deplie. */
  function hexagone(cert, i) {
    var a = noeud('a', 'cc-hex');
    var embleme = logoEmetteur(net(cert.emetteur.fr));
    /* Une seule source, ecrite en attribut pour la feuille : aucun code de
       couleur dans ce fichier, et la carte HUD garde le nom du modele. */
    a.setAttribute('data-cc-tier', tierDe(cert, embleme ? embleme.marque : ''));
    a.setAttribute('href', cert.verification);
    a.setAttribute('aria-controls', 'cc-hud');
    a.setAttribute('aria-expanded', 'false');
    a.setAttribute('data-cc-hex', String(i));
    a.innerHTML = HEX_SVG;

    var txt = noeud('span', 'cc-hex-txt');

    /* Cette fonction ne choisit pas de couleur : elle nomme la marque et pose
       soit le PNG (Azure), soit un simple emplacement vide (AWS), que la feuille
       remplit par le masque du logo officiel, mot dans la couleur du texte et
       sourire orange. Aucun des deux n'ecrit de texte dans l'arbre
       d'accessibilite : l'emetteur est deja nomme dans la fiche. */
    if (embleme) {
      if (!embleme.fichier) {
        var marque = noeud('span', 'cc-hex-logo cc-hex-logo--' + embleme.marque);
        marque.setAttribute('aria-hidden', 'true');
        txt.appendChild(marque);
      } else {
        var logo = noeud('img', 'cc-hex-logo cc-hex-logo--' + embleme.marque);
        logo.setAttribute('src', embleme.fichier);
        logo.setAttribute('alt', '');
        logo.setAttribute('aria-hidden', 'true');
        logo.setAttribute('loading', 'lazy');
        logo.setAttribute('decoding', 'async');
        txt.appendChild(logo);
      }
    }

    var sujet = noeud('span', 'cc-hex-nom');
    sujet.appendChild(paire(cert.sujet.fr, cert.sujet.en));
    txt.appendChild(sujet);

    if (cert.niveau) {
      /* Le niveau est un mot du nom officiel, identique dans les deux langues :
         il n'a pas de paire, il n'a qu'une orthographe. */
      var niveau = noeud('span', 'cc-hex-niveau');
      niveau.textContent = cert.niveau;
      txt.appendChild(niveau);
    }

    a.appendChild(txt);
    return a;
  }

  /* Une page de carte HUD : ce que l'hexagone ne peut pas dire. Toutes les pages
     sont construites une fois, et seule celle de l'hexagone choisi est visible,
     donc changer de choix ne reecrit aucun texte et ne rejoue aucune paire. */
  function pageHud(cert, i) {
    var page = noeud('div', 'cc-hud-page');
    page.setAttribute('data-cc-page', String(i));
    page.hidden = true;

    var emetteur = noeud('p', 'cc-emetteur');
    var suffixe = cert.niveau ? ' / ' + cert.niveau : '';
    emetteur.appendChild(paire(cert.emetteur.fr + suffixe, cert.emetteur.en + suffixe));
    page.appendChild(emetteur);

    var nom = noeud('h3', 'cc-nom');
    nom.appendChild(paire(cert.nom.fr, cert.nom.en));
    page.appendChild(nom);

    var periode = noeud('p', 'cc-meta');
    periode.appendChild(paire(cert.periode.fr, cert.periode.en));
    page.appendChild(periode);

    if (cert.statut.fr || cert.statut.en) {
      var statut = noeud('p', 'cc-statut');
      statut.appendChild(paire(cert.statut.fr, cert.statut.en));
      page.appendChild(statut);
    }

    /* Les puces du vivier, en grille compacte (carte #119) : le nom seul sur la
       puce, et la definition dans une infobox flottante qui s'ouvre au survol,
       au focus et au tap, au lieu des paragraphes empiles sous le titre. Le bloc
       entier disparait quand il n'y a rien a montrer, titre compris : un titre
       suivi du vide serait une promesse. */
    if (cert.puces.length) {
      var titrePuces = noeud('p', 'cc-puces-titre');
      titrePuces.appendChild(paire('Comp\u00e9tences li\u00e9es', 'Related skills'));
      page.appendChild(titrePuces);

      var listePuces = noeud('ul', 'cc-puces');
      cert.puces.forEach(function (puce) {
        var item = noeud('li', 'cc-puce');

        var libelle = noeud('span', 'cc-puce-nom');
        libelle.appendChild(paire(puce.nom.fr, puce.nom.en));

        /* L'etat sobre. La puce sans definition garde son nom et rien d'autre :
           aucun bouton qui n'ouvrirait rien, aucune phrase de remplacement,
           aucun texte d'attente. Le registre porte definition: null pour une
           partie de ses entrees, et une competence muette vaut mieux qu'une
           page qui annonce une chose a venir. */
        if (!puce.definition) {
          libelle.className = 'cc-puce-nom cc-puce-nue';
          item.appendChild(libelle);
          listePuces.appendChild(item);
          return;
        }

        /* La puce avec definition est un bouton : le geste ouvre son infobox.
           Son nom accessible porte le nom et la definition, dans la langue de
           la page, ecrit en data-* et pose par poserAttributsLangue() ; le
           contenu visible n'est donc annonce qu'une fois. L'infobox est l'echo
           visuel de ce meme texte : aria-hidden, elle ne se lit pas une seconde
           fois, comme la boite de contexte des Reperes. */
        var bouton = noeud('button', 'cc-puce-btn');
        bouton.type = 'button';
        bouton.setAttribute('data-cc-label-fr', net(puce.nom.fr + ' : ' + puce.definition.fr));
        bouton.setAttribute('data-cc-label-en', net(puce.nom.en + ' : ' + puce.definition.en));
        bouton.appendChild(libelle);

        var tip = noeud('div', 'cc-puce-tip');
        tip.setAttribute('aria-hidden', 'true');
        tip.appendChild(paire(puce.definition.fr, puce.definition.en));
        item.appendChild(bouton);
        item.appendChild(tip);
        tipsCerts.push(tip);

        /* Le survol et le focus ouvrent, le clic epingle, et un clic ailleurs
           ou Echap referme. La fermeture du survol est differee d'un dixieme de
           seconde, comme celle des Reperes, pour ne pas clignoter au passage
           d'un noeud a l'autre. */
        bouton.addEventListener('mouseenter', function () {
          window.clearTimeout(minuteurTip);
          ouvrirTipCerts(tip, bouton);
        });
        bouton.addEventListener('mouseleave', planifierFermetureTip);
        bouton.addEventListener('focus', function () {
          ouvrirTipCerts(tip, bouton);
        });
        bouton.addEventListener('blur', function () {
          if (!tipEpingle) {
            planifierFermetureTip();
          }
        });
        bouton.addEventListener('click', function () {
          if (tipEpingle && tip.classList.contains('is-ouvert')) {
            fermerTipsCerts();
            return;
          }
          tipEpingle = true;
          ouvrirTipCerts(tip, bouton);
        });

        listePuces.appendChild(item);
      });
      page.appendChild(listePuces);
    }

    var lien = noeud('a', 'cc-lien');
    lien.setAttribute('href', cert.verification);
    lien.appendChild(paire("V\u00e9rifier chez l'\u00e9metteur", 'Verify with the issuer'));
    /* Six liens qui portent le meme texte ne sont pas discernables dans une liste
       de liens : le nom accessible porte le nom de la certification, dans la
       langue de la page, et commence par le texte visible. */
    lien.setAttribute('data-cc-label-fr',
      "V\u00e9rifier chez l'\u00e9metteur : " + cert.nom.fr);
    lien.setAttribute('data-cc-label-en', 'Verify with the issuer: ' + cert.nom.en);
    var fleche = noeud('span', 'cc-lien-fleche');
    fleche.setAttribute('aria-hidden', 'true');
    fleche.textContent = '\u2197';
    lien.appendChild(fleche);
    page.appendChild(lien);

    return page;
  }

  /* L'hexagone choisi. Le drapeau ouvrir etait le fait du seul geste ; la carte
     #119 (retour F06) en fait aussi l'etat de repli du petit ecran : a 360 px la
     premiere certification est selectionnee et son panneau de detail visible des
     le chargement, pour que les preuves et le lien de verification ne paraissent
     pas absents. Sur desktop, la feuille l'affiche de toute facon.

     Invariant de la carte #86, a garder : aria-expanded est ecrit sur un seul
     hexagone, et c'est la seule chose qui allume le trait d'accent de la feuille.
     Deux selecteurs qui peignaient le meme trait, l'un sur le survol et l'autre
     sur le focus, en allumaient deux des que la souris et le clavier n'etaient
     pas sur le meme noeud.

     Carte #134 : seul le clic passe par selectionner(), avec Entree et Espace au
     clavier. Ni le survol ni le focus ne selectionnent plus : traverser le nid a
     la souris pour atteindre le lien de verification de la carte ne change plus
     la certification affichee, et le lien reste cliquable. La contrepartie que
     la carte #86 avait assumee (le survol eteignait le trait de l'hexagone qui a
     le focus) disparait avec sa cause. L'anneau de :focus-visible, lui, vient de
     la regle globale de pro.css et reste sur l'hexagone focalise quel que soit le
     choix : le focus et la carte sont deux signaux distincts, l'outline et le
     stroke, et le clavier ne perd jamais sa marque. Le commentaire de l'invariant
     dans pro/css/certs-coco.css dit la meme chose cote feuille. */
  var hexes = [];
  var pages = [];
  var hote = null;
  var rang = 0;
  var ouvertParGeste = false;

  /* L'infobox flottante d'une puce de competence (carte #119). Une seule ouverte
     a la fois, calee par le script dans le viewport comme celle des Reperes :
     sous la puce, a huit pixels de son bas, et recalee dans la fenetre quand elle
     deborderait a droite ou en bas. Elle ne s'ouvre jamais au-dessus, pour la
     meme raison mesuree par la carte #90 sur les Reperes. Le defilement la
     referme, Echap aussi, et un clic hors d'une puce quand un tap l'a epinglee.
     Changer d'hexagone la referme aussi : les pages cachees sont en display:
     none, et une infobox restee ouverte ne doit pas reapparaitre avec sa page
     sans un geste. */
  var tipsCerts = [];
  var tipEpingle = false;
  var minuteurTip = null;
  var ECART_TIP_PUCE = 8;

  function placerTipCerts(tip, ancre) {
    var r = ancre.getBoundingClientRect();
    var vw = racine.clientWidth || window.innerWidth;
    var vh = racine.clientHeight || window.innerHeight;
    var marge = 12;
    var largeur = tip.offsetWidth;
    var hauteur = tip.offsetHeight;
    var gauche = Math.max(marge, Math.min(r.left, vw - largeur - marge));
    var haut = r.bottom + ECART_TIP_PUCE;
    if (haut + hauteur > vh - marge) {
      haut = Math.max(marge, vh - hauteur - marge);
    }
    tip.style.left = Math.round(gauche) + 'px';
    tip.style.top = Math.round(haut) + 'px';
  }

  function ouvrirTipCerts(tip, ancre) {
    window.clearTimeout(minuteurTip);
    tipsCerts.forEach(function (autre) {
      if (autre !== tip) {
        autre.classList.remove('is-ouvert');
      }
    });
    /* Une position provisoire sous l'ancre, posee avant l'affichage, puis la
       pose exacte, puis une seconde apres la frame suivante : la boite n'a pas
       encore de largeur au premier jet, et une boite qui parait au coin haut
       gauche pendant une frame se voit. */
    var r = ancre.getBoundingClientRect();
    tip.style.left = Math.round(r.left) + 'px';
    tip.style.top = Math.round(r.bottom + ECART_TIP_PUCE) + 'px';
    tip.classList.add('is-ouvert');
    placerTipCerts(tip, ancre);
    if (window.requestAnimationFrame) {
      window.requestAnimationFrame(function () {
        if (tip.classList.contains('is-ouvert')) {
          placerTipCerts(tip, ancre);
        }
      });
    }
  }

  function fermerTipsCerts() {
    window.clearTimeout(minuteurTip);
    tipsCerts.forEach(function (tip) {
      tip.classList.remove('is-ouvert');
    });
    tipEpingle = false;
  }

  /* Le survol d'une puce passe d'un noeud a l'autre (le bouton, son libelle) :
     la fermeture est differee d'un dixieme de seconde, sinon la boite clignote.
     Meme motif que la carte #67 et que les Reperes. */
  function planifierFermetureTip() {
    window.clearTimeout(minuteurTip);
    minuteurTip = window.setTimeout(function () {
      if (!tipEpingle) {
        fermerTipsCerts();
      }
    }, 120);
  }

  /* Le seuil lu ici est celui de la feuille, mot pour mot : au-dessus de 719 px
     la carte est visible sans geste, en dessous elle est ouverte par defaut sur
     la premiere certification (F06), et le geste ne fait que changer de choix. */
  var petitEcran = window.matchMedia
    ? window.matchMedia('(max-width: 719px)')
    : null;

  /* Un seul hexagone annonce qu'il deplie la carte, celui du choix courant, et
     seulement quand la carte est visible : sur grand ecran toujours, sur petit
     ecran depuis que le defaut l'ouvre (F06) ou qu'un geste l'a demandee. Le
     calcul est refait a chaque changement de largeur, sinon un passage de
     1440 a 360 laisserait un aria-expanded faux sur une carte desormais visible. */
  function etats() {
    var montre = ouvertParGeste || !(petitEcran && petitEcran.matches);
    hexes.forEach(function (hex, j) {
      hex.setAttribute('aria-expanded', montre && j === rang ? 'true' : 'false');
    });
  }

  function selectionner(i, ouvrir) {
    if (!hote) {
      return;
    }
    rang = i;
    if (ouvrir) {
      ouvertParGeste = true;
      hote.setAttribute('data-cc-hud', 'ouvert');
    }
    /* Changer de page referme l'infobox des puces : elle vit dans la page
       quittee, et la classe is-ouvert ne doit pas la ressusciter au retour. */
    fermerTipsCerts();
    pages.forEach(function (page, j) {
      page.hidden = j !== i;
    });
    etats();
  }

  /* Entrer sous le seuil ouvre la carte si aucun geste ne l'a encore fait : le
     defaut mobile (F06) vaut au chargement comme apres un redimensionnement,
     et il n'existe aucun geste qui la replie, donc elle ne se referme jamais
     toute seule sur petit ecran. */
  function basculerPetitEcran() {
    if (petitEcran && petitEcran.matches && hote && !ouvertParGeste) {
      ouvertParGeste = true;
      hote.setAttribute('data-cc-hud', 'ouvert');
    }
    etats();
  }

  if (petitEcran) {
    if (petitEcran.addEventListener) {
      petitEcran.addEventListener('change', basculerPetitEcran);
    } else if (petitEcran.addListener) {
      petitEcran.addListener(basculerPetitEcran);
    }
  }

  function dessinerHexagones(liste) {
    var racineCartes = noeud('div', 'cc-root cc-root-certs');

    hote = noeud('div', 'cc-hc');
    var nid = noeud('div', 'cc-hexes');
    var rangee1 = noeud('div', 'cc-hex-row cc-hex-row-1');
    var rangee2 = noeud('div', 'cc-hex-row cc-hex-row-2');
    var carte = noeud('div', 'cc-hud');
    carte.id = 'cc-hud';

    /* Trois en haut et trois decales d'un demi-hexagone en dessous, comme la
       maquette : la coupure est au milieu de la liste du modele, et une liste
       plus courte laisse simplement la deuxieme rangee vide. */
    var milieu = Math.ceil(liste.length / 2);

    liste.forEach(function (cert, i) {
      var hex = hexagone(cert, i);
      (i < milieu ? rangee1 : rangee2).appendChild(hex);
      hexes.push(hex);
      /* Carte #134 : le survol et le focus ne selectionnent plus. Le survol ne
         fait que lever l'hexagone (feuille, CSS seul) et le focus garde son
         anneau sans deplacer la carte : tant que la souris traverse le nid pour
         atteindre le lien de verification, la certification affichee ne bouge
         pas et le lien reste cliquable. Seul le clic choisit, et Entree et
         Espace font de meme au clavier : Entree declenche le clic du lien,
         Espace est intercepte ici car un lien ne l'active pas. Le clic simple ne
         navigue plus, a aucune largeur : la verification se fait par le lien de
         la carte, desormais stable. Un clic modifie (onglet neuf, copie
         d'adresse) suit le lien, comme le declencheur Coco. */
      hex.addEventListener('click', function (ev) {
        if (ev.button && ev.button !== 0) { return; }
        if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) { return; }
        ev.preventDefault();
        selectionner(i, true);
      });
      hex.addEventListener('keydown', function (ev) {
        if (ev.key !== ' ' && ev.key !== 'Spacebar') { return; }
        ev.preventDefault();
        selectionner(i, true);
      });

      var page = pageHud(cert, i);
      carte.appendChild(page);
      pages.push(page);
    });

    nid.appendChild(rangee1);
    nid.appendChild(rangee2);
    hote.appendChild(nid);
    hote.appendChild(carte);
    racineCartes.appendChild(hote);
    slots.certs.appendChild(racineCartes);

    /* Le choix initial : la premiere certification. Sur petit ecran le panneau
       de detail s'ouvre avec elle (F06) ; sur grand ecran la feuille l'affiche
       de toute facon, et le drapeau resterait faux tant que rien n'est choisi. */
    selectionner(0, !!(petitEcran && petitEcran.matches));

    /* Les gestes qui referment l'infobox des puces, poses une fois : le
       defilement (la boite est en position fixed et resterait peinte par-dessus
       les sections suivantes), Echap, et un clic hors d'une puce quand un tap
       l'a epinglee. fermerTipsCerts ne fait rien quand rien n'est ouvert. */
    window.addEventListener('scroll', fermerTipsCerts, { passive: true });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' || ev.key === 'Esc') {
        fermerTipsCerts();
      }
    });
    document.addEventListener('click', function (ev) {
      if (!tipEpingle) {
        return;
      }
      var noeudClique = ev.target;
      while (noeudClique && noeudClique !== racineCartes) {
        if (noeudClique.classList && noeudClique.classList.contains('cc-puce-btn')) {
          return;
        }
        noeudClique = noeudClique.parentNode;
      }
      fermerTipsCerts();
    });

    /* Classe d'etat sur la section qui porte le slot : c'est la feuille du
       module qui masque l'ancienne liste, et sans JavaScript la classe n'existe
       pas, donc la liste d'origine reste entiere. Aucun retrait du DOM. */
    var section = document.getElementById('certifications');
    if (section) {
      section.classList.add('cc-cards-on');
    }

    /* Les noms accessibles des liens ont ete ecrits avec les hexagones : la passe
       d'attributs tourne donc une seconde fois, apres eux, dans la langue du
       document a cet instant. */
    poserAttributsLangue();
  }

  function lireModele() {
    return new Promise(function (resoudre, rejeter) {
      if (!window.fetch) {
        rejeter(new Error('fetch absent'));
        return;
      }
      var fini = false;
      var minuteur = window.setTimeout(function () {
        if (!fini) {
          fini = true;
          rejeter(new Error('modele trop long'));
        }
      }, 1500);
      window.fetch(FICHIER_MODELE, { credentials: 'same-origin' })
        .then(function (reponse) {
          if (!reponse.ok) {
            throw new Error('modele ' + reponse.status);
          }
          return reponse.json();
        })
        .then(function (modele) {
          if (fini) {
            return;
          }
          fini = true;
          window.clearTimeout(minuteur);
          resoudre(modele);
        })
        .catch(function (erreur) {
          if (fini) {
            return;
          }
          fini = true;
          window.clearTimeout(minuteur);
          rejeter(erreur);
        });
    });
  }

  function peindreCartes() {
    lireModele()
      .then(function (modele) {
        var actives = normaliserModele(modele);
        if (!actives.length) {
          throw new Error('modele sans certification active');
        }
        return actives;
      })
      .catch(function () {
        return normaliserDom();
      })
      .then(function (liste) {
        if (liste.length) {
          dessinerHexagones(liste);
        }
        annoncerPret();
      })
      .catch(function () {
        annoncerPret();
      });
  }

  /* ---------------------------------------- 3. clin d'oeil et fenetre Coco */

  var voile = null;
  var fenetre = null;
  var declencheurs = [];
  var dernierDeclencheur = null;
  var boutonFermer = null;
  var photo = null;
  var annonce = null;
  var annonceEtat = null;
  var xProtege = false;

  function construireCoco() {
    /* Carte #121 : le declencheur n'est plus un bouton que le module posait
       sous la phrase, mais le mot Coco, lien inline dans la phrase du pied,
       porte par le HTML statique. Sans JavaScript ce lien mene a la photo ;
       avec JavaScript le clic simple est intercepte et ouvre la fenetre, et
       un clic modifie (onglet neuf, copie d'adresse) suit le lien. Deux liens
       portent la classe, un par langue, et le garde-fou inline n'en montre
       qu'un : le module les equipe tous les deux. Sans declencheur, la
       fenetre n'a pas de raison d'etre la : le module sort sans bruit. */
    declencheurs = Array.prototype.slice.call(document.querySelectorAll('a.coco-lien'));
    if (!declencheurs.length) {
      return;
    }

    var racineCoco = noeud('div', 'cc-root cc-root-coco');

    voile = noeud('div', 'cc-veil');
    voile.id = 'cc-veil';
    voile.hidden = true;

    fenetre = noeud('div', 'cc-win');
    fenetre.id = 'coco-win';
    fenetre.hidden = true;
    fenetre.setAttribute('role', 'dialog');
    fenetre.setAttribute('aria-modal', 'true');
    /* Le dialogue se nomme par ce qu'il montre, pas par un nom de fichier : la
       barre de titre garde coco.jpg, qui est un choix retro, et c'est
       l'aria-label qui porte le nom calcule, dans la langue de la page. */
    fenetre.setAttribute('data-cc-label-fr', 'Photo de Coco, la perruche');
    fenetre.setAttribute('data-cc-label-en', "Coco's photo, the budgie");

    var barre = noeud('div', 'cc-bar');
    var titre = noeud('span', 'cc-titre');
    titre.textContent = 'coco.jpg';
    barre.appendChild(titre);

    boutonFermer = noeud('button', 'cc-close');
    boutonFermer.type = 'button';
    boutonFermer.id = 'coco-close';
    boutonFermer.setAttribute('data-cc-label-fr', 'Fermer');
    boutonFermer.setAttribute('data-cc-label-en', 'Close');
    var croix = noeud('span');
    croix.setAttribute('aria-hidden', 'true');
    croix.textContent = '\u00d7';
    boutonFermer.appendChild(croix);
    barre.appendChild(boutonFermer);
    fenetre.appendChild(barre);

    var corps = noeud('div', 'cc-corps');
    photo = noeud('img', 'cc-photo');
    photo.id = 'coco-photo';
    photo.setAttribute('src', '../img/coco.jpg');
    photo.setAttribute('width', '720');
    photo.setAttribute('height', '702');
    photo.setAttribute('loading', 'lazy');
    photo.setAttribute('decoding', 'async');
    photo.setAttribute('data-cc-alt-fr', 'Coco, une perruche ondul\u00e9e blanche suspendue la t\u00eate en bas dans sa cage');
    photo.setAttribute('data-cc-alt-en', 'Coco, a white budgie hanging upside down in her cage');
    corps.appendChild(photo);
    fenetre.appendChild(corps);

    voile.appendChild(fenetre);
    racineCoco.appendChild(voile);

    /* L'annonce : la fenetre s'ouvre et se ferme sur place, et le focus seul ne
       le dit pas a un lecteur d'ecran. La region est vide au chargement, donc
       elle ne parle pas toute seule, et une annonce deja faite est reecrite dans
       la langue neuve a chaque bascule, comme celle de la carte #28.

       Sur une bascule de langue, trois regions vivantes de la page parlent
       ensemble (#langue-annonce, #mode-annonce et celle-ci) : c'est la bascule
       qui les met en concurrence, pas ce module, et c'est deja le cas pour la
       carte #28. Sur l'ouverture et sur la fermeture, seule celle-ci parle. */
    annonce = noeud('p', 'cc-sr');
    annonce.setAttribute('role', 'status');
    racineCoco.appendChild(annonce);

    slots.coco.appendChild(racineCoco);

    declencheurs.forEach(function (lien) {
      /* Le lien inline recoit ici ce que le HTML statique ne peut pas dire :
         qu'avec JavaScript il ouvre un dialogue plutot qu'il ne mene a la
         photo. Sans JavaScript rien de tout cela n'existe, et le lien garde
         son nom nu et son href. */
      lien.setAttribute('aria-haspopup', 'dialog');
      lien.setAttribute('aria-controls', 'coco-win');
      lien.setAttribute('aria-expanded', 'false');
      lien.addEventListener('click', function (ev) {
        if (ev.defaultPrevented) { return; }
        if (ev.button && ev.button !== 0) { return; }
        if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) { return; }
        ev.preventDefault();
        dernierDeclencheur = lien;
        ouvrirFenetre();
      });
    });
    boutonFermer.addEventListener('click', fermerFenetre);
    voile.addEventListener('click', function (ev) {
      if (ev.target === voile) {
        fermerFenetre();
      }
    });

    /* Echap ferme la fenetre et rend le focus au declencheur, et Tab reste dans
       la fenetre : le piege est sur document parce qu'un focus qui sortirait de
       la boite ne remonterait plus jusqu'au voile. Il ne fait rien quand la
       fenetre est fermee, donc il ne peut pas gener la boite du mode. */
    document.addEventListener('keydown', function (ev) {
      if (voile.hidden) {
        return;
      }
      if (ev.key === 'Escape' || ev.key === 'Esc') {
        ev.preventDefault();
        fermerFenetre();
        return;
      }
      if (ev.key !== 'Tab') {
        return;
      }
      var pieges = focusables();
      if (!pieges.length) {
        ev.preventDefault();
        return;
      }
      var premier = pieges[0];
      var dernier = pieges[pieges.length - 1];
      var dedans = fenetre.contains(document.activeElement);
      if (ev.shiftKey && (!dedans || document.activeElement === premier)) {
        ev.preventDefault();
        dernier.focus();
      } else if (!ev.shiftKey && (!dedans || document.activeElement === dernier)) {
        ev.preventDefault();
        premier.focus();
      }
    });

    poserLabelsDeclencheurs(langue);
    poserAttributsLangue();
  }

  function focusables() {
    return Array.prototype.slice
      .call(fenetre.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])'))
      .filter(function (e) {
        return !e.disabled && e.tabIndex >= 0 && e.offsetParent !== null;
      });
  }

  /* Les deux annonces, ecrites une fois ici et lues a l'ouverture comme a la
     fermeture. Aucune phrase n'est dupliquee ailleurs. */
  var ANNONCES = {
    ouvert: {
      fr: 'Photo de Coco ouverte. Echap la referme.',
      en: "Coco's photo is open. Escape closes it."
    },
    ferme: {
      fr: 'Photo de Coco refermee.',
      en: "Coco's photo is closed."
    }
  };

  function annoncerEtat(etat) {
    if (!annonce) {
      return;
    }
    annonceEtat = etat;
    var phrase = ANNONCES[etat];
    if (phrase) {
      annonce.textContent = langue === 'en' ? phrase.en : phrase.fr;
    }
  }

  /* Le raccourci global X de pro.js bascule le mode depuis n'importe ou. Sous un
     dialogue aria-modal, cette bascule changerait le theme de la page derriere
     la fenetre, et l'aria-modal deviendrait un mensonge sur un chemin clavier
     reel. pro.js protege sa propre boite de la meme facon, avec
     stopImmediatePropagation : ce module se protege lui-meme, et ne demande rien
     a pro.js. L'ecouteur est en phase de capture, donc avant le raccourci, et il
     n'existe que tant que le voile est affiche. */
  function bloquerRaccourci(ev) {
    if (ev.key !== 'x' && ev.key !== 'X') {
      return;
    }
    if (ev.ctrlKey || ev.metaKey || ev.altKey) {
      return;
    }
    ev.preventDefault();
    ev.stopImmediatePropagation();
  }

  function poserGardeX() {
    if (xProtege) {
      return;
    }
    xProtege = true;
    document.addEventListener('keydown', bloquerRaccourci, true);
  }

  function retirerGardeX() {
    if (!xProtege) {
      return;
    }
    xProtege = false;
    document.removeEventListener('keydown', bloquerRaccourci, true);
  }

  /* Le fond ne defile pas sous la modale, et la barre de defilement reste en
     place. C'est une decision mesuree, pas un confort : masquer la barre la fait
     disparaitre, le viewport s'elargit de sa largeur, et les elements FIXES se
     recentrent de 7,50 px sous un scrim a 60 % qui les laisse voir. La gouttiere
     reservee gardait tout le monde a 0,00, mais elle ouvre une bande de 15 px au
     bord droit qu'aucune couche fixe ne peut peindre : un div fixed force a
     2000 px s'y arrete net a x = 1409, et elementFromPoint y rend null. Entre
     une barre visible et une bande de page qu'aucun voile ne peut assombrir, la
     barre est le moindre ecart.

     Le verrou est donc tenu par les gestes, et par eux seuls : molette et
     touchmove avales, touches de defilement avalees, et la position rappelee des
     qu'elle bouge malgre tout, ce qui couvre le seul chemin qui reste, glisser
     le pouce de la barre. Mesure, sur 1424 x 749 avec une barre de 15 px :
     molette 6000 vers 6000, Page suivante, Fin, Espace et fleche 6000 vers 6000,
     pouce glisse 6000 vers 6000, et un scrollTo direct ramene a l'ancre. Apres
     fermeture la molette defile de nouveau, 6000 vers 6300. scroll-behavior
     passe en auto le temps du verrou, sinon le rappel serait une animation en
     douceur qui repartirait a chaque evenement ; c'est la seule ecriture sur
     <html>, elle est retiree a la fermeture, et un style redevenu vide laisse
     l'attribut absent. Sans JavaScript, rien de tout cela n'existe. Idempotent :
     un drapeau, et des ecouteurs retires par la meme fonction qui les a poses. */
  var TOUCHES_DEFILEMENT = {
    PageDown: 1, PageUp: 1, Home: 1, End: 1, ArrowUp: 1, ArrowDown: 1,
    ArrowLeft: 1, ArrowRight: 1, ' ': 1, Spacebar: 1
  };
  var verrouPose = false;
  var ancreDefilement = null;
  var ancienScrollBehavior = '';

  /* Un geste ne doit etre rendu que si la fenetre peut elle-meme le consommer :
     sa boite defile quand la photo depasse la hauteur du viewport. La condition
     porte donc sur un ancetre reellement defilant, pas sur l'appartenance a la
     fenetre : le focus est DANS la fenetre a l'ouverture, donc un simple
     "cible dans la fenetre" rendait la touche, et Page suivante faisait
     defiler la page sous la modale (mesure : 6000 vers 9425). */
  function defilementInterne(cible) {
    if (!fenetre || !cible || !fenetre.contains(cible)) {
      return false;
    }
    var e = cible.nodeType === 1 ? cible : cible.parentElement;
    while (e) {
      var style = window.getComputedStyle(e);
      var debord = style.overflowY;
      if ((debord === 'auto' || debord === 'scroll') && e.scrollHeight > e.clientHeight + 1) {
        return true;
      }
      if (e === fenetre) {
        break;
      }
      e = e.parentElement;
    }
    return false;
  }

  function bloquerMolette(ev) {
    if (defilementInterne(ev.target)) {
      return;
    }
    ev.preventDefault();
  }

  function bloquerTactile(ev) {
    if (defilementInterne(ev.target)) {
      return;
    }
    ev.preventDefault();
  }

  function bloquerTouchesDefilement(ev) {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) {
      return;
    }
    if (!TOUCHES_DEFILEMENT[ev.key]) {
      return;
    }
    if (defilementInterne(ev.target)) {
      return;
    }
    ev.preventDefault();
  }

  function rappelerPosition() {
    if (ancreDefilement === null) {
      return;
    }
    var actuel = window.pageYOffset || document.documentElement.scrollTop || 0;
    if (Math.abs(actuel - ancreDefilement) > 0.5) {
      window.scrollTo(0, ancreDefilement);
    }
  }

  function verrouillerDefilement() {
    if (verrouPose) {
      return;
    }
    verrouPose = true;
    ancreDefilement = window.pageYOffset || document.documentElement.scrollTop || 0;
    ancienScrollBehavior = racine.style.scrollBehavior;
    racine.style.scrollBehavior = 'auto';
    document.addEventListener('wheel', bloquerMolette, { passive: false });
    document.addEventListener('touchmove', bloquerTactile, { passive: false });
    document.addEventListener('keydown', bloquerTouchesDefilement, true);
    document.addEventListener('scroll', rappelerPosition, { passive: true });
  }

  function libererDefilement() {
    if (!verrouPose) {
      return;
    }
    verrouPose = false;
    document.removeEventListener('wheel', bloquerMolette, { passive: false });
    document.removeEventListener('touchmove', bloquerTactile, { passive: false });
    document.removeEventListener('keydown', bloquerTouchesDefilement, true);
    document.removeEventListener('scroll', rappelerPosition, { passive: true });
    racine.style.scrollBehavior = ancienScrollBehavior;
    ancienScrollBehavior = '';
    ancreDefilement = null;
    /* Un style inline redevenu vide laisserait un style="" sur l'element racine :
       on retire l'attribut plutot que de laisser ce residu. */
    if (racine.getAttribute('style') !== null && racine.style.length === 0) {
      racine.removeAttribute('style');
    }
  }

  function ouvrirFenetre() {
    if (!voile || !voile.hidden) {
      return;
    }
    verrouillerDefilement();
    poserGardeX();
    voile.hidden = false;
    fenetre.hidden = false;
    declencheurs.forEach(function (lien) {
      lien.setAttribute('aria-expanded', 'true');
    });
    boutonFermer.focus();
    annoncerEtat('ouvert');
  }

  /* Le focus revient au declencheur qui a ouvert la fenetre : c'est le seul
     noeud qui l'ouvre, donc le seul endroit ou le rendre. */
  function fermerFenetre() {
    if (!voile || voile.hidden) {
      return;
    }
    voile.hidden = true;
    fenetre.hidden = true;
    declencheurs.forEach(function (lien) {
      lien.setAttribute('aria-expanded', 'false');
    });
    retirerGardeX();
    libererDefilement();
    if (dernierDeclencheur) {
      dernierDeclencheur.focus();
    }
    annoncerEtat('ferme');
  }

  /* Le nom accessible du lien inline dit ce que le clic fait, dans la langue
     de la page : le mot Coco seul ne le dit pas. Les deux libelles vivent en
     data-* sur les liens, ecrits par le HTML statique, et le module ne fait
     que les appliquer, a l'init puis a chaque bascule. Sans JavaScript le
     lien garde son nom nu et son href vers la photo. L'auditeur compare la
     langue demandee a la derniere appliquee : profile-langchange tombe a
     chaque application de la langue, init et clic sur la langue active
     compris. */
  var langueLabels = null;

  function poserLabelsDeclencheurs(langueDemandee) {
    var cible = langueDemandee === 'en' ? 'en' : 'fr';
    if (cible === langueLabels) {
      return;
    }
    langueLabels = cible;
    declencheurs.forEach(function (lien) {
      var valeur = lien.getAttribute(cible === 'en' ? 'data-cc-label-en' : 'data-cc-label-fr');
      if (valeur) {
        lien.setAttribute('aria-label', valeur);
        lien.setAttribute('title', valeur);
      }
    });
  }

  document.addEventListener('profile-langchange', function (ev) {
    poserLabelsDeclencheurs(ev && ev.detail && ev.detail.lang);
  });

  /* ------------------------------------------------------------ la langue */

  /* Les attributs qui ne peuvent pas porter deux langues a la fois sont ecrits
     en data-* sur mes propres noeuds, et poses ici. Le perimetre est la classe
     .cc-root, qui n'appartient qu'a ce module : les cartes de certifications et
     la fenetre sont couvertes, et aucun noeud du document n'est touche. Un noeud
     sans la version demandee n'est pas modifie. */
  function poserPaires(attribut, donnee) {
    Array.prototype.forEach.call(
      document.querySelectorAll('.cc-root [' + donnee + '-fr]'),
      function (e) {
        var valeur = langue === 'en' ? e.getAttribute(donnee + '-en') : e.getAttribute(donnee + '-fr');
        if (valeur) {
          e.setAttribute(attribut, valeur);
        }
      }
    );
  }

  function poserAttributsLangue() {
    poserPaires('title', 'data-cc-titre');
    poserPaires('aria-label', 'data-cc-label');
    poserPaires('alt', 'data-cc-alt');
  }

  /* L'evenement part a chaque application de la langue, initialisation et clic
     sur la langue deja active compris : il est donc idempotent, et il compare la
     langue annoncee a la mienne avant d'agir. Dispatch sur document, en
     bubbles: false, donc un auditeur pose sur window ne recevrait rien. */
  document.addEventListener('profile-langchange', function (ev) {
    var annoncee = ev && ev.detail && ev.detail.lang === 'en' ? 'en' : 'fr';
    if (annoncee === langue) {
      return;
    }
    langue = annoncee;
    poserAttributsLangue();
    /* Une annonce deja faite est reecrite dans la langue neuve : la garder dans
       l'autre langue serait le defaut que la carte #28 a corrige. Muette tant que
       rien n'a ete annonce, donc aucun bavardage au chargement ni sur un clic de
       la langue deja active. */
    if (annonceEtat) {
      annoncerEtat(annonceEtat);
    }
  });

  /* --------------------------------------------------------------- montage */

  function annoncerPret() {
    if (pret) {
      return;
    }
    pret = true;
    document.dispatchEvent(new CustomEvent('pro:module-ready', {
      detail: { module: 'certs-coco', slot: '#slot-certs' }
    }));
  }

  /* La vue des Reperes est posee avant l'observation des compteurs : c'est son
     rail qui porte les quatre chiffres a animer. */
  dessinerReperes();
  suivreCompteurs();
  construireCoco();
  peindreCartes();
})();
