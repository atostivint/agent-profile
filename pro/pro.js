/* Skin Pro "Convergence" : comportements de la page.
   Quatre responsabilités, et rien d'autre.
   1. La bascule de langue FR / EN, au clic, avec mémoire locale. Les deux
      langues sont déjà dans la page ; ici on ne change que la langue du
      document, donc la feuille de style, le titre et la description. Sans
      stockage disponible, la page reste en français.
   2. Le mode Humain / Administrateur, au clic et à la touche X, avec mémoire
      locale. Sans stockage disponible, le mode par défaut reste Humain. En mode
      Humain le clic ouvre la boîte de dialogue façon Windows, dont le Oui
      bascule et dont le Non referme la fenetre sans changer le mode ; en mode
      Administrateur le même clic repasse directement en Humain, sans boîte. La
      touche X bascule dans les deux sens.
   2 bis. La boîte de dialogue elle-même : focus déplacé dedans à l'ouverture,
      focus piégé tant qu'elle est ouverte, Échap, le bouton de fermeture de la
      barre de titre et la touche X la ferment en rendant le focus au
      déclencheur.
   3. Le bouton de copie du profil, visible au seul mode Administrateur : un clic
      copie une instruction courte, dans la langue de la page, qui envoie un
      agent vers la page publiée et son llms.txt et lui demande d'interroger
      les outils WebMCP (js/webmcp.js) plutôt que de recracher du Markdown.
      La copie passe par navigator.clipboard puis par un repli par sélection,
      et l'annonce.
   4. L'explorateur de projets : sélection unique, focus visible, flèches,
      Home, End, Échap, annonce du projet affiché.
   5. La bascule Clair / Sombre, mémorisée, avec sombre par défaut. Le défaut
      est porté par la feuille (html.js, posée avant la première peinture) et
      ne demande donc rien ici ; seul le choix clair mémorisé pose un attribut,
      au premier statement de ce fichier.
   6. Les effets d'ambiance : le halo du fond qui suit le pointeur, le reflet de
      bordure des cartes survolées et l'onde de la validation de l'UAC. Tous
      s'éteignent sous prefers-reduced-motion: reduce, et aucun ne pose de
      z-index ni ne peint devant le texte.

   Aucune requête réseau : le texte copié est dans ce fichier, et le clic ne
   lit rien. Aucune dépendance. Le HTML reste lisible et complet sans ce
   fichier : le déclencheur du mode et le bouton de copie sont alors masqués par
   la feuille de style, la vue par défaut est entière, et seule la sélection
   dans l'explorateur perd son interactivité. */

(function () {
  'use strict';

  /* Rejouer ce fichier ne doit rien empiler, et ici c'est plus qu'une
     precaution : le raccourci X et le piege de focus sont poses sur document,
     donc deux exemplaires de ce fichier basculeraient le mode deux fois par
     frappe, c'est a dire pas du tout. Le garde-fou est en tete, il couvre tout
     le fichier. */
  if (window.__apPro) {
    return;
  }
  window.__apPro = true;

  var root = document.documentElement;
  var MODE_STORE = 'ap-pro-mode';
  var LANG_STORE = 'ap-pro-lang';
  var THEME_STORE = 'ap-pro-theme';

  /* Le thème sombre est le défaut de la feuille, donc il tient déjà, même sans
     JavaScript et avant la première peinture. Seul un choix clair mémorisé
     demande une pose d'attribut, et elle est faite ici, au premier statement
     utile du fichier : ce script est différé, il s'exécute avant la première
     peinture sur une page dont les feuilles sont locales, et l'attribut est en
     place quand le corps est construit. Le script en tête de index.html (racine)
     ferait mieux encore, mais il lit les deux autres clés et ce fichier
     appartient à la carte #46. */
  (function lireTheme() {
    try {
      if (localStorage.getItem(THEME_STORE) === 'light') {
        root.setAttribute('data-theme', 'light');
      }
    } catch (err) {
      /* stockage refusé : le défaut sombre de la feuille reste */
    }
  })();

  /* ------------------------------------------------------------ la langue */

  var boutonsLangue = Array.prototype.slice.call(
    document.querySelectorAll('[data-lang-set]')
  );
  var annonceLangue = document.getElementById('langue-annonce');
  var metaDescription = document.querySelector('meta[name="description"]');

  /* Les attributs qui ne peuvent pas contenir deux langues à la fois (alt,
     aria-label, title) portent leur version anglaise en data-*. On les pose
     ici, sans jamais écrire de phrase dans ce fichier. */
  var attributs = Array.prototype.slice.call(
    document.querySelectorAll('[data-label-en], [data-tooltip-en]')
  );
  var photo = document.querySelector('.hero-photo');

  /* Le texte d'un bloc à deux langues, dans la langue du document. On lit la
     paire dans le DOM plutôt que le texte peint : la réponse ne dépend donc
     pas de la feuille de style, et aucune phrase n'est écrite ici. */
  function textePaire(el) {
    if (!el) {
      return '';
    }
    var span = el.querySelector(root.lang === 'en' ? '.l-en' : '.l-fr');
    if (span) {
      return (span.textContent || '').trim();
    }
    return (el.textContent || '').trim();
  }

  function appliquerLibelles(langue) {
    attributs.forEach(function (el) {
      var nom = langue === 'en' ? el.getAttribute('data-label-en') : el.getAttribute('data-label-fr');
      if (nom) {
        el.setAttribute('aria-label', nom);
        /* aria-labelledby l'emporterait sur l'aria-label, et sa traversée
           inclut les deux langues : on le retire dès qu'on nomme l'élément. */
        if (el.hasAttribute('aria-labelledby')) {
          el.removeAttribute('aria-labelledby');
        }
      }
      var bulle = langue === 'en' ? el.getAttribute('data-tooltip-en') : el.getAttribute('data-tooltip-fr');
      if (bulle) {
        el.setAttribute('title', bulle);
      }
    });
    if (photo) {
      var alt = langue === 'en' ? photo.getAttribute('data-alt-en') : photo.getAttribute('data-alt-fr');
      if (alt) {
        photo.setAttribute('alt', alt);
      }
    }
  }

  function langueActuelle() {
    return root.lang === 'en' ? 'en' : 'fr';
  }

  function appliquerLangue(langue, annoncer) {
    if (langue !== 'en') {
      langue = 'fr';
    }
    root.lang = langue;

    boutonsLangue.forEach(function (b) {
      b.setAttribute(
        'aria-pressed',
        b.getAttribute('data-lang-set') === langue ? 'true' : 'false'
      );
    });

    /* Titre et description viennent des attributs data du document : aucune
       phrase n'est écrite ici, et le français revient comme l'anglais. */
    var titre = langue === 'en' ? root.dataset.titleEn : root.dataset.titleFr;
    var resume = langue === 'en' ? root.dataset.descEn : root.dataset.descFr;
    if (titre) {
      document.title = titre;
    }
    if (metaDescription && resume) {
      metaDescription.setAttribute('content', resume);
    }

    appliquerLibelles(langue);

    try {
      localStorage.setItem(LANG_STORE, langue);
    } catch (err) {
      /* stockage refusé : la langue reste appliquée pour cette visite */
    }

    /* Le nom de la langue dans sa propre langue : rien à traduire. */
    if (annoncer && annonceLangue) {
      annonceLangue.textContent = langue === 'en' ? 'English' : 'Français';
    }

    /* Contrat des modules (pro/MODULES.md) : la page annonce le changement de
       langue sur document. Sans cet evenement, un module qui ecrit en
       JavaScript un libelle, un nom accessible ou une annonce garde la langue
       du chargement alors que la page a bascule. Il est dispatche ici, apres
       que la page a fini son propre travail. */
    document.dispatchEvent(new CustomEvent('profile-langchange', {
      detail: { lang: langue }
    }));
  }

  /* L'état initial vient du script en tête de page, qui a déjà lu le stockage
     avant la première peinture. On ne fait ici que recaler aria-pressed. */
  appliquerLangue(langueActuelle(), false);

  boutonsLangue.forEach(function (b) {
    b.addEventListener('click', function () {
      appliquerLangue(b.getAttribute('data-lang-set'), true);
    });
  });

  /* -------------------------------------------------------- mode d'affichage */

  /* Le switch a deux pilules a laisse la place a un declencheur et a une boite
     de dialogue. Trois responsabilites ici : appliquer le mode, ouvrir et
     fermer la boite, et garder le focus prisonnier tant qu'elle est ouverte.
     Aucune chaine de texte : le nom du mode et son annonce vivent dans le HTML
     et sont lus dans le DOM, donc ils ne peuvent pas diverger. */

  var annonceMode = document.getElementById('mode-annonce');
  var sourceEtat = document.getElementById('mode-etat');
  var declencheurMode = document.getElementById('mode-trigger');
  var voile = document.getElementById('uac-overlay');
  var boite = document.getElementById('uac');
  var depliant = document.getElementById('uac-det');
  var details = document.getElementById('uac-details');
  var focusAvant = null;

  /* Le depliant des details de la boite : il montre ce que le mode
     Administrateur revele, et il revient ferme a chaque ouverture, comme dans
     le vrai Controle de compte d'utilisateur. Aucun texte n'est ecrit ici : les
     deux libelles sont dans la page, dans les deux langues, et la feuille
     choisit celui de l'etat courant sur aria-expanded. */
  function reglerDetails(ouvert) {
    if (!depliant || !details) {
      return;
    }
    depliant.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
    details.hidden = !ouvert;
  }

  /* L'aide du declencheur dit ce que le clic fait, et il ne fait pas la meme
     chose selon le mode : en Humain il ouvre la boite, en Administrateur il
     repasse en Humain sans rien ouvrir. Les deux bulles sont dans le document,
     dans les deux langues, et le mode choisit la paire ; sans cela l'aide
     promettait une fenetre que le clic n'ouvre pas. */
  function poserBulle(mode) {
    if (!declencheurMode || !sourceEtat) {
      return;
    }
    var courant = sourceEtat.querySelector('[data-mode="' + mode + '"]');
    if (!courant) {
      return;
    }
    var fr = courant.getAttribute('data-bulle-fr');
    var en = courant.getAttribute('data-bulle-en');
    if (fr) {
      declencheurMode.setAttribute('data-tooltip-fr', fr);
    }
    if (en) {
      declencheurMode.setAttribute('data-tooltip-en', en);
    }
    /* appliquerLibelles relit ces attributs : la bulle suit donc la langue
       comme les autres, sans deuxieme source. */
    appliquerLibelles(langueActuelle());
  }

  function modeActuel() {
    return root.getAttribute('data-ray') === 'xray' ? 'xray' : 'humain';
  }

  /* Le nom de l'etat, et l'etat seul : le bouton dit l'action (Executer en tant
     qu'administrateur, ou Quitter le mode administrateur), cette source cachee
     dit l'etat (Mode administrateur). Les deux contenus sont dans le document,
     dans les deux langues ; aucun n'est ecrit ici. */
  function nomDuMode(mode) {
    if (!sourceEtat) {
      return null;
    }
    return sourceEtat.querySelector('[data-mode="' + mode + '"]');
  }

  function mouvementReduit() {
    return !!(window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* Effet de boot : un balayage de scan d'une demi-seconde. Coupe si la
     personne a demande moins de mouvement, et le mode bascule alors d'un coup. */
  function boot() {
    if (mouvementReduit()) {
      return;
    }
    root.classList.add('is-booting');
    window.setTimeout(function () {
      root.classList.remove('is-booting');
    }, 540);
  }

  function appliquer(mode, annoncer) {
    if (mode !== 'xray') {
      mode = 'humain';
    }
    root.setAttribute('data-ray', mode);

    try {
      localStorage.setItem(MODE_STORE, mode);
    } catch (err) {
      /* stockage refusé : le mode reste appliqué pour cette visite */
    }

    if (declencheurMode) {
      /* Le bouton ouvre une boite en mode Humain et bascule sans boite en mode
         Administrateur : aria-haspopup ne dit vrai que dans le premier cas.
         aria-expanded reste faux, puisqu'aucune boite n'est ouverte par ce
         bouton quand le mode est actif. */
      if (mode === 'xray') {
        declencheurMode.removeAttribute('aria-haspopup');
      } else {
        declencheurMode.setAttribute('aria-haspopup', 'dialog');
      }
      declencheurMode.setAttribute('aria-expanded', 'false');
      poserBulle(mode);
    }

    if (annoncer && annonceMode) {
      /* Le nom de l'etat vient du HTML, dans la langue affichée. Rien à traduire
         ici, et pas de deuxieme source. */
      annonceMode.textContent = textePaire(nomDuMode(mode));
    }
  }

  appliquer(modeActuel(), false);

  /* ------------------------------------------------ le theme Clair / Sombre */

  /* Une commande, un etat, une memoire. L'etat est l'attribut data-theme de
     <html> : la feuille en tire les quatre rendus, et aria-pressed le dit a la
     voix. Le bouton est construit ici parce que index.html (racine) appartient a la
     carte #46 ; ses deux libelles vivent donc dans ce fichier, ce que la regle
     de la maison demande d'eviter, et c'est le seul endroit possible tant que
     la page ne porte pas la commande. */

  var basculeTheme = null;

  function themeActuel() {
    return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  }

  function poserEtatTheme() {
    if (basculeTheme) {
      basculeTheme.setAttribute('aria-pressed', themeActuel() === 'dark' ? 'true' : 'false');
    }
  }

  function appliquerTheme(theme, memoriser) {
    var valeur = theme === 'light' ? 'light' : 'dark';
    root.setAttribute('data-theme', valeur);
    if (memoriser) {
      try {
        localStorage.setItem(THEME_STORE, valeur);
      } catch (err) {
        /* stockage refuse : le theme reste applique pour cette visite */
      }
    }
    poserEtatTheme();
  }

  (function poserBasculeTheme() {
    var bande = document.querySelector('.switch-lang');
    if (!bande || !bande.parentElement) {
      return;
    }

    var bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.id = 'theme-toggle';
    bouton.className = 'theme-toggle';
    /* Deux icones Phosphor regular (MIT, pro/PHOSPHOR-MIT.txt), lune et soleil,
       dans le meme cartouche 256 que les autres icones de la page. La feuille
       montre celle de l'etat courant, aria-pressed le dit, et aucune des deux
       n'est un nom accessible : les deux SVG sont aria-hidden. */
    bouton.innerHTML =
      '<svg class="i i-lune" viewBox="0 0 256 256" aria-hidden="true" focusable="false"><path d="M233.54,142.23a8,8,0,0,0-8-2,88.08,88.08,0,0,1-109.8-109.8,8,8,0,0,0-10-10,104.84,104.84,0,0,0-52.91,37A104,104,0,0,0,136,224a103.09,103.09,0,0,0,62.52-20.88,104.84,104.84,0,0,0,37-52.91A8,8,0,0,0,233.54,142.23ZM188.9,190.34A88,88,0,0,1,65.66,67.11a89,89,0,0,1,31.4-26A106,106,0,0,0,96,56,104.11,104.11,0,0,0,200,160a106,106,0,0,0,14.92-1.06A89,89,0,0,1,188.9,190.34Z"/></svg>'
      + '<svg class="i i-soleil" viewBox="0 0 256 256" aria-hidden="true" focusable="false"><path d="M120,40V16a8,8,0,0,1,16,0V40a8,8,0,0,1-16,0Zm72,88a64,64,0,1,1-64-64A64.07,64.07,0,0,1,192,128Zm-16,0a48,48,0,1,0-48,48A48.05,48.05,0,0,0,176,128ZM58.34,69.66A8,8,0,0,0,69.66,58.34l-16-16A8,8,0,0,0,42.34,53.66Zm0,116.68-16,16a8,8,0,0,0,11.32,11.32l16-16a8,8,0,0,0-11.32-11.32ZM192,72a8,8,0,0,0,5.66-2.34l16-16a8,8,0,0,0-11.32-11.32l-16,16A8,8,0,0,0,192,72Zm5.66,114.34a8,8,0,0,0-11.32,11.32l16,16a8,8,0,0,0,11.32-11.32ZM48,128a8,8,0,0,0-8-8H16a8,8,0,0,0,0,16H40A8,8,0,0,0,48,128Zm80,80a8,8,0,0,0-8,8v24a8,8,0,0,0,16,0V216A8,8,0,0,0,128,208Zm112-88H216a8,8,0,0,0,0,16h24a8,8,0,0,0,0-16Z"/></svg>';
    bouton.setAttribute('data-label-fr', 'Thème sombre');
    bouton.setAttribute('data-label-en', 'Dark theme');
    bouton.setAttribute('data-tooltip-fr', 'Bascule entre le thème clair et le thème sombre');
    bouton.setAttribute('data-tooltip-en', 'Switches between the light and the dark theme');
    bouton.addEventListener('click', function () {
      appliquerTheme(themeActuel() === 'dark' ? 'light' : 'dark', true);
    });

    /* En tete de la bande, avant le declencheur du mode : la barre fixe de #27
       occupe le coin bas droit, et la marge que pro.css donne a .switch-lang
       protege FR / EN. Un bouton pose en fin de bande prendrait cette place :
       mesure a 360 sur 780, il tombait sur la pastille de la barre et n'etait
       plus cliquable. En tete, il ne dispute sa place a personne. */
    bande.parentElement.insertBefore(bouton, bande.parentElement.firstElementChild);
    basculeTheme = bouton;
    attributs.push(bouton);
    appliquerLibelles(langueActuelle());
    poserEtatTheme();
  })();

  /* ---------------------------------------------------- effets d'ambiance */

  /* Trois effets, aucun z-index, aucune boite devant le texte. Le halo est une
     variable posee sur <html> que la feuille lit dans le fond du body ; le
     reflet est un anneau d'un pixel sur la bordure de la carte ; l'onde de
     l'UAC est un element de la taille de la fenetre qui se retire seul. Tous
     sont eteints quand la personne a demande moins de mouvement, et tous
     s'eteignent aussi sur un pointeur grossier : une meme porte pour les
     quatre, celle de pointeurFin. */

  function pointeurFin() {
    return !!(window.matchMedia &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  }

  /* L'onde part du bouton Oui, donc du point ou le regard est, et 320 ms plus
     tard il n'y a plus rien dans le document. Sans animation, elle n'existe
     pas : getAnimations() ne rend rien, et rien ne clignote. Un appui tactile
     a bien un point, mais l'onde suit la meme porte que le halo et le reflet :
     sur pointeur grossier le module n'allume aucun de ses effets, et une onde
     seule au milieu d'un module eteint serait une exception a expliquer. */
  function ondeUac(cible) {
    if (mouvementReduit() || !pointeurFin() || !document.body) {
      return;
    }
    var cadre = cible && cible.getBoundingClientRect ? cible.getBoundingClientRect() : null;
    var onde = document.createElement('div');
    onde.className = 'amb-onde';
    onde.setAttribute('aria-hidden', 'true');
    if (cadre) {
      onde.style.setProperty('--amb-ox', (cadre.left + cadre.width / 2) + 'px');
      onde.style.setProperty('--amb-oy', (cadre.top + cadre.height / 2) + 'px');
    }
    document.body.appendChild(onde);

    var retirer = function () {
      if (onde.parentNode) {
        onde.parentNode.removeChild(onde);
      }
    };
    onde.addEventListener('animationend', retirer);
    /* Le retrait ne depend pas de l'evenement : un moteur qui ne l'envoie pas
       laisserait une couche fixe de 300 fois 10 px dans la page. */
    window.setTimeout(retirer, 700);
  }

  (function ambiance() {
    if (mouvementReduit() || !pointeurFin()) {
      return;
    }

    /* Le halo : deux coordonnees de document, posees au plus une fois par
       image, et seulement quand le pointeur a bouge de plus de six pixels. */
    var haloX = 0;
    var haloY = 0;
    var haloAttente = false;

    function poserHalo() {
      haloAttente = false;
      root.style.setProperty('--amb-x', haloX + 'px');
      root.style.setProperty('--amb-y', haloY + 'px');
    }

    /* Les cartes qui recoivent un reflet : celles de Reperes et l'explorateur,
       que cette feuille peint. Les cartes de certifications visibles sont
       peintes par le module #33 dans son slot, et pro.css ne style pas le DOM
       d'un module : leur reflet n'est pas de ce fichier. */
    Array.prototype.forEach.call(
      document.querySelectorAll('#reperes .facts > li, .explorer'),
      function (carte) {
        carte.classList.add('amb-reflet');
      }
    );

    document.addEventListener('pointermove', function (ev) {
      var saut = Math.abs(ev.pageX - haloX) + Math.abs(ev.pageY - haloY);
      haloX = ev.pageX;
      haloY = ev.pageY;
      if (saut > 6 && !haloAttente) {
        haloAttente = true;
        if (window.requestAnimationFrame) {
          window.requestAnimationFrame(poserHalo);
        } else {
          poserHalo();
        }
      }

      /* Reflet directionnel : les deux coordonnees de la carte survolee, en
         pixels de sa boite. Aucune carte sous le pointeur, rien n'est ecrit. */
      var carte = ev.target && ev.target.closest ? ev.target.closest('.amb-reflet') : null;
      if (carte) {
        var cadre = carte.getBoundingClientRect();
        carte.style.setProperty('--cx', (ev.clientX - cadre.left) + 'px');
        carte.style.setProperty('--cy', (ev.clientY - cadre.top) + 'px');
      }
    }, { passive: true });
  })();

  /* --------------------------------- les fenetres deplacables (carte #155) */

  /* Quatre fenetres de la page se deplacent en attrapant leur barre de titre :
     la boite du mode UAC ici, et celles des modules Coco, Explorateur et
     Realisations, qui appellent le meme helper pose sur window plus bas. Un
     module charge sans pro.js garde son comportement d'avant : chaque appel
     est garde derriere un if.

     Le geste tient en quatre regles. Le drag ne commence qu'au-dela d'un seuil
     de quatre pixels, donc un clic simple sur la barre ne bouge rien. La
     capture du pointeur sur la barre retargette pointerup : le clic qui suit
     un drag tombe sur la barre, jamais sur le voile, qui le prendrait pour une
     fermeture. La position est bornee dans le viewport a chaque mouvement puis
     re-calee sur resize, donc la fenetre ne peut pas etre perdue hors ecran.
     Et la position est reinitialisee a chaque ouverture : le module appelle
     reinitialiser() dans sa fonction d'ouverture, le comportement d'avant est
     conserve.

     Souris et tactile passent par les pointer events ; la barre porte
     touch-action: none dans la feuille pour que le moteur ne vole pas le
     geste, et cursor: move, qui ne depend d'aucun jeton donc reste le meme
     dans les trois rendus. Le decalage passe par left / top en position
     relative : la fenetre reste l'element centre que la grille du voile a
     pose, et le decalage s'y ajoute sans la sortir du flux. Aucun texte
     n'est ecrit ici. */
  var SEUIL_DRAG = 4;
  var MARGE_DRAG = 8;
  var fenetresDeplacables = [];
  var resizeDragPose = false;

  function viewportDrag() {
    var el = document.documentElement;
    return {
      w: el.clientWidth || window.innerWidth,
      h: el.clientHeight || window.innerHeight
    };
  }

  /* Borne le coin haut gauche desire pour que la fenetre reste atteignable :
     entierement dans le viewport quand elle y tient, sinon entre les deux
     bords, de sorte qu'un cote reste toujours visible et attrapable. */
  function bornerDrag(desire, taille, vue) {
    var lo = Math.min(MARGE_DRAG, vue - MARGE_DRAG - taille);
    var hi = Math.max(MARGE_DRAG, vue - MARGE_DRAG - taille);
    return Math.min(Math.max(desire, lo), hi);
  }

  function rendreDeplacable(fenetre, barre) {
    if (!fenetre || !barre || !barre.addEventListener) {
      return null;
    }
    /* Repli si la feuille n'a pas pose la position : sans elle left / top
       ne decaleraient rien. */
    if (window.getComputedStyle &&
        window.getComputedStyle(fenetre).position === 'static') {
      fenetre.style.position = 'relative';
    }
    var etat = { ox: 0, oy: 0 };

    function appliquer() {
      fenetre.style.left = etat.ox + 'px';
      fenetre.style.top = etat.oy + 'px';
    }

    /* Le resize ne touche que ce qui est sorti du viewport. */
    function recaler() {
      if (!fenetre.getClientRects().length) {
        return;
      }
      var rect = fenetre.getBoundingClientRect();
      var vue = viewportDrag();
      var gauche = bornerDrag(rect.left, rect.width, vue.w);
      var haut = bornerDrag(rect.top, rect.height, vue.h);
      if (gauche !== rect.left || haut !== rect.top) {
        etat.ox += gauche - rect.left;
        etat.oy += haut - rect.top;
        appliquer();
      }
    }

    function reinitialiser() {
      etat.ox = 0;
      etat.oy = 0;
      fenetre.style.left = '';
      fenetre.style.top = '';
    }

    var geste = null;

    function surDown(ev) {
      if (ev.button !== 0 || ev.isPrimary === false || geste) {
        return;
      }
      /* Un controle dans la barre, le bouton fermer, garde son geste. */
      var interactif = ev.target && ev.target.closest
        ? ev.target.closest('button, a, input, select, textarea, [contenteditable], [role="button"]')
        : null;
      if (interactif && barre.contains(interactif)) {
        return;
      }
      geste = {
        id: ev.pointerId,
        x: ev.clientX,
        y: ev.clientY,
        rect: fenetre.getBoundingClientRect(),
        ox: etat.ox,
        oy: etat.oy,
        drag: false
      };
      try {
        barre.setPointerCapture(ev.pointerId);
      } catch (err) {
        /* pointeur deja parti : le geste continue sans capture */
      }
    }

    function surMove(ev) {
      if (!geste || ev.pointerId !== geste.id) {
        return;
      }
      var dx = ev.clientX - geste.x;
      var dy = ev.clientY - geste.y;
      if (!geste.drag) {
        if (Math.abs(dx) + Math.abs(dy) < SEUIL_DRAG) {
          return;
        }
        geste.drag = true;
      }
      if (ev.cancelable) {
        ev.preventDefault();
      }
      var vue = viewportDrag();
      var gauche = bornerDrag(geste.rect.left + dx, geste.rect.width, vue.w);
      var haut = bornerDrag(geste.rect.top + dy, geste.rect.height, vue.h);
      etat.ox = geste.ox + (gauche - geste.rect.left);
      etat.oy = geste.oy + (haut - geste.rect.top);
      appliquer();
    }

    var avalerProchainClic = false;

    function surUp(ev) {
      if (!geste || ev.pointerId !== geste.id) {
        return;
      }
      var etaitDrag = geste.drag;
      geste = null;
      try {
        barre.releasePointerCapture(ev.pointerId);
      } catch (err) {
        /* capture deja liberee */
      }
      if (etaitDrag) {
        /* Le clic qui suit un drag n'est pas un clic : on arme un garde qui
           l'avale en phase de capture s'il vise un ancetre de la fenetre,
           c'est-a-dire le voile, qui le prendrait pour une fermeture, meme si
           la capture du pointeur a echoue. Un clic porte ailleurs, sur une
           autre commande de la page, n'est pas touche. Un simple clic sur la
           barre, sous le seuil, n'arme pas ce garde. */
        avalerProchainClic = true;
        document.addEventListener('click', avalerClic, true);
        window.setTimeout(retirerAvalerClic, 400);
      }
    }

    function avalerClic(ev) {
      var cible = ev.target;
      if (cible && cible !== fenetre && !fenetre.contains(cible) &&
          cible.contains && cible.contains(fenetre)) {
        ev.preventDefault();
        ev.stopPropagation();
      }
      retirerAvalerClic();
    }

    function retirerAvalerClic() {
      if (!avalerProchainClic) {
        return;
      }
      avalerProchainClic = false;
      document.removeEventListener('click', avalerClic, true);
    }

    barre.addEventListener('pointerdown', surDown);
    /* move et up sont ecoutes sur document : la capture les retargette sur la
       barre, qui les laisse remonter, et sans capture un geste qui sort de la
       barre est quand meme suivi jusqu'au bout. */
    document.addEventListener('pointermove', surMove);
    document.addEventListener('pointerup', surUp);
    document.addEventListener('pointercancel', surUp);

    /* Un drag natif qui demarrerait pendant le geste (l'image de la fenetre,
       portee sous le point d'accroche par le saut de la fenetre lors d'un
       mouvement rapide) annulerait la capture du pointeur et tuerait le
       deplacement : il est empeche tant que le geste est actif. Hors geste,
       le comportement natif est inchange. */
    function surDragstart(ev) {
      if (geste) {
        ev.preventDefault();
      }
    }
    fenetre.addEventListener('dragstart', surDragstart);

    etat.recaler = recaler;
    etat.reinitialiser = reinitialiser;
    fenetresDeplacables.push(etat);
    if (!resizeDragPose) {
      resizeDragPose = true;
      window.addEventListener('resize', function () {
        fenetresDeplacables.forEach(function (f) {
          f.recaler();
        });
      });
    }
    return etat;
  }

  /* Les modules attrapent le helper ici, charges apres pro.js en defer ;
     chacun garde son appel derriere un if. */
  window.proFenetreDeplacable = rendreDeplacable;

  /* La boite du mode UAC est la premiere des quatre fenetres. */
  var dragUac = rendreDeplacable(boite, boite ? boite.querySelector('.uac-titlebar') : null);

  /* ------------------------------------------------- la boite du mode UAC */

  function focusables() {
    if (!boite) {
      return [];
    }
    return Array.prototype.slice
      .call(boite.querySelectorAll('button, [href], input, select, textarea, [tabindex]'))
      .filter(function (el) {
        return el.tabIndex >= 0 && !el.disabled && el.offsetParent !== null;
      });
  }

  function ouvrirBoite() {
    if (!voile || !boite || !voile.hidden) {
      return;
    }
    focusAvant = document.activeElement;
    voile.hidden = false;
    root.classList.add('is-locked');
    reglerDetails(false);
    /* #155 : la position reprise a zero a chaque ouverture. */
    if (dragUac) {
      dragUac.reinitialiser();
    }
    if (declencheurMode) {
      declencheurMode.setAttribute('aria-expanded', 'true');
    }
    /* Le focus entre dans la boite : le lecteur d'ecran annonce le titre et la
       description avant d'arriver sur les deux boutons. */
    boite.focus();
  }

  function fermerBoite() {
    if (!voile || voile.hidden) {
      return;
    }
    voile.hidden = true;
    root.classList.remove('is-locked');
    /* Le depliant se referme avec la boite : aria-expanded ne survit pas a un
       element redevenu masque, sinon la prochaine ouverture annoncerait un
       depliant ouvert qui ne peint rien. */
    reglerDetails(false);
    if (declencheurMode) {
      declencheurMode.setAttribute('aria-expanded', 'false');
    }
    /* Le focus revient a l'endroit d'ou la boite a ete ouverte. */
    var cible = focusAvant && focusAvant.focus ? focusAvant : declencheurMode;
    if (cible && cible.focus) {
      cible.focus();
    }
  }

  if (declencheurMode && voile) {
    /* Le piege a corriger : le clic ouvrait la boite quel que soit le mode, donc
       en mode Administrateur il rouvrait la fenetre au lieu de sortir du mode.
       Un clic en mode Administrateur repasse maintenant en Humain tout de
       suite, sans boite ; un clic en mode Humain ouvre la boite. Les deux sens
       restent accessibles a la souris, la touche X n'est plus le seul retour. */
    declencheurMode.addEventListener('click', function () {
      if (modeActuel() === 'xray') {
        appliquer('humain', true);
        return;
      }
      ouvrirBoite();
    });

    /* Clic sur l'ecran assombri, hors de la boite : fermeture. */
    voile.addEventListener('click', function (ev) {
      if (ev.target === voile) {
        fermerBoite();
      }
    });

    var action = boite.querySelectorAll('[data-uac]');
    Array.prototype.forEach.call(action, function (b) {
      b.addEventListener('click', function () {
        var choix = b.getAttribute('data-uac');
        if (choix === 'oui') {
          /* L'onde part d'abord : elle se mesure sur la boite du bouton, encore
             peinte, puis la modale se referme et le mode bascule dessous. */
          ondeUac(b);
          appliquer('xray', true);
          boot();
        }
        fermerBoite();
      });
    });

    /* Le depliant des details bascule sur aria-expanded, qui est aussi la cle
       de la feuille : un seul etat, une seule source. */
    if (depliant && details) {
      depliant.addEventListener('click', function () {
        reglerDetails(depliant.getAttribute('aria-expanded') !== 'true');
      });
    }

    /* Piege de focus : tant que la boite est ouverte, la tabulation fait le
       tour de ses seuls controles. Echap et X la ferment, et X ne bascule plus
       le mode tant qu'elle est ouverte. */
    document.addEventListener('keydown', function (ev) {
      if (voile.hidden) {
        return;
      }
      if (ev.key === 'Escape' || ev.key === 'x' || ev.key === 'X') {
        /* stopImmediatePropagation : le raccourci X global est pose sur le meme
           noeud, juste apres. Sans cela, fermer la boite avec X basculerait
           aussi le mode, ce qui n'est pas ce que la touche fait ici. */
        ev.preventDefault();
        ev.stopImmediatePropagation();
        fermerBoite();
        return;
      }
      if (ev.key !== 'Tab') {
        return;
      }
      var liste = focusables();
      if (!liste.length) {
        ev.preventDefault();
        boite.focus();
        return;
      }
      var premier = liste[0];
      var dernier = liste[liste.length - 1];
      var actif = document.activeElement;
      if (ev.shiftKey && (actif === premier || actif === boite)) {
        ev.preventDefault();
        dernier.focus();
      } else if (!ev.shiftKey && actif === dernier) {
        ev.preventDefault();
        premier.focus();
      }
    });
  }

  function champDeSaisie(el) {
    if (!el || !el.closest) {
      return false;
    }
    if (el.closest('input, textarea, select')) {
      return true;
    }
    var editable = el.closest('[contenteditable]');
    return !!(editable && editable.getAttribute('contenteditable') !== 'false');
  }

  document.addEventListener('keydown', function (ev) {
    /* Si un autre gestionnaire a deja traite cette touche, le raccourci ne fait
       rien. C'est ce qui garantit, sans dependre de l'ordre d'inscription des
       deux ecouteurs sur ce meme noeud, que X ferme la boite au lieu de
       basculer le mode. */
    if (ev.defaultPrevented) {
      return;
    }
    if (ev.ctrlKey || ev.metaKey || ev.altKey) {
      return;
    }
    if (ev.key !== 'x' && ev.key !== 'X') {
      return;
    }
    if (champDeSaisie(ev.target)) {
      return;
    }
    if (voile && !voile.hidden) {
      return;
    }
    ev.preventDefault();
    appliquer(modeActuel() === 'xray' ? 'humain' : 'xray', true);
  });

  /* ------------------------------------ le profil, pour un agent qui passe */

  /* Un clic copie une instruction courte, pas le profil entier : elle envoie
     l'agent vers le llms.txt et l'index.md publies, et lui demande
     d'interroger en priorite les outils WebMCP que la page d'accueil expose
     (js/webmcp.js). Aucune requete reseau, ni au clic ni avant : le texte est
     lu dans la page, dans le panneau Agent & WebMCP, et la langue du document
     choisit le sien.

     La copie demande une API qui n'existe pas partout : hors contexte securise
     (file:// et http:// qui n'est pas localhost), navigator.clipboard est
     absent ou refuse l'ecriture. Deux voies, dans cet ordre :

     1. navigator.clipboard.writeText, la voie normale.
     2. un repli par selection : un textarea hors ecran recoit le texte, est
        selectionne, et document.execCommand('copy') demande la copie. Une
        selection seule ne copie rien, il faut la commande.

     Si les deux echouent, il n'y a pas de troisieme voie : le bouton affiche
     qu'il ne peut pas copier ici, et la region de statut l'annonce. Un bouton
     qui echoue en silence serait pire que pas de bouton. */

  var boutonCopie = document.getElementById('copy-profile');
  var annonceCopie = document.getElementById('copie-annonce');

  /* Carte #137 : le texte copie est celui que le panneau montre, lu dans le
     DOM. La consigne vit dans l aside, en paire l-fr / l-en, et la langue du
     document choisit la sienne au moment du clic : une seule source, celle
     que la personne voit, comme sur ia.html ou js/ia-sandbox.js lit
     #webmcp-prompt. Aucun chiffre, aucune donnee de profil ici : la consigne
     renvoie aux pages publiees, qui portent les chiffres avec leurs periodes,
     et interdit d'en inventer. */
  var zonePrompt = document.getElementById('agent-prompt');

  if (boutonCopie && zonePrompt) {
    var etatCopie = '';
    var minuteurCopie = 0;
    var copieEnCours = false;

    function paireCopie(etat) {
      return boutonCopie.querySelector(etat === 'copie' ? '.copy-fait' : '.copy-echec');
    }

    function peindreEtat(etat) {
      etatCopie = etat;
      boutonCopie.classList.toggle('is-copie', etat === 'copie');
      boutonCopie.classList.toggle('is-echec', etat === 'echec');
      if (annonceCopie) {
        /* La meme paire que celle que la feuille vient de montrer : une seule
           source, dans la langue du document. */
        annonceCopie.textContent = etat ? textePaire(paireCopie(etat)) : '';
      }
    }

    function signalerCopie(etat) {
      peindreEtat(etat);
      if (minuteurCopie) {
        window.clearTimeout(minuteurCopie);
        minuteurCopie = 0;
      }
      /* Le succes est un retour court : deux secondes, puis le libelle normal
         revient. Un echec reste affiche, lui, jusqu'au clic suivant : c'est une
         explication, pas un scintillement. L'annonce ne s'efface pas non plus,
         elle ne peint rien et la bascule de langue la reecrit. */
      if (etat === 'copie') {
        minuteurCopie = window.setTimeout(function () {
          boutonCopie.classList.remove('is-copie', 'is-echec');
        }, 2000);
      }
    }

    /* Le texte copie, dans la langue du document au moment du clic : basculer
       FR / EN ne touche pas au presse-papiers, c'est le clic suivant qui
       prend la langue alors affichee. Le fichier est en CRLF, le
       presse-papiers recoit du LF. */
    function instructionCopiee() {
      var paire = zonePrompt.querySelector(langueActuelle() === 'en' ? '.l-en' : '.l-fr');
      if (!paire) {
        return '';
      }
      return paire.textContent.replace(/\r\n/g, '\n').replace(/^\s+|\s+$/g, '');
    }

    function repliSelection(texte) {
      return new Promise(function (resoudre, rejeter) {
        if (typeof document.execCommand !== 'function') {
          rejeter(new Error('execCommand absent'));
          return;
        }
        var zone = document.createElement('textarea');
        zone.value = texte;
        zone.setAttribute('readonly', '');
        zone.setAttribute('aria-hidden', 'true');
        zone.tabIndex = -1;
        zone.className = 'sr-only';
        document.body.appendChild(zone);
        var selection = document.getSelection();
        var garde = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
        var copie = false;
        try {
          zone.select();
          copie = document.execCommand('copy');
        } catch (err) {
          copie = false;
        }
        document.body.removeChild(zone);
        if (garde && selection) {
          selection.removeAllRanges();
          selection.addRange(garde);
        }
        if (copie) {
          resoudre();
        } else {
          rejeter(new Error('copie refusee'));
        }
      });
    }

    function ecrirePressePapier(texte) {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        return navigator.clipboard.writeText(texte).catch(function () {
          return repliSelection(texte);
        });
      }
      return repliSelection(texte);
    }

    boutonCopie.addEventListener('click', function () {
      if (copieEnCours) {
        return;
      }
      copieEnCours = true;
      ecrirePressePapier(instructionCopiee())
        .then(function () {
          copieEnCours = false;
          signalerCopie('copie');
        })
        .catch(function () {
          copieEnCours = false;
          signalerCopie('echec');
        });
    });

    /* Contrat des modules : profile-langchange tombe a chaque application de la
       langue. Ici il ne sert qu'a reecrire une annonce deja faite dans la langue
       courante. Si aucune annonce n'a eu lieu, la region reste vide. */
    document.addEventListener('profile-langchange', function () {
      if (etatCopie && annonceCopie) {
        annonceCopie.textContent = textePaire(paireCopie(etatCopie));
      }
    });
  }

  /* -------------------------------------------------- explorateur de projets */

  var arbre = document.querySelector('.tree');

  if (!arbre) {
    return;
  }

  var articles = Array.prototype.slice.call(
    arbre.closest('section').querySelectorAll('.projet')
  );
  var annonceApercu = document.getElementById('apercu-annonce');
  var modeleApercu = document.getElementById('apercu-modele');
  var teteExplorateur = document.querySelector('.explorer-preview .explorer-head');

  /* Le texte tel qu'il est peint : innerText ignore les nœuds que la feuille
     de style cache, donc la langue inactive ne se glisse pas dans l'annonce. */
  function texteVisible(el) {
    if (!el) {
      return '';
    }
    return (el.innerText || el.textContent || '').trim();
  }

  function noeuds(tous) {
    var liste = Array.prototype.slice.call(arbre.querySelectorAll('[role="treeitem"]'));
    if (tous) {
      return liste;
    }
    return liste.filter(function (el) {
      return el.offsetParent !== null;
    });
  }

  function estDossier(el) {
    return el.getAttribute('aria-level') === '1';
  }

  function tabindexSeul(actif) {
    /* tous les noeuds, même repliés : un seul arrêt de tabulation dans l'arbre */
    noeuds(true).forEach(function (el) {
      el.setAttribute('tabindex', el === actif ? '0' : '-1');
    });
  }

  function onglet(actif) {
    tabindexSeul(actif);
    if (actif) {
      actif.focus();
    }
  }

  function ouvrir(dossier, ouvert) {
    dossier.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
  }

  function afficher(feuille, annoncer) {
    var id = feuille.getAttribute('data-projet');
    /* sélection unique sur les vingt-cinq feuilles (dix-huit projets et les
       sept sous-projets de #218), y compris celles des dossiers repliés : une
       seule ligne porte aria-selected. Les dossiers sont au niveau 1. */
    var toutes = noeuds(true).filter(function (el) {
      return el.getAttribute('aria-level') !== '1';
    });

    toutes.forEach(function (el) {
      el.setAttribute('aria-selected', el === feuille ? 'true' : 'false');
    });

    articles.forEach(function (a) {
      a.classList.toggle('is-visible', a.getAttribute('data-projet') === id);
    });

    if (annoncer !== false && annonceApercu) {
      /* Même règle : le préfixe, le rang et le total sont des paires du HTML. */
      var gabarit = textePaire(modeleApercu)
        .replace('{n}', toutes.indexOf(feuille) + 1)
        .replace('{total}', toutes.length);
      var reste = [texteVisible(feuille.querySelector('.leaf-name')), gabarit]
        .filter(function (bout) {
          return bout;
        }).join(', ');
      annonceApercu.textContent = [textePaire(teteExplorateur), reste]
        .filter(function (bout) {
          return bout;
        }).join(' : ');
    }
  }

  arbre.addEventListener('click', function (ev) {
    var cible = ev.target.closest('[role="treeitem"]');
    if (!cible) {
      return;
    }
    if (estDossier(cible)) {
      ouvrir(cible, cible.getAttribute('aria-expanded') !== 'true');
      onglet(cible);
      return;
    }
    onglet(cible);
    afficher(cible);
  });

  arbre.addEventListener('keydown', function (ev) {
    var courant = document.activeElement;
    if (!courant || !courant.closest || !courant.closest('.tree')) {
      return;
    }
    var cible = courant.closest('[role="treeitem"]');
    if (!cible) {
      return;
    }

    var liste = noeuds();
    var i = liste.indexOf(cible);
    var dossier = estDossier(cible) ? cible : cible.closest('.folder');

    switch (ev.key) {
      case 'ArrowDown':
        ev.preventDefault();
        onglet(liste[Math.min(i + 1, liste.length - 1)]);
        break;

      case 'ArrowUp':
        ev.preventDefault();
        onglet(liste[Math.max(i - 1, 0)]);
        break;

      case 'Home':
        ev.preventDefault();
        onglet(liste[0]);
        break;

      case 'End':
        ev.preventDefault();
        onglet(liste[liste.length - 1]);
        break;

      case 'ArrowRight':
        ev.preventDefault();
        if (estDossier(cible)) {
          if (cible.getAttribute('aria-expanded') !== 'true') {
            ouvrir(cible, true);
          } else {
            var premiere = cible.querySelector('[role="treeitem"]');
            if (premiere) {
              onglet(premiere);
            }
          }
        }
        break;

      case 'ArrowLeft':
        ev.preventDefault();
        if (estDossier(cible)) {
          if (cible.getAttribute('aria-expanded') === 'true') {
            ouvrir(cible, false);
          }
        } else if (dossier) {
          onglet(dossier);
        }
        break;

      case 'Enter':
      case ' ':
        ev.preventDefault();
        if (estDossier(cible)) {
          ouvrir(cible, cible.getAttribute('aria-expanded') !== 'true');
        } else {
          afficher(cible);
        }
        break;

      case 'Escape':
        ev.preventDefault();
        /* Échap replie le dossier courant et remet le focus dessus. Il ne
           change jamais la sélection : l'aperçu reste celui du projet choisi. */
        if (dossier && dossier.getAttribute('aria-expanded') === 'true') {
          ouvrir(dossier, false);
          onglet(dossier);
        }
        break;

      default:
        break;
    }
  });

  /* Retour depuis le skin Windows : la page d'accueil pose cette cle juste
     avant de naviguer. On la lit une seule fois, on l'efface, et on rejoue le
     voile de boot deja utilise au changement de mode, pour que Pro apparaisse
     progressivement apres l'extinction CRT. Sous mouvement reduit, boot() ne
     fait rien, donc la navigation reste directe. Le garde-fou rend le bloc
     inoffensif si le script est rejoue. */
  (function retourPro() {
    var CLE = 'ap-pro-return';
    var GARDE = '__apRetourProConsomme';
    if (window[GARDE]) { return; }
    window[GARDE] = true;
    var drapeau = null;
    try {
      drapeau = sessionStorage.getItem(CLE);
      sessionStorage.removeItem(CLE);
    } catch (err) { /* stockage refuse : aucune animation */ }
    if (drapeau === '1') { boot(); }
  })();

  /* État de départ : le premier projet est déjà sélectionné dans le HTML. */
  var selection = arbre.querySelector('[aria-selected="true"]');
  if (selection) {
    afficher(selection, false);
    tabindexSeul(selection);
  }
})();
