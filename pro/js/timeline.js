/* Module timeline : frise Parcours a axe central vertical. Carte #32, refondue
   par la carte #136 (piste 2 validee ; maquette de reference :
   maquette-parcours-vertical.html, section #t-v2) : un seul axe vertical au
   centre, les experiences a droite, les periodes et la formation en regard a
   gauche, zero carte.
   Slot : #slot-timeline. Charge par index.html (la page Pro, racine du site) en defer, apres pro.js.

   Les entrees viennent du document : le <ol class="timeline"> des emplois et le
   <ul class="timeline-form"> des formations de la section #parcours. Le module
   les lit, dessine la frise dans son slot, puis retire les deux listes de
   l'affichage en leur posant une classe (voir timeline.css) : sans ce fichier,
   rien n'est masque et la section reste la version d'origine, complete.

   Aucun fait metier n'est ecrit ici : chaque intitule, organisation, perimetre
   et date est lu dans la liste source, dans les deux langues, et rendu par
   paires .fr-fr / .fr-en que timeline.css affiche selon data-lang. Les classes
   .l-fr / .l-en du document ne sont ni lues par la feuille ni stylees par
   elle : le masquage de langue reste au garde-fou inline.

   Ce que la carte #136 ajoute, et d'ou cela vient :

   - Les libelles de l'en-tete de colonnes ("Period & Formation" /
     "Period & Education", "Experience") et la precision " (en parallele)" /
     " (in parallel)" sont les seuls textes ecrits sans etre lus dans le
     document : la carte les impose, et ils ne decrivent aucun fait metier,
     seulement la geometrie. Le nom "Formation" / "Education", lui, est lu dans
     le sous-titre de la section et compose avec cette precision.
   - Les durees sont calculees depuis le texte des periodes (jamais inventes) :
     moins de deux ans se disent en mois, au-dela l'arrondi se fait a la
     demi-annee la plus proche, selon la regle de la maquette validee ("18
     mois", "4,5 ans", "3 ans" pour 37 mois). Une periode ouverte ou dont les
     bornes ne se lisent pas dans la meme precision ne recoit aucune duree :
     on n'invente pas ce que le texte ne dit pas.
   - Le classement des noeuds est lu dans les periodes, sans horloge murale :
     le poste a periode ouverte ("aujourd'hui" / "present") porte le noeud a
     halo ; un poste clos dont la fin tombe dans les 24 mois precedant le
     debut du poste actuel porte le noeud plein ; les autres restent creux ;
     une rangee de formation seule porte le losange. Si le poste actuel ne se
     detecte pas, aucun noeud plein n'est pose : le repli est le noeud creux,
     le plus sobre.
   - L'appariement formation / experience se fait sur la periode exacte, lue
     dans les deux langues : une formation qui partage la periode d'un emploi
     s'assoit dans la colonne gauche de sa rangee (l'apprentissage 2014-2017 en
     regard d'Exaprobe-Econocom) ; les autres ont leur propre rangee, en fin de
     frise, dans l'ordre du document. Aucun tri n'est rejoue sur des dates qui
     sont du texte libre.

   Depuis la carte #65, la frise publie aussi ce que le vivier de competences
   (#39) a besoin de savoir, et rien de plus : une accroche vide par poste
   (div.fr-puces, dans la colonne droite), et l'identite de l'etape
   (data-etape="<id>", l'id que data/content-model.json porte pour cette
   entree). Les entrees de formation n'ouvrent pas d'accroche : la maquette
   #136 n'y montre pas de puces, et le vivier, en echec ferme sur une accroche
   absente, n'ecrit rien pour elles. L'identite n'est publiee que si
   l'appariement entre le document et le modele est exact ; sinon aucune etape
   n'est nommee, et le vivier n'ecrit rien.

   Le module ne lit et ne modifie que son slot et la section qui le porte, et
   sort sans bruit si l'un des deux manque. */
(function () {
  'use strict';

  var slot = document.getElementById('slot-timeline');
  var section = document.getElementById('parcours');
  if (!slot || !section) {
    return;
  }

  /* Rejouer ce fichier ne doit rien faire. Un second passage relirait les deux
     listes sources, encore la dans le document, et peindrait une deuxieme
     frise dans le meme slot. La garde est la meme que celle de domains.js, et
     pro/MODULES.md demande l idempotence a chaque module. Mesure par la porte
     de #42 (tests/pro-gate.mjs, controle idempotence) sur ce fichier precis. */
  if (slot.querySelector('.fr-frise')) {
    return;
  }

  var SOURCE_OFF = 'fr-source-off';
  var expListe = section.querySelector('ol.timeline');
  var formListe = section.querySelector('ul.timeline-form');
  var sousTitre = section.querySelector('.sub-title');
  /* Le libelle du sous-titre est lu ici, avant que la frise ne le retire de
     l'affichage : c'est le seul texte du document qui nomme les diplomes, et
     il ressert de micro-libelle visible sur leurs entrees. */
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

  var experiences = entrees(expListe, 'experience');
  var formations = entrees(formListe, 'formation');

  if (!experiences.length && !formations.length) {
    return;
  }

  etiquetteFormation = sousTitre ? paire(sousTitre) : null;

  /* ------------------------------------------- les dates : lecture et duree */

  /* Les mois, en francais et en anglais, minuscules et sans accents : la cle
     est le mot lu, la valeur son rang. */
  var MOIS = {
    jan: 1, janv: 1, january: 1,
    feb: 2, fev: 2, february: 2,
    mar: 3, mars: 3, march: 3,
    apr: 4, avr: 4, avril: 4, april: 4,
    may: 5, mai: 5,
    jun: 6, juin: 6, june: 6,
    jul: 7, juil: 7, july: 7,
    aug: 8, aout: 8, august: 8,
    sep: 9, sept: 9, september: 9,
    oct: 10, october: 10,
    nov: 11, november: 11,
    dec: 12, decembre: 12, december: 12
  };

  function sansAccents(mot) {
    var bas = mot.toLowerCase();
    return bas.normalize ? bas.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : bas;
  }

  /* Les bornes d'une periode : chaque couple (mois, annee) lu dans le texte,
     dans l'ordre de lecture. Un mois absent ou inconnu vaut null. "nov. 2026 a
     aujourd'hui" ne livre qu'une borne ; "2014 - 2017" deux bornes sans mois. */
  function bornesDe(texte) {
    var bornes = [];
    var re = /([a-zA-Zà-ÿ]+)\.?\s+(\d{4})|(\d{4})/g;
    var m;
    while ((m = re.exec(texte)) !== null) {
      if (m[3]) {
        bornes.push({ mois: null, an: parseInt(m[3], 10) });
      } else {
        var mois = MOIS[sansAccents(m[1])];
        bornes.push({ mois: mois || null, an: parseInt(m[2], 10) });
      }
    }
    return bornes;
  }

  /* Une periode ouverte se dit "aujourd'hui" ou "present" dans l'une des deux
     langues. */
  function estOuverte(etape) {
    var texte = etape.date.fr + ' ' + etape.date.en;
    return /aujourd'hui/i.test(texte) || /\bpr[ée]sent\b/i.test(texte);
  }

  /* L'index absolu d'une borne, en mois : an * 12 + mois, janvier quand le
     mois n'est pas dit. */
  function indexMois(borne) {
    return borne.an * 12 + (borne.mois || 1);
  }

  /* Le troncon repliable (carte #177) regroupe les entrees de la source dont la
     periode se termine a l'annee seuil ou avant. Le seuil est une regle de
     dessin, comme RECUL_HI_MOIS plus bas : aucune periode, aucun titre et aucune
     organisation ne sont ecrits ici, tout est lu dans les listes source. */
  var FOLD_FIN_AN = 2014;

  function anneeFin(etape) {
    var bornes = bornesDe(etape.date.fr);
    if (!bornes.length) {
      bornes = bornesDe(etape.date.en);
    }
    return bornes.length ? bornes[bornes.length - 1].an : null;
  }

  function estPliant(rangee) {
    if (!rangee.experience) {
      return false;
    }
    var fin = anneeFin(rangee.experience);
    return fin !== null && fin <= FOLD_FIN_AN;
  }

  /* La duree d'une periode fermee, en mois, lue dans le texte d'une langue.
     Null quand la periode est ouverte (une seule borne) ou quand ses bornes ne
     se lisent pas dans la meme precision (l'une avec mois, l'autre sans) : on
     n'invente pas une duree que le texte ne dit pas. */
  function dureeDe(texte) {
    var bornes = bornesDe(texte);
    if (bornes.length < 2) {
      return null;
    }
    var debut = bornes[0];
    var fin = bornes[bornes.length - 1];
    if ((debut.mois === null) !== (fin.mois === null)) {
      return null;
    }
    var mois = (fin.an - debut.an) * 12 + (debut.mois === null ? 0 : fin.mois - debut.mois);
    return mois > 0 ? mois : null;
  }

  /* Le libelle concis d'une duree, dans la langue demandee, selon la regle de
     la maquette #136 : moins de 24 mois se disent en mois ; au-dela, l'arrondi
     se fait a la demi-annee la plus proche ("3 ans" pour 37 mois, "4,5 ans"
     pour 54). */
  function libelleDuree(mois, langue) {
    if (!mois) {
      return '';
    }
    var fr = langue === 'fr';
    if (mois < 24) {
      return mois + (fr ? ' mois' : (mois > 1 ? ' mos' : ' mo'));
    }
    var annees = Math.round(mois / 6) / 2;
    if (annees % 1 === 0) {
      return annees + (fr ? (annees > 1 ? ' ans' : ' an') : (annees > 1 ? ' yrs' : ' yr'));
    }
    var demi = String(annees);
    return (fr ? demi.replace('.', ',') : demi) + (fr ? ' ans' : ' yrs');
  }

  /* ------------------------------------- les rangees : appariement et noeuds */

  /* La cle d'appariement d'une entree : sa periode, lue dans les deux langues.
     Deux entrees qui partagent cette cle partagent la meme ligne temporelle. */
  function clePeriode(etape) {
    return net(etape.date.fr) + '|' + net(etape.date.en);
  }

  /* Les rangees, dans l'ordre du document : les emplois d'abord, chacun avec
     les formations qui partagent sa periode ; puis les formations seule, qui
     ont leur propre rangee. */
  var rangees = experiences.map(function (e) {
    return { experience: e, formations: [], noeud: 'mid' };
  });
  formations.forEach(function (f) {
    var hote = null;
    rangees.forEach(function (r) {
      if (!hote && clePeriode(r.experience) === clePeriode(f)) {
        hote = r;
      }
    });
    if (hote) {
      hote.formations.push(f);
    } else {
      rangees.push({ experience: null, formations: [f], noeud: 'edu' });
    }
  });

  /* Le classement des noeuds (#136), lu dans les periodes et ancre sur le
     poste actuel, jamais sur l'horloge : le poste a periode ouverte porte le
     halo ; un poste clos dont la fin tombe dans les RECUL_HI_MOIS mois
     precedant le debut du poste actuel porte le noeud plein ; les autres
     restent creux ; une rangee de formation seule porte le losange. Sans poste
     actuel detecte, ou sans borne lisible, le repli est le noeud creux. */
  var RECUL_HI_MOIS = 24;

  (function classerRangees() {
    var actuel = null;
    rangees.forEach(function (r) {
      if (!actuel && r.experience && estOuverte(r.experience)) {
        actuel = r.experience;
      }
    });
    var ancre = null;
    if (actuel) {
      var bornesActuel = bornesDe(actuel.date.fr);
      if (!bornesActuel.length) {
        bornesActuel = bornesDe(actuel.date.en);
      }
      if (bornesActuel.length) {
        ancre = indexMois(bornesActuel[0]);
      }
    }
    rangees.forEach(function (r) {
      if (!r.experience) {
        r.noeud = 'edu';
        return;
      }
      if (r.experience === actuel) {
        r.noeud = 'now';
        return;
      }
      r.noeud = 'mid';
      if (ancre === null) {
        return;
      }
      var bornes = bornesDe(r.experience.date.fr);
      if (!bornes.length) {
        bornes = bornesDe(r.experience.date.en);
      }
      if (!bornes.length) {
        return;
      }
      var fin = indexMois(bornes[bornes.length - 1]);
      if (ancre - fin <= RECUL_HI_MOIS) {
        r.noeud = 'hi';
      }
    });
  })();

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
     "mai 2025 -". Quand la date porte un tiret, chaque mot est pose dans un
     span insecable et le tiret reste colle au mot qui le precede : la coupure
     ne tombe plus qu'entre deux mots, jamais autour du tiret. Le texte n'est
     ni ecrit ni change : le textContent de l'element reste strictement la date
     lue dans le document, seule la facon dont la ligne peut se couper change.
     Une date sans tiret se coupe deja proprement aux espaces : elle reste un
     texte simple. */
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

  function langue() {
    return document.documentElement.lang === 'en' ? 'en' : 'fr';
  }

  var racine = noeud('div', 'fr-frise');
  racine.setAttribute('data-lang', langue());
  /* Le troncon est replie au chargement : etat pose ici, avant toute peinture,
     pour qu'aucune etape pliee ne soit visible ne serait-ce qu'une passe. */
  racine.setAttribute('data-fold-open', 'false');

  var piste = noeud('div', 'fr-track');
  piste.setAttribute('aria-hidden', 'true');

  /* L'en-tete de colonnes (#136), decoratif : il nomme la geometrie, pas les
     faits. Ses libelles sont les seuls textes que ce module ecrit sans les
     lire dans le document ; la carte les impose. */
  var barre = noeud('div', 'fr-bar');
  var boutonTout = noeud('button', 'fr-all-toggle');
  boutonTout.type = 'button';
  boutonTout.setAttribute('data-all', 'false');
  var libelleToutOuvrir = noeud('span', 'fr-all-open');
  libelleToutOuvrir.appendChild(paireDeSpans({ fr: 'Tout déplier', en: 'Expand all' }));
  var libelleToutFermer = noeud('span', 'fr-all-close');
  libelleToutFermer.appendChild(paireDeSpans({ fr: 'Tout replier', en: 'Collapse all' }));
  boutonTout.appendChild(libelleToutOuvrir);
  boutonTout.appendChild(libelleToutFermer);
  barre.appendChild(boutonTout);

  var tete = noeud('div', 'fr-head');
  tete.setAttribute('aria-hidden', 'true');
  var teteGauche = noeud('span', 'fr-head-left');
  teteGauche.appendChild(paireDeSpans({ fr: 'Période & Formation', en: 'Period & Education' }));
  tete.appendChild(teteGauche);
  tete.appendChild(noeud('span', 'fr-head-axis'));
  var teteDroite = noeud('span', 'fr-head-right');
  teteDroite.appendChild(paireDeSpans({ fr: 'Expérience', en: 'Experience' }));
  tete.appendChild(teteDroite);

  var listeFrise = noeud('ol', 'fr-list');

  /* Les etapes peintes, avec l'entree du document dont chacune sort : c'est ce
     que l'appariement au modele relit plus bas, pour nommer chaque etape. Une
     rangee d'emploi porte son etape ; une formation en regard porte la sienne,
     dans sa liste imbriquee ; une rangee de formation seule porte la sienne. */
  var reperes = [];
  var compteur = 0;
  var expIndex = 0;
  var boutonsEtapes = [];

  /* Le troncon porte un seul controle, pose sur l'axe a l'endroit de la
     premiere etape pliee. Le libelle tire ses annees et son compte des entrees
     pliees ; seuls les deux mots generiques sont ecrits ici, exactement comme
     les libelles de l'en-tete : ils decrivent le repli, pas un fait du parcours.
     Le tiret reste simple : la maison interdit le tiret cadratin dans pro/**. */
  var pliants = rangees.filter(estPliant);
  var pli = null;
  var boutonPli = null;
  var idsPliants = [];

  if (pliants.length) {
    var annees = [];
    pliants.forEach(function (r) {
      var b = bornesDe(r.experience.date.fr);
      if (!b.length) {
        b = bornesDe(r.experience.date.en);
      }
      if (b.length) {
        annees.push(b[0].an);
        annees.push(b[b.length - 1].an);
      }
    });
    var periodePli = annees.length
      ? Math.min.apply(null, annees) + '-' + Math.max.apply(null, annees)
      : '';
    var libellePli = {
      fr: periodePli + ' \u00b7 ' + pliants.length + ' stages et missions courtes',
      en: periodePli + ' \u00b7 ' + pliants.length + ' short internships and assignments'
    };

    pli = noeud('li', 'fr-fold');
    pli.setAttribute('data-open', 'false');
    boutonPli = noeud('button', 'fr-fold-toggle');
    boutonPli.type = 'button';
    boutonPli.id = 'fr-fold-bouton';
    boutonPli.setAttribute('aria-expanded', 'false');
    var gauchePli = noeud('span', 'fr-fold-left');
    var axePli = noeud('span', 'fr-fold-axis');
    axePli.setAttribute('aria-hidden', 'true');
    var marquePli = noeud('span', 'fr-fold-mark');
    axePli.appendChild(marquePli);
    var droitePli = noeud('span', 'fr-fold-right');
    var etiquettePli = paireDeSpans(libellePli);
    etiquettePli.className = 'fr-fold-label';
    droitePli.appendChild(etiquettePli);
    /* Le chevron est dans la colonne droite, a cote du libelle : la marque sur
       l'axe reste un simple noeud creux, sans glyphe ecrase dedans. */
    var chevPli = noeud('span', 'fr-chev');
    chevPli.setAttribute('aria-hidden', 'true');
    droitePli.appendChild(chevPli);
    boutonPli.appendChild(gauchePli);
    boutonPli.appendChild(axePli);
    boutonPli.appendChild(droitePli);
    pli.appendChild(boutonPli);
  }

  rangees.forEach(function (rangee) {
    compteur += 1;
    var base = 'fr-etape-' + compteur;
    var ouvrirParDefaut = false;
    if (rangee.experience) {
      ouvrirParDefaut = !!(rangee.experience.perimetre && expIndex < 3);
      expIndex += 1;
    }
    var item = noeud('li', 'fr-step');
    item.setAttribute('data-kind', rangee.experience ? 'experience' : 'formation');
    item.setAttribute('data-node', rangee.noeud);
    item.setAttribute('data-open', ouvrirParDefaut ? 'true' : 'false');
    if (estPliant(rangee)) {
      /* Les trois etapes restent dans la liste, avec leurs noeuds, leurs
         accroches de competences et leurs toggles de detail : seul le repli les
         retire de l'affichage et de l'arbre d'accessibilite (voir timeline.css). */
      item.setAttribute('data-fold', 'true');
      item.id = base;
      idsPliants.push(base);
      if (pli && !pli.parentNode) {
        listeFrise.appendChild(pli);
      }
    }

    var gauche = noeud('div', 'fr-left');
    var axe = noeud('div', 'fr-axis');
    var pastille = noeud('span', 'fr-node');
    pastille.setAttribute('aria-hidden', 'true');
    axe.appendChild(pastille);
    var droite = noeud('div', 'fr-right');

    /* La periode de la rangee, puis sa duree concise, calculee depuis le
       texte dans chaque langue. */
    var source = rangee.experience || rangee.formations[0];
    var date = noeud('p', 'fr-date');
    date.appendChild(paireDeDates(source.date));
    var dureeFr = libelleDuree(dureeDe(source.date.fr), 'fr');
    var dureeEn = libelleDuree(dureeDe(source.date.en), 'en');
    if (dureeFr || dureeEn) {
      date.appendChild(document.createTextNode(' · '));
      date.appendChild(paireDeSpans({ fr: dureeFr, en: dureeEn }));
    }
    gauche.appendChild(date);

    if (rangee.experience) {
      /* Les formations qui partagent la periode du poste s'assoient en regard,
         dans la colonne gauche, sous un filet pointille. */
      if (rangee.formations.length) {
        var sous = noeud('ul', 'fr-sub');
        rangee.formations.forEach(function (f) {
          var sousItem = noeud('li', 'fr-step fr-sub-item');
          sousItem.setAttribute('data-kind', 'formation');
          if (etiquetteFormation) {
            /* Le micro-libelle compose le nom lu dans le sous-titre du
               document avec la precision imposee par la carte #136. */
            var tag = noeud('span', 'fr-edu-tag');
            tag.appendChild(paireDeSpans({
              fr: etiquetteFormation.fr + ' (en parallèle)',
              en: etiquetteFormation.en + ' (in parallel)'
            }));
            sousItem.appendChild(tag);
          }
          var titreF = noeud('h3', 'fr-title');
          titreF.appendChild(paireDeSpans(f.titre));
          sousItem.appendChild(titreF);
          if (f.organisation.fr || f.organisation.en) {
            var orgF = noeud('p', 'fr-org');
            orgF.appendChild(paireDeSpans(f.organisation));
            sousItem.appendChild(orgF);
          }
          sous.appendChild(sousItem);
          reperes.push({ item: sousItem, etape: f });
        });
        gauche.appendChild(sous);
      }

      /* La colonne droite : le poste. Le titre entier est le bouton qui ouvre
         le detail quand le document porte un perimetre ; sinon le titre reste
         un titre. */
      var titre = noeud('h3', 'fr-title');
      if (rangee.experience.perimetre) {
        var bouton = noeud('button', 'fr-toggle');
        bouton.type = 'button';
        bouton.id = base + '-bouton';
        bouton.setAttribute('aria-expanded', ouvrirParDefaut ? 'true' : 'false');
        bouton.setAttribute('aria-controls', base + '-detail');
        boutonsEtapes.push(bouton);
        var libelle = noeud('span', 'fr-label');
        libelle.appendChild(paireDeSpans(rangee.experience.titre));
        var chevron = noeud('span', 'fr-chev');
        chevron.setAttribute('aria-hidden', 'true');
        bouton.appendChild(libelle);
        bouton.appendChild(chevron);
        titre.appendChild(bouton);
      } else {
        titre.appendChild(paireDeSpans(rangee.experience.titre));
      }
      droite.appendChild(titre);

      if (rangee.experience.organisation.fr || rangee.experience.organisation.en) {
        var organisation = noeud('p', 'fr-org');
        organisation.appendChild(paireDeSpans(rangee.experience.organisation));
        droite.appendChild(organisation);
      }

      /* L'accroche du vivier de competences (#39) : une boite vide par poste,
         dans la colonne droite, visible sans deplier le perimetre. La frise n'y
         ecrit jamais rien : elle ouvre la place, le vivier la remplit. Vide,
         elle ne peint rien du tout (voir timeline.css). */
      droite.appendChild(noeud('div', 'fr-puces'));

      if (rangee.experience.perimetre) {
        var detail = noeud('div', 'fr-detail');
        detail.id = base + '-detail';
        var interieur = noeud('div', 'fr-detail-in');
        var textePerimetre = noeud('p', 'fr-scope');
        textePerimetre.appendChild(paireDeSpans(rangee.experience.perimetre));
        interieur.appendChild(textePerimetre);
        detail.appendChild(interieur);
        droite.appendChild(detail);
      }

      reperes.push({ item: item, etape: rangee.experience });
    } else {
      /* Une rangee de formation seule : micro-libelle, intitule et
         etablissement dans la colonne gauche ; la colonne droite reste vide. */
      var formationSeule = rangee.formations[0];
      if (etiquetteFormation) {
        var tagSeul = noeud('span', 'fr-edu-tag');
        tagSeul.appendChild(paireDeSpans(etiquetteFormation));
        gauche.appendChild(tagSeul);
      }
      var titreSeul = noeud('h3', 'fr-title');
      titreSeul.appendChild(paireDeSpans(formationSeule.titre));
      gauche.appendChild(titreSeul);
      if (formationSeule.organisation.fr || formationSeule.organisation.en) {
        var orgSeul = noeud('p', 'fr-org');
        orgSeul.appendChild(paireDeSpans(formationSeule.organisation));
        gauche.appendChild(orgSeul);
      }
      reperes.push({ item: item, etape: formationSeule });
    }

    item.appendChild(gauche);
    item.appendChild(axe);
    item.appendChild(droite);
    listeFrise.appendChild(item);
  });

  if (boutonPli && idsPliants.length) {
    boutonPli.setAttribute('aria-controls', idsPliants.join(' '));
  }

  racine.appendChild(piste);
  racine.appendChild(barre);
  racine.appendChild(tete);
  racine.appendChild(listeFrise);
  slot.appendChild(racine);

  /* Les listes d'origine sortent de l'affichage maintenant que la frise les
     reprend, et le sous-titre "Formation" part avec elles : dans la frise a axe
     central, un titre de regroupement n'aurait plus de colonne a lui, et le
     texte du sous-titre n'est pas perdu - il devient le micro-libelle visible
     des entrees de formation (voir plus haut). */
  [expListe, formListe, sousTitre].forEach(function (el) {
    if (el) {
      el.classList.add(SOURCE_OFF);
    }
  });

  /* ------------------------------------------- le fil, calibre sur les noeuds */

  var items = Array.prototype.slice.call(listeFrise.children);
  var frame = 0;

  /* Le fil s'arrete au centre du premier et du dernier noeud : il ne depasse
     ni au-dessus du premier ni dans le vide sous le dernier. Les centres sont
     measures a chaque passe, donc le fil suit la geometrie reelle quand un
     detail s'ouvre, que la langue bascule ou que la fenetre change de taille.
     Tant que la mesure n'a pas eu lieu, la feuille garde son propre repli
     (le top/bottom de .fr-track). */
  function ajusterPiste() {
    frame = 0;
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
    piste.style.top = debut + 'px';
    piste.style.height = Math.max(0, fin - debut) + 'px';
    piste.style.bottom = 'auto';
  }

  function redemander() {
    if (frame) {
      return;
    }
    frame = window.requestAnimationFrame(ajusterPiste);
  }

  function synchroniserTout() {
    var aDesControles = boutonsEtapes.length > 0 || !!boutonPli;
    var toutOuvert = aDesControles && boutonsEtapes.every(function (btn) {
      return btn.getAttribute('aria-expanded') === 'true';
    });
    if (toutOuvert && boutonPli) {
      toutOuvert = boutonPli.getAttribute('aria-expanded') === 'true';
    }
    boutonTout.setAttribute('data-all', toutOuvert ? 'true' : 'false');
  }

  function basculer(bouton, ouvrir, sansSync) {
    var item = bouton.closest('.fr-step');
    if (!item) {
      return;
    }
    item.setAttribute('data-open', ouvrir ? 'true' : 'false');
    bouton.setAttribute('aria-expanded', ouvrir ? 'true' : 'false');
    if (!sansSync) {
      synchroniserTout();
      redemander();
    }
  }

  function basculerPli(ouvrir, sansSync) {
    if (!pli || !boutonPli) {
      return;
    }
    racine.setAttribute('data-fold-open', ouvrir ? 'true' : 'false');
    pli.setAttribute('data-open', ouvrir ? 'true' : 'false');
    boutonPli.setAttribute('aria-expanded', ouvrir ? 'true' : 'false');
    /* Le bouton est un bouton natif : Entree et Espace declenchent ce clic,
       et le focus visible vient de la regle :focus-visible de pro.css. */
    if (!sansSync) {
      synchroniserTout();
      redemander();
    }
  }

  boutonTout.addEventListener('click', function () {
    var cible = boutonTout.getAttribute('data-all') !== 'true';
    if (boutonPli) {
      basculerPli(cible, true);
    }
    boutonsEtapes.forEach(function (btn) {
      basculer(btn, cible, true);
    });
    synchroniserTout();
    redemander();
  });

  listeFrise.addEventListener('click', function (ev) {
    var repli = ev.target.closest ? ev.target.closest('.fr-fold-toggle') : null;
    if (repli) {
      basculerPli(repli.getAttribute('aria-expanded') !== 'true');
      return;
    }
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

  /* La hauteur d'une rangee change pendant que le detail s'ouvre ou se ferme :
     on repasse une mesure une fois la transition finie, pour que le fil soit
     cale sur la geometrie finale et pas sur le premier centieme de seconde. */
  listeFrise.addEventListener('transitionend', function (ev) {
    if (ev.target && ev.target.classList && ev.target.classList.contains('fr-detail')) {
      redemander();
    }
  });

  window.addEventListener('resize', redemander);

  /* Les fontes du skin ne sont pas des fontes systeme : la passe initiale
     mesure une geometrie de repli tant qu'elles ne sont pas chargees. Une fois
     pretes, on repasse pour que le fil soit mesure sur la geometrie
     definitive, sans attendre le premier redimensionnement. */
  if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
    document.fonts.ready.then(redemander);
  }

  /* La langue du document est la seule source de l'etat de langue. pro.js ne
     pose aujourd'hui que html[lang] ; l'evenement profile-langchange est
     ecoute pour le jour ou il l'annoncera, et l'observateur d'attribut est le
     repli qui marche des maintenant. Aucun des deux ne lit le DOM d'un autre
     module. L'auditeur compare la langue lue a la sienne avant d'agir :
     l'evenement tombe a chaque application de la langue, pas a chaque
     bascule. */
  function suivreLangue() {
    var nouvelle = langue();
    if (racine.getAttribute('data-lang') === nouvelle) {
      return;
    }
    racine.setAttribute('data-lang', nouvelle);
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
     .fr-puces de chaque poste, ce qui allonge les rangees sans emettre ni
     defilement ni redimensionnement, et le fil mesure plus tot ne rejoindrait
     plus le dernier noeud. Un observateur de taille sur la racine repasse une
     mesure des que la frise change de hauteur. Le fil est en position
     absolue : le mesurer ne change pas la hauteur observee, donc la boucle ne
     s'entretient pas elle-meme. */
  if (window.ResizeObserver) {
    new window.ResizeObserver(redemander).observe(racine);
  }

  synchroniserTout();
  ajusterPiste();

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
  var MODELE = 'data/content-model.json';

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
