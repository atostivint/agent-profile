/* Module certs-coco : reperes animes, cartes de certifications, fenetre Coco.
   Carte #33, et elle seule. Slots : #slot-reperes, #slot-certs, #slot-coco.
   Charge par pro/index.html en defer, apres pro.js.

   Trois responsabilites, et rien d'autre.
   1. Les compteurs de la section Reperes s'incrementent une seule fois, a la
      premiere entree du bloc dans le viewport, puis gardent leur valeur finale.
      Rien n'est rejoue, et rien n'est ajoute a la section : la valeur finale
      est celle du document, reposee a l'octet pres. Moins de mouvement : le
      document n'est jamais touche, donc la valeur finale est la d'emblee.
   2. Les certifications du modele de contenu deviennent des cartes : nom,
      emetteur, periode, statut et le lien de verification du modele, avec le
      logo de l'emetteur deja present dans le depot. Aucune donnee n'est ecrite
      ici : tout est lu dans data/content-model.json, et a defaut dans la liste
      de la section, qui vient du meme modele.
   3. Le clin d'oeil du pied devient un bouton qui ouvre une mini-fenetre style
      Windows avec la photo de Coco. Le focus est deplace dedans a l'ouverture,
      piege tant qu'elle est ouverte, et rendu au declencheur a la fermeture.
      Aucun champ de saisie.

   Aucune reference a packet-capture n'est ecrite ici, et ce fichier n'en efface
   aucune : les textes du document ne sont pas a moi (pro/MODULES.md).

   Les libelles du module sont ecrits dans les slots par paires .l-fr / .l-en, et
   cette feuille ne les style pas : le garde-fou inline de la page reste la seule
   autorite sur la langue. Les attributs qui ne peuvent pas porter deux langues
   (title, aria-label, alt) vivent en data-* sur mes propres noeuds et sont
   poses ici, a l'init puis sur profile-langchange, sans jamais agir deux fois
   pour la meme langue. */
(function () {
  'use strict';

  var slots = {
    reperes: document.getElementById('slot-reperes'),
    certs: document.getElementById('slot-certs'),
    coco: document.getElementById('slot-coco')
  };

  /* Garde d'idempotence, deuxieme instruction : un rejeu du module trouvait ses
     slots remplis et posait une deuxieme racine. Le marqueur est ma propre
     racine, dans les slots qui en portent une. */
  if (document.querySelector('#slot-certs .cc-root, #slot-coco .cc-root')) {
    return;
  }

  if (!slots.reperes || !slots.certs || !slots.coco) {
    return;
  }

  /* #slot-reperes reste vide, et c'est voulu : la carte demande des compteurs
     animes, pas des compteurs en double. Les quatre chiffres de la section sont
     deja dans le document ; le module les lit et les anime sur place, donc il
     n'ajoute ni boite ni phrase dans ce slot. Un slot vide ne cree aucun pixel
     (display: contents, pro.css) : rien n'y est dessine, rien n'y est annonce. */

  var racine = document.documentElement;
  var langue = racine.lang === 'en' ? 'en' : 'fr';
  var pret = false;

  var CIBLE_REPERES = '#reperes .facts';
  var CLE_COMPTE = 'data-cc-compte';
  var FICHIER_MODELE = '../data/content-model.json';

  /* Les deux emetteurs du modele, avec le logo du depot qui les nomme. Un
     emetteur sans logo connu n'en recoit pas : mieux vaut pas d'image qu'une
     image fausse. */
  var LOGOS = [
    { motif: /^aws$/i, fichier: '../img/aws_logo.png' },
    { motif: /^(microsoft|azure)/i, fichier: '../img/azure_logo.png' }
  ];

  /* --------------------------------------------------------- outils communs */

  function net(texte) {
    return (texte || '').replace(/\s+/g, ' ').trim();
  }

  function noeud(balise, classe) {
    var e = document.createElement(balise);
    if (classe) {
      e.className = classe;
    }
    return e;
  }

  /* Une paire de libelles : les deux langues sont dans le DOM, la feuille
     inline de la page montre celle du document. Aucune phrase n'est ecrite
     deux fois ailleurs qu'ici, et rien ne depend de la langue au chargement. */
  function paire(fr, en) {
    var fragment = document.createDocumentFragment();
    var spanFr = noeud('span', 'l-fr');
    spanFr.setAttribute('lang', 'fr');
    spanFr.textContent = fr;
    var spanEn = noeud('span', 'l-en');
    spanEn.setAttribute('lang', 'en');
    spanEn.textContent = en;
    fragment.appendChild(spanFr);
    fragment.appendChild(spanEn);
    return fragment;
  }

  function pairOuMeme(objet) {
    if (!objet) {
      return { fr: '', en: '' };
    }
    var fr = net(objet.fr);
    return { fr: fr, en: objet.en ? net(objet.en) : fr };
  }

  /* --------------------------------------------- 1. compteurs de Reperes */

  function mouvementReduit() {
    return !!(window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* Les compteurs sont les noeuds de la section, pas des copies : ils sont lus
     dans le document, et la paire de langues est animée noeud par noeud pour
     que la valeur reposee soit celle de chaque langue. */
  function noeudsCompteur() {
    var sortie = [];
    Array.prototype.forEach.call(document.querySelectorAll(CIBLE_REPERES + ' .fact-num'), function (puce) {
      var langues = puce.querySelectorAll('.l-fr, .l-en');
      if (langues.length) {
        Array.prototype.forEach.call(langues, function (n) {
          sortie.push(n);
        });
      } else {
        sortie.push(puce);
      }
    });
    return sortie;
  }

  /* Un compteur porte un seul nombre : "300+", "10+", "6", "2 000+", "2K+". Le
     prefixe, le suffixe et le separateur de milliers sont gardes tels quels. */
  function morceaux(texte) {
    var trouve = /^(\D*)([0-9][0-9 .\u00a0\u202f]*[0-9]|[0-9])(.*)$/.exec(net(texte));
    if (!trouve) {
      return null;
    }
    var separateur = /\D/.exec(trouve[2]);
    return {
      avant: trouve[1],
      apres: trouve[3],
      cible: parseInt(trouve[2].replace(/\D/g, ''), 10),
      separateur: separateur ? separateur[0] : '',
      groupe: separateur ? 3 : 0
    };
  }

  function formater(valeur, m) {
    var t = String(Math.round(valeur));
    if (m.groupe) {
      var groupes = '';
      for (var i = 0; i < t.length; i += 1) {
        if (i > 0 && (t.length - i) % m.groupe === 0) {
          groupes += m.separateur;
        }
        groupes += t.charAt(i);
      }
      t = groupes;
    }
    return m.avant + t + m.apres;
  }

  function animerCompteurs() {
    var compteurs = [];
    noeudsCompteur().forEach(function (n) {
      var m = morceaux(n.textContent);
      if (m) {
        compteurs.push({ noeud: n, final: n.textContent, m: m });
      }
    });
    if (!compteurs.length) {
      return;
    }

    var duree = 900;
    var depart = null;

    function pas(temps) {
      if (depart === null) {
        depart = temps;
      }
      var t = Math.min(1, (temps - depart) / duree);
      var avance = 1 - Math.pow(1 - t, 3);
      compteurs.forEach(function (c) {
        c.noeud.textContent = t < 1 ? formater(c.m.cible * avance, c.m) : c.final;
      });
      if (t < 1) {
        window.requestAnimationFrame(pas);
      }
    }

    window.requestAnimationFrame(pas);
  }

  /* Une seule entree dans le viewport, une seule animation. L'observateur est
     debranche des la premiere fois et un drapeau garde la porte fermee : un
     defilement aller-retour ne relance rien. Le compte est ecrit sur la section
     pour que la preuve lise le nombre de departs, pas seulement le resultat. */
  function suivreCompteurs() {
    var section = document.getElementById('reperes');
    if (!section || !document.querySelector(CIBLE_REPERES) || !noeudsCompteur().length) {
      return;
    }
    /* Moins de mouvement : le document n'est jamais touche. La valeur finale est
       celle du document des la premiere peinture, et rien n'est observe. */
    if (mouvementReduit() || !('IntersectionObserver' in window)) {
      return;
    }
    var cible = document.querySelector(CIBLE_REPERES);
    var departs = 0;
    var observateur = new window.IntersectionObserver(function (entrees) {
      if (departs) {
        return;
      }
      var visible = entrees.some(function (e) {
        return e.isIntersecting;
      });
      if (!visible) {
        return;
      }
      departs += 1;
      section.setAttribute(CLE_COMPTE, String(departs));
      observateur.unobserve(cible);
      observateur.disconnect();
      animerCompteurs();
    }, { threshold: 0.25 });
    observateur.observe(cible);
  }

  /* ------------------------------------ 2. cartes de certifications */

  function normaliserModele(modele) {
    var liste = (modele && modele.certifications) || [];
    var actives = [];
    liste.forEach(function (c) {
      if (!c || !c.verification || !c.nom) {
        return;
      }
      var statut = pairOuMeme(c.statut);
      /* Une certification retiree ne se presente pas comme active : le statut
         du modele dit lequel des deux cas on lit. */
      if (/expir|p[ée]rim|obsolet|retir/i.test(statut.fr + ' ' + statut.en)) {
        return;
      }
      var debut = pairOuMeme(c.periode && c.periode.debut);
      var fin = pairOuMeme(c.periode && c.periode.fin);
      actives.push({
        nom: pairOuMeme(c.nom),
        emetteur: pairOuMeme(c.emetteur),
        periode: {
          fr: net(debut.fr + ' \u00e0 ' + fin.fr),
          en: net(debut.en + ' to ' + fin.en)
        },
        statut: statut,
        verification: String(c.verification)
      });
    });
    return actives;
  }

  /* Repli : la liste de la section vient du meme modele, et ses paires de
     langues y sont deja. Si le modele ne se lit pas (fichier absent, page
     ouverte en file://), les cartes se dessinent quand meme, avec le document
     comme source. */
  function normaliserDom() {
    var sortie = [];
    Array.prototype.forEach.call(
      document.querySelectorAll('#certifications ul.certs > li'),
      function (item) {
        var lien = item.querySelector('h3 a[href]');
        var meta = item.querySelector('.cert-meta');
        if (!lien || !meta) {
          return;
        }
        var nom = net(lien.textContent);
        var paires = meta.querySelectorAll('.l-fr, .l-en');
        var premier = net(meta.firstChild ? meta.firstChild.textContent : '');
        sortie.push({
          nom: { fr: nom, en: nom },
          emetteur: { fr: premier.replace(/[\/\s]+$/, ''), en: premier.replace(/[\/\s]+$/, '') },
          periode: {
            fr: paires[0] ? net(paires[0].textContent) : '',
            en: paires[1] ? net(paires[1].textContent) : ''
          },
          statut: {
            fr: paires[2] ? net(paires[2].textContent) : '',
            en: paires[3] ? net(paires[3].textContent) : ''
          },
          verification: lien.getAttribute('href')
        });
      }
    );
    return sortie;
  }

  function logoEmetteur(nom) {
    for (var i = 0; i < LOGOS.length; i += 1) {
      if (LOGOS[i].motif.test(nom)) {
        return LOGOS[i].fichier;
      }
    }
    return '';
  }

  function carteCert(cert) {
    var carte = noeud('li', 'cc-card');

    var fichier = logoEmetteur(net(cert.emetteur.fr));
    if (fichier) {
      var logo = noeud('img', 'cc-logo');
      logo.setAttribute('src', fichier);
      logo.setAttribute('alt', '');
      logo.setAttribute('aria-hidden', 'true');
      /* Ni width ni height : le PNG du depot ne fait pas 35 sur 35, et la boite
         est tenue par la feuille (2,2rem, object-fit: contain). Ecrire un ratio
         faux pour un cadre fixe ne servirait a rien. */
      logo.setAttribute('loading', 'lazy');
      logo.setAttribute('decoding', 'async');
      carte.appendChild(logo);
    }

    var corps = noeud('div', 'cc-card-body');

    var emetteur = noeud('p', 'cc-emetteur');
    emetteur.appendChild(paire(cert.emetteur.fr, cert.emetteur.en));
    corps.appendChild(emetteur);

    var nom = noeud('h3', 'cc-nom');
    nom.appendChild(paire(cert.nom.fr, cert.nom.en));
    corps.appendChild(nom);

    var meta = noeud('p', 'cc-meta');
    meta.appendChild(paire(cert.periode.fr, cert.periode.en));
    corps.appendChild(meta);

    var statut = noeud('p', 'cc-statut');
    statut.appendChild(paire(cert.statut.fr, cert.statut.en));
    corps.appendChild(statut);

    var lien = noeud('a', 'cc-lien');
    lien.setAttribute('href', cert.verification);
    lien.appendChild(paire("V\u00e9rifier chez l'\u00e9metteur", 'Verify with the issuer'));
    /* Six liens qui portent le meme texte ne sont pas discernables dans une liste
       de liens : le nom accessible porte le nom de la certification, dans la
       langue de la page, et commence par le texte visible. */
    lien.setAttribute('data-cc-label-fr',
      "V\u00e9rifier chez l'\u00e9metteur : " + cert.nom.fr);
    lien.setAttribute('data-cc-label-en', 'Verify with the issuer: ' + cert.nom.en);
    var fleche = noeud('span', 'cc-lien-fleche');
    fleche.setAttribute('aria-hidden', 'true');
    fleche.textContent = '\u2197';
    lien.appendChild(fleche);
    corps.appendChild(lien);

    carte.appendChild(corps);
    return carte;
  }

  function dessinerCartes(liste) {
    var listeCartes = noeud('ul', 'cc-certs');
    liste.forEach(function (cert) {
      listeCartes.appendChild(carteCert(cert));
    });

    var racineCartes = noeud('div', 'cc-root cc-root-certs');
    racineCartes.appendChild(listeCartes);
    slots.certs.appendChild(racineCartes);

    /* Classe d'etat sur la section qui porte le slot : c'est la feuille du
       module qui masque l'ancienne liste, et sans JavaScript la classe n'existe
       pas, donc la liste d'origine reste entiere. Aucun retrait du DOM. */
    var section = document.getElementById('certifications');
    if (section) {
      section.classList.add('cc-cards-on');
    }

    /* Les noms accessibles des liens ont ete ecrits avec les cartes : la passe
       d'attributs tourne donc une seconde fois, apres elles, dans la langue du
       document a cet instant. */
    poserAttributsLangue();
  }

  function lireModele() {
    return new Promise(function (resoudre, rejeter) {
      if (!window.fetch) {
        rejeter(new Error('fetch absent'));
        return;
      }
      var fini = false;
      var minuteur = window.setTimeout(function () {
        if (!fini) {
          fini = true;
          rejeter(new Error('modele trop long'));
        }
      }, 1500);
      window.fetch(FICHIER_MODELE, { credentials: 'same-origin' })
        .then(function (reponse) {
          if (!reponse.ok) {
            throw new Error('modele ' + reponse.status);
          }
          return reponse.json();
        })
        .then(function (modele) {
          if (fini) {
            return;
          }
          fini = true;
          window.clearTimeout(minuteur);
          resoudre(modele);
        })
        .catch(function (erreur) {
          if (fini) {
            return;
          }
          fini = true;
          window.clearTimeout(minuteur);
          rejeter(erreur);
        });
    });
  }

  function peindreCartes() {
    lireModele()
      .then(function (modele) {
        var actives = normaliserModele(modele);
        if (!actives.length) {
          throw new Error('modele sans certification active');
        }
        return actives;
      })
      .catch(function () {
        return normaliserDom();
      })
      .then(function (liste) {
        if (liste.length) {
          dessinerCartes(liste);
        }
        annoncerPret();
      })
      .catch(function () {
        annoncerPret();
      });
  }

  /* ---------------------------------------- 3. clin d'oeil et fenetre Coco */

  var voile = null;
  var fenetre = null;
  var declencheur = null;
  var boutonFermer = null;
  var photo = null;
  var annonce = null;
  var annonceEtat = null;
  var xProtege = false;

  function construireCoco() {
    var racineCoco = noeud('div', 'cc-root cc-root-coco');

    var ligne = noeud('p', 'cc-oeil');
    declencheur = noeud('button', 'cc-open');
    declencheur.type = 'button';
    declencheur.id = 'cc-open';
    declencheur.setAttribute('aria-haspopup', 'dialog');
    declencheur.setAttribute('aria-expanded', 'false');
    declencheur.setAttribute('aria-controls', 'coco-win');
    /* Le bouton affiche Coco, ce qui ne dit pas ce qu'il fait : son nom
       accessible, lui, le dit, dans la langue de la page. Le title reprend le
       meme texte pour la souris, donc les deux ne peuvent pas diverger. */
    declencheur.setAttribute('data-cc-label-fr', 'Afficher la photo de Coco');
    declencheur.setAttribute('data-cc-label-en', "Show Coco's photo");
    declencheur.setAttribute('data-cc-titre-fr', 'Afficher la photo de Coco');
    declencheur.setAttribute('data-cc-titre-en', "Show Coco's photo");

    var icone = noeud('span', 'cc-open-ic');
    icone.setAttribute('aria-hidden', 'true');
    icone.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      '<path d="M20.5 5H3.5A1.5 1.5 0 0 0 2 6.5v11A1.5 1.5 0 0 0 3.5 19h17a1.5 1.5 0 0 0 1.5-1.5v-11A1.5 1.5 0 0 0 20.5 5Zm0 1.5v2.1l-3.9 3.5-2.3-2.1-4.6 4.2-4.2-3.6V6.5h15ZM3.5 17.5v-1.6l4.2 3.6h-4.2v-2Zm17 0h-4l-6.6-5.6 2.4-2.2 8.2 7.8Z"/>' +
      '</svg>';
    declencheur.appendChild(icone);
    declencheur.appendChild(document.createTextNode('Coco'));
    ligne.appendChild(declencheur);
    racineCoco.appendChild(ligne);

    voile = noeud('div', 'cc-veil');
    voile.id = 'cc-veil';
    voile.hidden = true;

    fenetre = noeud('div', 'cc-win');
    fenetre.id = 'coco-win';
    fenetre.hidden = true;
    fenetre.setAttribute('role', 'dialog');
    fenetre.setAttribute('aria-modal', 'true');
    /* Le dialogue se nomme par ce qu'il montre, pas par un nom de fichier : la
       barre de titre garde coco.jpg, qui est un choix retro, et c'est
       l'aria-label qui porte le nom calcule, dans la langue de la page. */
    fenetre.setAttribute('data-cc-label-fr', 'Photo de Coco, la perruche');
    fenetre.setAttribute('data-cc-label-en', "Coco's photo, the budgie");

    var barre = noeud('div', 'cc-bar');
    var titre = noeud('span', 'cc-titre');
    titre.textContent = 'coco.jpg';
    barre.appendChild(titre);

    boutonFermer = noeud('button', 'cc-close');
    boutonFermer.type = 'button';
    boutonFermer.id = 'coco-close';
    boutonFermer.setAttribute('data-cc-label-fr', 'Fermer');
    boutonFermer.setAttribute('data-cc-label-en', 'Close');
    var croix = noeud('span');
    croix.setAttribute('aria-hidden', 'true');
    croix.textContent = '\u00d7';
    boutonFermer.appendChild(croix);
    barre.appendChild(boutonFermer);
    fenetre.appendChild(barre);

    var corps = noeud('div', 'cc-corps');
    photo = noeud('img', 'cc-photo');
    photo.id = 'coco-photo';
    photo.setAttribute('src', '../img/coco.jpg');
    photo.setAttribute('width', '720');
    photo.setAttribute('height', '702');
    photo.setAttribute('loading', 'lazy');
    photo.setAttribute('decoding', 'async');
    photo.setAttribute('data-cc-alt-fr', 'Coco, une perruche ondul\u00e9e blanche suspendue la t\u00eate en bas dans sa cage');
    photo.setAttribute('data-cc-alt-en', 'Coco, a white budgie hanging upside down in her cage');
    corps.appendChild(photo);
    fenetre.appendChild(corps);

    voile.appendChild(fenetre);
    racineCoco.appendChild(voile);

    /* L'annonce : la fenetre s'ouvre et se ferme sur place, et le focus seul ne
       le dit pas a un lecteur d'ecran. La region est vide au chargement, donc
       elle ne parle pas toute seule, et une annonce deja faite est reecrite dans
       la langue neuve a chaque bascule, comme celle de la carte #28.

       Sur une bascule de langue, trois regions vivantes de la page parlent
       ensemble (#langue-annonce, #mode-annonce et celle-ci) : c'est la bascule
       qui les met en concurrence, pas ce module, et c'est deja le cas pour la
       carte #28. Sur l'ouverture et sur la fermeture, seule celle-ci parle. */
    annonce = noeud('p', 'cc-sr');
    annonce.setAttribute('role', 'status');
    racineCoco.appendChild(annonce);

    slots.coco.appendChild(racineCoco);

    declencheur.addEventListener('click', ouvrirFenetre);
    boutonFermer.addEventListener('click', fermerFenetre);
    voile.addEventListener('click', function (ev) {
      if (ev.target === voile) {
        fermerFenetre();
      }
    });

    /* Echap ferme la fenetre et rend le focus au declencheur, et Tab reste dans
       la fenetre : le piege est sur document parce qu'un focus qui sortirait de
       la boite ne remonterait plus jusqu'au voile. Il ne fait rien quand la
       fenetre est fermee, donc il ne peut pas gener la boite du mode. */
    document.addEventListener('keydown', function (ev) {
      if (voile.hidden) {
        return;
      }
      if (ev.key === 'Escape' || ev.key === 'Esc') {
        ev.preventDefault();
        fermerFenetre();
        return;
      }
      if (ev.key !== 'Tab') {
        return;
      }
      var pieges = focusables();
      if (!pieges.length) {
        ev.preventDefault();
        return;
      }
      var premier = pieges[0];
      var dernier = pieges[pieges.length - 1];
      var dedans = fenetre.contains(document.activeElement);
      if (ev.shiftKey && (!dedans || document.activeElement === premier)) {
        ev.preventDefault();
        dernier.focus();
      } else if (!ev.shiftKey && (!dedans || document.activeElement === dernier)) {
        ev.preventDefault();
        premier.focus();
      }
    });

    poserAttributsLangue();
  }

  function focusables() {
    return Array.prototype.slice
      .call(fenetre.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])'))
      .filter(function (e) {
        return !e.disabled && e.tabIndex >= 0 && e.offsetParent !== null;
      });
  }

  /* Les deux annonces, ecrites une fois ici et lues a l'ouverture comme a la
     fermeture. Aucune phrase n'est dupliquee ailleurs. */
  var ANNONCES = {
    ouvert: {
      fr: 'Photo de Coco ouverte. Echap la referme.',
      en: "Coco's photo is open. Escape closes it."
    },
    ferme: {
      fr: 'Photo de Coco refermee.',
      en: "Coco's photo is closed."
    }
  };

  function annoncerEtat(etat) {
    if (!annonce) {
      return;
    }
    annonceEtat = etat;
    var phrase = ANNONCES[etat];
    if (phrase) {
      annonce.textContent = langue === 'en' ? phrase.en : phrase.fr;
    }
  }

  /* Le raccourci global X de pro.js bascule le mode depuis n'importe ou. Sous un
     dialogue aria-modal, cette bascule changerait le theme de la page derriere
     la fenetre, et l'aria-modal deviendrait un mensonge sur un chemin clavier
     reel. pro.js protege sa propre boite de la meme facon, avec
     stopImmediatePropagation : ce module se protege lui-meme, et ne demande rien
     a pro.js. L'ecouteur est en phase de capture, donc avant le raccourci, et il
     n'existe que tant que le voile est affiche. */
  function bloquerRaccourci(ev) {
    if (ev.key !== 'x' && ev.key !== 'X') {
      return;
    }
    if (ev.ctrlKey || ev.metaKey || ev.altKey) {
      return;
    }
    ev.preventDefault();
    ev.stopImmediatePropagation();
  }

  function poserGardeX() {
    if (xProtege) {
      return;
    }
    xProtege = true;
    document.addEventListener('keydown', bloquerRaccourci, true);
  }

  function retirerGardeX() {
    if (!xProtege) {
      return;
    }
    xProtege = false;
    document.removeEventListener('keydown', bloquerRaccourci, true);
  }

  /* Le fond ne defile pas sous la modale, et la barre de defilement reste en
     place. C'est une decision mesuree, pas un confort : masquer la barre la fait
     disparaitre, le viewport s'elargit de sa largeur, et les elements FIXES se
     recentrent de 7,50 px sous un scrim a 60 % qui les laisse voir. La gouttiere
     reservee gardait tout le monde a 0,00, mais elle ouvre une bande de 15 px au
     bord droit qu'aucune couche fixe ne peut peindre : un div fixed force a
     2000 px s'y arrete net a x = 1409, et elementFromPoint y rend null. Entre
     une barre visible et une bande de page qu'aucun voile ne peut assombrir, la
     barre est le moindre ecart.

     Le verrou est donc tenu par les gestes, et par eux seuls : molette et
     touchmove avales, touches de defilement avalees, et la position rappelee des
     qu'elle bouge malgre tout, ce qui couvre le seul chemin qui reste, glisser
     le pouce de la barre. Mesure, sur 1424 x 749 avec une barre de 15 px :
     molette 6000 vers 6000, Page suivante, Fin, Espace et fleche 6000 vers 6000,
     pouce glisse 6000 vers 6000, et un scrollTo direct ramene a l'ancre. Apres
     fermeture la molette defile de nouveau, 6000 vers 6300. scroll-behavior
     passe en auto le temps du verrou, sinon le rappel serait une animation en
     douceur qui repartirait a chaque evenement ; c'est la seule ecriture sur
     <html>, elle est retiree a la fermeture, et un style redevenu vide laisse
     l'attribut absent. Sans JavaScript, rien de tout cela n'existe. Idempotent :
     un drapeau, et des ecouteurs retires par la meme fonction qui les a poses. */
  var TOUCHES_DEFILEMENT = {
    PageDown: 1, PageUp: 1, Home: 1, End: 1, ArrowUp: 1, ArrowDown: 1,
    ArrowLeft: 1, ArrowRight: 1, ' ': 1, Spacebar: 1
  };
  var verrouPose = false;
  var ancreDefilement = null;
  var ancienScrollBehavior = '';

  /* Un geste ne doit etre rendu que si la fenetre peut elle-meme le consommer :
     sa boite defile quand la photo depasse la hauteur du viewport. La condition
     porte donc sur un ancetre reellement defilant, pas sur l'appartenance a la
     fenetre : le focus est DANS la fenetre a l'ouverture, donc un simple
     "cible dans la fenetre" rendait la touche, et Page suivante faisait
     defiler la page sous la modale (mesure : 6000 vers 9425). */
  function defilementInterne(cible) {
    if (!fenetre || !cible || !fenetre.contains(cible)) {
      return false;
    }
    var e = cible.nodeType === 1 ? cible : cible.parentElement;
    while (e) {
      var style = window.getComputedStyle(e);
      var debord = style.overflowY;
      if ((debord === 'auto' || debord === 'scroll') && e.scrollHeight > e.clientHeight + 1) {
        return true;
      }
      if (e === fenetre) {
        break;
      }
      e = e.parentElement;
    }
    return false;
  }

  function bloquerMolette(ev) {
    if (defilementInterne(ev.target)) {
      return;
    }
    ev.preventDefault();
  }

  function bloquerTactile(ev) {
    if (defilementInterne(ev.target)) {
      return;
    }
    ev.preventDefault();
  }

  function bloquerTouchesDefilement(ev) {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) {
      return;
    }
    if (!TOUCHES_DEFILEMENT[ev.key]) {
      return;
    }
    if (defilementInterne(ev.target)) {
      return;
    }
    ev.preventDefault();
  }

  function rappelerPosition() {
    if (ancreDefilement === null) {
      return;
    }
    var actuel = window.pageYOffset || document.documentElement.scrollTop || 0;
    if (Math.abs(actuel - ancreDefilement) > 0.5) {
      window.scrollTo(0, ancreDefilement);
    }
  }

  function verrouillerDefilement() {
    if (verrouPose) {
      return;
    }
    verrouPose = true;
    ancreDefilement = window.pageYOffset || document.documentElement.scrollTop || 0;
    ancienScrollBehavior = racine.style.scrollBehavior;
    racine.style.scrollBehavior = 'auto';
    document.addEventListener('wheel', bloquerMolette, { passive: false });
    document.addEventListener('touchmove', bloquerTactile, { passive: false });
    document.addEventListener('keydown', bloquerTouchesDefilement, true);
    document.addEventListener('scroll', rappelerPosition, { passive: true });
  }

  function libererDefilement() {
    if (!verrouPose) {
      return;
    }
    verrouPose = false;
    document.removeEventListener('wheel', bloquerMolette, { passive: false });
    document.removeEventListener('touchmove', bloquerTactile, { passive: false });
    document.removeEventListener('keydown', bloquerTouchesDefilement, true);
    document.removeEventListener('scroll', rappelerPosition, { passive: true });
    racine.style.scrollBehavior = ancienScrollBehavior;
    ancienScrollBehavior = '';
    ancreDefilement = null;
    /* Un style inline redevenu vide laisserait un style="" sur l'element racine :
       on retire l'attribut plutot que de laisser ce residu. */
    if (racine.getAttribute('style') !== null && racine.style.length === 0) {
      racine.removeAttribute('style');
    }
  }

  function ouvrirFenetre() {
    if (!voile || !voile.hidden) {
      return;
    }
    verrouillerDefilement();
    poserGardeX();
    voile.hidden = false;
    fenetre.hidden = false;
    declencheur.setAttribute('aria-expanded', 'true');
    boutonFermer.focus();
    annoncerEtat('ouvert');
  }

  /* Le focus revient toujours au declencheur : c'est le seul noeud qui ouvre la
     fenetre, donc le seul endroit ou le rendre. */
  function fermerFenetre() {
    if (!voile || voile.hidden) {
      return;
    }
    voile.hidden = true;
    fenetre.hidden = true;
    declencheur.setAttribute('aria-expanded', 'false');
    retirerGardeX();
    libererDefilement();
    declencheur.focus();
    annoncerEtat('ferme');
  }

  /* ------------------------------------------------------------ la langue */

  /* Les attributs qui ne peuvent pas porter deux langues a la fois sont ecrits
     en data-* sur mes propres noeuds, et poses ici. Le perimetre est la classe
     .cc-root, qui n'appartient qu'a ce module : les cartes de certifications et
     la fenetre sont couvertes, et aucun noeud du document n'est touche. Un noeud
     sans la version demandee n'est pas modifie. */
  function poserPaires(attribut, donnee) {
    Array.prototype.forEach.call(
      document.querySelectorAll('.cc-root [' + donnee + '-fr]'),
      function (e) {
        var valeur = langue === 'en' ? e.getAttribute(donnee + '-en') : e.getAttribute(donnee + '-fr');
        if (valeur) {
          e.setAttribute(attribut, valeur);
        }
      }
    );
  }

  function poserAttributsLangue() {
    poserPaires('title', 'data-cc-titre');
    poserPaires('aria-label', 'data-cc-label');
    poserPaires('alt', 'data-cc-alt');
  }

  /* L'evenement part a chaque application de la langue, initialisation et clic
     sur la langue deja active compris : il est donc idempotent, et il compare la
     langue annoncee a la mienne avant d'agir. Dispatch sur document, en
     bubbles: false, donc un auditeur pose sur window ne recevrait rien. */
  document.addEventListener('profile-langchange', function (ev) {
    var annoncee = ev && ev.detail && ev.detail.lang === 'en' ? 'en' : 'fr';
    if (annoncee === langue) {
      return;
    }
    langue = annoncee;
    poserAttributsLangue();
    /* Une annonce deja faite est reecrite dans la langue neuve : la garder dans
       l'autre langue serait le defaut que la carte #28 a corrige. Muette tant que
       rien n'a ete annonce, donc aucun bavardage au chargement ni sur un clic de
       la langue deja active. */
    if (annonceEtat) {
      annoncerEtat(annonceEtat);
    }
  });

  /* --------------------------------------------------------------- montage */

  function annoncerPret() {
    if (pret) {
      return;
    }
    pret = true;
    document.dispatchEvent(new CustomEvent('pro:module-ready', {
      detail: { module: 'certs-coco', slot: '#slot-certs' }
    }));
  }

  suivreCompteurs();
  construireCoco();
  peindreCartes();
})();
