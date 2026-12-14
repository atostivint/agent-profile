/* Module domains : donut equilibre et liste a survol. Carte #28, et elle seule.
   Slot : #slot-domains, place en fin de <section id="domaines">, apres les
   sources de la couche machine. Charge par pro/index.html en defer, apres pro.js.

   Ce que fait ce fichier, et rien d'autre :
   1. Il lit la section existante (les quatre .domain-group, leurs competences,
      leurs etiquettes et les vingt-neuf .tag-tip-text) et n'ecrit aucune phrase
      sur Alexandre : les noms, les compteurs et les explications sont des
      clones des noeuds du document, paire de langues comprise.
   2. Il dessine dans son slot un donut SVG a quatre parts egales : rotation de
      depart a -100,4 degres, bouts d'arcs arrondis et 18,8 degres de trou, si
      bien qu'aucune limite peinte ne tombe sur les axes 0, 90, 180 et 270 (les
      extremites des traces sont a 1 degre des axes, la limite peinte a 8,5).
      Quatre boutons reels commandent les quatre domaines.
   3. Il affiche l'explication d'une competence au survol, au focus clavier et
      au tap, dans un panneau qui grandit au lieu de couper.
   4. Il previent la page avec pro:module-ready.

   L'ancienne presentation (les barres, les quatre blocs de competences, la
   note de methode qui parle des barres) est masquee par pro/css/domains.css,
   et seulement quand ce module a peint : sans JavaScript, rien n'est masque et
   la section reste entiere. Aucun texte n'est reecrit, aucun autre slot n'est
   touche : le module ne pose aucun attribut hors de son slot, sauf la feuille
   de style qui vise sa section. */

(function () {
  'use strict';

  var slot = document.getElementById('slot-domains');
  if (!slot) { return; }

  var section = document.getElementById('domaines');
  if (!section) { return; }

  /* Rejouer ce fichier ne doit rien faire : le premier passage a clone les
     compteurs dans la legende et retire les barres, un second passage
     peindrait un donut sans compteur. La garde rend le module idempotent, ce
     que la clause de retrait de pro/MODULES.md exige. */
  if (slot.querySelector('.dm-root')) { return; }

  var sources = Array.prototype.slice.call(section.querySelectorAll('.domain-group'));
  if (!sources.length) { return; }

  var SVG = 'http://www.w3.org/2000/svg';
  var racine = document.documentElement;

  /* Microcopie des commandes du module : quatre libelles, dans les deux
     langues. Le contenu, lui, vient du document. */
  var MOTS = {
    fr: {
      figure: "Quatre domaines, à parts égales : un choix d'affichage",
      groupe: 'Choisir un domaine',
      retour: 'Vue complète',
      vide: 'Choisissez une compétence pour lire son détail.',
      egalite: "Parts égales par choix d'affichage, pas par équivalence de poids : les compteurs disent le nombre d'étiquettes publiées.",
      vuePluriel: 'compétences affichées sur',
      vueSingulier: 'compétence affichée sur',
      vueToutes: 'compétences affichées.'
    },
    en: {
      figure: 'Four domains, in equal parts: a display choice',
      groupe: 'Choose a domain',
      retour: 'Full view',
      vide: 'Pick a skill to read its detail.',
      egalite: 'Equal parts by display choice, not by equivalence of weight: the counters give the number of published labels.',
      vuePluriel: 'skills shown out of',
      vueSingulier: 'skill shown out of',
      vueToutes: 'skills shown.'
    }
  };

  function langue() {
    return racine.lang === 'en' ? 'en' : 'fr';
  }

  function mot(cle) {
    return MOTS[langue()][cle];
  }

  /* Le texte d'un noeud du document dans la langue du document : on lit la
     paire .l-fr / .l-en plutot que le texte peint, donc la reponse ne depend
     pas de la feuille de style. On ne style jamais ces deux classes. */
  function texte(el) {
    if (!el) { return ''; }
    var paire = el.querySelector('.l-fr, .l-en');
    if (paire) {
      var span = el.querySelector(racine.lang === 'en' ? '.l-en' : '.l-fr');
      if (span) { return (span.textContent || '').trim(); }
    }
    return (el.textContent || '').trim();
  }

  function clonePaire(el) {
    if (!el) { return []; }
    return Array.prototype.slice.call(el.childNodes).map(function (n) {
      return n.cloneNode(true);
    });
  }

  function sansAccents(s) {
    return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/\s+/g, ' ').trim();
  }

  function h(balise, classe) {
    var el = document.createElement(balise);
    if (classe) { el.className = classe; }
    return el;
  }

  function svgEl(balise, attributs) {
    var el = document.createElementNS(SVG, balise);
    Object.keys(attributs || {}).forEach(function (k) {
      el.setAttribute(k, attributs[k]);
    });
    return el;
  }

  /* ---------------------------------------------------- lecture des sources */

  /* Les compteurs publies vivent dans les quatre barres, une par domaine. On
     les rapproche par le nom, pas par la position : si un nom ne se retrouve
     pas, le domaine reste sans compteur plutot qu'avec un chiffre invente. */
  var compteurs = Array.prototype.slice.call(section.querySelectorAll('.bars li')).map(function (li) {
    return {
      cle: sansAccents(texte(li.querySelector('.bar-name'))),
      compte: li.querySelector('.bar-count')
    };
  });

  var domaines = sources.map(function (groupe) {
    var titre = groupe.querySelector('.domain-title');
    var cle = sansAccents(texte(titre));
    var trouve = null;
    compteurs.forEach(function (c) {
      if (!trouve && c.cle === cle) { trouve = c; }
    });
    return { groupe: groupe, titre: titre, compte: trouve ? trouve.compte : null };
  });

  /* ------------------------------------------------------- geometrie du donut */

  var CX = 120;
  var CY = 120;
  var RAYON = 84;
  /* Rotation de depart. Les extremites des traces tombent a -91, -1, 89 et 179
     degres, donc a 1 degre des axes 0 et 90 : ce sont les bouts arrondis, qui
     debordent de 7,5 degres, qui ecartent la limite peinte a 8,5 degres de
     l'axe. Aucune limite visible ne tombe sur 0, 90, 180 ou 270. */
  var DEPART = -100.4;
  /* Le trait fait 22 unites d'epaisseur (pro/css/domains.css). Un bout arrondi
     deborde donc de 11 unites a chaque extremite, soit 11 / 84 radian, 7,5
     degres. Deux bouts plus 3,8 degres d'air font un trou de 18,8 degres :
     chaque part couvre 71,2 degres et les quatre couvrent 284,8 degres. */
  var TROU = 18.8;
  var SPAN = 90 - TROU;

  /* Aire peinte par part, pour que le prochain relecteur n'ait pas a la
     refaire : le secteur annulaire sur 71,2 degres vaut 2 * theta * R * h, soit
     2 296,4623 unites carrees, et chaque bout arrondi ajoute un demi-disque de
     pi * h * h / 2, soit 380,1327 pour les deux. Une part = 2 676,5951 unites
     carrees, et les quatre sont identiques : la rotation ne change pas l'aire.
     (Mon premier chiffre, 2 780,54, traitait les bouts ronds comme des coins de
     7,5 degres, un secteur sur 86,2 degres : +3,88 %.) */

  function point(angle) {
    var r = angle * Math.PI / 180;
    return [(CX + RAYON * Math.cos(r)).toFixed(3), (CY + RAYON * Math.sin(r)).toFixed(3)];
  }

  function arc(i) {
    var debut = DEPART + i * 90 + TROU / 2;
    var fin = debut + SPAN;
    var a = point(debut);
    var b = point(fin);
    return 'M' + a[0] + ' ' + a[1] + 'A' + RAYON + ' ' + RAYON + ' 0 0 1 ' + b[0] + ' ' + b[1];
  }

  /* ------------------------------------------------------------- construction */

  var racineModule = h('div', 'dm-root');

  var figure = h('figure', 'dm-figure');

  var cadre = h('div', 'dm-plot');
  var svg = svgEl('svg', {
    viewBox: '0 0 240 240',
    class: 'dm-donut',
    role: 'img',
    'aria-labelledby': 'dm-figure-titre'
  });
  var titreSvg = svgEl('title', { id: 'dm-figure-titre' });
  titreSvg.textContent = mot('figure');
  svg.appendChild(titreSvg);

  var groupeArcs = svgEl('g', { 'aria-hidden': 'true', class: 'dm-arcs' });
  var arcs = domaines.map(function (d, i) {
    var bis = DEPART + i * 90 + 45;
    var chem = svgEl('path', {
      class: 'dm-arc',
      d: arc(i),
      'data-domaine': String(i),
      /* direction de sortie de la part selectionnee, en fraction de rayon */
      style: '--dm-dx:' + Math.cos(bis * Math.PI / 180).toFixed(4) +
             ';--dm-dy:' + Math.sin(bis * Math.PI / 180).toFixed(4)
    });
    groupeArcs.appendChild(chem);
    return chem;
  });
  svg.appendChild(groupeArcs);

  /* Le chiffre au centre du trou : le compteur du domaine choisi, clone du
     document. Vide, il n'existe pas : aucune boite, aucun texte invente. */
  var noyau = h('p', 'dm-core');
  noyau.setAttribute('aria-hidden', 'true');

  cadre.appendChild(svg);
  cadre.appendChild(noyau);

  /* La legende est le vrai poste de commande : quatre boutons nommes, donc
     quatre cibles clavier, et les parts du donut ne sont qu'un raccourci
     pointeur (elles sont dans un role=img, hors de l'arbre de tabulation). */
  var legende = h('div', 'dm-legend');
  legende.setAttribute('role', 'group');
  legende.setAttribute('aria-label', mot('groupe'));

  var etat = { sel: null, chip: null };

  var cles = domaines.map(function (d, i) {
    var b = h('button', 'dm-key');
    b.type = 'button';
    b.setAttribute('aria-pressed', 'false');
    b.setAttribute('data-domaine', String(i));
    var nom = h('span', 'dm-key-name');
    clonePaire(d.titre).forEach(function (n) { nom.appendChild(n); });
    b.appendChild(nom);
    if (d.compte) {
      var compte = h('span', 'dm-key-count');
      clonePaire(d.compte).forEach(function (n) { compte.appendChild(n); });
      b.appendChild(compte);
    }
    b.addEventListener('click', function () { choisir(i); });
    b.addEventListener('pointerenter', function () { survoler(i, true); });
    b.addEventListener('pointerleave', function () { survoler(i, false); });
    b.addEventListener('focus', function () { survoler(i, true); });
    b.addEventListener('blur', function () { survoler(i, false); });
    legende.appendChild(b);
    return b;
  });

  var retour = h('button', 'dm-reset');
  retour.type = 'button';
  retour.hidden = true;
  retour.addEventListener('click', function () {
    etat.sel = null;
    appliquer(true);
    if (cles.length) { cles[0].focus(); }
  });
  legende.appendChild(retour);

  figure.appendChild(cadre);
  figure.appendChild(legende);

  /* La ligne qui dit ce que le dessin ne dit pas : l'egalite des parts est un
     choix d'affichage, pas une equivalence de poids. Sans elle, le nom
     accessible de la figure ("Quatre domaines, a parts egales") laisse croire
     que 7 etiquettes pesent autant que 53, alors que les compteurs sont juste a
     cote. C'est une precision sur l'affichage, dans les deux langues. */
  var note = h('p', 'dm-note');
  [['fr', MOTS.fr.egalite], ['en', MOTS.en.egalite]].forEach(function (paire) {
    var span = h('span', 'l-' + paire[0]);
    span.setAttribute('lang', paire[0]);
    span.textContent = paire[1];
    note.appendChild(span);
  });
  figure.appendChild(note);

  /* L'annonce de la vue, pour les lecteurs d'ecran : quatre boutons filtrent la
     liste et rien ne le disait. Le texte est ecrit a chaque changement, jamais
     au chargement. */
  var annonceVue = h('p', 'dm-sr');
  annonceVue.setAttribute('role', 'status');

  /* --------------------------------------------------- panneau d'explication */

  /* Deux regions vivantes dans le module, mais jamais deux voix dans le meme
     geste. Celle-ci dit ce qui est LU : le nom et l'explication d'une
     competence. L'invite "Choisissez une competence" est posee a cote, hors de
     la region : sans ca, revenir a l'invite apres un filtrage parlerait en
     meme temps que le compte des competences affichees. */
  var panneau = h('p', 'dm-detail');
  var panneauVivant = h('span', 'dm-detail-live');
  panneauVivant.setAttribute('role', 'status');
  var panneauNom = h('span', 'dm-detail-name');
  var panneauDit = h('span', 'dm-detail-text');
  var panneauVide = h('span', 'dm-detail-empty');
  panneauNom.hidden = true;
  panneauDit.hidden = true;
  panneauVivant.appendChild(panneauNom);
  panneauVivant.appendChild(panneauDit);
  panneau.appendChild(panneauVivant);
  panneau.appendChild(panneauVide);

  /* ------------------------------------------------------------- la liste */

  var conteneur = h('div', 'dm-groups');

  var groupes = domaines.map(function (d, i) {
    var bloc = h('section', 'dm-group');
    bloc.setAttribute('data-domaine', String(i));

    var titre = h('h3', 'dm-group-title');
    titre.id = 'dm-groupe-' + i;
    clonePaire(d.titre).forEach(function (n) { titre.appendChild(n); });
    bloc.setAttribute('aria-labelledby', titre.id);
    bloc.appendChild(titre);

    var grille = h('div', 'dm-skills');
    Array.prototype.slice.call(d.groupe.querySelectorAll('.skill')).forEach(function (skill) {
      var boite = h('div', 'dm-skill');
      var nom = skill.querySelector('h4');
      var note = skill.querySelector('.skill-level');
      if (nom) {
        var h4 = h('h4', 'dm-skill-name');
        if (nom.querySelector('.l-fr, .l-en')) {
          clonePaire(nom).forEach(function (n) { h4.appendChild(n); });
        } else {
          h4.textContent = (nom.textContent || '').trim();
        }
        boite.appendChild(h4);
      }
      if (note) {
        var p = h('p', 'dm-skill-note');
        clonePaire(note).forEach(function (n) { p.appendChild(n); });
        boite.appendChild(p);
      }
      var tags = skill.querySelector('.tags');
      if (tags) {
        var ul = h('ul', 'dm-tags');
        Array.prototype.slice.call(tags.querySelectorAll('.tag')).forEach(function (tag) {
          var li = h('li', 'dm-item');
          var bulle = tag.querySelector('.tag-tip-text');
          if (bulle) {
            /* Une competence expliquee : un vrai bouton, et son explication
               a cote, hors du bouton, pour que le nom du bouton reste le nom
               de la competence. */
            var chip = h('button', 'dm-chip');
            chip.type = 'button';
            var nomTag = tag.querySelector('.tag-name');
            if (nomTag) {
              clonePaire(nomTag).forEach(function (n) { chip.appendChild(n); });
            } else {
              Array.prototype.slice.call(tag.childNodes).forEach(function (n) {
                if (n.nodeType === 1 && n.classList && n.classList.contains('tag-tip-text')) { return; }
                chip.appendChild(n.cloneNode(true));
              });
            }
            var dit = h('span', 'dm-tip');
            clonePaire(bulle).forEach(function (n) { dit.appendChild(n); });
            li.appendChild(chip);
            li.appendChild(dit);
          } else {
            var etiq = h('span', 'dm-label');
            Array.prototype.slice.call(tag.childNodes).forEach(function (n) {
              etiq.appendChild(n.cloneNode(true));
            });
            li.appendChild(etiq);
          }
          ul.appendChild(li);
        });
        boite.appendChild(ul);
      }
      grille.appendChild(boite);
    });
    bloc.appendChild(grille);
    conteneur.appendChild(bloc);
    return bloc;
  });

  /* ------------------------------------------------------- survol et focus */

  var dernier = null;

  /* Le comparateur du dernier texte annonce : un survol suivi d'un clic passe
     deux fois par ici avec la meme phrase, et deux ecritures dans une region
     vivante font deux annonces pour qui ecoute. Le panneau EST la region ici,
     donc la garde porte sur ses deux spans, pas sur une troisieme voix. Le
     reste du corps de montrer continue de tourner : l'etat courant (chip lu,
     langue du panneau) n'est pas une annonce. */
  var derniereAnnonce = '';

  function montrer(chip) {
    if (!chip) { return; }
    var li = chip.parentNode;
    var bulle = li ? li.querySelector('.dm-tip') : null;
    if (!bulle) { return; }
    /* Le nom dans la langue du document : le bouton porte la paire de spans,
       on lit celui qui est affiche, on n'ecrit jamais les deux. */
    var nomDit = texte(chip);
    var explication = texte(bulle);
    var phrase = nomDit + ' : ' + explication;
    if (phrase !== derniereAnnonce) {
      panneauNom.textContent = nomDit;
      panneauDit.textContent = explication;
      derniereAnnonce = phrase;
    }
    panneau.setAttribute('lang', langue());
    panneauNom.hidden = false;
    panneauDit.hidden = false;
    panneauVide.hidden = true;
    if (etat.chip && etat.chip !== chip) {
      etat.chip.classList.remove('is-lu');
    }
    chip.classList.add('is-lu');
    etat.chip = chip;
  }

  function viderPanneau() {
    panneauNom.textContent = '';
    panneauDit.textContent = '';
    panneauNom.hidden = true;
    panneauDit.hidden = true;
    panneauVide.hidden = false;
    panneau.removeAttribute('lang');
    /* Le panneau est vide : plus rien n'est annonce, donc la meme phrase peut
       de nouveau parler au prochain survol. Sans cette remise a zero, le
       comparateur croirait la phrase encore affichee et laisserait la region
       muette devant un panneau plein. */
    derniereAnnonce = '';
    if (etat.chip) {
      etat.chip.classList.remove('is-lu');
      etat.chip = null;
    }
  }

  function chipDe(cible) {
    if (!cible || cible.nodeType !== 1 || typeof cible.closest !== 'function') { return null; }
    return cible.closest('.dm-chip');
  }

  conteneur.addEventListener('pointerover', function (ev) {
    var chip = chipDe(ev.target);
    if (chip && chip !== dernier) {
      dernier = chip;
      montrer(chip);
    }
  });

  conteneur.addEventListener('focusin', function (ev) {
    var chip = chipDe(ev.target);
    if (chip) {
      dernier = chip;
      montrer(chip);
    }
  });

  conteneur.addEventListener('click', function (ev) {
    var chip = chipDe(ev.target);
    if (chip) {
      dernier = chip;
      montrer(chip);
    }
  });

  conteneur.addEventListener('pointerleave', function () {
    dernier = null;
  });

  /* --------------------------------------------------------------- etat */

  function survoler(i, actif) {
    if (etat.sel !== null) { return; }
    arcs.forEach(function (a, j) {
      a.classList.toggle('is-hint', actif && j === i);
    });
  }

  function choisir(i) {
    etat.sel = etat.sel === i ? null : i;
    appliquer(true);
  }

  /* Le nombre de competences reellement affichees, compte dans le DOM et non
     declare : c'est le nombre de puces cliquables qui ont une boite. */
  function annoncerVue() {
    var toutes = conteneur.querySelectorAll('.dm-chip').length;
    var vues = Array.prototype.filter.call(
      conteneur.querySelectorAll('.dm-chip'),
      function (c) { return c.getClientRects().length > 0; }
    ).length;
    if (etat.sel === null) {
      annonceVue.textContent = toutes + ' ' + mot('vueToutes');
    } else {
      annonceVue.textContent = vues + ' ' + mot(vues > 1 ? 'vuePluriel' : 'vueSingulier') +
        ' ' + toutes + '.';
    }
  }

  function appliquer(dire) {
    cles.forEach(function (b, i) {
      b.setAttribute('aria-pressed', etat.sel === i ? 'true' : 'false');
    });
    groupes.forEach(function (g, i) {
      if (etat.sel === null || etat.sel === i) {
        g.removeAttribute('hidden');
      } else {
        g.setAttribute('hidden', '');
      }
    });
    arcs.forEach(function (a, i) {
      a.classList.toggle('is-sel', etat.sel === i);
      a.classList.remove('is-hint');
    });
    retour.hidden = etat.sel === null;

    /* Si la competence affichee appartient a un domaine qu'on vient de
       masquer, le panneau ne garde pas l'explication d'une ligne invisible. */
    if (etat.chip && etat.chip.closest('.dm-group[hidden]')) {
      viderPanneau();
      dernier = null;
    }

    if (dire) { annoncerVue(); }

    noyau.textContent = '';
    if (etat.sel !== null) {
      var d = domaines[etat.sel];
      if (d && d.compte) {
        var span = h('span', 'dm-core-count');
        clonePaire(d.compte).forEach(function (n) { span.appendChild(n); });
        noyau.appendChild(span);
      }
    }
  }

  function arcsCliquables() {
    arcs.forEach(function (a, i) {
      a.addEventListener('click', function () { choisir(i); });
    });
  }

  /* La langue change : les paires de spans basculent seules, les attributs et
     le panneau se remettent a jour ici. La garde evite le double travail quand
     l'evenement et l'observateur signalent la meme bascule. */
  var derniereLangue = langue();

  function relire() {
    if (langue() === derniereLangue) { return; }
    derniereLangue = langue();
    titreSvg.textContent = mot('figure');
    legende.setAttribute('aria-label', mot('groupe'));
    retour.textContent = mot('retour');
    /* Une annonce deja faite est reecrite dans la langue neuve : la garder dans
       l'autre langue serait exactement le defaut que cette carte a corrige
       ailleurs. Muette tant que rien n'a ete annonce, donc aucun bavardage au
       chargement. */
    if (annonceVue.textContent) {
      annoncerVue();
    }
    if (etat.chip) {
      /* La phrase change de langue : elle n'a pas encore ete dite dans celle-ci.
         La remise a zero la fait parler une fois, meme si le nom et
         l'explication s'ecrivent pareil dans les deux langues. */
      derniereAnnonce = '';
      montrer(etat.chip);
    } else {
      viderPanneau();
    }
  }

  /* L'evenement est le contrat, et pro.js le dispatch depuis la carte #28.
     L'attribut lang du document reste une seconde source, pas chere : c'est
     exactement le defaut que cette carte a corrige, une page qui change de
     langue sans le dire a ses modules. */
  document.addEventListener('profile-langchange', relire);
  if (window.MutationObserver) {
    new window.MutationObserver(relire).observe(racine, {
      attributes: true,
      attributeFilter: ['lang']
    });
  }

  racineModule.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape') { return; }
    if (etat.sel === null) { return; }
    etat.sel = null;
    appliquer(true);
  });

  /* ------------------------------------------------------------- montage */

  var videFr = h('span', 'l-fr');
  videFr.setAttribute('lang', 'fr');
  videFr.textContent = MOTS.fr.vide;
  var videEn = h('span', 'l-en');
  videEn.setAttribute('lang', 'en');
  videEn.textContent = MOTS.en.vide;
  panneauVide.appendChild(videFr);
  panneauVide.appendChild(videEn);

  retour.textContent = mot('retour');

  arcsCliquables();
  racineModule.appendChild(figure);
  racineModule.appendChild(panneau);
  racineModule.appendChild(conteneur);
  racineModule.appendChild(annonceVue);
  slot.appendChild(racineModule);

  appliquer();

  /* L'ancienne presentation est masquee par la feuille sous cette classe
     d'etat, posee sur ma propre section. Elle remplace six selecteurs :has() :
     un moteur qui ne connait pas :has() affichait l'ancienne et la nouvelle
     presentation a la fois, 4 839 px au lieu de 2 752 (2 684 avant la ligne
     d'egalite ajoutee en revue 2). La classe arrive apres
     la peinture du donut, dans le meme tour, donc jamais sur une section a
     moitie peinte ; sans JavaScript elle n'existe pas et rien n'est masque. */
  section.classList.add('dm-on');

  /* Les quatre barres de progression quittent le document. La carte demande
     qu'il n'en subsiste aucune dans 02 Domaines, et pas seulement qu'elles
     soient masquees. Leur seule donnee, les quatre compteurs, a deja ete
     clonee mot pour mot dans la legende juste au-dessus : rien ne se perd.
     Le retrait est le dernier geste, apres la peinture : sans JavaScript il
     n'a pas lieu, et la section garde ses barres et ses quatre compteurs. Les
     quatre blocs de competences, eux, restent dans le document : ils portent
     les textes, et la feuille les masque tant que le donut est peint. */
  var barres = section.querySelector('.bars');
  if (barres) { barres.parentNode.removeChild(barres); }

  document.dispatchEvent(new CustomEvent('pro:module-ready', {
    detail: { module: 'domains', slot: '#slot-domains' }
  }));
})();
