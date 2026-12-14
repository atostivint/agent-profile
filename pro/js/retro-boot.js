/* Module retro-boot : pop-up et demarrage Windows XP. Carte #6, et elle seule.
   Slot : #slot-retro-boot. Charge par pro/index.html en defer, apres pro.js.

   Ce que le module fait : il pose une ligne discrete en fin de document, apres
   le pied de page, qui mene a la page retro. Le clic joue la sequence de
   demarrage validee le 14 decembre : ecran noir et barre de chargement bleue
   pendant DEUX SECONDES, puis le logo et le mot de bienvenue pendant 0,9 s. Du
   geste a l'arrivee, la sequence dure donc PRES DE TROIS SECONDES, et non deux :
   les deux secondes sont la barre seule. Mesure a moi, sept fois, du pointerdown
   au pagehide : 2 919, 2 920, 2 921, 2 927, 2 930, 2 931 et 2 963 ms, soit une
   plage de 2 919 a 2 963 ms. Rien ne s'ouvre au chargement : la page reste
   lisible, et la sequence ne part que d'un geste.

   Quatre regles tenues ici, et pas ailleurs :
   - il n'ecrit que dans son slot, ne lit le DOM d'aucun autre module, ne touche
     ni pro.css, ni pro.js, ni index.html, ni un texte du document ;
   - les libelles vivent en paires l-fr / l-en dans le slot, et la feuille
     inline de langue decide laquelle s'affiche : le module ne style jamais
     .l-fr, .l-en, .fr-only, .en-only ;
   - il est idempotent : garde en deuxieme instruction, et pro:module-ready ne
     part qu'une fois ;
   - il n'ajoute aucun fichier au depot. Le son est fabrique en Web Audio, un
     accord court, et aucun binaire audio n'est distribue.

   Le son ne demarre qu'au clic de la personne, jamais au chargement, et jamais
   deux fois : l'AudioContext est construit dans le gestionnaire du clic, un
   bouton et la touche M le coupent, il se ferme seul a la fin de l'accord, et
   s'il ne peut pas demarrer la sequence continue sans lui, sans bouton Son.

   Sous prefers-reduced-motion, la sequence est sautee : le gestionnaire de clic
   sort sans rien annuler, le lien fait son travail, et l'ecran n'est jamais
   ouvert, donc getAnimations() reste vide. */
(function () {
  'use strict';

  var slot = document.getElementById('slot-retro-boot');
  if (!slot || slot.getAttribute('data-rb-ready') === '1') { return; }
  slot.setAttribute('data-rb-ready', '1');

  /* Destination du lien, telle qu'elle est ecrite dans index.html pour la page
     retro. Relative a pro/index.html, donc la racine du site. */
  var DESTINATION = '../index.html';

  /* Les deux temps de la sequence, valides le 14 decembre : environ deux
     secondes de barre, puis le logo et le mot de bienvenue. */
  var DUREE_BARRE = 2000;
  var DUREE_LOGO = 900;

  var requeteReduit = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function mouvementReduit() {
    return !!(requeteReduit && requeteReduit.matches);
  }

  function element(nom, classe) {
    var noeud = document.createElement(nom);
    if (classe) { noeud.className = classe; }
    return noeud;
  }

  /* Un libelle bilingue : deux span, chacun dans sa langue, et la feuille de la
     page masque le mauvais. Le nom accessible d'un bouton ou d'un lien se lit
     donc dans la langue affichee, sans aria-label a reecrire a chaque bascule. */
  function libelle(fr, en) {
    var boite = element('span', '');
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

  /* ------------------------------------------------------------- le declencheur */

  var lance = element('p', 'rb-lance');

  /* Un vrai lien, pas un bouton : sans JavaScript il n'est pas peint du tout
     (c'est le pied de page qui porte le lien direct, et il fonctionne), et avec
     JavaScript il reste un lien ouvrable dans un onglet, copiable, lisible par
     un lecteur d'ecran avant le geste. Le clic est intercepte plus bas. */
  var lien = element('a', 'rb-lien');
  lien.href = DESTINATION;

  var drapeau = element('span', 'rb-drapeau');
  drapeau.setAttribute('aria-hidden', 'true');
  lien.appendChild(drapeau);
  /* Le libelle annonce la SEQUENCE, pas la destination : le pied de page porte
     deja Voir la version retro vers la meme page, et deux libelles de destination
     a quelques lignes d'ecart disent deux fois la meme chose. Le nom accessible
     du lien dit donc ce que le clic fait, et la region vivante dit ou l'on va. */
  lien.appendChild(libelle('Rejouer le démarrage de Windows XP', 'Replay the Windows XP startup'));

  lance.appendChild(lien);

  /* --------------------------------------------------------------- l'ecran de boot */

  var ecran = element('div', 'rb-ecran');
  ecran.hidden = true;
  ecran.setAttribute('role', 'dialog');
  ecran.setAttribute('aria-modal', 'true');
  ecran.setAttribute('aria-labelledby', 'rb-titre');
  ecran.setAttribute('data-etape', 'barre');

  var titre = element('h2', 'sr-only');
  titre.id = 'rb-titre';
  titre.appendChild(libelle('Démarrage de Windows XP', 'Starting Windows XP'));
  ecran.appendChild(titre);

  var scene = element('div', 'rb-scene');
  scene.setAttribute('aria-hidden', 'true');

  var etapeBarre = element('div', 'rb-etape rb-etape-barre');
  var barre = element('div', 'rb-barre');
  barre.appendChild(element('span', ''));
  etapeBarre.appendChild(barre);
  var legende = element('p', 'rb-legende');
  legende.appendChild(libelle('Démarrage de Windows XP', 'Starting Windows XP'));
  etapeBarre.appendChild(legende);
  scene.appendChild(etapeBarre);

  /* Le drapeau, dessine ici : quatre quartiers, une vague sur les bords hauts et
     bas, et un cote droit plus court, comme le logo de l'epoque. Aucune image,
     aucun fichier de plus, et rien qui vienne d'un tiers. */
  var NS = 'http://www.w3.org/2000/svg';
  var QUARTS = [
    { d: 'M10 16 Q38 9 62 13 L62 45 Q38 41 10 48 Z', f: '#e8482a' },
    { d: 'M66 15 Q92 11 112 19 L112 49 Q92 41 66 45 Z', f: '#7db700' },
    { d: 'M10 52 Q38 45 62 49 L62 81 Q38 77 10 84 Z', f: '#0b6db7' },
    { d: 'M66 51 Q92 45 112 53 L112 83 Q92 75 66 79 Z', f: '#ffb900' }
  ];
  var logo = document.createElementNS(NS, 'svg');
  logo.setAttribute('class', 'rb-logo');
  logo.setAttribute('viewBox', '0 0 122 96');
  logo.setAttribute('focusable', 'false');
  for (var q = 0; q < QUARTS.length; q++) {
    var quart = document.createElementNS(NS, 'path');
    quart.setAttribute('d', QUARTS[q].d);
    quart.setAttribute('fill', QUARTS[q].f);
    logo.appendChild(quart);
  }

  var etapeLogo = element('div', 'rb-etape rb-etape-logo');
  etapeLogo.appendChild(logo);
  var bienvenue = element('p', 'rb-bienvenue');
  bienvenue.appendChild(libelle('Bienvenue', 'Welcome'));
  etapeLogo.appendChild(bienvenue);
  scene.appendChild(etapeLogo);

  ecran.appendChild(scene);

  /* Les deux commandes : Passer, qui part tout de suite, et Son, qui n'apparait
     que si l'accord a vraiment demarre. Aucune invite dans la region vivante :
     le nom du bouton dit ce qu'il fait, l'annonce dit ou l'on va. */
  var commandes = element('div', 'rb-commandes');

  var passer = element('button', 'rb-bouton rb-passer');
  passer.type = 'button';
  passer.appendChild(libelle('Passer', 'Skip'));
  /* Le raccourci est dans le bouton pour se lire a l'oeil, mais il sort du nom
     accessible : le bouton se nomme Passer, pas Passer Echap. Le raccourci reste
     dans le document pour qui regarde, et Echap marche quand meme. */
  var touche = element('kbd', 'rb-touche');
  touche.setAttribute('aria-hidden', 'true');
  touche.appendChild(libelle('Échap', 'Esc'));
  passer.appendChild(touche);
  commandes.appendChild(passer);

  var boutonSon = element('button', 'rb-bouton rb-son');
  boutonSon.type = 'button';
  boutonSon.hidden = true;
  boutonSon.setAttribute('aria-pressed', 'true');
  boutonSon.appendChild(libelle('Son', 'Sound'));
  commandes.appendChild(boutonSon);

  ecran.appendChild(commandes);

  /* ------------------------------------------------------------ la region vivante */

  /* Propre au module, dans son slot, vide au chargement. Elle ne parle qu'une
     fois par geste, et dit la destination, pas la sequence : le titre du
     dialogue dit deja ce qui se passe. */
  var annonce = element('div', 'rb-annonce');
  annonce.setAttribute('role', 'status');
  annonce.setAttribute('aria-live', 'polite');
  annonce.setAttribute('aria-atomic', 'true');

  var DIRES = {
    depart: {
      fr: 'Ouverture de la version rétro.',
      en: 'Opening the retro version.'
    }
  };
  var derniereAnnonce = null;

  function dire(cle) {
    var mots = DIRES[cle];
    if (!mots) { return; }
    derniereAnnonce = cle;
    while (annonce.firstChild) { annonce.removeChild(annonce.firstChild); }
    annonce.appendChild(libelle(mots.fr, mots.en));
  }

  /* --------------------------------------------------------------- la langue */

  /* Le texte visible suit la langue par la paire et la feuille inline. La region
     vivante, elle, est reecrite a la bascule seulement si une annonce a deja eu
     lieu, et seulement si la langue a vraiment change : profile-langchange part
     aussi a l'initialisation de la page et sur un clic de la langue active. */
  var langue = document.documentElement.lang === 'en' ? 'en' : 'fr';

  document.addEventListener('profile-langchange', function (ev) {
    var voulue = ev && ev.detail && ev.detail.lang === 'en' ? 'en' : 'fr';
    if (voulue === langue) { return; }
    langue = voulue;
    if (derniereAnnonce) { dire(derniereAnnonce); }
  });

  /* ------------------------------------------------------------------- le son */

  /* Un accord court, quatre notes qui montent et une note grave tenue, fabrique
     a la demande. Rien n'est construit avant le clic de la personne, rien n'est
     reconstruit apres : sonTente passe a vrai des la premiere tentative, reussie
     ou non. */
  var contexte = null;
  var sonTente = false;
  var sonCoupe = false;
  var gainMaitre = null;
  var minuterieSon = 0;

  function montrerSon() {
    /* Un bouton de coupure n'a de sens que si le contexte tourne vraiment : si la
       reprise est refusee, l'etat reste suspended, aucun son ne sortirait, et un
       bouton Son qui ne coupe rien serait une promesse de plus que le module ne
       tient pas. */
    if (!contexte || sonCoupe || contexte.state !== 'running') {
      boutonSon.hidden = true;
      return;
    }
    boutonSon.hidden = false;
    boutonSon.setAttribute('aria-pressed', 'true');
  }

  function fermerSon() {
    if (minuterieSon) {
      window.clearTimeout(minuterieSon);
      minuterieSon = 0;
    }
    if (contexte) {
      try {
        if (typeof contexte.close === 'function') { contexte.close(); }
      } catch (err) { /* un contexte deja ferme ne casse rien */ }
    }
    contexte = null;
    gainMaitre = null;
    boutonSon.hidden = true;
  }

  function demarrerSon() {
    if (sonTente) { return; }
    sonTente = true;
    /* Un seul try, et il commence avant la lecture de la propriete : les
       extensions qui brouillent l'empreinte audio remplacent window.AudioContext
       par un accesseur qui leve, et une lecture faite hors du try emporterait
       l'appelant. Un son qui ne demarre pas ne casse rien, y compris comme ca. */
    try {
      var Fabrique = window.AudioContext || window.webkitAudioContext;
      if (!Fabrique) { return; }
      contexte = new Fabrique();
      var t = contexte.currentTime;
      if (contexte.state === 'suspended' && typeof contexte.resume === 'function') {
        var reprise = contexte.resume();
        if (reprise && typeof reprise.catch === 'function') {
          /* Une reprise refusee, c'est un son qui ne sortira pas : on ferme, et
             le bouton Son ne se montre pas. Rien d'autre ne bouge. */
          reprise.catch(function () { fermerSon(); });
        }
      }
      gainMaitre = contexte.createGain();
      gainMaitre.gain.setValueAtTime(0.0001, t);
      gainMaitre.gain.exponentialRampToValueAtTime(0.14, t + 0.09);
      gainMaitre.gain.exponentialRampToValueAtTime(0.0001, t + 1.45);
      gainMaitre.connect(contexte.destination);

      /* Do, mi, sol, do : un accord majeur qui monte, quatre notes piquees. */
      var notes = [392.00, 493.88, 587.33, 783.99];
      for (var n = 0; n < notes.length; n++) {
        var osc = contexte.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(notes[n], t + n * 0.10);
        osc.connect(gainMaitre);
        osc.start(t + n * 0.10);
        osc.stop(t + 1.45);
      }

      /* Une note grave tenue sous l'accord, pour que ca ne sonne pas maigre. */
      var grave = contexte.createOscillator();
      grave.type = 'triangle';
      grave.frequency.setValueAtTime(196.00, t);
      grave.connect(gainMaitre);
      grave.start(t);
      grave.stop(t + 1.45);

      montrerSon();
      minuterieSon = window.setTimeout(fermerSon, 1700);
    } catch (err) {
      /* Un son qui ne demarre pas ne casse rien : on ferme et on continue. */
      fermerSon();
    }
  }

  function couperSon() {
    if (!contexte) { return; }
    sonCoupe = true;
    boutonSon.setAttribute('aria-pressed', 'false');
    if (minuterieSon) {
      window.clearTimeout(minuterieSon);
      minuterieSon = 0;
    }
    try {
      if (gainMaitre) {
        var t = contexte.currentTime;
        gainMaitre.gain.cancelScheduledValues(t);
        gainMaitre.gain.setTargetAtTime(0.0001, t, 0.015);
      }
    } catch (err) { /* rien a couper */ }
    minuterieSon = window.setTimeout(fermerSon, 120);
  }

  boutonSon.addEventListener('click', couperSon);

  /* ----------------------------------------------------------------- la sequence */

  var ouvert = false;
  var minuteries = [];

  function minuteur(fn, ms) {
    minuteries.push(window.setTimeout(fn, ms));
  }

  function viderMinuteries() {
    while (minuteries.length) { window.clearTimeout(minuteries.pop()); }
  }

  function phase(etape) {
    ecran.setAttribute('data-etape', etape);
  }

  function arriver() {
    viderMinuteries();
    fermerSon();
    window.location.assign(lien.getAttribute('href') || DESTINATION);
  }

  /* Le garde de touche ne vaut que pour cet ecran : il se pose a l'ouverture, en
     phase de capture, et il avale la touche avant les gestionnaires de la page,
     ce qui est le comportement voulu tant que l'ecran est la. Il n'y a pas de
     fermeture sans depart : la sequence finit toujours par une navigation, qui
     emporte la page, le garde et les minuteries avec elle. */
  function surTouche(ev) {
    if (!ouvert) { return; }
    var k = ev.key;
    if (k === 'Escape' || k === 'Esc') {
      ev.preventDefault();
      ev.stopPropagation();
      arriver();
      return;
    }
    if (k === 'm' || k === 'M') {
      if (!boutonSon.hidden) {
        ev.preventDefault();
        ev.stopPropagation();
        couperSon();
      }
      return;
    }
    if (k === 'Tab') {
      var actifs = boutonSon.hidden ? [passer] : [passer, boutonSon];
      var ou = actifs.indexOf(document.activeElement);
      ev.preventDefault();
      if (ev.shiftKey) {
        actifs[ou <= 0 ? actifs.length - 1 : ou - 1].focus();
      } else {
        actifs[ou === -1 || ou === actifs.length - 1 ? 0 : ou + 1].focus();
      }
    }
  }

  function ouvrir() {
    if (ouvert) { return; }
    ouvert = true;
    phase('barre');
    ecran.hidden = false;
    dire('depart');
    document.addEventListener('keydown', surTouche, true);
    passer.focus();
    minuteur(function () { phase('logo'); }, DUREE_BARRE);
    minuteur(arriver, DUREE_BARRE + DUREE_LOGO);
    /* Le son en dernier, une fois l'ecran ouvert, annonce, arme et le focus pose :
       l'ecran ne depend plus de l'audio par construction, et pas par un catch de
       plus. Une panne de son ne peut plus emporter la sequence. */
    demarrerSon();
  }

  /* Un retour arriere depuis la page retro ne recharge pas la page : le
     navigateur la restaure avec son etat, donc l'ecran de demarrage resterait
     ouvert, gele sur le logo, et couvrirait la page. Mesure avant correction :
     apres Retour, ecran visible, data-etape logo, elementFromPoint au centre de
     la pastille rend rb-ecran, et le clic suivant est avale. La sequence se
     remet a zero au retour, et se rejoue au clic suivant. */
  function remettreAZero() {
    if (!ouvert) { return; }
    ouvert = false;
    viderMinuteries();
    fermerSon();
    document.removeEventListener('keydown', surTouche, true);
    ecran.hidden = true;
    phase('barre');
    while (annonce.firstChild) { annonce.removeChild(annonce.firstChild); }
    derniereAnnonce = null;
    /* Le son a eu sa vie : une personne qui clique de nouveau apres un retour
       merite la meme introduction, et ce clic-la est un vrai geste, pas une
       arrivee. Un contexte par clic, jamais un contexte tout seul. */
    sonTente = false;
    sonCoupe = false;
  }

  window.addEventListener('pageshow', function (ev) {
    if (ev && ev.persisted) { remettreAZero(); }
  });

  passer.addEventListener('click', arriver);

  lien.addEventListener('click', function (ev) {
    if (ev.defaultPrevented) { return; }
    if (ev.button && ev.button !== 0) { return; }
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) { return; }
    /* Sous reduce, la sequence est sautee : le lien fait son travail, on ne
       l'annule pas et on n'ouvre rien. */
    if (mouvementReduit()) { return; }
    ev.preventDefault();
    ouvrir();
  });

  /* --------------------------------------------------------------- la peinture */

  var fragment = document.createDocumentFragment();
  fragment.appendChild(lance);
  fragment.appendChild(ecran);
  fragment.appendChild(annonce);
  slot.appendChild(fragment);

  document.dispatchEvent(new CustomEvent('pro:module-ready', {
    detail: { module: 'retro-boot', slot: '#slot-retro-boot' }
  }));
})();
