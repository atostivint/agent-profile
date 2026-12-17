/* Module timeline : frise Parcours verticale. Carte #32, et elle seule.
   Slot : #slot-timeline. Charge par pro/index.html en defer, apres pro.js.

   Les entrees viennent du document : le <ol class="timeline"> des emplois et le
   <ul class="timeline-form"> des formations de la section #parcours. Le module
   les lit, dessine la frise dans son slot, puis retire les deux listes de
   l'affichage en leur posant une classe (voir timeline.css) : sans ce fichier,
   rien n'est masque et la section reste la version d'origine, complete.

   Aucun texte n'est ecrit ici et aucune donnee n'est inventee : chaque intitule
   et chaque date est lu dans la liste source, dans les deux langues, et rendu
   par paires .fr-fr / .fr-en que timeline.css affiche selon data-lang. Les
   classes .l-fr / .l-en du document ne sont ni lues par la feuille ni stylees
   par elle : le masquage de langue reste au garde-fou inline.

   Le module ne lit et ne modifie que son slot et la section qui le porte, et
   sort sans bruit si l'un des deux manque.

   Depuis la carte #65, la frise publie aussi ce que le vivier de competences
   (#39) a besoin de savoir, et rien de plus : une accroche vide par etape
   (div.fr-puces, dans le corps de l'etape), et l'identite de l'etape
   (data-etape="<id>", l'id que data/content-model.json porte pour cette entree).
   Le vivier ecrit ses puces dans l'accroche de l'etape que son id nomme, au lieu
   de deduire la correspondance par l'ordre du document. L'identite n'est
   publiee que si l'appariement entre le document et le modele est exact ; sinon
   aucune etape n'est nommee, et le vivier, en echec ferme, n'ecrit rien. */
(function () {
  'use strict';

  var slot = document.getElementById('slot-timeline');
  var section = document.getElementById('parcours');
  if (!slot || !section) {
    return;
  }

  /* Rejouer ce fichier ne doit rien faire. Un second passage relirait les deux
     listes sources, encore la dans le document, et peindrait une deuxieme frise
     dans le meme slot : deux racines, un evenement de plus, une page plus haute
     de 518 px. La garde est la meme que celle de domains.js, et pro/MODULES.md
     demande l idempotence a chaque module. Mesure par la porte de #42
     (tests/pro-gate.mjs, controle idempotence) sur ce fichier precis. */
  if (slot.querySelector('.fr-frise')) {
    return;
  }

  var SOURCE_OFF = 'fr-source-off';
  var expListe = section.querySelector('ol.timeline');
  var formListe = section.querySelector('ul.timeline-form');
  var sousTitre = section.querySelector('.sub-title');
  /* Le libelle du sous-titre est lu ici, avant que la frise ne le retire de
     l'affichage : c'est le seul texte du document qui nomme les diplomes, et il
     resservira de repere lu sur leurs deux entrees. */
  var etiquetteFormation = null;

  /* ------------------------------------------------------- lire le document */

  function net(texte) {
    return (texte || '').replace(/\s+/g, ' ').trim();
  }

  /* Un bloc a deux langues, lu dans le DOM : la paire .l-fr / .l-en quand elle
     existe, le texte entier sinon (un poste qui s'ecrit pareil dans les deux
     langues n'a pas de paire). Aucune phrase n'est ecrite ici. */
  function paire(bloc) {
    if (!bloc) {
      return { fr: '', en: '' };
    }
    var fr = bloc.querySelector('.l-fr');
    var en = bloc.querySelector('.l-en');
    var entier = net(bloc.textContent);
    var texteFr = fr ? net(fr.textContent) : entier;
    return {
      fr: texteFr,
      en: en ? net(en.textContent) : texteFr
    };
  }

  function entrees(liste, genre) {
    if (!liste) {
      return [];
    }
    var sortie = [];
    Array.prototype.forEach.call(liste.children, function (item) {
      if (!item.tagName || item.tagName.toLowerCase() !== 'li') {
        return;
      }
      var perimetre = item.querySelector('.tl-scope');
      sortie.push({
        genre: genre,
        date: paire(item.querySelector('.tl-period')),
        titre: paire(item.querySelector('h3')),
        organisation: paire(item.querySelector('.tl-org')),
        perimetre: perimetre ? paire(perimetre) : null
      });
    });
    return sortie;
  }

  /* L'ordre du document est l'ordre de la frise : les emplois puis les
     diplomes, du plus recent au plus ancien. Aucun tri n'est rejoue sur les
     dates, qui sont du texte libre ("nov. 2026 a aujourd'hui") et qu'un tri
     obligerait a reecrire. */
  var etapes = entrees(expListe, 'experience').concat(entrees(formListe, 'formation'));

  if (!etapes.length) {
    return;
  }

  /* ------------------------------------------------------ dessiner la frise */

  function noeud(nom, classe) {
    var el = document.createElement(nom);
    if (classe) {
      el.className = classe;
    }
    return el;
  }

  /* Une paire de langues : deux spans, chacun avec sa langue, et c'est la
     feuille qui choisit. Le texte de la langue inactive est en display: none,
     donc il ne sort ni a l'ecran, ni dans l'arbre d'accessibilite, ni dans la
     recherche dans la page. */
  function paireDeSpans(texte) {
    var enveloppe = noeud('span', 'fr-pair');
    var fr = noeud('span', 'fr-fr');
    fr.lang = 'fr';
    fr.textContent = texte.fr;
    var en = noeud('span', 'fr-en');
    en.lang = 'en';
    en.textContent = texte.en;
    enveloppe.appendChild(fr);
    enveloppe.appendChild(en);
    return enveloppe;
  }

  /* Une date de periode se coupe mal autour de son tiret : selon la largeur de
     la colonne, la ligne peut commencer par "- nov. 2026" ou finir par
     "mai 2025 -" (retours F09/F10). Quand la date porte un tiret, chaque mot
     est pose dans un span insecable et le tiret reste colle au mot qui le
     precede : la coupure ne tombe plus qu'entre deux mots, jamais autour du
     tiret. Le texte n'est ni ecrit ni change : le textContent de l'element
     reste strictement la date lue dans le document, seule la facon dont la
     ligne peut se couper change (la feuille pose white-space: nowrap sur
     .fr-seg, et les segments sont separes par de vrais espaces, ou la coupure
     reste permise). Une date sans tiret ("nov. 2026 a aujourd'hui") se coupe
     deja proprement aux espaces : elle reste un texte simple. */
  function remplirDate(span, texte) {
    if (texte.indexOf('-') === -1) {
      span.textContent = texte;
      return;
    }
    var segments = [];
    texte.split(' ').forEach(function (mot) {
      if (mot === '-' && segments.length) {
        segments[segments.length - 1] += ' -';
      } else {
        segments.push(mot);
      }
    });
    segments.forEach(function (segment, index) {
      if (index) {
        span.appendChild(document.createTextNode(' '));
      }
      var seg = noeud('span', 'fr-seg');
      seg.textContent = segment;
      span.appendChild(seg);
    });
  }

  /* La paire de langues d'une date, remplie segment par segment. */
  function paireDeDates(texte) {
    var enveloppe = noeud('span', 'fr-pair');
    var fr = noeud('span', 'fr-fr');
    fr.lang = 'fr';
    remplirDate(fr, texte.fr);
    var en = noeud('span', 'fr-en');
    en.lang = 'en';
    remplirDate(en, texte.en);
    enveloppe.appendChild(fr);
    enveloppe.appendChild(en);
    return enveloppe;
  }

  /* Le repere de genre : le libelle du sous-titre, dans les deux langues, dans
     un span que la feuille masque a l'oeil sans le retirer de l'arbre. Il est
     place dans l'intitule, donc une navigation par titres l'annonce. */
  function repereMasque(texte) {
    var enveloppe = noeud('span', 'fr-kind');
    var fr = noeud('span', 'fr-kind-fr');
    fr.lang = 'fr';
    fr.textContent = texte.fr;
    var en = noeud('span', 'fr-kind-en');
    en.lang = 'en';
    en.textContent = texte.en;
    enveloppe.appendChild(fr);
    enveloppe.appendChild(en);
    return enveloppe;
  }

  function langue() {
    return document.documentElement.lang === 'en' ? 'en' : 'fr';
  }

  etiquetteFormation = sousTitre ? paire(sousTitre) : null;

  var racine = noeud('div', 'fr-frise');
  racine.setAttribute('data-lang', langue());

  var rail = noeud('div', 'fr-track');
  rail.setAttribute('aria-hidden', 'true');
  var remplissage = noeud('div', 'fr-fill');
  rail.appendChild(remplissage);

  var listeFrise = noeud('ol', 'fr-list');

  /* Les etapes peintes, avec l'entree du document dont chacune sort : c'est ce
     que l'appariement au modele relit plus bas, pour nommer chaque etape. */
  var reperes = [];

  etapes.forEach(function (etape, index) {
    var base = 'fr-etape-' + (index + 1);
    var item = noeud('li', 'fr-step');
    item.setAttribute('data-kind', etape.genre);
    item.setAttribute('data-open', 'false');

    var pastille = noeud('span', 'fr-node');
    pastille.setAttribute('aria-hidden', 'true');

    var date = noeud('p', 'fr-date');
    date.appendChild(paireDeDates(etape.date));

    var corps = noeud('div', 'fr-body');
    var titre = noeud('h3', 'fr-title');

    if (etape.genre === 'formation' && etiquetteFormation) {
      titre.appendChild(repereMasque(etiquetteFormation));
    }

    if (etape.perimetre) {
      /* Le titre entier est le bouton : un seul arret de tabulation par etape,
         un nom accessible qui est le titre, et aria-expanded qui dit l'etat. */
      var bouton = noeud('button', 'fr-toggle');
      bouton.type = 'button';
      bouton.id = base + '-bouton';
      bouton.setAttribute('aria-expanded', 'false');
      bouton.setAttribute('aria-controls', base + '-detail');

      var libelle = noeud('span', 'fr-label');
      libelle.appendChild(paireDeSpans(etape.titre));

      var chevron = noeud('span', 'fr-chev');
      chevron.setAttribute('aria-hidden', 'true');

      bouton.appendChild(libelle);
      bouton.appendChild(chevron);
      titre.appendChild(bouton);
    } else {
      /* Une etape sans perimetre n'a rien a deplier : son titre est un titre,
         pas un bouton qui ne ferait rien. */
      titre.appendChild(paireDeSpans(etape.titre));
    }

    corps.appendChild(titre);

    if (etape.organisation.fr || etape.organisation.en) {
      var organisation = noeud('p', 'fr-org');
      organisation.appendChild(paireDeSpans(etape.organisation));
      corps.appendChild(organisation);
    }

    /* L'accroche du vivier de competences (#39) : une boite vide par etape,
       posee ici avant le detail, a l'endroit ou le vivier insere ses puces. La
       frise n'y ecrit jamais rien : elle ouvre la place, le vivier la remplit.
       Vide, elle ne peint rien du tout (voir timeline.css) et la frise garde
       exactement la hauteur qu'elle avait. */
    corps.appendChild(noeud('div', 'fr-puces'));

    if (etape.perimetre) {
      var detail = noeud('div', 'fr-detail');
      detail.id = base + '-detail';
      var interieur = noeud('div', 'fr-detail-in');
      var perimetre = noeud('p', 'fr-scope');
      perimetre.appendChild(paireDeSpans(etape.perimetre));
      interieur.appendChild(perimetre);
      detail.appendChild(interieur);
      corps.appendChild(detail);
    }

    item.appendChild(pastille);
    item.appendChild(date);
    item.appendChild(corps);
    listeFrise.appendChild(item);
    reperes.push({ item: item, etape: etape });
  });

  racine.appendChild(rail);
  racine.appendChild(listeFrise);
  slot.appendChild(racine);

  /* Les listes d'origine sortent de l'affichage maintenant que la frise les
     reprend. Le sous-titre "Formation" part avec elles, pour deux raisons qui ne
     dependent pas du contenu du jour :

     1. c'etait un h3 de regroupement au meme niveau que les intitules qu'il
        regroupait, donc il n'annotait rien a un niveau a lui, et une navigation
        par titres le comptait comme une entree de plus ;
     2. la frise est une seule colonne chronologique : un titre de regroupement
        y serait un separateur au milieu d'elle, et les deux diplomes sont des
        entrees de cette colonne comme les autres.

     Aujourd'hui les deux diplomes ferment la frise, apres les cinq emplois, et
     le seul millesime qu'ils partagent avec un emploi est 2014-2017, l'emploi
     etant liste en premier. C'est un fait du modele, pas une garantie du
     module : il lit ce que le document lui donne, et une entree ajoutee entre
     les deux rendrait un titre de groupe faux.

     Son texte n'est pas perdu : il devient le repere lu des deux entrees de
     formation (voir repereMasque plus bas). */
  [expListe, formListe, sousTitre].forEach(function (el) {
    if (el) {
      el.classList.add(SOURCE_OFF);
    }
  });

  /* ------------------------------------------------- le rail qui progresse */

  var items = Array.prototype.slice.call(listeFrise.children);
  var frame = 0;

  function borne(ratio) {
    return ratio < 0 ? 0 : (ratio > 1 ? 1 : ratio);
  }

  /* La progression du defilement : la ligne de lecture est a 62 pour cent de la
     fenetre, et le remplissage suit la part de frise deja passee sous elle. */
  function partDefilement() {
    var cadre = racine.getBoundingClientRect();
    var fenetre = window.innerHeight || document.documentElement.clientHeight || 0;
    return borne((fenetre * 0.62 - cadre.top) / Math.max(1, cadre.height));
  }

  /* La progression d'une etape : la hauteur de sa pastille dans la frise. Un
     detail ouvert tient le remplissage au moins jusqu'a son etape. */
  function partEtape(item) {
    var cadre = racine.getBoundingClientRect();
    var pastille = item.querySelector('.fr-node');
    if (!pastille) {
      return 0;
    }
    var point = pastille.getBoundingClientRect();
    return borne((point.top + point.height / 2 - cadre.top) / Math.max(1, cadre.height));
  }

  /* La piste s'arrete au centre du premier et du dernier point : elle ne
     depasse plus dans le vide sous le dernier (F18), ni au-dessus du premier.
     Les centres sont measures a chaque passe, donc la piste suit la geometrie
     reelle quand un detail s'ouvre, que la langue bascule ou que la fenetre
     change de taille. Tant que la mesure n'a pas eu lieu, la feuille garde sa
     propre extension (le inset-block de .fr-track). */
  function ajusterPiste() {
    var premier = items[0] && items[0].querySelector('.fr-node');
    var dernier = items[items.length - 1] && items[items.length - 1].querySelector('.fr-node');
    if (!premier || !dernier) {
      return;
    }
    var cadre = racine.getBoundingClientRect();
    var haut = premier.getBoundingClientRect();
    var bas = dernier.getBoundingClientRect();
    var debut = haut.top + haut.height / 2 - cadre.top;
    var fin = bas.top + bas.height / 2 - cadre.top;
    rail.style.top = debut + 'px';
    rail.style.height = Math.max(0, fin - debut) + 'px';
    rail.style.bottom = 'auto';
  }

  function peindre() {
    frame = 0;
    ajusterPiste();
    var part = partDefilement();
    items.forEach(function (item) {
      if (item.getAttribute('data-open') === 'true') {
        part = Math.max(part, partEtape(item));
      }
    });
    remplissage.style.transform = 'scaleY(' + part.toFixed(4) + ')';
  }

  function redemander() {
    if (frame) {
      return;
    }
    frame = window.requestAnimationFrame(peindre);
  }

  function basculer(bouton, ouvrir) {
    var item = bouton.closest('.fr-step');
    if (!item) {
      return;
    }
    item.setAttribute('data-open', ouvrir ? 'true' : 'false');
    bouton.setAttribute('aria-expanded', ouvrir ? 'true' : 'false');
    redemander();
  }

  listeFrise.addEventListener('click', function (ev) {
    var bouton = ev.target.closest ? ev.target.closest('.fr-toggle') : null;
    if (!bouton) {
      return;
    }
    basculer(bouton, bouton.getAttribute('aria-expanded') !== 'true');
  });

  /* Echap referme l'etape ouverte et rend le focus a son bouton : la frise se
     pilote au clavier sans souris, et sans quitter la colonne. */
  listeFrise.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape') {
      return;
    }
    var bouton = ev.target.closest ? ev.target.closest('.fr-toggle') : null;
    if (!bouton || bouton.getAttribute('aria-expanded') !== 'true') {
      return;
    }
    ev.preventDefault();
    basculer(bouton, false);
    bouton.focus();
  });

  /* La hauteur de la frise change pendant que le detail s'ouvre ou se ferme :
     la premiere image de la transition mesure donc une hauteur qui n'est pas
     encore la sienne, et le remplissage resterait une quinzaine de pixels trop
     haut (ou trop bas) jusqu'au defilement suivant. On repasse une fois la
     transition finie, pour que la valeur posee soit celle de la geometrie
     finale et pas celle du premier centieme de seconde. */
  listeFrise.addEventListener('transitionend', function (ev) {
    if (ev.target && ev.target.classList && ev.target.classList.contains('fr-detail')) {
      redemander();
    }
  });

  window.addEventListener('scroll', redemander, { passive: true });
  window.addEventListener('resize', redemander);

  /* Les fontes du skin ne sont pas des fontes systeme : la passe initiale
     mesure une geometrie de repli tant qu'elles ne sont pas chargees. Une fois
     pretes, on repeint pour que la piste et le remplissage soient mesures sur
     la geometrie definitive, sans attendre le premier defilement. */
  if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
    document.fonts.ready.then(redemander);
  }

  /* La langue du document est la seule source de l'etat de langue. pro.js ne
     pose aujourd'hui que html[lang] ; l'evenement profile-langchange est ecoute
     pour le jour ou il l'annoncera, et l'observateur d'attribut est le repli qui
     marche des maintenant. Aucun des deux ne lit le DOM d'un autre module. */
  function suivreLangue() {
    racine.setAttribute('data-lang', langue());
    redemander();
  }

  document.addEventListener('profile-langchange', suivreLangue);
  if (window.MutationObserver) {
    new window.MutationObserver(suivreLangue).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['lang']
    });
  }

  /* La geometrie de la frise change aussi quand un autre module ecrit dans
     ses accroches : le vivier de competences (#39) pose ses puces dans les
     .fr-puces de chaque etape, ce qui allonge les etapes sans emettre ni
     defilement ni redimensionnement, et la piste mesuree plus tot ne rejoindrait
     plus le dernier point. Un observateur de taille sur la racine repasse une
     mesure des que la frise change de hauteur. La piste est en position
     absolue : la mesurer ne change pas la hauteur observee, donc la boucle
     ne s'entretient pas elle-meme. */
  if (window.ResizeObserver) {
    new window.ResizeObserver(redemander).observe(racine);
  }

  peindre();

  /* ----------------------------------- l'identite des etapes, pour le vivier */

  /* Le vivier de competences ecrit ses puces dans les accroches ci-dessus, et il
     lui faut savoir a quelle entree du modele chaque accroche correspond. C'est
     ce que la frise publie ici, sous la forme data-etape="<id>", l'id que
     parcours.experiences[] ou parcours.formation[] porte dans
     data/content-model.json.

     La frise lit ses entrees dans le document, pas dans le modele : elle doit
     donc les apparier, et l'appariement est strict, parce qu'un id pose sur la
     mauvaise etape donnerait des puces fausses sans rien casser. Exact veut dire
     quatre choses ensemble : les deux listes de meme longueur, un titre et une
     periode qui se lisent pareil dans les deux langues, un id unique de chaque
     cote, et aucune entree sans vis-a-vis. Le moindre ecart rend null : aucune
     etape ne recoit d'id, et le vivier n'ecrit alors aucune puce. La frise, elle,
     garde tout ce qu'elle vient de peindre. */
  var MODELE = '../data/content-model.json';

  function cle(titre, periode) {
    return net(titre.fr) + '|' + net(titre.en) + '|' + net(periode.fr) + '|' + net(periode.en);
  }

  /* Les entrees du modele, telles qu'elles s'apparient : le titre d'un emploi est
     son poste, celui d'un diplome son intitule, et une seule lecture les nomme. */
  function entreesModele(modele) {
    var parcoursModele = (modele && modele.parcours) || {};
    var sortie = [];
    [['experiences', 'poste', 'experience'], ['formation', 'diplome', 'formation']].forEach(function (champ) {
      var liste = parcoursModele[champ[0]];
      if (!Array.isArray(liste)) {
        return;
      }
      liste.forEach(function (entree) {
        sortie.push({
          id: entree && entree.id,
          genre: champ[2],
          titre: entree && entree[champ[1]],
          periode: entree && entree.periode
        });
      });
    });
    return sortie;
  }

  /* La carte id -> etape, ou null quand l'appariement n'est pas exact. */
  function identites(modele) {
    var entrees = entreesModele(modele);
    if (!entrees.length || entrees.length !== reperes.length) {
      return null;
    }
    var parCle = {};
    var index;
    for (index = 0; index < entrees.length; index += 1) {
      var entree = entrees[index];
      if (!entree.id || typeof entree.id !== 'string' || !entree.titre || !entree.periode) {
        return null;
      }
      if (!entree.titre.fr || !entree.titre.en || !entree.periode.fr || !entree.periode.en) {
        return null;
      }
      var k = entree.genre + '|' + cle(entree.titre, entree.periode);
      if (parCle[k]) {
        return null;
      }
      parCle[k] = entree.id;
    }
    var carte = {};
    var nommees = {};
    var uniques = 0;
    for (index = 0; index < reperes.length; index += 1) {
      var repere = reperes[index];
      var id = parCle[repere.etape.genre + '|' + cle(repere.etape.titre, repere.etape.date)];
      if (!id || nommees[id]) {
        return null;
      }
      nommees[id] = true;
      carte[id] = repere.item;
      uniques += 1;
    }
    return uniques === entrees.length ? carte : null;
  }

  function publier(modele) {
    var carte = identites(modele);
    if (!carte) {
      return;
    }
    Object.keys(carte).forEach(function (id) {
      carte[id].setAttribute('data-etape', id);
    });
  }

  /* La frise annonce une fois, et seulement quand elle a dit ce qu'elle pouvait
     nommer : l'identite des etapes fait partie de son initialisation, puisque le
     vivier n'ecrit que dans les etapes nommees. Un modele illisible ne bloque
     rien : la frise annonce sans identite, et le vivier ne pose aucune puce. */
  function annoncer() {
    document.dispatchEvent(new CustomEvent('pro:module-ready', {
      detail: { module: 'timeline', slot: '#slot-timeline' }
    }));
  }

  if (typeof fetch === 'function') {
    fetch(MODELE, { credentials: 'same-origin' })
      .then(function (reponse) {
        if (!reponse.ok) {
          throw new Error('HTTP ' + reponse.status);
        }
        return reponse.json();
      })
      .then(publier)
      .catch(function () { /* modele illisible : aucune identite, aucune casse */ })
      .then(annoncer);
  } else {
    annoncer();
  }
})();
