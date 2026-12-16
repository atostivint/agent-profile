/* Sous-page /pro/ia.html : les quatre boutons de la sandbox WebMCP.

   Les noms des quatre boutons viennent du module 03 du labo d'idees ; ils
   decrivent la forme d'une reponse et ne sont pas des outils appelables ici.
   Les vrais outils WebMCP sont getProfile, listProjects et getContact, servis
   par js/webmcp.js sur la page d'accueil. Le labo portait des reponses ecrites
   a la main, donc fausses, et rien de cela n'est recopie. Ici chaque clic
   reconstruit une reponse depuis
   data/content-model.json, qui est la source du modele deja publiee : les
   noms, les chiffres, les periodes et les liens sont lus dans le fichier, dans
   la langue courante de la page. Aucun appel externe, aucune donnee invente.
   Une seule requete locale, au chargement, et un repli explicite si le modele
   ne peut pas etre lu : mieux vaut un panneau qui le dit qu'un panneau qui
   ment. Aucune obligation envers js/webmcp.js, qui reste en lecture seule et
   n'est ni modifie ni appele : ses outils reels (getProfile, listProjects,
   getContact) s'enregistrent seulement si le navigateur expose modelContext.

   Langue : la feuille inline de ia.html decide de ce qui se voit, et pro.js
   disperse profile-langchange sur document, pas sur window, a chaque
   application de la langue. L'auditeur est donc pose sur document, compare la
   langue recue a la sienne avant d'agir, et ne reannonce que si une annonce a
   deja eu lieu : un evenement idempotent ne doit pas se mordre la queue. */

(function () {
  'use strict';

  var out = document.getElementById('sandbox-out');
  var annonce = document.getElementById('sandbox-annonce');
  var boutons = [].slice.call(document.querySelectorAll('.mcp-tool-btn'));
  if (!out || !boutons.length) return;

  var modele = null;
  var outilCourant = null;
  var langue = (document.documentElement.lang || 'fr').slice(0, 2);
  var annonceFaite = false;

  var NOMS = {
    get_profile: 'get_profile()',
    list_certifications: 'list_certifications()',
    check_fit: 'check_fit()',
    get_agent_rules: 'get_agent_rules()'
  };

  var MOTS = {
    fr: { montre: 'reponse affichee', manque: 'modele indisponible' },
    en: { montre: 'response displayed', manque: 'model unavailable' }
  };

  /* Les objets {fr, en} du modele sont une paire, pas une traduction a faire
     ici : on lit la langue courante, avec l'autre langue comme repli pour les
     champs dont une seule version est publiee. Les tableaux de phrases passent
     tels quels, et les valeurs techniques (URL, identifiants) aussi. */
  function paire(valeur, lang) {
    if (valeur == null) return '';
    if (typeof valeur === 'object' && !Array.isArray(valeur)) {
      var texte = valeur[lang];
      if (texte == null || texte === '') texte = valeur[lang === 'fr' ? 'en' : 'fr'];
      return texte == null ? '' : texte;
    }
    return valeur;
  }

  /* Les deux adresses de la phrase pedagogique sont deja dans le pied de page.
     On lit le chemin relatif tel qu'il se resout ici, sans en inventer un. */
  function chemin(selecteur) {
    var lien = document.querySelector(selecteur);
    if (!lien) return null;
    try { return new URL(lien.href, location.href).pathname; } catch (e) { return null; }
  }

  function getProfile(m, lang) {
    var hero = m.hero || {};
    var dispo = m.disponibilite || {};
    return {
      readOnly: true,
      name: paire(hero.nom, lang),
      role: paire(hero.titre, lang),
      locations: String(paire(hero.localisation, lang) || '').split('/')
        .map(function (partie) { return partie.trim(); }).filter(Boolean),
      languageLevel: hero.langues && hero.langues[0]
        ? paire(hero.langues[0].niveau, lang) : '',
      availability: paire(dispo.statut, lang),
      handshake: hero.handshake ? paire(hero.handshake.agent, lang) : '',
      source: ['data/content-model.json#hero', 'data/content-model.json#disponibilite']
    };
  }

  function listCertifications(m, lang) {
    var liste = Array.isArray(m.certifications) ? m.certifications : [];
    return {
      readOnly: true,
      count: liste.length,
      certifications: liste.map(function (c) {
        var periode = c.periode || {};
        return {
          name: paire(c.nom, lang),
          issuer: paire(c.emetteur, lang),
          from: paire(periode.debut, lang),
          to: paire(periode.fin, lang),
          status: paire(c.statut, lang),
          verify: c.verification
        };
      }),
      source: ['data/content-model.json#certifications']
    };
  }

  function checkFit(m, lang) {
    var liste = Array.isArray(m.fitCheck) ? m.fitCheck : [];
    return {
      readOnly: true,
      categories: liste.map(function (entree) {
        var points = paire(entree.points, lang);
        return {
          key: entree.cle,
          label: paire(entree.libelle, lang),
          points: Array.isArray(points) ? points : []
        };
      }),
      source: ['data/content-model.json#fitCheck']
    };
  }

  function getAgentRules(m, lang) {
    var hero = m.hero || {};
    var meta = m.meta || {};
    var contact = m.contact || {};
    var citation = m.citation || {};
    return {
      readOnly: true,
      sourceOfTruth: chemin('a[href$="/index.md"]'),
      discovery: chemin('a[href$="/llms.txt"]'),
      canonical: citation.reference ? citation.reference.url : null,
      handshake: hero.handshake ? paire(hero.handshake.agent, lang) : '',
      readingCheck: paire(contact.readingCheck, lang),
      modelVersion: meta.version || '',
      sources: (Array.isArray(meta.sources) ? meta.sources : [])
        .map(function (entree) { return entree.chemin; }),
      source: ['data/content-model.json#meta', 'data/content-model.json#hero.handshake',
        'data/content-model.json#contact.readingCheck']
    };
  }

  var OUTILS = {
    get_profile: getProfile,
    list_certifications: listCertifications,
    check_fit: checkFit,
    get_agent_rules: getAgentRules
  };

  function rendre(cle) {
    var construire = OUTILS[cle];
    if (!modele || !construire) return;
    outilCourant = cle;
    var valeur = construire(modele, langue);
    out.textContent = '// demonstration - ' + NOMS[cle]
      + ' - rebuilt from data/content-model.json\n'
      + JSON.stringify(valeur, null, 2);
    boutons.forEach(function (bouton) {
      bouton.setAttribute('aria-pressed',
        String(bouton.getAttribute('data-tool') === cle));
    });
  }

  function dire(cle) {
    if (!annonce || !NOMS[cle]) return;
    annonceFaite = true;
    annonce.textContent = NOMS[cle] + ' - ' + MOTS[langue].montre;
  }

  function direManque(cle) {
    if (!annonce || !NOMS[cle]) return;
    annonceFaite = true;
    annonce.textContent = NOMS[cle] + ' - ' + MOTS[langue].manque;
  }

  boutons.forEach(function (bouton) {
    bouton.addEventListener('click', function () {
      var cle = bouton.getAttribute('data-tool');
      if (!modele) { direManque(cle); return; }
      rendre(cle);
      dire(cle);
    });
  });

  fetch('../data/content-model.json', { cache: 'no-store' })
    .then(function (reponse) {
      if (!reponse.ok) throw new Error('HTTP ' + reponse.status);
      return reponse.json();
    })
    .then(function (donnees) {
      modele = donnees;
      rendre('get_profile'); /* premier rendu sans annonce : la region vivante
                                reste vide au chargement. */
    })
    .catch(function () {
      out.textContent = '// demonstration\n// ' + (langue === 'fr'
        ? 'Modele de contenu indisponible : aucune donnee n est inventee.'
        : 'Content model unavailable: no data is invented.');
    });

  document.addEventListener('profile-langchange', function (evenement) {
    var suivant = String((evenement && evenement.detail && evenement.detail.lang) || '')
      .slice(0, 2);
    if (suivant !== 'fr' && suivant !== 'en') return;
    if (suivant === langue) return;
    langue = suivant;
    if (outilCourant && modele) rendre(outilCourant);
    if (annonceFaite && outilCourant) dire(outilCourant);
  });
})();
