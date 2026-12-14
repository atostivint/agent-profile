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
      lit index.md et copie son texte brut dans le presse-papiers, par
      navigator.clipboard puis par un repli par sélection, et l'annonce.
   4. L'explorateur de projets : sélection unique, focus visible, flèches,
      Home, End, Échap, annonce du projet affiché.

   Une seule requête réseau, et seulement sur un clic du bouton de copie :
   index.md. Aucune dépendance. Le HTML reste lisible et complet sans ce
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

  /* ------------------------------------ le profil brut, pour un agent qui passe */

  /* Un clic copie le texte brut de index.md, le fichier que les agents lisent
     a la racine du site (identique a AGENTS.md), pas le HTML de la page. La
     copie demande une API qui n'existe pas partout : hors contexte securise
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
  var SOURCE_PROFIL = '../index.md';

  if (boutonCopie) {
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

    function lireProfil() {
      if (typeof window.fetch !== 'function') {
        return Promise.reject(new Error('fetch absent'));
      }
      return window.fetch(SOURCE_PROFIL, { cache: 'no-store' }).then(function (reponse) {
        if (!reponse.ok) {
          throw new Error('index.md : ' + reponse.status);
        }
        return reponse.text();
      });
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
      lireProfil()
        .then(ecrirePressePapier)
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
