/* Module nav : navigation rapide flottante. Carte #27, et elle seule.
   Slot : #slot-nav, place en fin de <body>, hors du flux de lecture.
   Charge par pro/index.html en defer, apres pro.js, donc le document est pret.

   Ce que le module peint : une barre basse et discrete qui liste six sections
   (Profil, Reperes, Domaines, Projets, Parcours, Contact), surligne celle qu'on
   lit, et se replie en pastille sur les ecrans etroits. Aucune sidebar : le
   composant est une boite flottante, pas une colonne.

   Trois regles tenues ici, et pas ailleurs :
   - il n'ecrit que dans son slot, ne lit aucun autre module, ne touche ni
     pro.css, ni pro.js, ni index.html, ni un texte du document ;
   - les libelles vivent en paires l-fr / l-en dans le slot, et la feuille
     inline de langue decide laquelle s'affiche : le module ne style jamais
     .l-fr, .l-en, .fr-only, .en-only. Le seul nom accessible ecrit en
     JavaScript (l'aria-label du landmark) est repose sur
     profile-langchange, avec comparaison a sa propre valeur : cet evenement
     part aussi a l'initialisation et sur un clic de la langue deja active ;
   - il est idempotent : une garde en deuxieme instruction, et le rejeu ne
     change rien.

   Navigation : des ancres natives, pas de defilement en JavaScript. pro.css
   porte deja scroll-behavior: smooth et le desactive sous
   prefers-reduced-motion ; l'ancre pose le fragment, ce qui donne un lien
   profond partageable et un historique correct, sans intercepter le clic.

   Carte #47, quatre finitions de la barre, toutes mesurees dans son PROOF :
   - la pastille mobile ne fait plus que 46 px de large (44 px de cible plus les
     bordures) et ne peint pas le libelle de section ; sa geometrie ne depend
     donc plus du libelle, et son empreinte ne recouvre plus le bouton de langue
     de l'entete (CSS) ;
   - le nom accessible du bouton reste "Sommaire"/"Contents" : l'echo de section
     est aria-hidden, il sort du calcul du nom ;
   - Alt+K atteint la barre depuis n'importe ou, et la combinaison est declaree
     en aria-keyshortcuts. Les 67 arrets de tabulation qui precedent la barre
     restent le prix du slot fige en fin de <body> : le commentaire du
     gestionnaire de touches dit pourquoi un lien d'evitement n'y changerait
     rien.
   Aucune region vivante dans ce module : un geste ne fait donc parler personne,
   et la barre n'ajoute pas de seconde voix a cote de celles de la page.

   Carte #52, une seule chose ajoutee, et elle ne peint rien : la pastille
   repliee met la liste en display: none, donc la liste sort de l'arbre et plus
   rien n'y nomme la section courante. Le nom du bouton reste fige (#47), et un
   texte sr-only entre a sa suite dans le nom accessible : "Sommaire : section
   Reperes" en francais, "Contents : Highlights section" en anglais, mis a jour
   au defilement par le calcul qui porte deja aria-current. La boite garde ses
   46 x 46 et son bord gauche, et le module reste a zero region vivante.

   Carte #74, le rythme de lecture, et deux ajouts qui ne se melangent pas :
   - le rail de losanges, a partir de 1280 px seulement, dans la barre et non a
     cote (le contrat de #slot-nav fige ses deux enfants). Il est aria-hidden et
     ses liens sont hors de l'ordre de tabulation : le sommaire de #27 reste le
     seul chemin nomme, et le rail n'ajoute ni six noms en double dans l'arbre,
     ni six arrets apres les 67 du document. Aucun libelle permanent : le mot du
     chapitre s'affiche au survol, et au survol seulement, clone des libelles de
     la liste. Hors tabulation, il n'y a pas de focus a couvrir, donc pas de
     regle de focus dans la feuille : elle serait morte.
   - l'ouverture des chapitres : deux attributs, data-rythme sur <html> et
     data-rythme-etat sur chaque section de main > section. Aucun autre noeud
     n'est ecrit, aucune boite n'est peinte, et sans le module les attributs
     n'existent pas : la page garde le rendu de la carte #59, tout visible. Le
     detail des trois sources et du calcul est dans la section du bas. */
(function () {
  'use strict';

  /* Le raccourci qui mene a la barre, declare une seule fois : il est pose en
     aria-keyshortcuts sur le bouton et sur la premiere entree, et lu par le
     gestionnaire de touches plus bas. Voir le commentaire du gestionnaire pour
     le choix de la combinaison. */
  var RACCOURCI = 'Alt+K';

  var slot = document.getElementById('slot-nav');
  if (!slot || slot.getAttribute('data-nav-ready') === '1') { return; }
  slot.setAttribute('data-nav-ready', '1');

  /* Les six entrees. Le numero est celui du label de la section dans la page
     (00, 01, 02, 05, 06, 09) : il sert de repere visuel, il est aria-hidden.
     La cle "top" ne vise aucun element : le fragment top est le debut du
     document, ce que le HTML definit sans qu'un id existe. */
  var ENTREES = [
    { cle: 'top', cible: '', num: '00', fr: 'Profil', en: 'Profile' },
    { cle: 'reperes', cible: 'reperes', num: '01', fr: 'Repères', en: 'Highlights' },
    { cle: 'domaines', cible: 'domaines', num: '02', fr: 'Domaines', en: 'Domains' },
    { cle: 'projets', cible: 'projets', num: '05', fr: 'Projets', en: 'Projects' },
    { cle: 'parcours', cible: 'parcours', num: '06', fr: 'Parcours', en: 'Career' },
    { cle: 'contact', cible: 'contact', num: '09', fr: 'Contact', en: 'Contact' }
  ];

  /* Un id absent ne casse rien : on retire l'entree plutot que de laisser une
     ancre morte. "top" reste, il n'a pas besoin d'element. */
  var entrees = [];
  var i;
  for (i = 0; i < ENTREES.length; i++) {
    var e = ENTREES[i];
    var noeud = e.cible ? document.getElementById(e.cible) : null;
    if (e.cible && !noeud) { continue; }
    entrees.push({ cle: e.cle, noeud: noeud, num: e.num, fr: e.fr, en: e.en });
  }
  if (entrees.length < 2) { return; }

  function element(nom, classe) {
    var n = document.createElement(nom);
    if (classe) { n.className = classe; }
    return n;
  }

  /* Un libelle bilingue : deux span, chacun dans sa langue, et la feuille
     inline de la page masque le mauvais. Aucun style de langue ici. */
  function libelle(fr, en) {
    var boite = element('span', 'nav-lbl');
    var f = element('span', 'l-fr');
    f.lang = 'fr';
    f.textContent = fr;
    var a = element('span', 'l-en');
    a.lang = 'en';
    a.textContent = en;
    boite.appendChild(f);
    boite.appendChild(a);
    return boite;
  }

  /* --------------------------------------------------------------- peinture */

  var gap = element('div', 'nav-gap');
  gap.setAttribute('aria-hidden', 'true');

  var dock = element('nav', 'nav-dock');
  dock.setAttribute('data-label-fr', 'Navigation rapide par sections');
  dock.setAttribute('data-label-en', 'Quick navigation by section');
  dock.setAttribute('data-open', 'false');

  var toggle = element('button', 'nav-toggle');
  toggle.type = 'button';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', 'nav-liste');
  toggle.setAttribute('aria-keyshortcuts', RACCOURCI);

  var toggleLbl = element('span', 'nav-tgl-lbl');
  toggleLbl.appendChild(libelle('Sommaire', 'Contents'));

  /* Echo de la section courante : les deux span de langue sont clones depuis
     l'entree active, donc les mots n'ont qu'une source.

     Carte #47, point 3 : le nom accessible du bouton ne doit pas suivre le
     defilement. Sans cet aria-hidden, le bouton s'appelait "Sommaire Profil"
     puis "Sommaire Domaines" au fil des sections, et un lecteur d'ecran qui
     relit le controle entend un nom qui a change tout seul. L'echo sort donc du
     calcul du nom : le controle garde "Sommaire", dans les deux langues.
     Carte #52 : ce que le #47 laissait perdre est rendu par .nav-sr, une phrase
     sr-only qui nomme la section courante dans le nom accessible du bouton, et
     non par cet echo, qui reste une peinture muette. */
  var toggleNow = element('span', 'nav-tgl-now');
  toggleNow.setAttribute('data-nav-now', '');
  toggleNow.setAttribute('aria-hidden', 'true');

  var chev = element('span', 'nav-chev');
  chev.setAttribute('aria-hidden', 'true');

  /* Carte #52. La pastille repliee met la liste en display: none : elle sort
     donc de l'arbre d'accessibilite, et plus rien n'y nomme la section courante.
     Le nom du bouton, lui, reste fige depuis #47, et c'est ce qui a rendu la
     geometrie stable aux six sections. Ce texte est donc la compensation
     promise par la carte : il entre dans le nom accessible, il ne se peint pas
     (voir .nav-sr), il ne prend aucune place dans la boite, et il est mis a
     jour par le meme calcul que l'echo, donc les deux ne peuvent pas diverger.
     Ce n'est pas une region vivante : le module en garde zero, une region
     ferait parler la barre a chaque section traversee, et un nom accessible
     relu par l'auditeur dit deja ou l'on est. */
  var toggleSr = element('span', 'nav-sr');
  toggleSr.setAttribute('data-nav-sr', '');

  /* Le glyphe de sommaire, dessine en CSS (trois traits), aria-hidden : le nom
     du bouton reste le texte, pas une image. */
  var ico = element('span', 'nav-ico');
  ico.setAttribute('aria-hidden', 'true');

  /* ----------------------------------------------------------- rail (#74) */

  /* Le rail de losanges vit dans la barre, pas a cote d'elle : le contrat de
     #slot-nav fige ses deux enfants (le talon et la barre), et un troisieme
     enfant serait une faute de contrat. Enfant de la barre en position: fixed,
     il sort du flux (la barre garde sa largeur et son centrage au pixel), il
     herite de sa place d'empilement 20 sans z-index nouveau, et il disparait
     avec elle a l'impression et sous 1280 px (voir nav.css).

     Le rail est un doublon du sommaire, pas un second sommaire : il est
     aria-hidden, ses liens sortent de l'ordre de tabulation (tabindex -1), et
     aucun libelle n'est peint en permanence. Les mots des chapitres sont des
     clones des libelles de la liste, donc la feuille de langue de la page les
     montre dans la bonne langue sans que le module en traduise un seul, et le
     libelle ne s'affiche qu'au survol : tabindex -1 rend le focus impossible,
     donc la feuille ne porte pas de regle de focus pour ce rail, elle serait
     morte. Ce que le rail n'ajoute pas : six noms de plus dans l'arbre
     d'accessibilite qui doublonneraient ceux du sommaire, ni six arrets de
     tabulation apres les 67 du document. */
  var rail = element('div', 'nav-rail');
  rail.setAttribute('aria-hidden', 'true');

  var railLiens = [];
  for (i = 0; i < entrees.length; i++) {
    var entreeRail = entrees[i];
    var lienRail = element('a', 'nav-rail-a');
    lienRail.href = '#' + entreeRail.cle;
    lienRail.tabIndex = -1;
    var lblRail = libelle(entreeRail.fr, entreeRail.en);
    lblRail.className = 'nav-lbl nav-rail-lbl';
    lienRail.appendChild(lblRail);
    rail.appendChild(lienRail);
    railLiens.push(lienRail);
  }

  /* "Sommaire" reste le nom du bouton mais se lit sans s'afficher : la
     pastille montre la section courante, et le mot en clair la rendrait trop
     large a 360 px. Il est dans les deux langues, comme le reste. */
  toggleLbl.className = 'nav-tgl-lbl nav-off';

  toggle.appendChild(ico);
  toggle.appendChild(toggleLbl);
  toggle.appendChild(toggleSr);
  toggle.appendChild(toggleNow);
  toggle.appendChild(chev);

  var liste = element('ol', 'nav-list');
  liste.id = 'nav-liste';

  var liens = [];
  for (i = 0; i < entrees.length; i++) {
    var entree = entrees[i];
    var li = element('li', 'nav-item');
    var lien = element('a', 'nav-a');
    lien.href = '#' + entree.cle;
    lien.setAttribute('data-nav', entree.cle);
    /* La combinaison est declaree sur le noeud qu'elle atteint : la premiere
       entree quand la liste est visible, le bouton quand elle est repliee. */
    if (i === 0) { lien.setAttribute('aria-keyshortcuts', RACCOURCI); }
    var num = element('span', 'nav-num');
    num.setAttribute('aria-hidden', 'true');
    num.textContent = entree.num;
    lien.appendChild(num);
    lien.appendChild(libelle(entree.fr, entree.en));
    li.appendChild(lien);
    liste.appendChild(li);
    liens.push(lien);
  }

  dock.appendChild(toggle);
  dock.appendChild(liste);
  dock.appendChild(rail);

  var fragment = document.createDocumentFragment();
  fragment.appendChild(gap);
  fragment.appendChild(dock);
  slot.appendChild(fragment);

  /* --------------------------------------------------------------- langue */

  var langue = document.documentElement.lang === 'en' ? 'en' : 'fr';

  function nommer() {
    var nom = dock.getAttribute(langue === 'en' ? 'data-label-en' : 'data-label-fr');
    if (nom) { dock.setAttribute('aria-label', nom); }
  }

  function appliquerLangue(voulue) {
    var suivante = voulue === 'en' ? 'en' : 'fr';
    /* L'evenement part aussi quand rien ne change : on compare avant d'agir,
       on n'ecrit pas document.lang, et on ne renvoie rien. */
    if (suivante === langue) { return; }
    langue = suivante;
    nommer();
  }

  nommer();

  document.addEventListener('profile-langchange', function (ev) {
    var voulue = ev && ev.detail ? ev.detail.lang : null;
    appliquerLangue(voulue);
  });

  /* ------------------------------------------------------- section courante */

  /* La ligne de lecture : 46% de la hauteur du viewport. L'IntersectionObserver
     observe une bande etroite juste au-dessus (45% a 46%) : une section entre
     dans la bande quand son haut atteint 45%, donc elle a deja franchi la ligne
     au moment ou l'observateur parle, et le calcul ne peut pas accuser un tour
     de retard. Le calcul lui-meme est deterministe et ne depend pas de l'ordre
     des notifications : la section courante est la derniere entree dont le haut
     a franchi la ligne, donc une section hors liste (Missions, Realisations,
     Certifications) laisse la derniere entree listee en place au lieu
     d'effacer le repere. */
  var SEUIL = 0.46;
  var actif = null;
  var io = null;

  function cleCourante() {
    /* Le debut du document n'a pas de section : c'est l'entree Profil, celle
       dont le fragment est top. Sans ce cas, la premiere section visible des
       le chargement volerait le repere des le premier pixel. */
    if (window.pageYOffset <= 2) { return entrees[0].cle; }
    var seuil = window.innerHeight * SEUIL;
    var cle = entrees[0].cle;
    for (var k = 0; k < entrees.length; k++) {
      var n = entrees[k].noeud;
      if (n && n.getBoundingClientRect().top <= seuil) { cle = entrees[k].cle; }
    }
    /* Tout en bas, la derniere section est celle qu'on lit, meme si sa hauteur
       ne suffit pas a atteindre la ligne. */
    if (window.innerHeight + window.pageYOffset >=
        document.documentElement.scrollHeight - 2) {
      cle = entrees[entrees.length - 1].cle;
    }
    return cle;
  }

  /* L'echo visible et le nom de section sr-only viennent de la meme entree, donc
     du meme libelle : les mots n'ont qu'une source, et les deux langues non plus.
     Le visible est aria-hidden (nom du bouton fige, carte #47), le second entre
     dans le nom (carte #52). */
  function echo(cle) {
    var source = null;
    for (var k = 0; k < liens.length; k++) {
      if (liens[k].getAttribute('data-nav') === cle) { source = liens[k]; }
    }
    toggleNow.textContent = '';
    toggleSr.textContent = '';
    if (!source) { return; }
    var lbl = source.querySelector('.nav-lbl');
    if (!lbl) { return; }
    for (var j = 0; j < lbl.children.length; j++) {
      var mot = lbl.children[j];
      var langueDuMot = mot.getAttribute('lang') === 'en' ? 'en' : 'fr';
      toggleNow.appendChild(mot.cloneNode(true));
      /* La phrase qui suit le nom du bouton, dans la langue du mot. Un seul mot
         de section, clone de la liste, donc aucune table de plus a tenir a jour
         quand un libelle change.

         Le separateur est un deux-points, et pas la virgule de l'exemple de la
         carte : Chrome joint deux contributions du nom par une espace, donc une
         phrase qui commencerait par une virgule se lirait "Sommaire , section
         Reperes". Mesure en CDP, puis corrige. Les deux-points supportent
         l'espace qui les precede en francais, et la phrase reste une seule
         unite : "Sommaire : section Reperes", "Contents : Highlights section". */
      var suite = element('span', mot.className);
      suite.lang = langueDuMot;
      suite.textContent = langueDuMot === 'en'
        ? ': ' + mot.textContent + ' section'
        : ': section ' + mot.textContent;
      toggleSr.appendChild(suite);
    }
  }

  function appliquer(cle) {
    if (cle === actif) { return; }
    actif = cle;
    for (var k = 0; k < liens.length; k++) {
      var l = liens[k];
      if (l.getAttribute('data-nav') === cle) {
        l.setAttribute('aria-current', 'location');
        l.classList.add('is-actif');
      } else {
        l.removeAttribute('aria-current');
        l.classList.remove('is-actif');
      }
    }
    /* Le rail est peint par le meme calcul, donc il ne peut pas designer un
       autre chapitre que la liste : les deux lisent la meme cle, et la classe
       ne fait que la peindre. Le rail reste aria-hidden avec ses liens hors de
       l'ordre de tabulation : l'information accessible est celle de la liste. */
    for (var r = 0; r < railLiens.length; r++) {
      if (railLiens[r].getAttribute('href') === '#' + cle) {
        railLiens[r].setAttribute('aria-current', 'location');
      } else {
        railLiens[r].removeAttribute('aria-current');
      }
    }
    echo(cle);
  }

  function mesurer() { appliquer(cleCourante()); }

  /* Un seul calcul par image, quelle que soit la source du mouvement. */
  var attente = 0;
  function planifier() {
    if (attente) { return; }
    attente = window.requestAnimationFrame(function () {
      attente = 0;
      mesurer();
    });
  }

  if (typeof IntersectionObserver === 'function') {
    io = new IntersectionObserver(planifier, {
      root: null,
      rootMargin: '-45% 0px -54% 0px',
      threshold: [0]
    });
    for (i = 0; i < entrees.length; i++) {
      if (entrees[i].noeud) { io.observe(entrees[i].noeud); }
    }
  }

  /* L'IntersectionObserver compare des instantanes : un saut qui part et arrive
     hors de la bande, comme une ancre ou un defilement instantane, ne change
     aucune intersection et ne produit donc aucune notification. Le defilement
     comble ce trou, et le calcul reste le meme. */
  window.addEventListener('scroll', planifier, { passive: true });
  window.addEventListener('resize', planifier);

  mesurer();

  /* La mise en page bouge encore apres le premier calcul : les fontes arrivent,
     et un saut par ancre se pose avant elles. On remesure sans rien deplacer. */
  window.addEventListener('load', mesurer);
  if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
    document.fonts.ready.then(mesurer);
  }

  /* --------------------------------------------------------------- repli mobile */

  function ouvert() { return dock.getAttribute('data-open') === 'true'; }

  function replier(rendreFocus) {
    dock.setAttribute('data-open', 'false');
    toggle.setAttribute('aria-expanded', 'false');
    if (rendreFocus) { toggle.focus(); }
  }

  function deplier() {
    dock.setAttribute('data-open', 'true');
    toggle.setAttribute('aria-expanded', 'true');
  }

  toggle.addEventListener('click', function () {
    if (ouvert()) { replier(false); } else { deplier(); }
  });

  /* Un choix ferme la liste : on vient de partir ailleurs. */
  liste.addEventListener('click', function (ev) {
    var cible = ev.target;
    while (cible && cible !== liste) {
      if (cible.tagName === 'A') { replier(false); return; }
      cible = cible.parentNode;
    }
  });

  dock.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' || ev.key === 'Esc') {
      if (ouvert()) {
        ev.preventDefault();
        replier(true);
      }
    }
  });

  document.addEventListener('pointerdown', function (ev) {
    if (!ouvert()) { return; }
    if (dock.contains(ev.target)) { return; }
    replier(false);
  });

  /* Un echappement au clavier depuis la barre : on rend le focus au bouton. */
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape' && ev.key !== 'Esc') { return; }
    if (!ouvert()) { return; }
    if (dock.contains(ev.target)) { return; }
    replier(false);
  });

  /* ------------------------------------ atteindre la barre depuis le clavier */

  /* Carte #47, point 2. Le slot est en fin de <body>, et le contrat le fige :
     les six entrees sont donc les derniers arrets de tabulation du document, le
     68e et les suivants, sans aucun raccourci. Le compte exact est dans le PROOF
     de la carte, avec la liste des arrets qui precedent. Deux voies etaient
     ouvertes : un lien d'evitement propre au module, ou une combinaison
     documentee. Le lien d'evitement est ecarte, et pour une raison mesurable :
     place dans ce slot, il serait lui aussi le 68e arret du document, donc il
     n'eviterait rien. Une combinaison, elle, ne depend pas de l'ordre du
     document : elle atteint la barre depuis n'importe ou dans la page.

     Le prix du contrat reste ecrit ici : sans connaitre la combinaison, un
     visiteur qui tabule depuis le haut du document traverse 67 arrets avant
     d'entrer dans la barre. Ce module ne peut pas reduire ce nombre sans
     deplacer son slot, et deplacer le slot est une decision d'integrateur, pas
     une decision de module. La combinaison est donc le seul levier disponible,
     et elle est declaree en aria-keyshortcuts pour qu'un lecteur d'ecran
     l'annonce sur le bouton et sur la premiere entree.

     Modificateur obligatoire, et pas une touche seule : pro.js tient deja une
     touche nue (X bascule le mode) et ignore les evenements qui portent Alt,
     Ctrl ou Meta, donc Alt+K ne peut pas entrer en collision avec lui. Un texte
     en cours de saisie garde ses touches, et une fenetre modale ouverte garde son
     piege de focus : la barre est derriere, on ne va pas y envoyer le focus. */
  function champDeSaisie(el) {
    if (!el || !el.closest) { return false; }
    if (el.closest('input, textarea, select')) { return true; }
    var editable = el.closest('[contenteditable]');
    return !!(editable && editable.getAttribute('contenteditable') !== 'false');
  }

  /* Une modale ouverte porte aria-modal, ou est un dialog ouvert : c'est du
     balisage generique, pas le DOM d'un autre module. */
  function modaleOuverte() {
    var noeuds = document.querySelectorAll('[aria-modal="true"], dialog[open]');
    for (var k = 0; k < noeuds.length; k++) {
      var n = noeuds[k];
      if (n === dock || dock.contains(n)) { continue; }
      if (n.getClientRects().length) { return true; }
    }
    return false;
  }

  function atteindre() {
    /* Repliee, la barre ouvre son panneau avant de donner le focus : sinon la
       premiere entree serait display:none et focus() ne ferait rien. Le test
       porte sur la liste elle-meme, pas sur une largeur recopiee du CSS. */
    if (window.getComputedStyle(liste).display === 'none') { deplier(); }
    var cible = liens.length ? liens[0] : toggle;
    if (cible && cible.focus) { cible.focus(); }
  }

  document.addEventListener('keydown', function (ev) {
    if (ev.defaultPrevented) { return; }
    if (!ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) { return; }
    if (ev.key !== 'k' && ev.key !== 'K') { return; }
    if (champDeSaisie(ev.target)) { return; }
    if (modaleOuverte()) { return; }
    ev.preventDefault();
    atteindre();
  });

  /* ------------------------------------------- rythme de lecture (carte #74) */

  /* L'ouverture des chapitres. Le module pose deux attributs, et rien d'autre :
     data-rythme sur <html>, qui allume la couche de pro.css (respiration plus
     large, losange de chapitre, etat d'attente), et data-rythme-etat sur chaque
     section de main > section. Il ne peint aucune boite, il ne touche ni le
     contenu d'un slot ni le noeud d'un autre module.

     Sans ce module, ou sans JavaScript, aucun attribut n'existe : pro.css ne
     s'applique pas, tout est visible, opacity 1, aucune transformation. Le
     repli est dans la feuille, pas dans ce fichier.

     Trois sources, un seul calcul. L'IntersectionObserver dit qu'un chapitre a
     franchi le bas de la fenetre ; le defilement dit si le mouvement etait
     continu ; le ResizeObserver dit que la mise en page a bouge sans
     defilement. Seul un defilement continu demande une ouverture animee : un
     saut, c'est a dire un deplacement programme d'un seul coup ou la
     restauration de position au chargement, pose le chapitre directement. Une
     ouverture qu'aucun mouvement n'a amenee ne raconte rien de vrai, et une
     prise faite pendant ces 360 ms mesurerait une image transitoire au lieu du
     chapitre.

     Ce qu'un saut n'est pas : une ancre. pro.css porte scroll-behavior: smooth,
     donc un clic sur le sommaire, ou l'arrivee par un #hash, deplace la page
     par petits pas : chaque evenement de defilement reste sous le seuil, le
     chapitre cible s'ouvre donc en fondu de 360 ms, et il est au bon endroit
     des la premiere image du defilement lisse. La pose directe ne s'observe
     qu'au saut instantane et au chargement. */
  var chapitres = [];
  var sections = document.querySelectorAll('main > section');
  var reduit = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  function mouvementReduit() { return !!(reduit && reduit.matches); }

  if (sections.length) {
    for (i = 0; i < sections.length; i++) {
      chapitres.push({ el: sections[i], ouvert: false });
    }
    document.documentElement.setAttribute('data-rythme', '1');
  }

  function poserChapitre(chapitre, mode) {
    if (chapitre.ouvert) { return; }
    chapitre.ouvert = true;
    /* Le chapitre garde l'etat dans lequel il est entre : l'animation ne se
       rejoue pas, et un attribut qui ne change pas de valeur ne relance aucune
       animation. */
    chapitre.el.setAttribute('data-rythme-etat',
      mode === 'entree' && !mouvementReduit() ? 'entree' : 'pose');
  }

  /* Un chapitre est ouvert des que son haut a franchi le bas de la fenetre, et
     celui qui est deja remonte au-dessus l'est aussi : un retour arriere ne doit
     jamais trouver un chapitre invisible. */
  function passerChapitres(mode) {
    var hauteur = window.innerHeight || document.documentElement.clientHeight;
    for (var k = 0; k < chapitres.length; k++) {
      if (chapitres[k].ouvert) { continue; }
      if (chapitres[k].el.getBoundingClientRect().top < hauteur) {
        poserChapitre(chapitres[k], mode);
      }
    }
  }

  /* Tous les chapitres partent en attente, puis la premiere passe ouvre ceux qui
     sont deja la. Cette premiere passe est une pose, pas une ouverture : le
     chapitre deja peint n'a pas a se lever quand on ouvre la page, et le
     chargement direct sur un #hash trouve le chapitre cible la, visible, sans
     attendre. Un #hash clique depuis la page, lui, passe par le defilement
     lisse et s'ouvre en fondu (voir le commentaire des trois sources). */
  if (chapitres.length) {
    for (i = 0; i < chapitres.length; i++) {
      chapitres[i].el.setAttribute('data-rythme-etat', 'attente');
    }
    passerChapitres('pose');
  }

  var attenteChapitre = 0;
  var modeChapitre = 'pose';

  function planifierChapitres(mode) {
    /* Un defilement continu l'emporte sur un rattrapage : une ouverture
       demandee dans la frame n'est pas de faite par l'observateur qui parle
       juste apres. */
    if (mode === 'entree') { modeChapitre = 'entree'; }
    else if (!attenteChapitre) { modeChapitre = 'pose'; }
    if (attenteChapitre) { return; }
    attenteChapitre = window.requestAnimationFrame(function () {
      var voulu = modeChapitre;
      attenteChapitre = 0;
      modeChapitre = 'pose';
      passerChapitres(voulu);
    });
  }

  /* Un saut, c'est plus de 60 % de la fenetre dans un seul evenement de
     defilement : un deplacement programme d'un coup, ou la restauration de
     position au chargement. En dessous, c'est une molette, un doigt, une barre
     d'espace, ou le defilement lisse de scroll-behavior: smooth, donc une ancre
     aussi, et le chapitre s'ouvre. */
  var dernierY = window.pageYOffset;

  if (chapitres.length) {
    window.addEventListener('scroll', function () {
      var y = window.pageYOffset;
      var saut = Math.abs(y - dernierY) > (window.innerHeight || 0) * .6;
      dernierY = y;
      planifierChapitres(saut ? 'pose' : 'entree');
    }, { passive: true });

    if (typeof IntersectionObserver === 'function') {
      var ioChapitres = new IntersectionObserver(function () {
        planifierChapitres('pose');
      }, { root: null, rootMargin: '0px', threshold: [0] });
      for (i = 0; i < chapitres.length; i++) {
        ioChapitres.observe(chapitres[i].el);
      }
    }

    if (typeof ResizeObserver === 'function') {
      var roChapitres = new ResizeObserver(function () {
        planifierChapitres('pose');
      });
      roChapitres.observe(document.body);
    }

    /* La mise en page bouge encore apres le premier calcul : les fontes
       arrivent, les images se decodent, un module remplit son slot. Ce qui entre
       dans la fenetre a ce moment la est pose et non ouvert : personne n'a
       defile. */
    window.addEventListener('load', function () { planifierChapitres('pose'); });
    window.addEventListener('resize', function () { planifierChapitres('pose'); });
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
      document.fonts.ready.then(function () { planifierChapitres('pose'); });
    }
  }

  /* --------------------------------------------------------------- annonce */

  document.dispatchEvent(new CustomEvent('pro:module-ready', {
    detail: { module: 'nav', slot: '#slot-nav' }
  }));
})();
