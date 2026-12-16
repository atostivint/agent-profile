/* Module domains : accordeon horizontal FUI a quatre panneaux, plus une
   infobox flottante. Carte #67, posee sur la refonte #55 dont il reprend les
   contrats, et qui remplace le donut a quatre parts.
   Slot : #slot-domains, place en fin de <section id="domaines">, apres les
   sources de la couche machine. Charge par pro/index.html en defer, apres pro.js.

   Ce que fait ce fichier, et rien d'autre :
   1. Il lit la section existante (les quatre .domain-group, leurs quatorze
      .skill et leurs cent puces) et n'ecrit aucune phrase sur Alexandre : les
      noms de domaine, les noms de sous-categorie, les noms de competence et
      leurs vingt-neuf definitions sont des clones des noeuds du document,
      paire de langues comprise. Aucune donnee inventee, aucun code decoratif :
      l'accordéon ne porte que ce qu'il y a lire.
   2. Il peint un seul cadre FUI a equerres et, dedans, les quatre panneaux
      cote a cote. Un panneau ouvert prend 3.4 fois la place d'un panneau
      ferme (pro/css/domains.css) ; la commande est son en-tete, un vrai
      bouton qui porte aria-expanded et qui repond au clic comme au clavier.
      Le meme noeud sert sur mobile : la feuille empile les quatre bandeaux
      et le panneau ouvert s'y deplie sur place.
   3. Il peint la vue Essentiels : au chargement, un panneau ne montre que ses
      puces documentees, celles qui portent leur definition dans le document.
      Une commande discrete en bas du panneau, Tout afficher (n) / Reduire, ouvre
      l'inventaire complet et le referme ; le compte est lu dans le document
      construit, jamais ecrit a la main. Une etiquette deja documentee dans le
      meme panneau ne se repeint pas en puce morte : IAM et Well-Architected
      tombaient deux fois, mesure sur la page servie.
   4. Il ouvre une infobox flottante au survol, au focus et au clic d'une puce
      documentee, calee dans le viewport et fermable au tap exterieur ou a
      Echap. Le cote d'ouverture suit la place : vers le bas quand la puce est
      dans la moitie haute du viewport, vers le haut sinon, pour ne plus
      recouvrir le titre 02 Domaines. Une puce sans definition reste un libelle
      plat : l'infobox ne s'ouvre pas sur du vide, et si une definition vide
      arrivait malgre tout, la boite se reduit a son nom au lieu d'afficher un
      cadre qui ne dit rien.
   5. Il previent la page avec pro:module-ready.

   L'ancienne presentation (les barres, les quatre blocs de competences, la
   note de methode) est masquee par pro/css/domains.css, et seulement quand ce
   module a peint : sans JavaScript, rien n'est masque et la section reste
   entiere. Aucun texte n'est reecrit, aucun autre slot n'est touche. */

(function () {
  'use strict';

  var slot = document.getElementById('slot-domains');
  if (!slot) { return; }

  var section = document.getElementById('domaines');
  if (!section) { return; }

  /* Rejouer ce fichier ne doit rien faire : le premier passage a clone le
     document et retire les barres, un second passage peindrait un accordeon
     sans source. La garde rend le module idempotent, ce que la clause de
     retrait de pro/MODULES.md exige. */
  if (slot.querySelector('.dm-root')) { return; }

  var sources = Array.prototype.slice.call(section.querySelectorAll('.domain-group'));
  if (!sources.length) { return; }

  var SVG = 'http://www.w3.org/2000/svg';
  var racine = document.documentElement;

  /* Microcopie du module : les seules phrases qu'il ecrit lui-meme, dans les
     deux langues. Tout le reste vient du document. */
  var MOTS = {
    fr: {
      ouvert: 'ouvert',
      ferme: 'refermé',
      une: 'compétence',
      plusieurs: 'compétences',
      tout: 'Tout afficher',
      reduire: 'Réduire'
    },
    en: {
      ouvert: 'open',
      ferme: 'closed',
      une: 'skill',
      plusieurs: 'skills',
      tout: 'Show all',
      reduire: 'Reduce'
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

  /* Les enfants d'une puce, moins son infobulle : le nom de la competence est
     le reste de la puce, exactement comme le document le publie. */
  function cloneSansBulle(el) {
    if (!el) { return []; }
    var out = [];
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 1 && n.classList && n.classList.contains('tag-tip-text')) { return; }
      out.push(n.cloneNode(true));
    });
    return out;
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

  /* ------------------------------------------------------------- les icones */

  /* Quatre traces de seize unites, dessinees sur la grille de vingt-quatre :
     un nuage pour le cloud, deux lames pour la plateforme, une puce pour l'IA,
     une fenetre de terminal pour le developpement. Le contour est trace, la
     surface est teintee au quart : la meme main que le reste du skin. Les
     traits fins (les broches de la puce, le chevron du terminal) ne sont pas
     remplis. */
  var FORMES = {
    cloud: [
      ['path', 'M7 18h10a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.2 8.5 3.8 3.8 0 0 0 7 18Z']
    ],
    ops: [
      ['rect', '3 4 18 7 1.5'],
      ['rect', '3 13 18 7 1.5']
    ],
    ia: [
      ['rect', '6 6 12 12 1.5'],
      ['path', 'M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4', 'trait']
    ],
    dev: [
      ['rect', '3 4 18 16 2'],
      ['path', 'M8 9.5L11 12L8 14.5M13 14.5H16', 'trait']
    ]
  };

  /* La forme se choisit sur les deux libelles du domaine, pas sur son rang :
     un domaine renomme garde son icone, un domaine inconnu prend le nuage
     plutot qu'une icone au hasard. */
  function formeDe(nom) {
    var cle = sansAccents(nom);
    if (/\bagents?\b|\bia\b|\bai\b|intelligence|model/.test(cle)) { return 'ia'; }
    if (/plateforme|platform|operation|\bops\b/.test(cle)) { return 'ops'; }
    if (/developpement|development|automat|script|\bcode\b/.test(cle)) { return 'dev'; }
    if (/cloud|iac|infrastructure|archi/.test(cle)) { return 'cloud'; }
    return 'cloud';
  }

  function icone(forme) {
    var svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'dm-ico');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    (FORMES[forme] || FORMES.cloud).forEach(function (f) {
      var el;
      if (f[0] === 'rect') {
        el = document.createElementNS(SVG, 'rect');
        var v = f[1].split(' ');
        el.setAttribute('x', v[0]);
        el.setAttribute('y', v[1]);
        el.setAttribute('width', v[2]);
        el.setAttribute('height', v[3]);
        el.setAttribute('rx', v[4]);
      } else {
        el = document.createElementNS(SVG, 'path');
        el.setAttribute('d', f[1]);
      }
      if (f[2] === 'trait') { el.setAttribute('class', 'dm-ico-trait'); }
      svg.appendChild(el);
    });
    return svg;
  }

  /* ---------------------------------------------------- lecture des sources */

  /* La vue Essentiels garde six competences phares par domaine. Les documentees
     passent d'abord, puis le complett se fait dans l'ordre du modele : IA et
     agents n'en a qu'une, Developpement et automatisation trois, et aucun
     domaine ne doit s'ouvrir sur un bandeau a une seule puce. Aucune definition
     n'est invente : une puce de completion reste un libelle sans infobulle. */
  var TOP = 6;

  var domaines = sources.map(function (groupe) {
    var titre = groupe.querySelector('.domain-title');
    var libelles = titre ? (titre.textContent || '') : '';
    var portee = groupe.querySelector('.skill-level');
    var groupes = Array.prototype.slice.call(groupe.querySelectorAll('.skill')).map(function (skill) {
      var nom = skill.querySelector('h4');
      var puces = [];
      var tags = skill.querySelector('.tags');
      if (tags) {
        Array.prototype.slice.call(tags.querySelectorAll('.tag')).forEach(function (tag) {
          puces.push({
            source: tag,
            cle: tag.getAttribute('data-skill') || '',
            bulle: tag.querySelector('.tag-tip-text')
          });
        });
      }
      return { nom: nom, puces: puces };
    });

    /* Les cles documentees du panneau : une competence qui porte sa definition
       dans UNE puce du panneau ne se repete pas en puce morte dans le meme
       panneau. IAM et Well-Architected tombaient la en double, mesure sur la
       page servie : la meme etiquette une fois documentee, une fois muette. */
    var clesDoc = {};
    groupes.forEach(function (g) {
      g.puces.forEach(function (p) {
        if (p.bulle && p.cle) { clesDoc[p.cle] = true; }
      });
    });

    /* Les candidats dans l'ordre du document, moins les doublons muets deja
       documentes dans le meme panneau. La selection priorise les puces qui
       portent une definition, puis remplit avec les suivantes. */
    var candidats = [];
    groupes.forEach(function (g) {
      g.puces.forEach(function (p) {
        if (!p.bulle && p.cle && clesDoc[p.cle]) { return; }
        candidats.push(p);
      });
    });
    var choisis = [];
    candidats.forEach(function (p) {
      if (p.bulle && choisis.length < TOP) { choisis.push(p); }
    });
    candidats.forEach(function (p) {
      if (choisis.length >= TOP) { return; }
      if (choisis.indexOf(p) === -1) { choisis.push(p); }
    });

    return {
      groupe: groupe,
      titre: titre,
      portee: portee,
      forme: formeDe(libelles),
      groupes: groupes,
      clesDoc: clesDoc,
      choisis: choisis
    };
  });

  /* ------------------------------------------------------------- construction */

  var racineModule = h('div', 'dm-root');

  var cadre = h('div', 'dm-frame');
  ['tl', 'tr', 'bl', 'br'].forEach(function (coin) {
    var c = h('span', 'dm-corner dm-corner-' + coin);
    c.setAttribute('aria-hidden', 'true');
    cadre.appendChild(c);
  });

  var deck = h('div', 'dm-deck');

  /* L'etat du module : le panneau ouvert, et la puce dont l'infobox parle.
     null veut dire "les quatre panneaux a egalite", l'etat ou l'on revient en
     refermant le panneau ouvert. Le premier panneau est ouvert au chargement
     pour que la section ne s'ouvre pas sur quatre couvercles muets. */
  /* Sur un ecran etroit, les quatre bandeaux restent fermes au chargement :
     l'apercu d'une ligne porte les six competences phares, et le geste ouvre
     le detail. Sur desktop, le premier panneau est ouvert. */
  var ouvert = window.innerWidth < 768 ? null : 0;

  var panneaux = domaines.map(function (d, i) {
    var panneau = h('article', 'dm-pane');
    panneau.setAttribute('data-i', String(i));

    var tete = h('h3', 'dm-pane-head');
    var bouton = h('button', 'dm-pane-btn');
    bouton.type = 'button';
    bouton.id = 'dm-bouton-' + i;
    bouton.setAttribute('aria-expanded', 'false');
    bouton.setAttribute('aria-controls', 'dm-panneau-' + i);

    var ico = h('span', 'dm-pane-ico');
    ico.appendChild(icone(d.forme));
    bouton.appendChild(ico);

    var nom = h('span', 'dm-pane-name');
    clonePaire(d.titre).forEach(function (n) { nom.appendChild(n); });
    bouton.appendChild(nom);

    /* L'apercu du bandeau ferme : les six competences phares du domaine,
       clonees du document, jamais ecrites ici. */
    var apercu = h('span', 'dm-apercu');
    var nomsApercu = [];
    d.choisis.forEach(function (p) {
      var nt = p.source.querySelector('.tag-name');
      var morceau = h('span', 'dm-apercu-nom');
      clonePaire(nt || p.source).forEach(function (n) { morceau.appendChild(n); });
      nomsApercu.push(morceau);
    });
    nomsApercu.forEach(function (n, k) {
      if (k) { apercu.appendChild(document.createTextNode(' \u00b7 ')); }
      apercu.appendChild(n);
    });
    bouton.appendChild(apercu);

    var pip = h('span', 'dm-pane-pip');
    pip.setAttribute('aria-hidden', 'true');
    bouton.appendChild(pip);

    bouton.addEventListener('click', function () { basculer(i); });

    tete.appendChild(bouton);
    panneau.appendChild(tete);

    var corps = h('div', 'dm-pane-body');
    corps.id = 'dm-panneau-' + i;
    corps.setAttribute('role', 'group');
    corps.setAttribute('aria-labelledby', bouton.id);
    corps.hidden = true;

    /* La portee est la premiere phrase que la page publie pour ce domaine,
       clonee dans les deux langues : aucune phrase ecrite ici. */
    if (d.portee) {
      var porteeEl = h('p', 'dm-portee');
      clonePaire(d.portee).forEach(function (n) { porteeEl.appendChild(n); });
      corps.appendChild(porteeEl);
    }

    var grille = h('div', 'dm-pane-groups');
    grille.id = 'dm-puces-' + i;

    /* La vue Essentiels est celle du chargement : seules les six puces phares
       sont peintes visibles, documentees ou non, et les autres attendent le
       bouton du bas du panneau. Une puce sans definition reste un libelle plat
       et n'ouvre jamais l'infobox. */
    var secondaires = 0;

    d.groupes.forEach(function (g) {
      var bloc = h('div', 'dm-group');
      if (g.nom) {
        var titre = h('h4', 'dm-group-name');
        clonePaire(g.nom).forEach(function (n) { titre.appendChild(n); });
        bloc.appendChild(titre);
      }
      var ul = h('ul', 'dm-chips');
      var topIci = 0;
      g.puces.forEach(function (p) {
        /* Une etiquette deja documentee ailleurs dans ce meme panneau ne se
           repeint pas en puce morte : deux fois le meme mot dans un panneau se
           lit comme une erreur, pas comme une competence de plus. */
        if (!p.bulle && p.cle && d.clesDoc[p.cle]) { return; }
        var li = h('li', 'dm-item');
        li.setAttribute('data-doc', p.bulle ? '1' : '0');
        var estTop = d.choisis.indexOf(p) !== -1;
        li.setAttribute('data-top', estTop ? '1' : '0');
        if (estTop) { topIci += 1; } else { secondaires += 1; }
        if (p.bulle) {
          /* Une competence expliquee : un vrai bouton, un carre d'accent de
             quatre unites et son infobulle a cote, hors du bouton, pour que
             le nom du bouton reste le nom de la competence. */
          var puce = h('button', 'dm-chip');
          puce.type = 'button';
          var carre = h('span', 'dm-chip-dot');
          carre.setAttribute('aria-hidden', 'true');
          puce.appendChild(carre);
          var nomTag = p.source.querySelector('.tag-name');
          if (nomTag) {
            clonePaire(nomTag).forEach(function (n) { puce.appendChild(n); });
          } else {
            cloneSansBulle(p.source).forEach(function (n) { puce.appendChild(n); });
          }
          puce.addEventListener('pointerenter', function () {
            if (epingle && courant && courant !== puce) { return; }
            if (!epingle) { montrer(puce, false, true); }
          });
          puce.addEventListener('pointerleave', function () {
            /* La garde compte : selon l'ordre de livraison des evenements, le
               pointerleave de la puce quittee peut arriver apres le
               pointerenter de la suivante, et fermer la boite qu'on vient
               d'ouvrir. */
            if (!epingle && courant === puce) { cacher(); }
          });
          puce.addEventListener('focus', function () { montrer(puce, true, true); });
          puce.addEventListener('blur', function () {
            if (epingle && courant === puce) { cacher(); }
          });
          /* Un clic epingle la boite ouverte : elle ne se referme plus au
             pointerleave, seulement au tap exterieur ou a Echap. */
          puce.addEventListener('click', function () {
            montrer(puce, true, true);
          });
          li.appendChild(puce);

          var dit = h('span', 'dm-tip');
          clonePaire(p.bulle).forEach(function (n) { dit.appendChild(n); });
          li.appendChild(dit);
        } else {
          /* Une competence sans definition reste un libelle plat : pas de
             bouton, pas de carre d'accent, et survoler ce libelle referme
             l'infobox au lieu de laisser le texte de la puce precedente. */
          var etiq = h('span', 'dm-label');
          cloneSansBulle(p.source).forEach(function (n) { etiq.appendChild(n); });
          li.appendChild(etiq);
        }
        ul.appendChild(li);
      });
      bloc.appendChild(ul);
      /* Un groupe sans aucune puce phare n'a rien a dire dans la vue Essentiels :
         il ne reste qu'un titre au-dessus du vide. Il garde sa place dans le
         document et revient avec Tout afficher. */
      if (!topIci) {
        bloc.setAttribute('data-vide', '1');
        bloc.setAttribute('data-vide-top', '1');
      }
      grille.appendChild(bloc);
    });

    corps.appendChild(grille);

    /* Le compte du bouton est celui des puces reellement peintes dans ce
       panneau, pas une promesse : il est lu dans le document construit. */
    var total = grille.querySelectorAll('.dm-item').length;
    var commande = null;
    var commandeTxt = null;
    if (secondaires > 0) {
      var pied = h('div', 'dm-pane-foot');
      commande = h('button', 'dm-all');
      commande.type = 'button';
      commande.setAttribute('aria-expanded', 'false');
      commande.setAttribute('aria-controls', grille.id);
      commandeTxt = h('span', 'dm-all-txt');
      commande.appendChild(commandeTxt);
      commande.addEventListener('click', function () { basculerTout(i); });
      pied.appendChild(commande);
      corps.appendChild(pied);
    }

    panneau.appendChild(corps);
    deck.appendChild(panneau);

    return {
      el: panneau,
      bouton: bouton,
      corps: corps,
      commande: commande,
      commandeTxt: commandeTxt,
      total: total,
      secondaires: secondaires,
      tout: false
    };
  });

  cadre.appendChild(deck);

  /* ------------------------------------------------------------- infobox */

  /* La boite est dite visuellement et jamais lue : elle porte aria-hidden, et
     c'est la region vivante .dm-detail-live qui prononce le nom et la
     definition. Deux voix pour un seul geste serait une double annonce. */
  var carte = h('div', 'dm-tipcard');
  carte.id = 'dm-tipcard';
  carte.setAttribute('role', 'tooltip');
  carte.setAttribute('aria-hidden', 'true');
  carte.hidden = true;

  var carteNom = h('span', 'dm-tipcard-nom');
  var carteDit = h('span', 'dm-tipcard-dit');
  carte.appendChild(carteNom);
  carte.appendChild(carteDit);

  var courant = null;
  var epingle = false;
  var dernierTexte = '';
  var annonceFaite = false;

  /* La boite s'ouvre du cote qui ne recouvre rien : vers le BAS quand la puce
     est dans la moitie haute du viewport, vers le haut quand elle est dans la
     moitie basse. Mesure sur la page servie : une puce de la premiere rangee
     ouvrait sa definition vers le haut, par-dessus le titre 02 Domaines et le
     haut du panneau. Le cote n'est qu'une preference : si la place manque de
     ce cote, la boite passe de l'autre ; si les deux manquent, elle se cale
     dans la marge basse sans sortir du viewport. */
  function placer(bouton) {
    var r = bouton.getBoundingClientRect();
    var vw = racine.clientWidth || window.innerWidth;
    var vh = racine.clientHeight || window.innerHeight;
    var marge = 12;
    var largeur = carte.offsetWidth;
    var hauteur = carte.offsetHeight;
    var gauche = Math.max(marge, Math.min(r.left, vw - largeur - marge));
    var dessous = r.bottom + 8;
    var dessus = r.top - hauteur - 8;
    var haut;
    if (r.top + r.height / 2 <= vh / 2) {
      haut = dessous;
      if (haut + hauteur > vh - marge) { haut = dessus; }
    } else {
      haut = dessus;
      if (haut < marge) { haut = dessous; }
    }
    if (haut < marge) { haut = marge; }
    if (haut + hauteur > vh - marge) { haut = Math.max(marge, vh - hauteur - marge); }
    carte.style.left = Math.round(gauche) + 'px';
    carte.style.top = Math.round(haut) + 'px';
  }

  function montrer(puce, epingler, annoncer) {
    var li = puce.parentNode;
    var bulle = li ? li.querySelector('.dm-tip') : null;
    var nomDit = texte(puce);
    var explication = bulle ? texte(bulle) : '';
    carteNom.textContent = nomDit;
    carteDit.textContent = explication;
    /* Une definition vide ne fait pas un cadre vide : la boite se reduit a son
       nom, sans ligne de texte ni marge. */
    carte.classList.toggle('dm-tipcard-vide', !explication);
    carte.hidden = false;
    epingle = epingler;
    courant = puce;
    if (etatLu && etatLu !== puce) { etatLu.classList.remove('is-lu'); }
    puce.classList.add('is-lu');
    etatLu = puce;
    placer(puce);
    /* La premiere pose peut tomber pendant qu'une mise en page se stabilise,
       un defilement doux ou l'ouverture d'un panneau : une seconde pose apres
       la frame suivante garde la boite accolee a sa puce. */
    var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (window.requestAnimationFrame && !calme) {
      window.requestAnimationFrame(function () {
        if (courant === puce && !carte.hidden) { placer(puce); }
      });
    }
    if (annoncer && explication) {
      var phrase = nomDit + ' : ' + explication;
      if (phrase !== dernierTexte) {
        annonceFiche.textContent = phrase;
        annonceFaite = true;
      }
      dernierTexte = phrase;
    }
  }

  var etatLu = null;

  function cacher() {
    if (carte.hidden) { return; }
    carte.hidden = true;
    courant = null;
    epingle = false;
    dernierTexte = '';
    if (etatLu) {
      etatLu.classList.remove('is-lu');
      etatLu = null;
    }
  }

  /* Les deux regions vivantes du module, dites et pas montrees. Celle-ci
     annonce ce qui est LU : le nom et la definition d'une competence. Celle de
     l'etat des panneaux annonce l'ouverture et la fermeture, et le nombre de
     competences que le panneau ouvert porte, compte dans le document. */
  var annonceFiche = h('p', 'dm-detail-live');
  annonceFiche.setAttribute('role', 'status');

  var annonceEtat = h('p', 'dm-sr');
  annonceEtat.setAttribute('role', 'status');

  /* --------------------------------------------------------------- etat */

  function basculer(i) {
    ouvert = ouvert === i ? null : i;
    appliquer(true);
  }

  /* Le libelle de la commande dit le compte des puces du panneau, lu dans le
     document construit : il suit donc la deduplication et aucune promesse
     ecrite a la main ne peut le desynchroniser. */
  function ecrireCommande(i) {
    var p = panneaux[i];
    if (!p.commandeTxt) { return; }
    p.commandeTxt.textContent = p.tout
      ? mot('reduire')
      : mot('tout') + ' (' + p.total + ')';
    if (p.commande) {
      p.commande.setAttribute('aria-expanded', p.tout ? 'true' : 'false');
      p.commande.setAttribute('aria-label', p.commandeTxt.textContent + ', '
        + texte(p.bouton));
    }
  }

  /* Une puce secondaire n'est peinte que si son panneau est en vue complete.
     Le compte annonce suit la meme regle : il ne dit pas 53 competences quand
     quinze sont a l'ecran. */
  function compteVisibles(p) {
    if (p.tout) { return p.total; }
    return p.total - p.secondaires;
  }

  function basculerTout(i) {
    var p = panneaux[i];
    p.tout = !p.tout;
    p.el.classList.toggle('is-tout', p.tout);
    ecrireCommande(i);
    /* Une puce secondaire qui vient d'apparaitre ne prend pas le focus : le
       bouton le garde, et l'infobox se referme sur une puce devenue cachee. */
    if (!p.tout) { cacher(); }
    if (ouvert === i) { annoncerEtat(); }
  }

  function annoncerEtat() {
    if (ouvert === null) {
      annonceEtat.textContent = mot('ferme') + '.';
      return;
    }
    var p = panneaux[ouvert];
    var n = compteVisibles(p);
    annonceEtat.textContent = texte(p.bouton) + ' : ' + mot('ouvert') + ', ' + n + ' '
      + mot(n > 1 ? 'plusieurs' : 'une') + '.';
  }

  function appliquer(dire) {
    panneaux.forEach(function (p, i) {
      var ici = ouvert === i;
      p.el.classList.toggle('is-open', ici);
      p.bouton.setAttribute('aria-expanded', ici ? 'true' : 'false');
      p.corps.hidden = !ici;
    });
    cacher();
    if (dire) { annoncerEtat(); }
  }

  /* Un libelle sans definition referme l'infobox : elle ne garde pas le texte
     de la competence precedente. */
  deck.addEventListener('pointerover', function (ev) {
    var cible = ev.target;
    if (!cible || typeof cible.closest !== 'function') { return; }
    if (cible.closest('.dm-label')) { cacher(); }
  });

  document.addEventListener('pointerdown', function (ev) {
    if (carte.hidden) { return; }
    var cible = ev.target;
    if (cible && typeof cible.closest === 'function' && cible.closest('.dm-chip')) { return; }
    cacher();
  }, true);

  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape') { return; }
    if (!carte.hidden) { cacher(); return; }
    if (ouvert !== null) { ouvert = null; appliquer(true); }
  });

  /* La boite se ferme au scroll, comme le demande la carte : elle ne suit pas
     la puce en mouvement et ne recouvre pas le contenu qui defile. */
  window.addEventListener('scroll', cacher, true);
  window.addEventListener('scrollend', cacher, true);
  window.addEventListener('resize', cacher);

  /* La langue change : les paires de spans basculent seules, l'infobox et les
     annonces se remettent a jour ici. La garde evite le double travail quand
     l'evenement et l'observateur signalent la meme bascule. */
  var derniereLangue = langue();

  function relire() {
    if (langue() === derniereLangue) { return; }
    derniereLangue = langue();
    if (!carte.hidden && courant) {
      var li = courant.parentNode;
      var bulle = li ? li.querySelector('.dm-tip') : null;
      var nomDit = texte(courant);
      var explication = bulle ? texte(bulle) : '';
      carteNom.textContent = nomDit;
      carteDit.textContent = explication;
      carte.classList.toggle('dm-tipcard-vide', !explication);
      placer(courant);
      if (annonceFaite && explication) {
        dernierTexte = nomDit + ' : ' + explication;
        annonceFiche.textContent = dernierTexte;
      }
    }
    if (annonceEtat.textContent) { annoncerEtat(); }
    panneaux.forEach(function (p, i) { ecrireCommande(i); });
  }

  document.addEventListener('profile-langchange', relire);
  if (window.MutationObserver) {
    new window.MutationObserver(relire).observe(racine, {
      attributes: true,
      attributeFilter: ['lang']
    });
  }

  /* ------------------------------------------------------------- montage */

  racineModule.appendChild(cadre);
  racineModule.appendChild(annonceFiche);
  racineModule.appendChild(annonceEtat);
  racineModule.appendChild(carte);
  slot.appendChild(racineModule);

  appliquer(false);
  panneaux.forEach(function (p, i) { ecrireCommande(i); });

  /* L'ancienne presentation est masquee par la feuille sous cette classe
     d'etat, posee sur ma propre section. Elle remplace six selecteurs :has() :
     un moteur qui ne connait pas :has() affichait l'ancienne et la nouvelle
     presentation a la fois. La classe arrive apres la peinture du module, dans
     le meme tour, donc jamais sur une section a moitie peinte ; sans
     JavaScript elle n'existe pas et rien n'est masque. */
  section.classList.add('dm-on');

  /* Les quatre barres de progression quittent le document. La carte demande
     qu'il n'en subsiste aucune dans 02 Domaines, et pas seulement qu'elles
     soient masquees. Leur seule donnee, les quatre compteurs, ne sert plus :
     la carte demande aussi leur retrait, donc rien ne se perd. Le retrait est
     le dernier geste, apres la peinture : sans JavaScript il n'a pas lieu, et
     la section garde ses barres et ses compteurs. Les quatre blocs de
     competences, eux, restent dans le document : ils portent les textes, et
     la feuille les masque tant que le module est peint. */
  var barres = section.querySelector('.bars');
  if (barres) { barres.parentNode.removeChild(barres); }

  document.dispatchEvent(new CustomEvent('pro:module-ready', {
    detail: { module: 'domains', slot: '#slot-domains' }
  }));
})();
