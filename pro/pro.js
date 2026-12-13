/* Skin Pro "Convergence" : comportements de la page.
   Trois responsabilités, et rien d'autre.
   1. La bascule de langue FR / EN, au clic, avec mémoire locale. Les deux
      langues sont déjà dans la page ; ici on ne change que la langue du
      document, donc la feuille de style, le titre et la description. Sans
      stockage disponible, la page reste en français.
   2. Le switch Humain / Administrateur (mode avancé), au clic et à la touche
      X, avec mémoire locale. Sans stockage disponible, le mode par défaut
      reste Humain.
   3. L'explorateur de projets : sélection unique, focus visible, flèches,
      Home, End, Échap, annonce du projet affiché.

   Aucune requête réseau. Aucune dépendance. Le HTML reste lisible et complet
   sans ce fichier : seuls les deux switchs et l'aperçu perdent leur
   interactivité. */

(function () {
  'use strict';

  var root = document.documentElement;
  var MODE_STORE = 'ap-pro-mode';
  var LANG_STORE = 'ap-pro-lang';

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

  var boutons = Array.prototype.slice.call(
    document.querySelectorAll('[data-ray-set]')
  );
  var annonceMode = document.getElementById('mode-annonce');
  var libelleMode = document.getElementById('mode-libelle');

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
      localStorage.setItem(MODE_STORE, mode);
    } catch (err) {
      /* stockage refusé : le mode reste appliqué pour cette visite */
    }

    if (annoncer && annonceMode) {
      /* Une seule source pour le libellé et l'annonce : le nom du groupe et le
         libellé du bouton qui vient d'être pressé, tous deux dans le HTML et
         dans la langue affichée. Rien à traduire ici. */
      var actif = boutons.filter(function (b) {
        return b.getAttribute('data-ray-set') === mode;
      })[0];
      annonceMode.textContent = (textePaire(libelleMode) + ' ' + textePaire(actif)).trim();
    }
  }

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

  /* État de départ : le premier projet est déjà sélectionné dans le HTML. */
  var selection = arbre.querySelector('[aria-selected="true"]');
  if (selection) {
    afficher(selection, false);
    tabindexSeul(selection);
  }
})();
