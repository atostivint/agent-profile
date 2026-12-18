/* Module skills-registry : registre de competences, une infobox flottante par
   slot. Carte #39, corrigee par #57 et #135. Slots : #slot-skills-parcours et
   #slot-skills-projets, places en fin de <section id="parcours"> et de
   <section id="projets">. Charge par index.html (la page Pro, racine du site) en defer, apres les six
   modules de la table.

   Ce que fait ce fichier, et rien d'autre :
   1. Il lit data/content-model.json, et seulement son bloc
      competences.registre : une entree par competence, avec sa cle stable, son
      libelle dans les deux langues et sa definition dans les deux langues
      (definition: null quand aucune phrase n'existe).
   2. Il peint les puces de chaque entree DANS l'entree qu'elles decrivent : dans
      l'article .projet[data-projet] du projet, sous son bloc langages et outils,
      et dans l'accroche que la frise ouvre dans le corps de l'etape, celle dont
      le data-etape vaut l'id de l'entree. Le libelle des puces vient du
      registre, jamais du document, donc une competence s'ecrit pareil partout.
      #57 a retire le bloc "Competences citees" qui les rassemblait en bas de
      section ; #65 a retire la deduction par ordre qui choisissait l'etape.
   3. Le slot de chaque section garde ce qui lui appartient : sa region
      vivante, vide au chargement, et son infobox flottante, fermee au
      chargement. Aucune puce dans le slot, aucun titre, aucune ligne d'aide.
   4. Il affiche la definition d'une puce dans une infobox flottante, au
      survol, au focus et au tap, calee par le script dans le viewport sans
      pousser ni casser le flux (#135 : la boite inline .sr-proof sous les
      puces est retiree), et l'annonce une seule fois par geste dans la
      region vivante de la section.
   5. Il previent la page avec pro:module-ready, une seule fois, meme quand il
      peint deux slots : la porte de pro/ compte les emissions par module.

   Ce qu'il ne fait pas : il n'ecrit aucun texte de profil, ne touche a aucune
   autre section, ne lit ni ne style les classes .l-fr / .l-en du document, ni
   les slots d'un autre module. Une seule dependance assumee, heritee de #57 et
   corrigee par #65 : les etapes de Parcours sont peintes par #32 dans
   #slot-timeline, et les deux listes d'origine sont alors hors de l'affichage.
   La frise ouvre donc, par etape, une accroche vide (div.fr-puces) et nomme
   l'etape (data-etape), et ce module ecrit ses puces dans l'accroche de l'etape
   que l'id nomme. Aucun ordre n'est suppose : une etape retiree de la frise
   laisse son entree sans cible, et une frise qui n'a rien publie laisse la
   section sans puce, sa region vivante restant vide. L'echec est ferme et il n'y a
   plus de repli sur les listes d'origine, parce que ce repli etait la deduction
   par ordre. Sans JavaScript rien n'est peint et les trois sections gardent
   exactement ce qu'elles avaient. Rejouer le fichier ne change rien : les deux
   gardes ci-dessous sont les premieres. */

(function () {
  'use strict';

  /* Les deux sections servies, dans l'ordre du document. Un slot absent, ou qui
     porte deja sa racine, sort de la liste. */
  var SECTIONS = [
    { id: 'slot-skills-projets', nom: 'projets' },
    { id: 'slot-skills-parcours', nom: 'parcours' }
  ];

  var slots = [];
  SECTIONS.forEach(function (desc) {
    var slot = document.getElementById(desc.id);
    if (!slot) { return; }
    if (slot.querySelector('.sr-root')) { return; }
    slots.push({ slot: slot, desc: desc });
  });

  if (!slots.length) { return; }

  var MODELE = 'data/content-model.json';

  /* Microcopie du module, dans les deux langues. Aucun fait sur Alexandre : que
     des libelles d'interface. */
  var MOTS = {
    fr: {
      sansDefinition: 'Aucune définition publiée pour cette compétence'
    },
    en: {
      sansDefinition: 'No published definition for this skill'
    }
  };

  var racine = document.documentElement;

  function langue() {
    return racine.lang === 'en' ? 'en' : 'fr';
  }

  function mot(cle) {
    return MOTS[langue()][cle];
  }

  function h(balise, classe) {
    var el = document.createElement(balise);
    if (classe) { el.className = classe; }
    return el;
  }

  /* Une paire de langues : deux spans, chacun avec sa langue, et c'est la
     feuille inline de la page qui choisit. Le module n'ecrit jamais dans
     .l-fr / .l-en existants, il cree les siens. */
  function paire(texte) {
    var enveloppe = h('span', 'sr-pair');
    var fr = h('span', 'l-fr');
    fr.setAttribute('lang', 'fr');
    fr.textContent = texte.fr;
    var en = h('span', 'l-en');
    en.setAttribute('lang', 'en');
    en.textContent = texte.en;
    enveloppe.appendChild(fr);
    enveloppe.appendChild(en);
    return enveloppe;
  }

  /* --------------------------------------------------------------- donnees */

  function lireRegistre(modele) {
    var brut = modele && modele.competences && modele.competences.registre;
    var parCle = {};
    if (!Array.isArray(brut)) { return parCle; }
    brut.forEach(function (entree) {
      if (!entree || typeof entree.cle !== 'string') { return; }
      var definition = entree.definition;
      parCle[entree.cle] = {
        cle: entree.cle,
        libelle: entree.libelle || { fr: entree.cle, en: entree.cle },
        definition: definition && definition.fr && definition.en ? definition : null
      };
    });
    return parCle;
  }

  /* Les entrees de chaque section, lues au modele : c'est lui qui porte les
     cles. L'ordre du modele est l'ordre du document, pour les projets comme pour
     les cinq emplois puis les deux diplomes. */
  function entreesParcours(modele) {
    var p = modele.parcours || {};
    var sortie = [];
    (p.experiences || []).forEach(function (e) {
      sortie.push({ id: e.id, genre: 'experience', cles: e.competences || [] });
    });
    (p.formation || []).forEach(function (e) {
      sortie.push({ id: e.id, genre: 'formation', cles: e.competences || [] });
    });
    return sortie;
  }

  function entreesProjets(modele) {
    var os = (modele.projetsOpenSource || {}).entrees || [];
    return os.map(function (e) {
      return { id: e.id, genre: 'projet', cles: e.competences || [] };
    });
  }

  /* --------------------------------------------------------------- les cibles */

  /* Les cibles de Projets se lisent par data-projet : aucun ordre suppose, un
     projet renomme dans le modele laisse simplement son article sans puces. */
  function ciblesProjets(entrees) {
    var racineProjets = document.getElementById('projets');
    if (!racineProjets) { return []; }
    var parId = {};
    Array.prototype.forEach.call(racineProjets.querySelectorAll('article.projet[data-projet]'), function (article) {
      parId[article.getAttribute('data-projet')] = article;
    });
    return entrees.map(function (entree) {
      return parId[entree.id] || null;
    });
  }

  /* Les cibles de Parcours se lisent par data-etape, l'identite que la frise
     publie depuis le modele : la cible d'une entree est l'etape qui porte son
     id, jamais la troisieme etape du document. Un compte qui ne tombe pas juste
     ne rend plus zero cible pour tout le monde : chaque entree sans etape reste
     simplement sans puce, et une frise qui n'a publie aucune identite laisse la
     section sans puce, sa region vivante vide. Aucun ordre n'est suppose, donc une frise
     reordonnee ne deplace plus les puces. */
  function ciblesParcours(entrees) {
    var parId = {};
    Array.prototype.forEach.call(document.querySelectorAll('#slot-timeline li.fr-step[data-etape]'), function (etape) {
      var id = etape.getAttribute('data-etape');
      if (id && !parId[id]) { parId[id] = etape; }
    });
    return entrees.map(function (entree) { return parId[entree.id] || null; });
  }

  /* L'endroit ou les puces se posent dans l'entree : sous le bloc langages et
     outils de l'article, et dans l'accroche de l'etape pour la frise, donc
     visible sans deplier le perimetre. Un article sans bloc de meta recoit les
     puces a sa fin ; une etape sans accroche n'en recoit pas du tout, et la
     fonction le dit, pour que l'entree ne soit pas enregistree. */
  function poser(cible, bloc, genre) {
    if (genre === 'projet') {
      var meta = cible.querySelector('.projet-meta');
      if (meta && meta.parentNode === cible) {
        cible.insertBefore(bloc, meta.nextSibling);
        return true;
      }
      cible.appendChild(bloc);
      return true;
    }
    var accroche = cible.querySelector('.fr-puces');
    if (!accroche) {
      return false;
    }
    accroche.appendChild(bloc);
    return true;
  }

  /* --------------------------------------------------------------- peinture */

  /* La carte flottante ouverte, s'il y en a une, sous la forme de sa fonction
     de fermeture : une seule infobox a la fois sur la page, meme quand les
     deux slots du module sont peints. Posee au niveau du module, parce que les
     deux passages de peindre doivent se connaitre. */
  var fermeCarteActive = null;

  function peindre(cible, registre, entrees, cibles, desc) {
    /* La racine du slot : sa region vivante et son infobox flottante, et rien
       d'autre. Elle ne porte aucune puce, c'est la correction de #57. */
    var racineSlot = h('div', 'sr-root');
    racineSlot.setAttribute('data-source', desc.nom);
    var vivant = h('p', 'sr-live');
    vivant.setAttribute('role', 'status');
    racineSlot.appendChild(vivant);

    /* L'infobox flottante (#135) : la definition ne s'ouvre plus dans une
       boite inline sous les puces, qui poussait le flux, mais dans cette
       carte calee par le script dans le viewport, sur le mecanisme des autres
       modules (#67 domains, #119 certs-coco). Elle est dite visuellement et
       jamais lue : elle porte aria-hidden, et c'est la region vivante qui
       prononce le nom et la definition. Deux voix pour un seul geste serait
       une double annonce. */
    var carte = h('div', 'sr-tipcard');
    carte.setAttribute('role', 'tooltip');
    carte.setAttribute('aria-hidden', 'true');
    carte.hidden = true;
    var carteNom = h('span', 'sr-tipcard-nom');
    var carteDit = h('span', 'sr-tipcard-dit');
    carte.appendChild(carteNom);
    carte.appendChild(carteDit);
    racineSlot.appendChild(carte);
    cible.appendChild(racineSlot);

    /* Le comparateur qui ferme la double annonce : un clic precede d'un
       pointerenter passe deux fois par ici avec la meme phrase, et deux
       ecritures dans une region vivante font deux annonces. Une region vivante
       par section, donc une seule voix par geste. */
    var derniereAnnonce = '';
    var courant = null;
    var epingle = false;
    var peintes = [];

    function annoncer(contenu) {
      var phrase = contenu.nom + ' : ' + contenu.definition;
      if (phrase === derniereAnnonce) { return; }
      derniereAnnonce = phrase;
      vivant.textContent = phrase;
    }

    /* Le placement de la carte : sous la puce, a huit pixels de son bas, et
       recalee dans la fenetre quand elle deborderait a droite ou en bas.
       Jamais au-dessus : la mesure de #90 sur les Reperes a montre qu'une
       boite ouverte au-dessus recouvre le titre de section. Meme mecanisme que
       l'infobox des puces de #119. */
    function placer(puce) {
      var r = puce.getBoundingClientRect();
      var vw = racine.clientWidth || window.innerWidth;
      var vh = racine.clientHeight || window.innerHeight;
      var marge = 12;
      var largeur = carte.offsetWidth;
      var hauteur = carte.offsetHeight;
      var gauche = Math.max(marge, Math.min(r.left, vw - largeur - marge));
      var haut = r.bottom + 8;
      if (haut + hauteur > vh - marge) {
        haut = Math.max(marge, vh - hauteur - marge);
      }
      carte.style.left = Math.round(gauche) + 'px';
      carte.style.top = Math.round(haut) + 'px';
    }

    function montrer(puce, competence, epingler) {
      /* Une seule carte ouverte sur la page : celle de l'autre slot se ferme
         avant que celle-ci ne s'ouvre. */
      if (fermeCarteActive && fermeCarteActive !== cacher) { fermeCarteActive(); }
      fermeCarteActive = cacher;
      if (courant && courant !== puce) { courant.classList.remove('is-active'); }
      courant = puce;
      epingle = epingler;
      puce.classList.add('is-active');
      var contenu = {
        nom: competence.libelle[langue()],
        definition: competence.definition[langue()]
      };
      carteNom.textContent = contenu.nom;
      carteDit.textContent = contenu.definition;
      /* Une position provisoire sous la puce, posee avant l'affichage : la
         carte n'a pas encore de largeur, et une boite qui parait au coin haut
         gauche pendant une frame se voit. La pose exacte suit, puis une
         seconde apres la frame suivante, pour une mise en page qui se
         stabilise. Moins de mouvement : pas de seconde pose. */
      var r = puce.getBoundingClientRect();
      carte.style.left = Math.round(r.left) + 'px';
      carte.style.top = Math.round(r.bottom + 8) + 'px';
      carte.hidden = false;
      placer(puce);
      var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (window.requestAnimationFrame && !calme) {
        window.requestAnimationFrame(function () {
          if (courant === puce && !carte.hidden) { placer(puce); }
        });
      }
      annoncer(contenu);
    }

    function cacher() {
      if (carte.hidden) { return; }
      carte.hidden = true;
      /* Les textes sont effaces avec la carte : rien ne reste ecrit dans un
         noeud que la page pourrait relire dans la langue d'avant. */
      carteNom.textContent = '';
      carteDit.textContent = '';
      if (courant) { courant.classList.remove('is-active'); }
      courant = null;
      epingle = false;
      if (fermeCarteActive === cacher) { fermeCarteActive = null; }
    }

    /* Les gestes qui ferment, poses une fois par slot peint : le defilement
       (la carte est en position fixed, elle resterait peinte par-dessus le
       contenu qui defile), Echap, et un tap hors d'une puce documentee quand
       un clic a epingle la carte. Chacun ne fait rien tant que sa carte est
       fermee. */
    window.addEventListener('scroll', cacher, true);
    window.addEventListener('resize', cacher);
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !carte.hidden) { cacher(); }
    });
    document.addEventListener('pointerdown', function (ev) {
      if (carte.hidden) { return; }
      var cible = ev.target;
      if (cible && typeof cible.closest === 'function' && cible.closest('button.sr-chip')) { return; }
      cacher();
    }, true);

    /* Les puces de chaque entree, posees dans l'entree que son id nomme. Le
       remplissage est rejouable : une entree qui porte deja ses puces est
       laissee telle quelle, donc le second passage ne double rien, que le
       modele arrive avant les identites de la frise ou apres. Une entree sans
       cible, ou dont l'etape n'a pas d'accroche, n'est ni peinte ni
       enregistree : l'echec est ferme entree par entree. */
    function remplir(cibles) {
      (cibles || []).forEach(function (cibleEntree, index) {
        var entree = entrees[index];
        if (!entree || !cibleEntree) { return; }
        if (cibleEntree.querySelector('.sr-entry')) { return; }
        var cles = entree.cles.filter(function (cle) { return !!registre[cle]; });
        if (!cles.length) { return; }

        var racineModule = h('div', 'sr-entry');
        racineModule.setAttribute('data-source', desc.nom);
        var ul = h('ul', 'sr-chips');

        cles.forEach(function (cle) {
          var competence = registre[cle];
          var item = h('li', 'sr-item');
          var puce;
          if (competence.definition) {
            puce = h('button', 'sr-chip');
            puce.type = 'button';
            puce.setAttribute('data-skill', cle);
            puce.appendChild(paire(competence.libelle));
            /* Le survol ouvre sans epingler, le focus et le clic epinglent :
               la definition reste atteignable au clavier (focus sur la puce),
               et le doigt qui tape epingle la carte jusqu'au tap exterieur ou
               a Echap. Meme grammare de gestes que l'infobox de #67. */
            puce.addEventListener('pointerenter', function () {
              if (epingle && courant && courant !== puce) { return; }
              if (!epingle) { montrer(puce, competence, false); }
            });
            puce.addEventListener('pointerleave', function () {
              if (!epingle && courant === puce) { cacher(); }
            });
            puce.addEventListener('focus', function () { montrer(puce, competence, true); });
            puce.addEventListener('blur', function () {
              if (epingle && courant === puce) { cacher(); }
            });
            puce.addEventListener('click', function () { montrer(puce, competence, true); });
          } else {
            puce = h('span', 'sr-chip sr-chip-static');
            puce.setAttribute('data-skill', cle);
            puce.appendChild(paire(competence.libelle));
            /* Le title ne parle qu'a la souris : l'etat inerte est aussi ecrit
               dans la puce, pour qui ecoute et pour qui lit au clavier. */
            var muet = h('span', 'sr-muet');
            muet.appendChild(paire({
              fr: ' (' + MOTS.fr.sansDefinition + ')',
              en: ' (' + MOTS.en.sansDefinition + ')'
            }));
            puce.appendChild(muet);
            puce.title = mot('sansDefinition');
          }
          item.appendChild(puce);
          ul.appendChild(item);
        });

        racineModule.appendChild(ul);
        if (!poser(cibleEntree, racineModule, entree.genre)) { return; }

        /* Le title des puces inertes, dans la langue neuve : un title
           n'accepte pas de paire, il se reecrit, sinon il reste dans la langue
           du chargement. Le contenu de la carte ouverte est relu par la racine
           du slot, dans le relire rendu plus bas. */
        peintes.push({
          relire: function () {
            racineModule.querySelectorAll('.sr-chip-static').forEach(function (puce) {
              puce.title = mot('sansDefinition');
            });
          }
        });
      });
    }

    remplir(cibles);

    return {
      racine: racineSlot,
      remplir: remplir,
      /* La region vivante ne se reecrit que si elle a deja parle : une annonce
         gratuite au chargement serait du bruit. La carte ouverte, elle, est
         relue dans la langue neuve et replacee sous sa puce. */
      relire: function () {
        if (courant && !carte.hidden) {
          var competence = registre[courant.getAttribute('data-skill')];
          if (competence && competence.definition) {
            var contenu = {
              nom: competence.libelle[langue()],
              definition: competence.definition[langue()]
            };
            carteNom.textContent = contenu.nom;
            carteDit.textContent = contenu.definition;
            placer(courant);
            if (derniereAnnonce) {
              derniereAnnonce = contenu.nom + ' : ' + contenu.definition;
              vivant.textContent = derniereAnnonce;
            }
          }
        }
        peintes.forEach(function (etat) { etat.relire(); });
      }
    };
  }

  /* ---------------------------------------------------------------- charger */

  var etats = [];

  /* Le modele lu, et l'etat du slot Parcours : ses puces attendent l'identite
     que la frise publie, donc son remplissage est un troisieme temps. */
  var modeleLu = null;
  var parcoursSlot = null;

  /* Les libelles sont des paires .l-fr / .l-en et la feuille de la page les
     bascule seule. Reste ce que le module ecrit a plat : le contenu de la
     carte ouverte, l'annonce deja faite et le title des puces inertes. */
  function langueRelue() {
    etats.forEach(function (etat) {
      etat.racine.setAttribute('data-lang', langue());
      etat.relire();
    });
  }

  var derniereLangue = langue();

  document.addEventListener('profile-langchange', function () {
    if (langue() === derniereLangue) { return; }
    derniereLangue = langue();
    langueRelue();
  });

  /* Le vivier n'ecrit dans la frise que ce que la frise lui ouvre : une accroche
     par etape, et l'identite de cette etape. Les deux temps de l'attente sont
     independants, le modele du registre et l'identite des etapes arrivent dans
     l'ordre qu'ils veulent, et le remplissage est rejouable : il ne peint que
     les entrees qui n'ont pas encore leurs puces. Aucune identite publiee, donc
     aucune cible, donc aucune puce : c'est l'echec ferme. */
  function remplirParcours() {
    if (!modeleLu || !parcoursSlot) { return; }
    parcoursSlot.remplir(ciblesParcours(entreesParcours(modeleLu)));
  }

  /* La frise annonce une seule fois, apres avoir nomme ses etapes ; c'est ce
     signal-la que le vivier attend, et pas l'ordre de chargement des fichiers. */
  document.addEventListener('pro:module-ready', function (ev) {
    var detail = ev && ev.detail;
    if (!detail || detail.module !== 'timeline') { return; }
    remplirParcours();
  });

  function adopter(modele) {
    var registre = lireRegistre(modele);
    if (!Object.keys(registre).length) { return; }
    modeleLu = modele;
    var peints = [];
    slots.forEach(function (cible) {
      var parcours = cible.desc.nom === 'parcours';
      var entrees = parcours ? entreesParcours(modele) : entreesProjets(modele);
      /* Parcours : la racine du slot est peinte tout de suite, ses puces quand
         les identites de la frise seront la. Projets : les articles portent leur
         data-projet, donc la cible est connue sans attendre personne. */
      var cibles = parcours ? [] : ciblesProjets(entrees);
      var etat = peindre(cible.slot, registre, entrees, cibles, cible.desc);
      etats.push(etat);
      if (parcours) { parcoursSlot = etat; }
      peints.push(cible.slot);
    });
    if (!peints.length) { return; }
    /* Un module, un evenement, deux cles : la porte de pro/ refuse deux
       annonces et toute cle de plus que module et slot. Ce module peint deux
       slots ; il annonce une fois, avec le premier slot dans l'ordre du
       document, calcule par compareDocumentPosition et non suppose par l'ordre
       du tableau. Pas de liste des slots : le contrat dit qu'aucun module ne
       lit le DOM d'un autre, donc aucun consommateur n'a besoin de savoir que
       l'ecriture est allee dans deux slots, et une liste ouvrirait une forme que
       personne ne lit en laissant croire qu'on peut s'y fier. Le jour ou un
       consommateur en aura besoin, ce sera une decision de contrat, avec sa
       porte. L'annonce dit que les deux slots sont servis, pas que chaque puce
       est peinte : celles de Parcours suivent l'identite des etapes, qui arrive
       apres, et la porte de pro/ compte les annonces, pas leur heure. */
    var premier = peints[0];
    peints.forEach(function (noeud) {
      if (noeud !== premier && (premier.compareDocumentPosition(noeud) & Node.DOCUMENT_POSITION_PRECEDING)) {
        premier = noeud;
      }
    });
    document.dispatchEvent(new CustomEvent('pro:module-ready', {
      detail: { module: 'skills-registry', slot: '#' + premier.id }
    }));
    /* Les identites peuvent deja etre la : la frise a lu son modele avant le
       notre, ou l'inverse. */
    remplirParcours();
  }

  /* Le registre est un fichier a part : il arrive apres la peinture du
     document, donc les puces du module sont peintes par un deuxieme passage.
     Un echec reseau laisse les sections telles quelles : rien n'est casse, et
     aucune definition n'est inventee pour combler le trou. */
  if (typeof fetch === 'function') {
    fetch(MODELE, { credentials: 'same-origin' })
      .then(function (reponse) {
        if (!reponse.ok) { throw new Error('HTTP ' + reponse.status); }
        return reponse.json();
      })
      .then(adopter)
      .catch(function () { /* registre illisible : aucune puce, aucune casse */ });
  }
})();
