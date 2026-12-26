
/* Module competences (#95) : l'inventaire complet est deja dans la page, ecrit
   a partir de data/content-model.json en lecture seule. Ce script n'ajoute
   aucune competence et aucune definition : il ne fait que filtrer, replier,
   poser l'infobox sur les puces documentees et suivre la bascule de langue.

   Pas de slot, pas de pro:module-ready : ce module vit dans le flux de la
   section #competences, comme une page, et n'est pas un module de slot. Rejouer
   ce fichier ne change rien, grace au garde pose sur la table. */

(function () {
  'use strict';

  var section = document.getElementById('competences');
  if (!section) { return; }
  var table = document.getElementById('cp-table');
  var recherche = document.getElementById('cp-search');
  var bouton = document.getElementById('cp-toggle');
  var carte = document.getElementById('cp-tipcard');
  var live = section.querySelector('.cp-live');
  if (!table || !recherche || !bouton || !carte) { return; }
  if (table.dataset.pret === '1') { return; }
  table.dataset.pret = '1';

  var racine = document.documentElement;

  /* Les seules phrases ecrites par ce script : des mots d'interface, jamais
     un fait sur la personne. */
  var MOTS = {
    fr: {
      filtrer: 'Filtrer (AWS, Terraform, RAG)',
      replier: 'Replier',
      afficher: 'Afficher tout',
      affichees: 'compétences affichées',
      une: 'compétence affichée',
      dans: 'dans',
      categories: 'catégories'
    },
    en: {
      filtrer: 'Filter (AWS, Terraform, RAG)',
      replier: 'Collapse',
      afficher: 'Show all',
      affichees: 'skills shown',
      une: 'skill shown',
      dans: 'in',
      categories: 'categories'
    }
  };

  /* #147 : les categories AWS, Azure et GCP troquent l'icone Phosphor generique
     du HTML statique contre leur vrai logo officiel. Le script ne remplace que
     le noeud svg : aucun texte n'est ecrit, le nom de la categorie reste celui
     de la page, et sans JavaScript le HTML statique est intact. AWS reuse le
     SVG officiel deja present dans le depot (pro/visuels/, carte #134, section
     08) ; Azure et GCP viennent des SVG officiels ajoutes dans pro/img/ par
     cette meme carte. #164 : les trois sont peints par masque CSS dans
     competences.css, le fichier SVG officiel servant de masque et le fond
     prenant currentColor (l'accent de la colonne) : les tracés officiels sont
     conserves tels quels, seuls leurs couleurs vives disparaissent. Le garde
     dataset rend le remplacement idempotent si le fichier est rejoue. */
  var LOGOS = {
    'AWS': { classe: 'cp-logo-aws' },
    'Azure': { classe: 'cp-logo-azure' },
    'GCP': { classe: 'cp-logo-gcp' }
  };

  function langue() { return racine.lang === 'en' ? 'en' : 'fr'; }
  function mot(cle) { return MOTS[langue()][cle]; }

  /* Le texte d'une paire de spans dans la langue courante, lu dans les deux
     noeuds plutot que dans le texte peint, donc independant de la feuille. */
  function textePaire(el) {
    if (!el) { return ''; }
    var voulu = langue() === 'en' ? '.l-en' : '.l-fr';
    var span = el.querySelector(voulu);
    if (span) { return (span.textContent || '').trim(); }
    return (el.textContent || '').trim();
  }

  function norm(s) {
    return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/\s+/g, ' ').trim();
  }

  /* #147 : une categorie reconnue par le texte de son span .l-fr (lu dans le
     noeud, pas dans le texte peint, donc stable quand la langue bascule)
     recoit son logo officiel a la place de l'icone du HTML statique. L'element
     neuf garde la classe .cp-cat-ico : l'alignement du milieu (#128), le
     passage a gauche sur mobile et la boite de 20 px (#133) viennent de la
     feuille, qui ne fait que suivre le rapport de chaque logo. #164 : le logo
     est un span peint par masque (SVG officiel en masque, fond currentColor),
     donc monochrome comme les autres icones de la colonne ; il est decoratif
     (aria-hidden), le nom de la categorie est deja ecrit a cote. */
  function poserLogos() {
    var categories = table.querySelectorAll('.cp-cat');
    for (var i = 0; i < categories.length; i += 1) {
      var cat = categories[i];
      if (cat.dataset.logoPose === '1') { continue; }
      var etiquette = cat.querySelector('.l-fr');
      var nom = etiquette ? (etiquette.textContent || '').trim() : '';
      var logo = LOGOS[nom];
      if (!logo) { continue; }
      var ancienne = cat.querySelector('.cp-cat-ico');
      if (!ancienne) { continue; }
      var neuf = document.createElement('span');
      neuf.className = 'cp-cat-ico ' + logo.classe;
      neuf.setAttribute('aria-hidden', 'true');
      cat.replaceChild(neuf, ancienne);
      cat.dataset.logoPose = '1';
    }
  }

  /* #106 : l'inventaire est ouvert directement sur le fond, sous le simple
     filet de la barre. Aucun cadre ajoute par le script : la barre et la table
     sont deja la, dans .cp-root, ecrites dans le HTML statique. */

  var totalItems = table.querySelectorAll('.cp-item').length;
  var ouvert = false;
  table.hidden = true;
  var dernierFiltre = '';
  var courant = null;
  var epingle = null;

  function ecrireBouton() {
    bouton.textContent = ouvert ? mot('replier') : (mot('afficher') + ' (' + totalItems + ')');
    bouton.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
  }

  /* Le filtre est instantane : il ne touche que des classes sur les elements
     de la table, jamais le texte ni les definitions. Les deux langues et le
     nom de la categorie sont dans data-q, ecrit a la generation du HTML. */
  function filtrer() {
    var terme = norm(recherche.value || '');
    var visibles = 0;
    var items = table.querySelectorAll('.cp-item');
    for (var i = 0; i < items.length; i += 1) {
      var item = items[i];
      var montre = !terme || (item.dataset.q || '').indexOf(terme) !== -1;
      item.classList.toggle('cp-cache', !montre);
      if (montre) { visibles += 1; }
    }
    var lignes = table.querySelectorAll('.cp-row');
    var lignesVisibles = 0;
    for (var j = 0; j < lignes.length; j += 1) {
      var ligne = lignes[j];
      var reste = ligne.querySelector('.cp-item:not(.cp-cache)');
      ligne.classList.toggle('cp-cache', !reste);
      if (reste) { lignesVisibles += 1; }
    }
    /* Annonce apres chaque filtrage, y compris quand on efface le champ :
       le compteur doit toujours dire ce qui est a l'ecran, pas le geste
       precedent. Au chargement aucun filtre n'a eu lieu, donc rien n'est dit. */
    if (ouvert && live && (terme || dernierFiltre)) {
      var phrase = visibles + ' ' + mot(visibles > 1 ? 'affichees' : 'une');
      if (!terme) { phrase += ' ' + mot('dans') + ' ' + lignesVisibles + ' ' + mot('categories'); }
      if (phrase !== dernierFiltre) { live.textContent = phrase; dernierFiltre = phrase; }
    }
    if (courant && courant.classList.contains('cp-cache')) { cacher(); }
  }

  /* L'infobox : nom de la puce et definition, dans la langue courante. Elle
     s'ouvre vers le bas sur les rangees du haut, et se referme au scroll. */
  function placer(chip) {
    var r = chip.getBoundingClientRect();
    var vw = racine.clientWidth || window.innerWidth;
    var vh = racine.clientHeight || window.innerHeight;
    var marge = 12;
    var largeur = carte.offsetWidth;
    var hauteur = carte.offsetHeight;
    var gauche = Math.max(marge, Math.min(r.left, vw - largeur - marge));
    var haut = r.bottom + 8;
    if (haut + hauteur > vh - marge) { haut = r.top - hauteur - 8; }
    if (haut < marge) { haut = marge; }
    if (haut + hauteur > vh - marge) { haut = Math.max(marge, vh - hauteur - marge); }
    carte.style.left = Math.round(gauche) + 'px';
    carte.style.top = Math.round(haut) + 'px';
  }

  function montrer(chip) {
    var item = chip.parentNode;
    var bulle = item ? item.querySelector('.cp-tip') : null;
    var nom = section.querySelector('.cp-tipcard-nom');
    var dit = section.querySelector('.cp-tipcard-dit');
    var explication = textePaire(bulle);
    if (nom) { nom.textContent = textePaire(chip); }
    if (dit) { dit.textContent = explication; }
    carte.classList.toggle('cp-tipcard-vide', !explication);
    carte.hidden = false;
    if (courant && courant !== chip) { courant.classList.remove('is-lu'); }
    chip.classList.add('is-lu');
    courant = chip;
    placer(chip);
  }

  function cacher() {
    epingle = null;
    if (carte.hidden) { return; }
    carte.hidden = true;
    if (courant) { courant.classList.remove('is-lu'); }
    courant = null;
  }

  function relire() {
    recherche.placeholder = mot('filtrer');
    ecrireBouton();
    if (live && dernierFiltre) { filtrer(); }
    if (!carte.hidden && courant) { montrer(courant); }
  }

  bouton.addEventListener('click', function () {
    ouvert = !ouvert;
    table.hidden = !ouvert;
    ecrireBouton();
    if (ouvert && recherche.value) {
      recherche.value = '';
      filtrer();
    } else if (!ouvert) {
      cacher();
    }
  });

  recherche.addEventListener('input', function () {
    var terme = norm(recherche.value || '');
    if (terme && !ouvert) {
      ouvert = true;
      table.hidden = false;
      ecrireBouton();
    }
    filtrer();
  });

  table.addEventListener('pointerover', function (ev) {
    if (!ev.target || typeof ev.target.closest !== 'function') { return; }
    if (ev.target.closest('.cp-chip-plain')) { cacher(); }
  });

  table.addEventListener('pointerenter', function (ev) {
    var chip = ev.target && typeof ev.target.closest === 'function'
      ? ev.target.closest('.cp-chip-doc') : null;
    if (chip) { montrer(chip); }
  }, true);

  table.addEventListener('pointerleave', function (ev) {
    var chip = ev.target && typeof ev.target.closest === 'function'
      ? ev.target.closest('.cp-chip-doc') : null;
    if (chip && courant === chip && epingle !== chip) { cacher(); }
  }, true);

  table.addEventListener('focusin', function (ev) {
    var chip = ev.target && typeof ev.target.closest === 'function'
      ? ev.target.closest('.cp-chip-doc') : null;
    if (chip) { montrer(chip); }
  });

  table.addEventListener('focusout', function (ev) {
    var chip = ev.target && typeof ev.target.closest === 'function'
      ? ev.target.closest('.cp-chip-doc') : null;
    if (chip && courant === chip && epingle !== chip) { cacher(); }
  });

  /* #314 : un tap (ou un Enter au clavier) bascule la carte. Le pointeur
     et le focus l ouvrent au passage sans l epingler ; le clic l epingle,
     et un second clic sur la meme puce la referme. */
  table.addEventListener('click', function (ev) {
    var chip = ev.target && typeof ev.target.closest === 'function'
      ? ev.target.closest('.cp-chip-doc') : null;
    if (!chip) { return; }
    if (courant === chip && epingle === chip && !carte.hidden) { cacher(); return; }
    montrer(chip);
    epingle = chip;
  });

  document.addEventListener('pointerdown', function (ev) {
    if (carte.hidden) { return; }
    if (ev.target && typeof ev.target.closest === 'function' && ev.target.closest('.cp-chip-doc')) { return; }
    cacher();
  }, true);

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') { cacher(); }
  });

  window.addEventListener('scroll', cacher, true);
  window.addEventListener('scrollend', cacher, true);
  window.addEventListener('resize', cacher);

  var derniereLangue = langue();
  function changementLangue() {
    if (langue() === derniereLangue) { return; }
    derniereLangue = langue();
    relire();
  }
  document.addEventListener('profile-langchange', changementLangue);
  if (window.MutationObserver) {
    new window.MutationObserver(changementLangue).observe(racine, {
      attributes: true, attributeFilter: ['lang']
    });
  }

  poserLogos();
  relire();
})();
