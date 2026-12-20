/* Module nav : barre de navigation fine, fixee en haut de la fenetre. Carte
   #27, et elle seule.
   Slot : #slot-nav, place en fin de <body>, hors du flux de lecture.
   Charge par index.html (la page Pro, racine du site) en defer, apres pro.js, donc le document est pret.

   Ce que le module peint : une barre d'un seul tenant en haut de la fenetre qui
   liste six sections (Profil, Domaines, Projets, Parcours, Certifications,
   Contact) et le lien vers la page A propos, souligne d'un segment d'accent celle
   qu'on lit, et se replie en bouton sur les ecrans etroits. Aucune sidebar, et
   aucun numero devant les libelles.

   Carte #68, ce qui a change ici et rien d'autre :
   - les numeros de section (00, 01, 02, 05, 06, 09) disparaissent des entrees.
     Ils ne correspondaient a aucune numerotation continue, ils vieillissaient
     avec la page, et ils ne servaient qu'a distinguer des libelles qui se
     distinguent tout seuls ;
   - Reperes quitte la barre : la section est juste sous le hero, donc a un
     ecran de la premiere entree, et une entree qui mene a ce qu'on voit deja ne
     fait pas gagner un geste ;
   - Certifications entre dans la barre, elle qui n'y etait pas alors que six
     cartes et un titre la structurent ;
   - le rail de losanges de #74 est retire : six losanges dans la marge droite
     repetaient la meme information que les six libelles de la barre, et deux
     reperes pour une seule chose sont un repere de trop ;
   - la barre s'efface au ras du haut du document et revient au premier pixel de
     defilement (voir nav.css).

   Trois regles tenues ici, et pas ailleurs :
   - il n'ecrit que dans son slot, ne lit aucun autre module, ne touche ni
     pro.css, ni pro.js, ni index.html, ni un texte du document. Les deux
     attributs qu'il pose sur <html> (data-rythme, data-nav) sont des crochets
     de feuille partagee, pas des ecritures de contenu : pro.css peint le
     retrait d'ancre sous data-nav, et le rythme des chapitres sous data-rythme ;
   - les libelles vivent en paires l-fr / l-en dans le slot, et la feuille
     inline de langue decide laquelle s'affiche : le module ne style jamais
     .l-fr, .l-en, .fr-only, .en-only. Le seul nom accessible ecrit en
     JavaScript (l'aria-label du landmark) est repose sur profile-langchange,
     avec comparaison a sa propre valeur : cet evenement part aussi a
     l'initialisation et sur un clic de la langue deja active ;
   - il est idempotent : une garde en deuxieme instruction, et le rejeu ne
     change rien.

   Navigation : des ancres natives, pas de defilement en JavaScript pour un
   clic. pro.css porte deja scroll-behavior: smooth et le desactive sous
   prefers-reduced-motion ; l'ancre pose le fragment, ce qui donne un lien
   profond partageable et un historique correct, sans intercepter le clic. La
   seule exception est le saut direct /#ancre : les polices arrivent apres lui,
   la cible se deplace pendant le defilement lisse, et pro.css ne peut pas
   corriger une position deja animee. Le module repose l'ancre une fois quand
   les polices sont pretes (voir plus bas), sans toucher aux clics.

   Accessibilite, ce qui est tenu et ce qui ne l'est pas :
   - le nom accessible du bouton de repli reste "Sommaire"/"Contents" : l'echo
     de section est aria-hidden, il sort du calcul du nom, et une phrase
     sr-only y nomme la section courante ;
   - Alt+K atteint la barre depuis n'importe ou, et la combinaison est declaree
     en aria-keyshortcuts. Les arrets de tabulation qui precedent la barre
     restent le prix du slot fige en fin de <body> : le commentaire du
     gestionnaire de touches dit pourquoi un lien d'evitement n'y changerait
     rien.
   Aucune region vivante dans ce module : un geste ne fait donc parler personne,
   et la barre n'ajoute pas de seconde voix a cote de celles de la page.

   Carte #74, le rythme de lecture : deux attributs, data-rythme sur <html> et
   data-rythme-etat sur chaque section de main > section. Aucun autre noeud
   n'est ecrit, aucune boite n'est peinte, et sans le module les attributs
   n'existent pas : la page garde le rendu de la carte #59, tout visible. Le
   detail des trois sources et du calcul est dans la section du bas.

   Carte #122, le scroll-spy : la section courante est designee parmi toutes
   les sections de main > section, pas parmi les seules entrees de la barre.
   Quand la section a la ligne de lecture n'a pas d'entree (Reperes,
   Competences, Missions, Realisations, Adequation), aucune entree n'est
   surlignee : surligner la derniere entree franchie affirmrait le contraire
   de ce qu'on lit. */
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

  /* Les six entrees, sans numero. La cle "top" ne vise aucun element : le
     fragment top est le debut du document, ce que le HTML definit sans qu'un id
     existe. */
  var ENTREES = [
    { cle: 'top', cible: '', fr: 'Profil', en: 'Profile' },
    { cle: 'domaines', cible: 'domaines', fr: 'Domaines', en: 'Domains' },
    { cle: 'projets', cible: 'projets', fr: 'Projets', en: 'Projects' },
    { cle: 'parcours', cible: 'parcours', fr: 'Parcours', en: 'Career' },
    { cle: 'certifications', cible: 'certifications', fr: 'Certifications', en: 'Certifications' },
    { cle: 'contact', cible: 'contact', fr: 'Contact', en: 'Contact' }
  ];

  /* La page A propos est une autre page, pas une section : elle a sa ligne dans
     la meme liste, apres un filet qui la separe, et elle ne participe jamais au
     calcul de la section courante. Carte #138 : le lien s'appelle "A propos",
     plus "IA". */
  var PAGE = { href: 'pro/ia.html', fr: 'À propos', en: 'About' };

  /* Un id absent ne casse rien : on retire l'entree plutot que de laisser une
     ancre morte. "top" reste, il n'a pas besoin d'element. */
  var entrees = [];
  var i;
  for (i = 0; i < ENTREES.length; i++) {
    var e = ENTREES[i];
    var noeud = e.cible ? document.getElementById(e.cible) : null;
    if (e.cible && !noeud) { continue; }
    entrees.push({ cle: e.cle, noeud: noeud, fr: e.fr, en: e.en });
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

  /* Le talon du contrat de #slot-nav : il ne prend aucune hauteur (nav.css), il
     garde la forme du slot que la porte mesure. */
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

  /* "Sommaire" reste le nom du bouton mais se lit sans s'afficher : la barre
     montre la section courante, et le mot en clair la rendrait trop large a
     360 px. Il est dans les deux langues, comme le reste. */
  var toggleLbl = element('span', 'nav-tgl-lbl nav-off');
  toggleLbl.appendChild(libelle('Sommaire', 'Contents'));

  /* Echo de la section courante : les deux span de langue sont clones depuis
     l'entree active, donc les mots n'ont qu'une source. Il est aria-hidden : le
     nom accessible du bouton ne doit pas suivre le defilement, sinon un lecteur
     d'ecran qui relit le controle entend un nom qui a change tout seul. */
  var toggleNow = element('span', 'nav-tgl-now');
  toggleNow.setAttribute('data-nav-now', '');
  toggleNow.setAttribute('aria-hidden', 'true');

  /* Ce que l'echo perd en sortant du nom est rendu par cette phrase sr-only, qui
     nomme la section courante dans le nom accessible du bouton : "Sommaire :
     section Parcours" en francais, "Contents : Career section" en anglais. Elle
     ne se peint pas, ne prend aucune place, et c'est la meme cle qui l'ecrit et
     qui peint le segment d'accent, donc les deux ne peuvent pas diverger. Ce
     n'est pas une region vivante : le module en garde zero. */
  var toggleSr = element('span', 'nav-sr');
  toggleSr.setAttribute('data-nav-sr', '');

  /* Le glyphe de sommaire, dessine en CSS (trois traits), aria-hidden : le nom
     du bouton reste le texte, pas une image. */
  var ico = element('span', 'nav-ico');
  ico.setAttribute('aria-hidden', 'true');

  var chev = element('span', 'nav-chev');
  chev.setAttribute('aria-hidden', 'true');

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
    lien.appendChild(libelle(entree.fr, entree.en));
    li.appendChild(lien);
    liste.appendChild(li);
    liens.push(lien);
  }

  var liPage = element('li', 'nav-item nav-item-page');
  var lienPage = element('a', 'nav-a');
  lienPage.href = PAGE.href;
  lienPage.appendChild(libelle(PAGE.fr, PAGE.en));
  liPage.appendChild(lienPage);
  liste.appendChild(liPage);

  dock.appendChild(toggle);
  dock.appendChild(liste);

  var fragment = document.createDocumentFragment();
  fragment.appendChild(gap);
  fragment.appendChild(dock);
  slot.appendChild(fragment);

  /* Le crochet de feuille partagee : pro.css retire le retrait d'ancre sous cet
     attribut, pour qu'une ancre arrete la section visee sous la barre et non
     derriere elle. Pose une fois, sans valeur pour la langue ni pour le
     defilement. */
  document.documentElement.setAttribute('data-nav', '1');

  /* Le saut direct sur /#ancre part avant que les polices aient fini de placer
     le texte. La cible remonte alors de plusieurs centaines de pixels pendant
     le defilement lisse de pro.css : l'animation s'arrete sur la position
     d'avant le replacement de la fonte, au-dessus de la section visee. Un clic
     sur la barre n'a pas ce probleme, la page est deja chargee. Le repli ne
     concerne donc que ce saut initial : des que les polices sont pretes et que
     deux images ont laisse la mise en page se stabiliser, on repose l'ancre une
     fois sans animation, pour que le retrait de pro.css s'applique a la
     position finale. Une cible deja bien placee n'est pas touchee, et un
     fragment change entre-temps laisse la correction a l'ecart.

     Deux gardes tiennent cette reposee. Un geste de l'utilisateur pendant
     l'attente est souverain : molette, toucher, fleches, PageUp/PageDown,
     Home/End et Espace posent un drapeau, et les ecouteurs ne vivent que le
     temps de l'attente. Ensuite, une police qui ne repond jamais ne doit pas
     bloquer le repli : un delai de secours de 1,5 s borne l'attente, et la
     correction part a la premiere des deux. */
  var ancreInitiale = location.hash.slice(1);
  if (ancreInitiale) {
    var cibleInitiale = null;
    try { cibleInitiale = document.getElementById(decodeURIComponent(ancreInitiale)); }
    catch (e) { cibleInitiale = null; }
    if (cibleInitiale) {
      var gesteUtilisateur = false;
      var touchesDefilement = [
        'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight',
        'PageDown', 'PageUp', 'Home', 'End', ' ', 'Spacebar'
      ];
      function geste() { gesteUtilisateur = true; }
      function touche(ev) {
        if (touchesDefilement.indexOf(ev.key) !== -1) { geste(); }
      }
      window.addEventListener('wheel', geste, { passive: true });
      window.addEventListener('touchstart', geste, { passive: true });
      window.addEventListener('keydown', touche);

      function retirerGestes() {
        window.removeEventListener('wheel', geste);
        window.removeEventListener('touchstart', geste);
        window.removeEventListener('keydown', touche);
      }

      function corriger() {
        retirerGestes();
        if (gesteUtilisateur) { return; }
        if (location.hash.slice(1) !== ancreInitiale) { return; }
        var haut = cibleInitiale.getBoundingClientRect().top;
        if (haut < 40 || haut > 70) {
          cibleInitiale.scrollIntoView({ block: 'start', behavior: 'instant' });
        }
      }

      /* Une fois les polices pretes, l'animation native de l'ancre peut encore
         tourner : une correction posee sur deux images serait ecrasee par la
         suite du deplacement. On attend la fin du defilement : scrollend quand
         il existe, sinon 100 ms sans evenement scroll. Le delai de secours
         reste le plafond absolu, pose des l'init, avant meme les polices. */
      var correctionFaite = false;
      var minuteurCalme = 0;

      function surScroll() {
        if (correctionFaite) { return; }
        clearTimeout(minuteurCalme);
        minuteurCalme = setTimeout(terminer, 100);
      }

      function terminer() {
        if (correctionFaite) { return; }
        correctionFaite = true;
        clearTimeout(minuteurCalme);
        clearTimeout(delaiSecours);
        window.removeEventListener('scroll', surScroll);
        window.removeEventListener('scrollend', terminer);
        corriger();
      }

      var delaiSecours = setTimeout(terminer, 1500);
      var policesPretes = document.fonts && document.fonts.ready
        ? Promise.race([Promise.resolve(document.fonts.ready),
            new Promise(function (resoudre) { setTimeout(resoudre, 1500); })])
        : Promise.resolve();
      Promise.resolve(policesPretes).then(function () {
        if (correctionFaite) { return; }
        window.addEventListener('scroll', surScroll, { passive: true });
        if ('onscrollend' in window) { window.addEventListener('scrollend', terminer); }
      });
    }
  }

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

  /* --------------------------------- bascule de langue du hero (carte #138) */

  /* Le bouton de la rangee du hero dit l'action dans la langue de la page :
     "English?" en francais, "Francais?" en anglais. Sa paire l-fr / l-en est
     affichee par la feuille de langue de la page, donc le libelle suit la
     bascule sans aucune ecriture ici, et les deux commandes (celle du hero et
     FR / EN dans la barre) restent synchronisees dans les deux sens. Le clic,
     lui, emprunte le meme mecanisme que les boutons FR / EN : le module clique
     le bouton [data-lang-set] de la langue opposee, et pro.js applique la
     bascule (lang du document, stockage, aria-pressed, profile-langchange).
     Le bouton du hero ne porte pas data-lang-set lui-meme : la porte mesure la
     bascule en cliquant le premier [data-lang-set="en"] du document, et ce
     doit rester le bouton de la barre. */
  var boutonLangueHero = document.querySelector('.hero-links .hero-lang');
  if (boutonLangueHero) {
    boutonLangueHero.addEventListener('click', function () {
      var opposee = document.documentElement.lang === 'en' ? 'fr' : 'en';
      var bouton = document.querySelector('[data-lang-set="' + opposee + '"]');
      if (bouton) { bouton.click(); }
    });
  }

  /* ------------------------------------------------------- section courante */

  /* La ligne de lecture : 46% de la hauteur du viewport. L'IntersectionObserver
     observe une bande etroite juste au-dessus (45% a 46%) : une section entre
     dans la bande quand son haut atteint 45%, donc elle a deja franchi la ligne
     au moment ou l'observateur parle, et le calcul ne peut pas accuser un tour
     de retard. Le calcul lui-meme est deterministe et ne depend pas de l'ordre
     des notifications.

     Carte #122 : la section courante est designee parmi toutes les sections de
     main > section, pas parmi les seules entrees de la barre. La section a la
     ligne est la derniere dont le haut a franchi la ligne ; si elle a une
     entree, c'est elle le repere, et si elle n'en a pas (Reperes, Competences,
     Missions, Realisations, Adequation), aucune entree n'est surlignee.
     Surligner la derniere entree franchie affirmrait le contraire de ce qu'on
     lit : "Domaines" pendant Competences, "Certifications" pendant Adequation. */
  var SEUIL = 0.46;
  var actif = null;
  var io = null;

  /* Toutes les sections de lecture, listees dans la barre ou non : c'est parmi
     elles, et non parmi les seules entrees, que se designate la section
     reellement visible. */
  var sectionsLecture = document.querySelectorAll('main > section');

  function cleCourante() {
    /* Le debut du document n'a pas de section : c'est l'entree Profil, celle
       dont le fragment est top. Sans ce cas, la premiere section visible des
       le chargement volerait le repere des le premier pixel. */
    if (window.pageYOffset <= 2) { return entrees[0].cle; }
    /* Tout en bas, la derniere section est celle qu'on lit, meme si sa hauteur
       ne suffit pas a atteindre la ligne. */
    if (window.innerHeight + window.pageYOffset >=
        document.documentElement.scrollHeight - 2) {
      return entrees[entrees.length - 1].cle;
    }
    var seuil = window.innerHeight * SEUIL;
    /* La section a la ligne de lecture : la derniere dont le haut a franchi
       la ligne, parmi toutes les sections, listees ou non. */
    var courante = null;
    for (var k = 0; k < sectionsLecture.length; k++) {
      if (sectionsLecture[k].getBoundingClientRect().top <= seuil) {
        courante = sectionsLecture[k];
      }
    }
    /* Dans le hero, avant la premiere section : Profil. */
    if (!courante) { return entrees[0].cle; }
    /* La section visible a une entree dans la barre : c'est elle le repere. */
    for (var k = 0; k < entrees.length; k++) {
      if (entrees[k].noeud === courante) { return entrees[k].cle; }
    }
    /* La section visible n'a pas d'entree : aucun repere, plutot qu'une entree
       qui designerait une section qu'on n'est pas en train de lire. */
    return null;
  }

  /* L'echo visible et le nom de section sr-only viennent de la meme entree, donc
     du meme libelle : les mots n'ont qu'une source, et les deux langues non
     plus. */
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

         Le separateur est un deux-points, et pas une virgule : Chrome joint deux
         contributions du nom par une espace, donc une phrase qui commencerait
         par une virgule se lirait "Sommaire , section Parcours". Les deux-points
         supportent l'espace qui les precede en francais, et la phrase reste une
         seule unite. */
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
      } else {
        l.removeAttribute('aria-current');
      }
    }
    echo(cle);
  }

  /* L'etat de defilement de la barre, ecrit seulement quand il change : un
     attribut qui ne bouge pas ne relance aucune transition, et un rejeu du
     module le retrouve identique. */
  function poserEtat() {
    var etat = window.pageYOffset <= 4 ? 'true' : 'false';
    if (dock.getAttribute('data-nav-top') !== etat) {
      dock.setAttribute('data-nav-top', etat);
    }
  }

  function mesurer() {
    poserEtat();
    appliquer(cleCourante());
  }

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
    /* Toutes les sections sont observees, pas seulement celles qui ont une
       entree : le franchissement de la bande par une section hors liste change
       aussi la section courante (desormais sans repere), et l'observateur doit
       le signaler sans attendre un evenement de defilement. */
    for (i = 0; i < sectionsLecture.length; i++) {
      io.observe(sectionsLecture[i]);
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

  /* Le slot est en fin de <body>, et le contrat le fige : les entrees sont donc
     les derniers arrets de tabulation du document, sans aucun raccourci. Deux
     voies etaient ouvertes : un lien d'evitement propre au module, ou une
     combinaison documentee. Le lien d'evitement est ecarte, et pour une raison
     mesurable : place dans ce slot, il serait lui aussi le dernier arret du
     document, donc il n'eviterait rien. Une combinaison, elle, ne depend pas de
     l'ordre du document : elle atteint la barre depuis n'importe ou dans la
     page.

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
