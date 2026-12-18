/* Sous-page /pro/ia.html : la carte WebMCP a prompt copiable (carte #121),
   puis les quatre boutons de la sandbox WebMCP.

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

  /* ---------------------------------------- carte WebMCP (carte #121) */

  /* La carte porte le prompt en clair, dans les deux langues : le texte
     copie est celui que la personne voit, lu dans la page, pas une chaine
     cachee du script. La langue du document choisit la paire, comme partout
     sur la page, et l'annonce suit la meme langue. La copie reprend le
     mecanisme de pro.js : navigator.clipboard d'abord, puis une zone de
     texte selectionnee et document.execCommand('copy'). */
  var promptCarte = document.getElementById('webmcp-prompt');
  var boutonCarte = document.getElementById('webmcp-copie');
  var annonceCarte = document.getElementById('webmcp-annonce');

  if (promptCarte && boutonCarte) {
    var langueCarte = (document.documentElement.lang || 'fr').slice(0, 2) === 'en' ? 'en' : 'fr';
    var etatCarte = '';
    var minuteurCarte = 0;
    var copieCarteEnCours = false;

    var MOTS_CARTE = {
      fr: { copie: 'prompt copie', echec: 'copie impossible ici' },
      en: { copie: 'prompt copied', echec: 'cannot copy here' }
    };

    function textePromptCarte() {
      var paire = promptCarte.querySelector(langueCarte === 'en' ? '.l-en' : '.l-fr');
      if (!paire) { return ''; }
      /* Le fichier est en CRLF : le presse-papiers recoit du LF, comme la
         chaine que pro.js copie sur index.html (racine). */
      return paire.textContent.replace(/\r\n/g, '\n').replace(/^\s+|\s+$/g, '');
    }

    function annonceCarteTexte() {
      if (!annonceCarte || !etatCarte) { return; }
      annonceCarte.textContent = MOTS_CARTE[langueCarte][etatCarte === 'copie' ? 'copie' : 'echec'];
    }

    function peindreEtatCarte(etat) {
      etatCarte = etat;
      boutonCarte.classList.toggle('is-copie', etat === 'copie');
      boutonCarte.classList.toggle('is-echec', etat === 'echec');
      annonceCarteTexte();
    }

    function repliSelectionCarte(texte) {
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

    function ecrirePressePapierCarte(texte) {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        return navigator.clipboard.writeText(texte).catch(function () {
          return repliSelectionCarte(texte);
        });
      }
      return repliSelectionCarte(texte);
    }

    boutonCarte.addEventListener('click', function () {
      if (copieCarteEnCours) { return; }
      copieCarteEnCours = true;
      ecrirePressePapierCarte(textePromptCarte())
        .then(function () {
          copieCarteEnCours = false;
          peindreEtatCarte('copie');
          /* Le succes est un retour court : deux secondes, puis le libelle
             normal revient. L'annonce, elle, reste, et la bascule de langue
             la reecrit. */
          if (minuteurCarte) { window.clearTimeout(minuteurCarte); }
          minuteurCarte = window.setTimeout(function () {
            boutonCarte.classList.remove('is-copie', 'is-echec');
          }, 2000);
        })
        .catch(function () {
          copieCarteEnCours = false;
          peindreEtatCarte('echec');
        });
    });

    /* profile-langchange tombe a chaque application de la langue, init et
       clic sur la langue active compris : l'auditeur compare avant d'agir,
       et ne reecrit l'annonce que si une a deja eu lieu. */
    document.addEventListener('profile-langchange', function (ev) {
      var suivante = String((ev && ev.detail && ev.detail.lang) || '').slice(0, 2);
      if (suivante !== 'fr' && suivante !== 'en') { return; }
      if (suivante === langueCarte) { return; }
      langueCarte = suivante;
      annonceCarteTexte();
    });
  }

  /* ---------------------------------------- sandbox WebMCP (carte #87) */

  var out = document.getElementById('sandbox-out');
  var annonce = document.getElementById('sandbox-annonce');
  /* Le selecteur exige data-tool : le bouton de copie de la carte WebMCP
     (#121) reutilise la classe .mcp-tool-btn pour son dessin, mais ce n'est
     pas un outil de la sandbox. Sans le filtre, rendre() lui poserait un
     aria-pressed parasite, invalide sur un bouton qui n'est pas une bascule
     (revue #121, constat mineur). */
  var boutons = [].slice.call(document.querySelectorAll('.mcp-tool-btn[data-tool]'));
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
