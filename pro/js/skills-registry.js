/* Module skills-registry : registre de competences et fiche partagee. Carte #39.
   Slots : #slot-skills-parcours et #slot-skills-projets, places en fin de
   <section id="parcours"> et de <section id="projets">. Charge par
   pro/index.html en defer, apres les six modules de la table.

   Ce que fait ce fichier, et rien d'autre :
   1. Il lit data/content-model.json, et seulement son bloc
      competences.registre : une entree par competence, avec sa cle stable, son
      libelle dans les deux langues et sa definition dans les deux langues
      (definition: null quand aucune phrase n'existe).
   2. Il peint dans chaque slot une fiche : les competences citees par les
      entrees de la section, groupees par entree, en puces. Le libelle des puces
      vient du registre, jamais du document, donc une competence s'ecrit pareil
      dans les trois sections.
   3. Il affiche la definition d'une puce au survol, au focus clavier et au tap,
      dans un seul panneau par section, avec une seule region vivante, vide au
      chargement. La fiche du premier element actif est deja visible : c'est ce
      qui dit que les puces se lisent.
   4. Il previent la page avec pro:module-ready, une seule fois, meme quand il
      peint deux slots : la porte de pro/ compte les emissions par module.

   Ce qu'il ne fait pas : il n'ecrit aucun texte de profil, ne touche a aucune
   autre section, ne lit ni ne style les classes .l-fr / .l-en, ni les slots d'un
   autre module. Sans JavaScript rien n'est peint et les trois sections gardent
   exactement ce qu'elles avaient. Rejouer le fichier ne change rien : la garde
   est le premier test ci-dessous. */

(function () {
  'use strict';

  var SLOTS = [
    { id: 'slot-skills-parcours', source: 'parcours', nom: 'parcours' },
    { id: 'slot-skills-projets', source: 'projetsOpenSource', nom: 'projets' }
  ];

  var slots = [];
  SLOTS.forEach(function (desc) {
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
      titre: 'Compétences citées',
      sousTitreParcours: "Une puce par compétence, dans l'ordre des étapes ci-dessus.",
      sousTitreProjets: 'Une ligne par projet, avec ses compétences enregistrées.',
      sansDefinition: 'Aucune définition publiée pour cette compétence',
      vide: 'Aucune définition disponible'
    },
    en: {
      titre: 'Skills cited',
      sousTitreParcours: 'One chip per skill, in the order of the steps above.',
      sousTitreProjets: 'One row per project, with its registered skills.',
      sansDefinition: 'No published definition for this skill',
      vide: 'No definition available'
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

  /* Les entrees de la section, lues au modele : c'est lui qui porte les cles.
     L'ordre du modele est l'ordre du document. */
  function lireEntrees(modele, source) {
    if (source === 'parcours') {
      var p = modele.parcours || {};
      return (p.experiences || []).map(function (e) {
        return { id: e.id, nom: e.poste, periode: e.periode, cles: e.competences || [] };
      }).concat((p.formation || []).map(function (e) {
        return { id: e.id, nom: e.diplome, periode: e.periode, cles: e.competences || [] };
      }));
    }
    var os = (modele.projetsOpenSource || {}).entrees || [];
    return os.map(function (e) {
      return { id: e.id, nom: e.nom, periode: null, cles: e.competences || [] };
    });
  }

  /* --------------------------------------------------------------- peinture */

  function peindre(cible, registre, entrees, desc) {
    var racineModule = h('div', 'sr-root');
    racineModule.setAttribute('data-source', desc.nom);

    var titre = h('h3', 'sr-title');
    var titreId = 'sr-titre-' + desc.nom;
    titre.id = titreId;
    titre.appendChild(paire({ fr: MOTS.fr.titre, en: MOTS.en.titre }));
    racineModule.appendChild(titre);

    var chapo = h('p', 'sr-lede');
    chapo.appendChild(paire({
      fr: MOTS.fr[desc.nom === 'parcours' ? 'sousTitreParcours' : 'sousTitreProjets'],
      en: MOTS.en[desc.nom === 'parcours' ? 'sousTitreParcours' : 'sousTitreProjets']
    }));
    racineModule.appendChild(chapo);

    /* Le panneau : la fiche visible, et la region vivante a cote. La region est
       vide au chargement, la fiche du premier element actif est deja peinte. */
    var panneau = h('div', 'sr-fiche');
    panneau.setAttribute('aria-labelledby', titreId);
    var ficheNom = h('p', 'sr-fiche-nom');
    var ficheTexte = h('p', 'sr-fiche-texte');
    panneau.appendChild(ficheNom);
    panneau.appendChild(ficheTexte);
    var vivant = h('p', 'sr-live');
    vivant.setAttribute('role', 'status');
    panneau.appendChild(vivant);
    racineModule.appendChild(panneau);

    /* Le comparateur qui ferme la double annonce : un clic precede d'un
       pointerenter passait deux fois par ici avec la meme phrase, et deux
       ecritures dans une region vivante font deux annonces. */
    var derniereAnnonce = '';

    function montrer(txt, annoncer) {
      ficheNom.textContent = txt.nom;
      ficheTexte.textContent = txt.definition;
      if (annoncer) {
        var phrase = txt.nom + ' : ' + txt.definition;
        if (phrase !== derniereAnnonce) {
          vivant.textContent = phrase;
          derniereAnnonce = phrase;
        }
      }
    }

    function ficheDe(fiche) {
      return { nom: fiche.libelle[langue()], definition: fiche.definition[langue()] };
    }

    function attacher(puce, fiche) {
      function lire() {
        puces.forEach(function (p) { p.classList.remove('is-active'); });
        puce.classList.add('is-active');
        montrer(ficheDe(fiche), true);
      }
      puce.addEventListener('pointerenter', lire);
      puce.addEventListener('focus', lire);
      puce.addEventListener('click', lire);
    }
    var liste = h('div', 'sr-groups');
    var puces = [];
    var premierActif = null;
    var premierePuce = null;

    entrees.forEach(function (entree) {
      var cles = entree.cles.filter(function (cle) { return !!registre[cle]; });
      if (!cles.length) { return; }
      var bloc = h('div', 'sr-group');
      var nom = h('h4', 'sr-group-nom');
      if (entree.nom && entree.nom.fr && entree.nom.en) {
        nom.appendChild(paire(entree.nom));
      } else {
        nom.textContent = entree.id;
      }
      bloc.appendChild(nom);
      if (entree.periode && entree.periode.fr && entree.periode.en) {
        var periode = h('p', 'sr-group-periode');
        periode.appendChild(paire(entree.periode));
        bloc.appendChild(periode);
      }

      var ul = h('ul', 'sr-chips');
      cles.forEach(function (cle) {
        var fiche = registre[cle];
        var li = h('li', 'sr-item');
        var puce;
        if (fiche.definition) {
          puce = h('button', 'sr-chip');
          puce.type = 'button';
          puce.setAttribute('data-skill', cle);
          puce.appendChild(paire(fiche.libelle));
          attacher(puce, fiche);
          if (!premierActif) { premierActif = fiche; premierePuce = puce; }
        } else {
          puce = h('span', 'sr-chip sr-chip-static');
          puce.setAttribute('data-skill', cle);
          puce.appendChild(paire(fiche.libelle));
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
        puces.push(puce);
        li.appendChild(puce);
        ul.appendChild(li);
      });
      bloc.appendChild(ul);
      liste.appendChild(bloc);
    });

    panneau.id = 'sr-fiche-' + desc.nom;
    panneau.setAttribute('tabindex', '-1');

    racineModule.appendChild(liste);

    cible.appendChild(racineModule);

    /* La fiche par defaut : le premier element actif, sans annonce. Une seule
       puce porte l'etat actif, meme quand la competence est citee par plusieurs
       entrees : c'est la puce dont la fiche est affichee. */
    if (premierActif && premierePuce) {
      premierePuce.classList.add('is-active');
      montrer(ficheDe(premierActif), false);
    } else {
      ficheNom.textContent = '';
      ficheTexte.textContent = mot('vide');
    }

    return {
      racine: racineModule,
      /* Repeindre la fiche, l'annonce deja faite et le title des puces inertes
         dans la langue neuve. Le nom et le texte sont ecrits a plat : les paires
         de libelles basculent seules, la fiche non, et un title n'accepte pas de
         paire : il se reecrit, sinon il reste dans la langue du chargement. */
      relire: function () {
        var actif = racineModule.querySelector('.sr-chip.is-active');
        var fiche = actif ? registre[actif.getAttribute('data-skill')] : null;
        var texte = fiche ? ficheDe(fiche) : { nom: '', definition: mot('vide') };
        ficheNom.textContent = texte.nom;
        ficheTexte.textContent = texte.definition;
        racineModule.querySelectorAll('.sr-chip-static').forEach(function (puce) {
          puce.title = mot('sansDefinition');
        });
        if (derniereAnnonce) {
          derniereAnnonce = texte.nom + ' : ' + texte.definition;
          vivant.textContent = derniereAnnonce;
        }
      }
    };
  }

  /* ---------------------------------------------------------------- charger */

  var etats = [];

  /* Les libelles sont des paires .l-fr / .l-en et la feuille de la page les
     bascule seule. Reste ce que le module ecrit a plat : la fiche et l'annonce
     deja faite, que chaque instance repeint dans la langue neuve. */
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

  function adopter(modele) {
    var registre = lireRegistre(modele);
    var cles = Object.keys(registre);
    if (!cles.length) { return; }
    var peints = [];
    slots.forEach(function (cible) {
      var entrees = lireEntrees(modele, cible.desc.source);
      if (!entrees.length) { return; }
      etats.push(peindre(cible.slot, registre, entrees, cible.desc));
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
       porte. */
    var premier = peints[0];
    peints.forEach(function (noeud) {
      if (noeud !== premier && (premier.compareDocumentPosition(noeud) & Node.DOCUMENT_POSITION_PRECEDING)) {
        premier = noeud;
      }
    });
    document.dispatchEvent(new CustomEvent('pro:module-ready', {
      detail: { module: 'skills-registry', slot: '#' + premier.id }
    }));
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
