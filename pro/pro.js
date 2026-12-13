/* Skin Pro "Convergence" : comportements de la page.
   Deux responsabilités, et rien d'autre.
   1. Le switch Humain / Rayon X IA, au clic et à la touche X, avec mémoire
      locale. Sans stockage disponible, le mode par défaut reste Humain.
   2. L'explorateur de projets : sélection unique, focus visible, flèches,
      Home, End, Échap, annonce du projet affiché.

   Aucune requête réseau. Aucune dépendance. Le HTML reste lisible et complet
   sans ce fichier : seuls le switch et l'aperçu perdent leur interactivité. */

(function () {
  'use strict';

  var root = document.documentElement;
  var STORE = 'ap-pro-mode';

  /* ------------------------------------------------------ mode d'affichage */

  var boutons = Array.prototype.slice.call(
    document.querySelectorAll('[data-ray-set]')
  );
  var annonceMode = document.getElementById('mode-annonce');

  function modeActuel() {
    return root.getAttribute('data-ray') === 'xray' ? 'xray' : 'humain';
  }

  function appliquer(mode, annoncer) {
    if (mode !== 'xray') {
      mode = 'humain';
    }
    root.setAttribute('data-ray', mode);

    boutons.forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-ray-set') === mode ? 'true' : 'false');
    });

    try {
      localStorage.setItem(STORE, mode);
    } catch (err) {
      /* stockage refusé : le mode reste appliqué pour cette visite */
    }

    if (annoncer && annonceMode) {
      annonceMode.textContent = mode === 'xray' ? 'Mode Rayon X IA activé' : 'Mode Humain activé';
    }
  }

  /* L'état initial vient du script en tête de page, qui a déjà lu le stockage
     avant la première peinture. On ne fait ici que recaler aria-pressed. */
  appliquer(modeActuel(), false);

  boutons.forEach(function (b) {
    b.addEventListener('click', function () {
      appliquer(b.getAttribute('data-ray-set'), true);
    });
  });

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
    if (ev.ctrlKey || ev.metaKey || ev.altKey) {
      return;
    }
    if (ev.key !== 'x' && ev.key !== 'X') {
      return;
    }
    if (champDeSaisie(ev.target)) {
      return;
    }
    ev.preventDefault();
    appliquer(modeActuel() === 'xray' ? 'humain' : 'xray', true);
  });

  /* -------------------------------------------------- explorateur de projets */

  var arbre = document.querySelector('.tree');

  if (!arbre) {
    return;
  }

  var articles = Array.prototype.slice.call(
    arbre.closest('section').querySelectorAll('.projet')
  );
  var annonceApercu = document.getElementById('apercu-annonce');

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
    /* tous les nœuds, même repliés : un seul arrêt de tabulation dans l'arbre */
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
    /* sélection unique sur les dix-huit feuilles, y compris celles des
       dossiers repliés : une seule ligne porte aria-selected. */
    var toutes = noeuds(true).filter(function (el) {
      return el.getAttribute('aria-level') === '2';
    });

    toutes.forEach(function (el) {
      el.setAttribute('aria-selected', el === feuille ? 'true' : 'false');
    });

    articles.forEach(function (a) {
      a.classList.toggle('is-visible', a.getAttribute('data-projet') === id);
    });

    if (annoncer !== false && annonceApercu) {
      annonceApercu.textContent =
        'Aperçu : ' + feuille.querySelector('.leaf-name').textContent +
        ', projet ' + (toutes.indexOf(feuille) + 1) + ' sur ' + toutes.length;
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

  /* État de départ : le premier projet est déjà sélectionné dans le HTML. */
  var selection = arbre.querySelector('[aria-selected="true"]');
  if (selection) {
    afficher(selection, false);
    tabindexSeul(selection);
  }
})();
