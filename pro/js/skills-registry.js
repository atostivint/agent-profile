/* Module skills-registry : registre de competences, une fiche par entree.
   Carte #39, corrigee par #57. Slots : #slot-skills-parcours et
   #slot-skills-projets, places en fin de <section id="parcours"> et de
   <section id="projets">. Charge par pro/index.html en defer, apres les six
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
   3. Le slot de chaque section garde ce qui lui appartient : une ligne d'aide
      lue et une region vivante, vide au chargement. Aucune puce dans le slot,
      aucun titre de bloc.
   4. Il affiche la definition d'une puce au survol, au focus et au tap, sous les
      puces de son entree, et l'annonce une seule fois par geste dans la region
      vivante de la section.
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
   section a sa seule ligne d'aide. L'echec est ferme des deux cotes, et il n'y a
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

  var MODELE = '../data/content-model.json';

  /* Microcopie du module, dans les deux langues. Aucun fait sur Alexandre : que
     des libelles d'interface. */
  var MOTS = {
    fr: {
      aide: "Une puce par compétence du registre : sa définition s'ouvre au survol, au focus ou au tap.",
      sansDefinition: 'Aucune définition publiée pour cette compétence'
    },
    en: {
      aide: 'One chip per registry skill: its definition opens on hover, on focus or on tap.',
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
     section a sa ligne d'aide. Aucun ordre n'est suppose, donc une frise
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

  function peindre(cible, registre, entrees, cibles, desc) {
    /* La racine du slot : la ligne d'aide et la region vivante de la section.
       Elle ne porte aucune puce, c'est la correction de #57. */
    var racineSlot = h('div', 'sr-root');
    racineSlot.setAttribute('data-source', desc.nom);
    var aide = h('p', 'sr-aide');
    aide.appendChild(paire({ fr: MOTS.fr.aide, en: MOTS.en.aide }));
    racineSlot.appendChild(aide);
    var vivant = h('p', 'sr-live');
    vivant.setAttribute('role', 'status');
    racineSlot.appendChild(vivant);
    cible.appendChild(racineSlot);

    /* Le comparateur qui ferme la double annonce : un clic precede d'un
       pointerenter passe deux fois par ici avec la meme phrase, et deux
       ecritures dans une region vivante font deux annonces. Une region vivante
       par section, donc une seule voix par geste. */
    var derniereAnnonce = '';
    var active = null;
    var peintes = [];

    function annoncer(contenu) {
      var phrase = contenu.nom + ' : ' + contenu.definition;
      if (phrase === derniereAnnonce) { return; }
      derniereAnnonce = phrase;
      vivant.textContent = phrase;
    }

    /* Les puces de chaque entree, posees dans l'entree que son id nomme. Le
       remplissage est rejouable : une entree qui porte deja sa fiche est laissee
       telle quelle, donc le second passage ne double rien, que le modele arrive
       avant les identites de la frise ou apres. Une entree sans cible, ou dont
       l'etape n'a pas d'accroche, n'est ni peinte ni enregistree : l'echec est
       ferme entree par entree. */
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
        var fiche = h('p', 'sr-proof');
        var nom = h('span', 'sr-proof-nom');
        var texte = h('span', 'sr-proof-texte');
        fiche.appendChild(nom);
        fiche.appendChild(texte);

        var etat = { puce: null, nom: nom, texte: texte };

        function fermer() {
          if (etat.puce) { etat.puce.classList.remove('is-active'); }
          etat.puce = null;
          fiche.classList.remove('is-on');
        }

        function ouvrir(puce, competence) {
          if (etat.puce === puce) { return; }
          if (active && active !== etat) { active.fermer(); }
          fermer();
          active = etat;
          etat.puce = puce;
          puce.classList.add('is-active');
          var contenu = {
            nom: competence.libelle[langue()],
            definition: competence.definition[langue()]
          };
          nom.textContent = contenu.nom;
          texte.textContent = contenu.definition;
          fiche.classList.add('is-on');
          annoncer(contenu);
        }

        etat.fermer = fermer;

        cles.forEach(function (cle) {
          var competence = registre[cle];
          var item = h('li', 'sr-item');
          var puce;
          if (competence.definition) {
            puce = h('button', 'sr-chip');
            puce.type = 'button';
            puce.setAttribute('data-skill', cle);
            puce.appendChild(paire(competence.libelle));
            puce.addEventListener('pointerenter', function () { ouvrir(puce, competence); });
            puce.addEventListener('focus', function () { ouvrir(puce, competence); });
            puce.addEventListener('click', function () { ouvrir(puce, competence); });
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
        racineModule.appendChild(fiche);
        if (!poser(cibleEntree, racineModule, entree.genre)) { return; }

        /* La fiche ouverte et le title des puces inertes, dans la langue neuve.
           Le nom et le texte sont ecrits a plat : les paires de libelles basculent
           seules, la fiche non, et un title n'accepte pas de paire : il se
           reecrit, sinon il reste dans la langue du chargement. */
        etat.relire = function () {
          if (etat.puce) {
            var competence = registre[etat.puce.getAttribute('data-skill')];
            if (competence && competence.definition) {
              nom.textContent = competence.libelle[langue()];
              texte.textContent = competence.definition[langue()];
            }
          }
          racineModule.querySelectorAll('.sr-chip-static').forEach(function (puce) {
            puce.title = mot('sansDefinition');
          });
        };
        peintes.push(etat);
      });
    }

    remplir(cibles);

    return {
      racine: racineSlot,
      remplir: remplir,
      /* La region vivante ne se reecrit que si elle a deja parle : une annonce
         gratuite au chargement serait du bruit. */
      relire: function () {
        var contenu = null;
        if (active && active.puce) {
          var competence = registre[active.puce.getAttribute('data-skill')];
          if (competence && competence.definition) {
            contenu = {
              nom: competence.libelle[langue()],
              definition: competence.definition[langue()]
            };
          }
        }
        if (derniereAnnonce && contenu) {
          derniereAnnonce = contenu.nom + ' : ' + contenu.definition;
          vivant.textContent = derniereAnnonce;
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
     bascule seule. Reste ce que le module ecrit a plat : la fiche de l'entree
     active, l'annonce deja faite et le title des puces inertes. */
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
     les entrees qui n'ont pas encore leur fiche. Aucune identite publiee, donc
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
