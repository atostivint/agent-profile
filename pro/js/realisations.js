/* Module realisations (#96) : la section 04 est peinte depuis
   data/content-model.json, champ projetsPhares[]. Ce fichier n'ajoute aucun
   fait : il ne fait que lire le modele et poser des cartes, puis une fenetre
   FUI avec le texte complet. Le diagramme n'apparait que si le modele porte
   un chemin : rien n'est invente, aucun SVG n'est genere ici.

   Pas de slot, pas de pro:module-ready : comme #95, ce module vit dans le flux
   de sa section. Rejouer le fichier ne change rien, grace au garde pose sur la
   section des la premiere passe. Sans JS, le ul.cases statique reste lisible. */

(function () {
  'use strict';

  var section = document.getElementById('realisations');
  if (!section) { return; }
  var cases = section.querySelector('ul.cases');
  if (!cases || section.dataset.rlPret === '1') { return; }
  section.dataset.rlPret = '1';

  var racine = document.documentElement;
  var grille = null;
  var voile = null;
  var dialogue = null;
  var corps = null;
  var figure = null;
  var image = null;
  var fermerBouton = null;
  var declencheur = null;
  var ouvert = false;
  var entrees = [];
  /* #155 : le controleur de drag du dialogue, pose dans installer() par le
     helper de pro.js (charge avant ce module en defer). Null si pro.js est
     absent : le dialogue garde alors son comportement d'avant. */
  var dragDialogue = null;

  /* Apercu des cartes : six tags au plus, le reste se lit dans la fenetre.
     Le compte est deduit du modele, aucune etiquette n'est inventee. */
  var TAG_MAX_CARTE = 6;

  var MOTS = {
    fr: { ouvrir: 'Ouvrir la fiche \u2192', fermer: 'Fermer', demander: 'À demander' },
    en: { ouvrir: 'Open details \u2192', fermer: 'Close', demander: 'Ask me about' }
  };

  function langue() { return racine.lang === 'en' ? 'en' : 'fr'; }
  function mot(cle) { return MOTS[langue()][cle]; }

  function texteLang(paire, lang) {
    if (paire == null) { return ''; }
    if (typeof paire === 'string' || typeof paire === 'number') { return String(paire); }
    var v = paire[lang];
    if (Array.isArray(v)) { return v.join(' '); }
    if (v != null && v !== '') { return String(v); }
    return '';
  }

  function valeur(paire) {
    if (paire == null) { return ''; }
    if (typeof paire !== 'object') { return String(paire); }
    var v = paire[langue()];
    if (v == null || v === '') { v = paire.en || paire.fr || ''; }
    return Array.isArray(v) ? v.join(' ') : String(v);
  }

  function liste(paire) {
    if (paire == null) { return []; }
    if (typeof paire === 'string') { return [paire]; }
    var v = paire[langue()];
    if (v == null || (Array.isArray(v) && !v.length)) { v = paire.en || paire.fr || []; }
    return Array.isArray(v) ? v.filter(function (x) { return !!x; }) : (v ? [String(v)] : []);
  }

  /* Une paire de spans : la feuille de garde de la page choisit la langue, y
     compris quand le dialogue est deja ouvert au moment de la bascule. */
  function bi(paire, cls, tag) {
    var el = document.createElement(tag || 'span');
    if (cls) { el.className = cls; }
    ['fr', 'en'].forEach(function (lang) {
      var s = document.createElement('span');
      s.className = 'l-' + lang;
      s.setAttribute('lang', lang);
      s.textContent = texteLang(paire, lang);
      el.appendChild(s);
    });
    return el;
  }

  function baseDuSite() {
    return location.pathname.indexOf('/pro/') >= 0
      ? new URL('../', location.href)
      : new URL('./', location.href);
  }

  function cheminDuModele(chemin) {
    try { return new URL(String(chemin).replace(/^\.\//, ''), baseDuSite()).href; }
    catch (e) { return ''; }
  }

  function element(tag, cls, texte) {
    var el = document.createElement(tag);
    if (cls) { el.className = cls; }
    if (texte != null) { el.textContent = texte; }
    return el;
  }

  function dessinerTags(conteneur, entree, limite) {
    conteneur.textContent = '';
    var tags = liste(entree.tags);
    var visibles = tags.length;
    /* #312 : pas de pastille orpheline "+1" quand il ne reste qu'un seul tag
       au-dela de la limite : on affiche alors le tag au lieu du compteur. */
    if (limite && tags.length > limite + 1) { visibles = limite; }
    for (var i = 0; i < visibles; i += 1) {
      conteneur.appendChild(element('span', 'rl-tag', String(tags[i])));
    }
    if (visibles < tags.length) {
      /* Seul l'apercu tronque : la fenetre detaillee recoit toujours tout. */
      conteneur.appendChild(element('span', 'rl-tag rl-tag-plus', '+' + (tags.length - visibles)));
    }
  }

  function creerCarte(entree) {
    var carte = element('article', 'rl-card');
    carte.setAttribute('role', 'button');
    carte.setAttribute('tabindex', '0');
    carte.setAttribute('aria-haspopup', 'dialog');
    carte.dataset.rlId = entree.id;

    var haut = element('div', 'rl-top');
    haut.appendChild(bi(entree.organisation, 'rl-org'));
    haut.appendChild(bi(entree.periode, 'rl-period'));

    var tags = element('div', 'rl-tags');
    var indice = entrees.indexOf(entree);
    carte._rlTags = tags;
    carte._rlEntree = entree;

    carte.appendChild(haut);
    carte.appendChild(bi(entree.titre, 'rl-title', 'h3'));
    carte.appendChild(bi(entree.impact, 'rl-impact', 'p'));
    carte.appendChild(bi(entree.role, 'rl-resume', 'p'));
    carte.appendChild(tags);
    carte.appendChild(bi({ fr: MOTS.fr.ouvrir, en: MOTS.en.ouvrir }, 'rl-hint'));
    dessinerTags(tags, entree, TAG_MAX_CARTE);
    return carte;
  }

  function ajouterBloc(titre, paire, copieDepuisAnglais) {
    if (paire == null) { return; }
    var fr = Array.isArray(paire.fr) ? paire.fr : (paire.fr ? [String(paire.fr)] : []);
    var en = Array.isArray(paire.en) ? paire.en : (paire.en ? [String(paire.en)] : []);
    var n = Math.max(fr.length, en.length);
    if (!n) { return; }
    /* Un champ que le modele declare copie depuis l'anglais suit la meme
       regle que la page : il ne se lit qu'en anglais. */
    var bloc = element('div', copieDepuisAnglais ? 'rl-copy en-only' : 'rl-copy');
    if (titre) { bloc.appendChild(bi(titre, 'rl-section-title')); }
    var ul = element('ul');
    for (var i = 0; i < n; i += 1) {
      var li = element('li');
      if (copieDepuisAnglais) { li.textContent = String(en[i] || fr[i] || ''); }
      else { li.appendChild(bi({ fr: fr[i] || '', en: en[i] || fr[i] || '' })); }
      ul.appendChild(li);
    }
    bloc.appendChild(ul);
    corps.appendChild(bloc);
  }

  function remplirDialogue(entree) {
    corps.textContent = '';
    var titre = bi(entree.titre, 'rl-dialog-title', 'h3');
    titre.id = 'rl-titre-dialogue';
    dialogue.setAttribute('aria-labelledby', titre.id);
    corps.appendChild(titre);

    var haut = element('div', 'rl-top');
    haut.appendChild(bi(entree.organisation, 'rl-org'));
    haut.appendChild(bi(entree.periode, 'rl-period'));
    corps.appendChild(haut);

    corps.appendChild(bi(entree.impact, 'rl-impact', 'p'));
    corps.appendChild(bi(entree.role, '', 'p'));
    corps.appendChild(bi(entree.resultat, '', 'p'));

    var copies = entree.copieDepuis || [];
    ajouterBloc({ fr: 'Contexte', en: 'Context' }, entree.contexte, copies.indexOf('contexte') >= 0);
    ajouterBloc({ fr: 'Detail', en: 'Detail' }, entree.detail, copies.indexOf('detail') >= 0);
    ajouterBloc({ fr: MOTS.fr.demander, en: MOTS.en.demander }, entree.askMeAbout, copies.indexOf('askMeAbout') >= 0);

    var tags = element('div', 'rl-tags');
    dessinerTags(tags, entree);
    corps.appendChild(tags);
    dialogue._rlTags = tags;
    dialogue._rlEntree = entree;

    /* Le diagramme est optionnel : sans chemin dans le modele, la figure reste
       vide et masquee. Aucun trait, aucune image n'est fabriquee ici. */
    var chemin = typeof entree.diagramme === 'string' ? entree.diagramme.trim() : '';
    var src = chemin ? cheminDuModele(chemin) : '';
    figure.hidden = !src;
    image.removeAttribute('src');
    if (src) { image.setAttribute('src', src); }
  }

  function ouvrir(carte) {
    var entree = carte && carte._rlEntree;
    if (!entree || ouvert) { return; }
    remplirDialogue(entree);
    declencheur = carte;
    ouvert = true;
    voile.hidden = false;
    /* #155 : la position reprise a zero a chaque ouverture. */
    if (dragDialogue) {
      dragDialogue.reinitialiser();
    }
    fermerBouton.focus();
  }

  function fermer() {
    if (!ouvert) { return; }
    ouvert = false;
    voile.hidden = true;
    var retour = declencheur;
    declencheur = null;
    if (retour && typeof retour.focus === 'function') { retour.focus(); }
  }

  function relireTags() {
    if (grille) {
      [...grille.querySelectorAll('.rl-card')].forEach(function (carte) {
        if (carte._rlTags && carte._rlEntree) { dessinerTags(carte._rlTags, carte._rlEntree, TAG_MAX_CARTE); }
      });
    }
    if (ouvert && dialogue._rlTags && dialogue._rlEntree) {
      dessinerTags(dialogue._rlTags, dialogue._rlEntree);
    }
  }

  function installer() {
    grille = element('div', 'rl-grid');
    entrees.forEach(function (entree) { grille.appendChild(creerCarte(entree)); });
    cases.parentNode.insertBefore(grille, cases.nextSibling);
    section.classList.add('rl-on');

    voile = element('div', 'rl-veil');
    voile.hidden = true;
    dialogue = element('div', 'rl-dialog');
    dialogue.setAttribute('role', 'dialog');
    dialogue.setAttribute('aria-modal', 'true');
    var cadre = element('div', 'rl-frame');
    cadre.setAttribute('aria-hidden', 'true');
    ['tl', 'tr', 'bl', 'br'].forEach(function (coin) {
      var c = element('span', 'rl-corner rl-' + coin);
      cadre.appendChild(c);
    });
    dialogue.appendChild(cadre);

    var tete = element('div', 'rl-dialog-head');
    var zoneTitre = element('div');
    tete.appendChild(zoneTitre);
    fermerBouton = element('button', 'rl-close');
    fermerBouton.type = 'button';
    fermerBouton.appendChild(element('span', '', String.fromCodePoint(0x00D7)));
    fermerBouton.appendChild(bi({ fr: MOTS.fr.fermer, en: MOTS.en.fermer }));
    fermerBouton.addEventListener('click', fermer);
    tete.appendChild(fermerBouton);

    corps = element('div', 'rl-body');
    figure = element('figure', 'rl-diagram');
    figure.hidden = true;
    image = element('img');
    image.alt = '';
    figure.appendChild(image);

    /* Seul ce corps defile. Le dialogue reste une boite non scrollable, avec
       le cadre des equerres : plus de double barre sur Windows. */
    var defilement = element('div', 'rl-scroll');
    defilement.appendChild(corps);
    defilement.appendChild(figure);
    dialogue.appendChild(tete);
    dialogue.appendChild(defilement);
    voile.appendChild(dialogue);
    document.body.appendChild(voile);

    /* #155 : le dialogue se deplace en attrapant sa tete, la bande qui porte
       le bouton fermer, qui tient lieu de barre de titre. Le helper vient de
       pro.js ; sans lui, rien ne change. */
    dragDialogue = window.proFenetreDeplacable
      ? window.proFenetreDeplacable(dialogue, tete)
      : null;

    grille.addEventListener('click', function (ev) {
      var carte = ev.target && typeof ev.target.closest === 'function' ? ev.target.closest('.rl-card') : null;
      if (carte) { ouvrir(carte); }
    });
    grille.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') { return; }
      var carte = ev.target && typeof ev.target.closest === 'function' ? ev.target.closest('.rl-card') : null;
      if (!carte) { return; }
      ev.preventDefault();
      ouvrir(carte);
    });

    voile.addEventListener('click', function (ev) {
      if (ev.target === voile) { fermer(); }
    });
    document.addEventListener('keydown', function (ev) {
      if (!ouvert) { return; }
      if (ev.key === 'Escape') { fermer(); return; }
      if (ev.key === 'Tab') {
        /* Le dialogue n'a qu'un element actif, le bouton de fermeture. */
        ev.preventDefault();
        fermerBouton.focus();
      }
    });
  }

  var derniereLangue = langue();
  function changementLangue() {
    if (langue() === derniereLangue) { return; }
    derniereLangue = langue();
    relireTags();
  }
  document.addEventListener('profile-langchange', changementLangue);
  if (window.MutationObserver) {
    new window.MutationObserver(changementLangue).observe(racine, {
      attributes: true, attributeFilter: ['lang']
    });
  }

  /* Le modele est publie sur la section pour le outil WebMCP : une entree
     ajoutee a projetsPhares[] alimente la page et le outil sans autre liste. */
  fetch('data/content-model.json', { cache: 'no-store' })
    .then(function (rep) { return rep.ok ? rep.json() : null; })
    .then(function (donnees) {
      var liste = donnees && Array.isArray(donnees.projetsPhares) ? donnees.projetsPhares : [];
      if (!liste.length) { return; }
      entrees = liste;
      section._rlModel = liste;
      installer();
    })
    .catch(function () { /* file:// ou hors ligne : le ul.cases statique reste. */ });
})();
