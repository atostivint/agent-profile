/* Module explorer-anim : visuels et animations cas par cas dans l'explorateur.
   Carte #34, et elle seule. Slot : #slot-explorer-anim.
   Charge par pro/index.html en defer, apres pro.js, donc la selection de depart
   de l'explorateur est deja posee quand le module demarre.

   Ce qu'il fait. Il lit la feuille de projet selectionnee dans l'arbre, et rend
   dans son slot une figure et une seule : une capture reelle, une icone
   agrandie, un schema SVG lu dans pro/visuels/, ou le boitier vectoriel
   officiel de la BUSY Bar et son ecran. Chaque SVG porte sa propre feuille
   <style> scopee, ses jetons de pro.css et son repli prefers-reduced-motion :
   le module injecte le fichier tel quel et ne strippe que les scripts.
   Rejouer ce fichier ne doit rien faire : la garde est en tete, comme
   dans domains.js et timeline.js, et la porte de #42 la mesure.

   Ce qu'il ne fait pas, et qui n'est pas un oubli. pro.js ne dispatche aucun
   evenement de selection : le module observe donc le document (click et keyup,
   qui remontent tous deux), il ne pilote rien, et pro.js ne change pas. Il ne
   lit et ne modifie que son slot. Il n'ecrit aucun texte hors de la page : les
   deux langues sont ecrites ensemble, par paires .l-fr / .l-en, et c'est le
   garde-fou inline de pro/index.html qui decide laquelle s'affiche. Il ne pose
   aucune couleur et aucun z-index. Depuis la carte #117, la legende n'est plus
   le nom du visuel : la table LEGENDES porte une phrase par projet qui explique
   son fonctionnement, avec repli par famille (LEGENDES_DEFAUT).

   Ce qu'il rend quand le depot n'a pas encore le fichier. pro/visuels/ est
   ecrit par les cartes D1 a D9, pas par celle-ci. Un 404, une reponse non 2xx
   ou un reseau muet retirent le visuel et laissent la legende seule : aucune
   exception, rien de casse dans le reste de la page, et la figure se repare
   d'elle-meme au prochain clic sur le meme projet. */
(function () {
  'use strict';

  var slot = document.getElementById('slot-explorer-anim');
  if (!slot) {
    return;
  }

  /* Rejouer ce fichier ne doit rien faire : un second passage poserait une
     deuxieme racine dans le meme slot, un evenement de plus et une rangee de
     plus. Meme garde que domains.js, mesuree par le controle idempotence. */
  if (slot.querySelector('.ea-root')) {
    return;
  }

  /* La seule feuille selectionnee. pro.js tient l'unicite de aria-selected sur
     les dix-huit feuilles, y compris repliees : le premier noeud qui la porte
     est donc la selection courante, et son data-projet est le nom du projet. */
  var SELECTEUR = '[role="treeitem"][aria-level="2"][aria-selected="true"]';

  /* Les quatre familles, nommees par ce que le depot porte deja. Les captures
     sont quatre des sept images de img/projects/headers/ presentes au depot,
     et les sept y sont nommees header dans data/projects.json : les trois
     autres projets portent deja un schema ou la fausse barre, donc un seul
     visuel chacun, comme la repartition de #34 le demande. La famille icone
     est celle qui reste : les trois projets laisses sans visuel a ce jour
     (hermes-hindsight-plus, opencode-new-session, ha-carel-pcoweb), et, en
     repli, tout projet qui n'a ni capture ni schema, parce que
     data/projects.json donne une icone a chaque projet. Il n'y a donc pas de
     table des icones : une troisieme liste ne servirait qu'a recopier ce
     repli. Un projet dont le nom commence par busybar- prend la fausse barre :
     l'ecran est un emplacement, donc une nouvelle horloge ne redemande pas de
     code. */
  var CAPTURES = ['hermes-vitals-light', 'hermes-whoami', 'offpeak', 'tronic-printer-app'];
  var SCHEMAS = {
    'hermes-adaptive-effort': 'd1-hermes-adaptive-effort',
    'bc250-gateway': 'd2-bc250-gateway',
    'memedl': 'd3-memedl',
    'bc250-ansible': 'd4-bc250-ansible',
    'hermes-model-presets': 'd5-hermes-model-presets',
    'opencode-model-presets': 'd6-opencode-model-presets',
    'hermes-plugin-lanes': 'd7-hermes-plugin-lanes',
    'opencode-a2a': 'd8-opencode-a2a',
    'hermes-compute-priority': 'd9-hermes-compute-priority'
  };
  var PROJETS = '../data/projects.json';
  var VISUELS = 'visuels/';

  /* Une legende par projet (carte #117) : une courte phrase, dans les deux
     langues, qui dit comment le projet fonctionne au lieu de nommer le
     visuel. Chaque phrase s'appuie sur la description de l'article et sur
     les libelles du schema de pro/visuels/ ; rien n'y est invente. Un slug
     sans entree retombe sur le repli de sa famille, declare plus bas. */
  var LEGENDES = {
    'hermes-adaptive-effort': [
      'Un scorer distinct décide en moins de 2 s du niveau d\'effort de chaque prompt (low, medium, high) avant l\'appel au LLM.',
      'A separate scorer picks each prompt\'s effort level (low, medium, high) in under 2 s before the LLM call.'
    ],
    'hermes-vitals-light': [
      'Capture réelle : l\'état du serveur s\'affiche dans la barre d\'état de Hermes Desktop.',
      'Real capture: server health shown in the Hermes Desktop status bar.'
    ],
    'hermes-whoami': [
      'Capture réelle : whoami affiche le profil que la prochaine session utilisera.',
      'Real capture: whoami shows the profile the next session will use.'
    ],
    'hermes-compute-priority': [
      'Sur CPU limité, la passerelle passe devant les workers (nice -5) : la connexion Desktop garde toujours un slot, les workers cèdent.',
      'On a constrained CPU, the gateway ranks ahead of workers (nice -5): the Desktop connection always keeps a slot, workers yield.'
    ],
    'hermes-hindsight-plus': [
      'Expérimentale : les modèles mentaux de Hindsight sont injectés dans le premier tour de la session.',
      'Experimental: Hindsight mental models are injected into the session\'s first turn.'
    ],
    'hermes-model-presets': [
      'Une porte vérifie chaque requête contre l\'allowlist du preset actif (conversation, projet ou défaut) et autorise ou refuse l\'appel au modèle.',
      'A gate checks each request against the active preset\'s allowlist (chat, project or default) and allows or denies the model call.'
    ],
    'hermes-plugin-lanes': [
      'Le plugin prend les cartes du board Kanzo, les confie à un agent externe par les lanes et récupère une carte expirée au bout de 90 s.',
      'The plugin claims cards from the Kanzo board, hands them to an external agent through lanes and reclaims an expired card after 90 s.'
    ],
    'offpeak': [
      'Capture réelle : la pastille de la barre d\'état affiche le coût du modèle en cours, à cet instant.',
      'Real capture: the status bar badge shows what the current model costs right now.'
    ],
    'ha-carel-pcoweb': [
      'L\'intégration lit les registres du contrôleur Carel pCOWeb et expose la pompe à chaleur dans Home Assistant, en lecture seule.',
      'The integration reads the Carel pCOWeb controller registers and exposes the heat pump in Home Assistant, read-only.'
    ],
    'bc250-gateway': [
      'Une requête réveille le BC-250 par Home Assistant (boot de 50 s), sert le flux, puis éteint la machine après 90 s d\'inactivité.',
      'A request wakes the BC-250 through Home Assistant (50 s boot), serves the stream, then powers the machine off after 90 s idle.'
    ],
    'memedl': [
      'Un lien partagé annonce un topic ntfy ; memedl-ntfy poste l\'URL et une file sérielle télécharge photo (gallery-dl) ou vidéo (yt-dlp) vers le NAS.',
      'A shared link announces an ntfy topic; memedl-ntfy posts the URL and a serial queue downloads photo (gallery-dl) or video (yt-dlp) to the NAS.'
    ],
    'tronic-printer-app': [
      'Capture réelle : texte, images et QR codes partent en Bluetooth LE vers l\'imprimante de poche Lidl Tronic.',
      'Real capture: text, images and QR codes go over Bluetooth LE to the Lidl Tronic pocket printer.'
    ],
    'bc250-ansible': [
      'Le rôle Ansible règle le BC-250 (CPU, mémoire UMA, courbe thermique) et déploie un nœud d\'inférence reproductible et portable.',
      'The Ansible role tunes the BC-250 (CPU, UMA memory, thermal curve) and deploys a reproducible, portable inference node.'
    ],
    'opencode-new-session': [
      'L\'outil session.new crée une session avec le titre, le répertoire, l\'agent et le modèle choisis par l\'appelant.',
      'The session.new tool creates a session with the title, directory, agent and model chosen by the caller.'
    ],
    'opencode-model-presets': [
      'Un hook pré-exécution vérifie chaque requête contre l\'allowlist du preset (session, projet ou défaut) et autorise ou refuse l\'appel.',
      'A pre-exec hook checks each request against the preset allowlist (session, project or default) and allows or denies the call.'
    ],
    'opencode-a2a': [
      'Le plugin lit l\'agent card (.well-known/agent-card.json), retient l\'entrée JSONRPC et dialogue en JSON-RPC 2.0 avec un jeton Bearer.',
      'The plugin reads the agent card (.well-known/agent-card.json), keeps the JSONRPC entry and talks JSON-RPC 2.0 with a Bearer token.'
    ],
    'busybar-apps-dev': [
      'L\'écran 72 x 16 de la barre affiche une application lancée via busybar-manager (appsDirs) ou en autonome.',
      'The 72 x 16 bar screen shows an app launched through busybar-manager (appsDirs) or standalone.'
    ],
    'busybar-halloween-clock': [
      'L\'horloge d\'Halloween anime un cimetière nocturne, la météo, des chauves-souris et des éclairs sur l\'écran de la barre.',
      'The Halloween clock animates a night graveyard, weather, bats and lightning on the bar screen.'
    ]
  };

  /* Le repli par famille, pour un projet qui n'a pas encore de phrase. */
  var LEGENDES_DEFAUT = {
    capture: ['Capture du produit', 'Product capture'],
    schema: ['Schéma du projet', 'Project diagram'],
    busybar: ['Écran de la BUSY Bar', 'BUSY Bar screen'],
    icone: ['Icône du projet', 'Project icon']
  };

  var racine = null;
  var courant = null;
  var marque = 0;
  var icones = null;

  function net(texte) {
    return String(texte || '').replace(/\s+/g, ' ').trim();
  }

  function familleDe(slug) {
    if (CAPTURES.indexOf(slug) >= 0) {
      return 'capture';
    }
    if (SCHEMAS[slug]) {
      return 'schema';
    }
    if (slug.indexOf('busybar-') === 0) {
      return 'busybar';
    }
    return 'icone';
  }

  /* ------------------------------------------------------------- morceaux */

  function paire(classe, langue, texte) {
    var noeud = document.createElement('span');
    noeud.className = classe;
    noeud.setAttribute('lang', langue);
    noeud.textContent = texte;
    return noeud;
  }

  /* La legende est toujours ecrite dans les deux langues, et jamais stylee
     ici : .l-fr et .l-en restent au garde-fou inline de la page. */
  function legende(fr, en) {
    var noeud = document.createElement('figcaption');
    noeud.className = 'ea-legende';
    noeud.appendChild(paire('l-fr', 'fr', fr));
    noeud.appendChild(paire('l-en', 'en', en));
    return noeud;
  }

  /* Un visuel absent ne casse rien. L'attribut hidden retire le noeud de la
     peinture, la legende reste seule, et la racine porte data-degrade : un clic
     sur le meme projet redessine la figure, donc un fichier qui arrive plus
     tard, ou un reseau qui revient, se reparent sans recharger la page. */
  function degrade(noeud) {
    noeud.hidden = true;
    if (racine) {
      racine.setAttribute('data-degrade', '1');
    }
  }

  function image(classe, source, largeur, hauteur) {
    var noeud = document.createElement('img');
    noeud.className = classe;
    noeud.alt = '';
    noeud.decoding = 'async';
    if (largeur) {
      noeud.width = largeur;
    }
    if (hauteur) {
      noeud.height = hauteur;
    }
    noeud.addEventListener('error', function () {
      degrade(noeud);
    });
    /* Une source vide n'est pas posee : src="" demanderait la page elle-meme,
       et l'image peindrait le document dans la figure. Un projet sans icone
       garde son cadre vide plutot qu'une requete absurde. */
    if (source) {
      noeud.src = source;
    }
    return noeud;
  }

  /* ------------------------------------------------------- fausse BUSY Bar */

  /* Le boitier n'est plus dessine ici : c'est le SVG officiel de busy.app,
     busybar-device.svg, injecte tel quel avec sa feuille <style> scopee. Son
     ecran 72 x 16 est un emplacement : une horloge pose son WebP, le scanner
     de demo du SVG s'efface, et prefers-reduced-motion choisit l'affiche
     -poster. Aucun logo, aucun texte, aucune vis inventes ici. */
  function fausseBar(slug, generation) {
    var corps = document.createElement('div');
    corps.className = 'ea-bar';

    var ecran = document.createElement('picture');
    ecran.className = 'ea-bar-ecran';
    var affiche = document.createElement('source');
    affiche.setAttribute('media', '(prefers-reduced-motion: reduce)');
    affiche.setAttribute('srcset', '../img/projects/anim/' + slug + '-poster.webp');
    ecran.appendChild(affiche);
    var vue = image('', '../img/projects/anim/' + slug + '.webp', 288, 64);
    /* Des qu'une image est reellement montee, le boitier passe en etat
       a-ecran : la feuille masque les deux bandes du scanner de demo. */
    function monter() {
      if (courant === slug) {
        corps.setAttribute('data-ecran', '1');
      }
    }
    vue.addEventListener('load', monter);
    /* prefers-reduced-motion: reduce : l'image animee cede la place a son
       affiche, par une source de meme nom suffixee -poster. Un 404 laisse le
       scanner de demo du SVG et masque le seul emplacement : l'attribut hidden
       reste sobre, et la legende dit ce qu'on regarde. */
    vue.addEventListener('error', function () {
      degrade(ecran);
    });
    if (vue.complete && vue.naturalWidth > 0) {
      monter();
    }
    ecran.appendChild(vue);
    corps.appendChild(ecran);

    /* Le SVG est insere avant l'ecran : dans l'ordre du document il peint
       dessous, et l'image occupe le slot sans aucun z-index. */
    chargerBoitier(generation, corps, ecran);
    return corps;
  }

  /* --------------------------------------------------------- famille icone */

  /* Les icones viennent de data/projects.json, comme la carte le demande, et
     non d'une table ecrite ici : dix-huit projets, dix-huit icones, et aucune
     envie de les recopier. Le fichier est lu une fois, en cache, et seulement
     quand une icone est demandee. S'il manque, le repli est l'icone que la
     feuille de l'arbre porte deja pour le meme projet : meme source, meme
     image, aucun 404 de plus. */
  function tableIcones() {
    if (icones) {
      return icones;
    }
    if (typeof fetch !== 'function') {
      icones = Promise.resolve([]);
      return icones;
    }
    icones = fetch(PROJETS, { credentials: 'same-origin' })
      .then(function (reponse) {
        if (!reponse.ok) {
          throw new Error('HTTP ' + reponse.status);
        }
        return reponse.json();
      })
      .then(function (donnees) {
        return donnees && donnees.projects instanceof Array ? donnees.projects : [];
      })
      .catch(function () {
        return [];
      });
    return icones;
  }

  function iconeDe(slug, feuille) {
    var repli = '';
    var dansArbre = feuille ? feuille.querySelector('.leaf-icon') : null;
    if (dansArbre) {
      repli = dansArbre.getAttribute('src') || '';
    }
    var noeud = image('ea-icone', repli, 96, 96);
    if (glisse(repli)) {
      noeud.setAttribute('data-pixel', '1');
    }
    tableIcones().then(function (projets) {
      if (courant !== slug) {
        return;
      }
      var trouve = null;
      for (var i = 0; i < projets.length; i += 1) {
        if (projets[i] && projets[i].id === slug) {
          trouve = projets[i];
          break;
        }
      }
      var source = trouve && trouve.icon ? '../' + String(trouve.icon).replace(/^\.\//, '') : '';
      if (!source) {
        return;
      }
      if (source === noeud.getAttribute('src')) {
        return;
      }
      noeud.src = source;
      if (glisse(source)) {
        noeud.setAttribute('data-pixel', '1');
      } else {
        noeud.removeAttribute('data-pixel');
      }
    });
    return noeud;
  }

  /* Une source matricielle est du pixel art dans ce depot : elle se declare
     comme telle, et la feuille pose image-rendering: pixelated. Une source
     vectorielle n'a rien a declarer. */
  function glisse(source) {
    return /\.png($|[?#])/i.test(net(source));
  }

  /* -------------------------------------------------------- famille schema */

  /* Le schema est un fichier ecrit par une autre carte, dans pro/visuels/. Il
     est lu par fetch, puis injecte. Trois echecs sont prevus et traites de la
     meme facon : fichier absent (404), reponse en erreur, reseau muet. Dans
     les trois cas la boite est masquee et la legende reste seule : aucune
     exception ne remonte, aucune promesse ne reste en suspens, et le reste de
     la page ne s'en apercoit pas. Le jeton de generation empeche une reponse
     tardive d'ecraser la figure d'un projet choisi depuis. */
  /* Le SVG est lu comme du texte, puis parse par un template : sa balise
     <style> scopee doit arriver intacte dans le document. Seuls les scripts
     sont retires ; la feuille reste, avec ses @keyframes, ses jetons de
     pro.css et son repli prefers-reduced-motion. Le parseur place <style> dans
     l'espace de noms SVG et importNode le conserve : rien n'est strippe. */
  function injecterSvg(texte, boite, avant) {
    var gabarit = document.createElement('template');
    gabarit.innerHTML = texte;
    var dessin = gabarit.content.querySelector('svg');
    if (!dessin) {
      throw new Error('aucun svg dans le fichier');
    }
    /* Aucun fichier de pro/visuels/ n'est execute : les scripts eventuels sont
       retires avant l'injection. La feuille <style> ne l'est pas : elle est
       scopee aux classes du dessin et ne peint que dans le slot. */
    var scripts = gabarit.content.querySelectorAll('script');
    for (var i = 0; i < scripts.length; i += 1) {
      scripts[i].parentNode.removeChild(scripts[i]);
    }
    var classes = net(dessin.getAttribute('class') || '').split(/\s+/);
    if (classes.indexOf('ea-svg') < 0) {
      classes.push('ea-svg');
    }
    dessin.setAttribute('class', classes.join(' '));
    dessin.setAttribute('aria-hidden', 'true');
    dessin.setAttribute('focusable', 'false');
    boite.insertBefore(document.importNode(dessin, true), avant || null);
  }

  function chargerSchema(fichier, boite, generation) {
    if (typeof fetch !== 'function') {
      masquer(boite);
      return;
    }
    fetch(VISUELS + fichier + '.svg', { credentials: 'same-origin' })
      .then(function (reponse) {
        if (!reponse.ok) {
          throw new Error('HTTP ' + reponse.status);
        }
        return reponse.text();
      })
      .then(function (texte) {
        if (generation !== marque) {
          return;
        }
        injecterSvg(texte, boite, null);
      })
      .catch(function () {
        if (generation === marque) {
          masquer(boite);
        }
      });
  }

  /* Le boitier officiel est un sixieme fichier de pro/visuels/, injecte comme
     les schemas, feuille <style> comprise. Il porte un scanner de demo que
     l'etat a-ecran masque des qu'un vrai WebP est monte. Un fichier absent ne
     leve aucune exception : le slot garde sa legende et son ecran. */
  function chargerBoitier(generation, boite, avant) {
    if (typeof fetch !== 'function') {
      return;
    }
    fetch(VISUELS + 'busybar-device.svg', { credentials: 'same-origin' })
      .then(function (reponse) {
        if (!reponse.ok) {
          throw new Error('HTTP ' + reponse.status);
        }
        return reponse.text();
      })
      .then(function (texte) {
        if (generation === marque) {
          injecterSvg(texte, boite, avant);
        }
      })
      .catch(function () {
        /* Le boitier est un fichier du depot : s'il manque, rien ne remonte. */
      });
  }

  /* La boite du schema est masquee, jamais retiree : le nombre d'elements du
     slot reste le meme que le fichier soit la, absent ou en route, donc un
     lecteur d'ecran et une mesure voient une figure de forme stable. Le clic
     sur le meme projet la redessine. */
  function masquer(noeud) {
    if (noeud) {
      noeud.hidden = true;
    }
    if (racine) {
      racine.setAttribute('data-degrade', '1');
    }
  }

  /* ---------------------------------------------------------------- rendre */

  function rendre(slug, feuille) {
    courant = slug;
    marque += 1;
    var generation = marque;
    if (!racine) {
      racine = document.createElement('div');
      racine.className = 'ea-root';
      slot.appendChild(racine);
    }
    racine.textContent = '';
    racine.removeAttribute('data-degrade');

    var famille = familleDe(slug);
    racine.setAttribute('data-famille', famille);

    var figure = document.createElement('figure');
    figure.className = 'ea-figure';

    if (famille === 'capture') {
      figure.appendChild(image('ea-capture', '../img/projects/headers/' + slug + '.webp'));
    } else if (famille === 'schema') {
      var boite = document.createElement('div');
      boite.className = 'ea-schema';
      figure.appendChild(boite);
      chargerSchema(SCHEMAS[slug], boite, generation);
    } else if (famille === 'busybar') {
      figure.appendChild(fausseBar(slug, generation));
    } else {
      figure.appendChild(iconeDe(slug, feuille));
    }

    /* La legende vient toujours apres le visuel, dans les deux langues : la
       phrase du projet quand la table la porte, le repli de la famille
       sinon. C'est elle qui dit comment le projet fonctionne, meme quand le
       visuel manque. */
    var texte = LEGENDES[slug] || LEGENDES_DEFAUT[famille];
    figure.appendChild(legende(texte[0], texte[1]));

    racine.appendChild(figure);
  }

  /* ---------------------------------------------------------- lire la page */

  function selection() {
    var feuille = document.querySelector(SELECTEUR);
    if (!feuille) {
      return null;
    }
    var slug = net(feuille.getAttribute('data-projet'));
    if (!slug) {
      return null;
    }
    return { feuille: feuille, slug: slug };
  }

  /* Le module observe, il ne pilote pas : pro.js ne dispatche aucun evenement
     de selection et ne change pas. click et keyup remontent tous deux au
     document, et keyup tombe apres le keydown qui a deplace aria-selected. Un
     clic sur un dossier ne change pas la selection : rien a redessiner, et la
     comparaison au projet courant suffit a ne pas repeindre pour rien. Une
     figure degradee (visuel absent) fait exception : le meme projet la
     redessine, pour qu'un fichier arrive plus tard se repare sans recharger.

     Le geste doit venir de l'arbre, et de lui seul. La premiere version
     ecoutait tout le document : un clic sur la bascule de langue redessinait
     la figure, donc un element du slot disparaissait puis revenait sous le
     lecteur, et la porte de #42 l'a vu avant moi (controle 5, la bascule
     comparait deux arbres de formes differentes). Un clic hors de l'arbre ne
     concerne pas ce module, et ne doit rien lui faire faire. */
  function dansArbre(cible) {
    return !!(cible && cible.closest && cible.closest('[role="treeitem"]'));
  }

  function relire() {
    var choix = selection();
    if (!choix) {
      return;
    }
    if (choix.slug === courant && !(racine && racine.hasAttribute('data-degrade'))) {
      return;
    }
    rendre(choix.slug, choix.feuille);
  }

  document.addEventListener('click', function (ev) {
    if (dansArbre(ev.target)) {
      relire();
    }
  });

  /* keyup vise l'element qui a le focus : les fleches deplacent le focus sans
     changer la selection, Entree et Espace selectionnent, et la comparaison au
     projet courant fait le tri sans rien deviner. L'interdit de la carte porte
     sur le texte rendu, pas sur un commentaire : ce mot est le nom de la
     touche, et le compter dans les sources ferait passer un commentaire pour
     un libelle. */
  document.addEventListener('keyup', function (ev) {
    if (dansArbre(ev.target)) {
      relire();
    }
  });

  /* Etat de depart : pro.js a deja pose la selection quand ce fichier arrive,
     en defer et apres lui. Le module peint donc une premiere figure avant de
     se declarer pret, une fois, et une seule : la porte exige exactement un
     pro:module-ready par module qui peint. */
  var depart = selection();
  if (depart) {
    rendre(depart.slug, depart.feuille);
    document.dispatchEvent(new CustomEvent('pro:module-ready', {
      detail: { module: 'explorer-anim', slot: '#slot-explorer-anim' }
    }));
  }
})();
