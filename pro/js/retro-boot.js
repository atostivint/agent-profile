/* Module retro-boot : pop-up et demarrage Windows XP. Carte #6, retouchee par
   la carte #121 pour le declencheur. Slot : #slot-retro-boot. Charge par
   pro/index.html en defer, apres pro.js.

   Ce que le module fait : depuis la carte #121 (retour image 26), la sequence
   part du lien "Voir la version retro" du pied de page, porte par le HTML
   statique, au lieu de la ligne que le module posait lui-meme en fin de
   document. Le clic joue la sequence de
   demarrage validee le 14 decembre, et refaite par la carte #58 : ecran noir
   plein, portrait du depot liseré de bleu, titre Alexandre XP, et la barre de
   chargement bleue de Windows XP pendant DEUX SECONDES, puis la navigation. Le
   geste du visiteur n'est jamais perdu : la touche Echap, le bouton Passer et le
   bouton Son sont la des la premiere image. Rien ne s'ouvre au chargement : la
   page reste lisible, et la sequence ne part que d'un geste.

   L'ancienne version durait 2,9 s et changeait de scene a mi-chemin : deux
   secondes de barre, puis un drapeau dessine en SVG et un mot de bienvenue. Ni
   la maquette du ticket #6 ni sa carte ne demandent ce second temps, et la carte
   #58 dit explicitement que la sequence ne colle pas a la maquette. La scene est
   donc unique, ses quatre morceaux sont ceux de la maquette, et la duree est
   celle qu'elle annonce.

   Deux reserves de la maquette, ecrites ici pour qu'elles ne se perdent pas.
   Sa prose annonce une sequence d'environ deux secondes, mais son minuteur de
   prototype, lui, vaut 2 600 ms : c'est la prose, et le commentaire valide du
   ticket #6, qui font foi, donc 2 000 ms ici, et pas le chiffre du prototype.
   Son sur-titre, la ligne BIOS puis ALEXANDRE OS, n'est pas repris : la carte
   #58 enumere la scene, portrait, titre, barre, bouton, son, et une ligne BIOS
   serait un element d'interface que le systeme reel n'affiche pas a cet instant,
   ce que la politique de la maison interdit.

   Quatre regles tenues ici, et pas ailleurs :
   - il n'ecrit que dans son slot, ne lit le DOM d'aucun autre module, ne touche
     ni pro.css, ni pro.js, ni index.html, ni un texte du document ;
   - une exception ecrite, carte #121 : il lit le lien "Voir la version retro"
     du pied de page (son href) et ecoute son clic, sans rien y ecrire ; c'est
     le meme genre d'exception que la lecture croisee de #65, en lecture seule ;
   - les libelles vivent en paires l-fr / l-en dans le slot, et la feuille
     inline de langue decide laquelle s'affiche : le module ne style jamais
     .l-fr, .l-en, .fr-only, .en-only ;
   - il est idempotent : garde d'idempotence des l'entree, et pro:module-ready ne
     part qu'une fois ;
   - il n'ajoute aucun fichier au depot. Le portrait est celui de la page,
     img/profile.jpg, deja servi a l'accueil et a la boite du mode. Le son est
     fabrique en Web Audio, un accord court, et aucun binaire audio n'est
     distribue.

   Le son ne demarre qu'au clic de la personne, jamais au chargement, et jamais
   deux fois : l'AudioContext est construit dans le gestionnaire du clic, un
   bouton et la touche M le coupent, il se ferme seul a la fin de l'accord, et
   s'il ne peut pas demarrer la sequence continue sans lui, sans bouton Son.

   Sous prefers-reduced-motion, la sequence est sautee : le gestionnaire de clic
   sort sans rien annuler, le lien du pied de page fait son travail, et l'ecran
   n'est jamais ouvert, donc getAnimations() reste vide. */
(function () {
  'use strict';

  var slot = document.getElementById('slot-retro-boot');
  if (!slot || slot.getAttribute('data-rb-ready') === '1') { return; }

  /* Carte #121 : le declencheur est le lien "Voir la version retro" du pied de
     page, porte par le HTML statique (id lien-retro). Sans JavaScript il mene
     directement a la page retro ; avec JavaScript le clic simple joue la
     sequence puis navigue vers son href, et un clic modifie suit le lien comme
     sans JavaScript. Le module ne fait que lire ce noeud et ecouter son clic :
     il n'y ecrit rien. Sans lui, pas de sequence : sortie sans bruit. */
  var declencheur = document.getElementById('lien-retro');
  if (!declencheur) { return; }
  slot.setAttribute('data-rb-ready', '1');

  /* Destination de repli, lue sur le declencheur sinon : la route stable de la
     page retro (AT-PRO-DEFAULT-1). Relative a pro/index.html, donc la racine
     du site. */
  var DESTINATION = '../index.html?skin=windows';

  /* Un seul temps, celui de la maquette du ticket #6 : environ deux secondes,
     puis la navigation. Son prototype en dit 2 600, la prose et le commentaire
     valide du ticket disent environ deux secondes : c'est la prose qui fait foi,
     et l'ecart est explique dans l'entete. */
  var DUREE_SEQUENCE = 2000;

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

  /* Carte #121 : la ligne de lancement que le module posait en fin de document
     a disparu, le gros bouton "Rejouer le demarrage de Windows XP" avec elle.
     L'element p.rb-lance reste neanmoins, masque et vide, en premier enfant du
     slot : la porte declare la forme exacte du slot dans RACINES
     (tests/pro-gate.mjs), tests/ n'est pas dans le perimetre de la carte #121,
     et un enfant masque y est exempte de peinture mais declare. Son retrait
     definitif se fera dans une carte qui porte tests/pro-gate.mjs. */
  var lance = element('p', 'rb-lance');
  lance.hidden = true;

  /* --------------------------------------------------------------- l'ecran de boot */

  var ecran = element('div', 'rb-ecran');
  ecran.hidden = true;
  ecran.setAttribute('role', 'dialog');
  ecran.setAttribute('aria-modal', 'true');
  ecran.setAttribute('aria-labelledby', 'rb-titre');

  var titre = element('h2', 'sr-only');
  titre.id = 'rb-titre';
  titre.appendChild(libelle('Démarrage de Windows XP', 'Starting Windows XP'));
  ecran.appendChild(titre);

  /* Une seule scene, dans l'ordre de la maquette : le portrait, le titre, la
     legende, la barre. Elle est decorative d'un bout a l'autre, donc en
     aria-hidden : l'ecran se nomme par son titre sr-only et parle par sa region
     vivante, et une image de plus dans l'arbre accessible ne dirait rien de
     plus. */
  var scene = element('div', 'rb-scene');
  scene.setAttribute('aria-hidden', 'true');

  var portrait = element('img', 'rb-portrait');
  portrait.setAttribute('src', '../img/profile.jpg');
  portrait.setAttribute('width', '88');
  portrait.setAttribute('height', '88');
  portrait.setAttribute('alt', '');
  portrait.setAttribute('decoding', 'async');
  scene.appendChild(portrait);

  var marque = element('p', 'rb-titre-boot');
  /* L'espace est un vrai espace de texte, pas une marge : le titre se copie et
     s'extrait en deux mots, comme il se lit. */
  marque.appendChild(document.createTextNode('Alexandre '));
  var xp = element('span', 'rb-xp');
  xp.textContent = 'XP';
  marque.appendChild(xp);
  scene.appendChild(marque);

  var legende = element('p', 'rb-legende');
  legende.appendChild(libelle('Démarrage de Windows XP', 'Starting Windows XP'));
  scene.appendChild(legende);

  /* La barre : trois blocs, ceux de la maquette. Ils defilent par translation,
     donc le telephone ne recalcule aucune mise en page. */
  var barre = element('div', 'rb-barre');
  var blocs = element('div', 'rb-blocs');
  for (var b = 0; b < 3; b++) {
    blocs.appendChild(element('span', 'rb-bloc'));
  }
  barre.appendChild(blocs);
  scene.appendChild(barre);

  ecran.appendChild(scene);

  /* Les deux commandes, dans le flux, sous la barre : Passer, qui part tout de
     suite, et Son, qui n'apparait que si l'accord a vraiment demarre. Aucune
     invite dans la region vivante : le nom du bouton dit ce qu'il fait, l'annonce
     dit ou l'on va. */
  var commandes = element('div', 'rb-commandes');

  var passer = element('button', 'rb-bouton rb-passer');
  passer.type = 'button';
  /* Le texte du bouton est la paire bilingue, et rien d'autre : les crochets de
     la maquette sont peints par la feuille. Ils entrent donc dans le nom
     accessible calcule, qui vaut [ Echap / Passer ] crochets compris, mesure
     dans l'arbre AX de Chrome : c'est le comportement retenu, et le pourquoi est
     ecrit a cote des deux pseudo-elements, dans retro-boot.css. La touche Echap
     reste un raccourci reel, et le libelle le dit. */
  passer.appendChild(libelle('Échap / Passer', 'Esc / Skip'));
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

  function arriver() {
    viderMinuteries();
    fermerSon();
    window.location.assign(declencheur.getAttribute('href') || DESTINATION);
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
    ecran.hidden = false;
    dire('depart');
    document.addEventListener('keydown', surTouche, true);
    passer.focus();
    minuteur(arriver, DUREE_SEQUENCE);
    /* Le son en dernier, une fois l'ecran ouvert, annonce, arme et le focus pose :
       l'ecran ne depend plus de l'audio par construction, et pas par un catch de
       plus. Une panne de son ne peut plus emporter la sequence. */
    demarrerSon();
  }

  /* Un retour arriere depuis la page retro ne recharge pas la page : le
     navigateur la restaure avec son etat, donc l'ecran de demarrage resterait
     ouvert, gele, et couvrirait la page. Mesure avant correction : apres Retour,
     ecran visible, elementFromPoint au centre de la pastille rend rb-ecran, et le
     clic suivant est avale. La sequence se remet a zero au retour, et se rejoue
     au clic suivant. */
  function remettreAZero() {
    if (!ouvert) { return; }
    ouvert = false;
    viderMinuteries();
    fermerSon();
    document.removeEventListener('keydown', surTouche, true);
    ecran.hidden = true;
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

  declencheur.addEventListener('click', function (ev) {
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
