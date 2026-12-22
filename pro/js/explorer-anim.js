/* Module explorer-anim : visuels et animations cas par cas dans l'explorateur.
   Carte #34, et elle seule. Slot : #slot-explorer-anim.
   Charge par index.html (la page Pro, racine du site) en defer, apres pro.js, donc la selection de depart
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
   garde-fou inline de index.html (racine) qui decide laquelle s'affiche. Il ne pose
   aucun z-index hors de l'echelle du contrat, et aucune couleur en dur hormis
   le scrim du voile de la carte #148, emprunte a .cc-veil. Depuis la carte
   #117, la legende n'est plus le nom du visuel ; depuis la carte #130, la table
   LEGENDES porte une note de lecture du visuel, complementaire de l'accroche du
   projet et non redondante avec elle, avec repli par famille (LEGENDES_DEFAUT).

   Ce qu'il rend quand le depot n'a pas encore le fichier. pro/visuels/ est
   ecrit par les cartes D1 a D9, pas par celle-ci. Un 404, une reponse non 2xx
   ou un reseau muet retirent le visuel et laissent la legende seule : aucune
   exception, rien de casse dans le reste de la page, et la figure se repare
   d'elle-meme au prochain clic sur le meme projet.

   Carte #148 : le schema se lit aussi en grand. Un bouton Agrandir le schema,
   pose dans une rangee d'outils sous le cadre et injecte par ce module, donc
   absent sans JavaScript, ouvre le dessin dans une fenetre modale au design FUI
   du site : voile fixed a z-index 25, la place d'un voile de module sur
   l'echelle du contrat, cadre a angles vifs sur fond --panel, barre de titre au
   nom du projet et bouton fermer. Le SVG est deplace dans la fenetre puis rendu
   a sa boite a la fermeture, pas clone : les fichiers de pro/visuels/ portent
   des ids, et une copie les dupliquerait. Fermeture par le bouton, par clic sur
   le fond assombri ou par Echap, avec retour du focus au declencheur ; le
   defilement de la page est verrouille par les gestes le temps de l'ouverture,
   comme la fenetre Coco de #33, et le raccourci X de pro.js est neutralise
   tant que le voile est ouvert. Le voile est pose une fois, dans la racine du
   module : il survit aux redessins de la figure et ne compte pas comme enfant
   du slot. */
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
  var PROJETS = 'data/projects.json';
  var VISUELS = 'pro/visuels/';

  /* Une note de lecture par projet (carte #130) : une courte phrase, dans les
     deux langues, qui dit ce qu'on REGARDE dans le visuel, en complement de
     l'accroche du projet affichee en haut de l'APERÇU - elle ne la redit pas.
     Pour un schema, la note suit les libelles du fichier de pro/visuels/ ;
     pour une capture ou une icone, elle decrit ce que l'image du depot montre ;
     pour la fausse BUSY Bar, ce que l'ecran 72 x 16 affiche. Rien n'y est
     invente : chaque fait est deja present sur la page, dans data/projects.json
     ou dans le fichier visuel lui-meme. Un slug sans entree retombe sur le
     repli de sa famille, declare plus bas. */
  var LEGENDES = {
    'hermes-adaptive-effort': [
      'Lecture du schéma : décision en moins de 2 s vers low, medium ou high, repli direct (fallback) et budget pour le LLM.',
      'Reading the diagram: a decision in under 2 s towards low, medium or high, a direct fallback and a budget for the LLM.'
    ],
    'hermes-vitals-light': [
      'À lire dans la capture : la pastille affiche CPU 75 %, Load 1.27, 2.8G free et waited 19s/60 ; le panneau latéral liste le mode, le CPU et ses coeurs, trois valeurs de Load, la RAM, 2 sessions actives et Hermes running (dashboard 1, gateway 1).',
      'To read in the capture: the pill shows CPU 75%, Load 1.27, 2.8G free and waited 19s/60; the side panel lists the mode, the CPU and its cores, three Load values, the RAM, 2 active sessions and Hermes running (dashboard 1, gateway 1).'
    ],
    'hermes-whoami': [
      'L\'image montre le composeur de Hermes Desktop : pastille sandbox, modèle et point de couleur du profil, repris dans le rail latéral.',
      'The image shows the Hermes Desktop composer: sandbox pill, model and profile colour dot, echoed in the sidebar rail.'
    ],
    'hermes-compute-priority': [
      'Lecture du schéma : avant, à priorité égale, la passerelle se bat avec les workers ; après, les workers passent à nice +10 et la passerelle à -5 garde toujours un slot.',
      'Reading the diagram: before, at equal priority, the gateway fights the workers; after, workers move to nice +10 and the gateway at -5 always keeps a slot.'
    ],
    'hermes-hindsight-plus': [
      'L\'icône du dépôt, agrandie : trois noeuds reliés par des traits verts.',
      'The repository icon, enlarged: three nodes joined by green strokes.'
    ],
    'hermes-model-presets': [
      'Lecture du schéma : la requête passe la porte du preset actif (conversation, projet ou défaut), qui autorise, refuse ou accorde un accès temporaire via /preset.',
      'Reading the diagram: the request passes the active preset gate (chat, project or default), which allows, denies or grants temporary access via /preset.'
    ],
    'hermes-plugin-lanes': [
      'Lecture du schéma : une carte Kanzo est claimée, dispatchée par les lanes via Paseo vers un agent et son modèle, puis done, blocked ou reclaimée après 90 s.',
      'Reading the diagram: a Kanzo card is claimed, dispatched through lanes via Paseo to an agent and its model, then done, blocked or reclaimed after 90 s.'
    ],
    'offpeak': [
      'L\'image est le bandeau du projet : badges discount et peak, fournisseurs suivis (deepseek, opencode-go, glm, openrouter).',
      'The image is the project banner: discount and peak badges, tracked providers (deepseek, opencode-go, glm, openrouter).'
    ],
    'ha-carel-pcoweb': [
      'L\'icône du dépôt, agrandie : un cadran de contrôle aux arcs bleu et ambre.',
      'The repository icon, enlarged: a control dial with blue and amber arcs.'
    ],
    'bc250-gateway': [
      'Lecture du schéma : trois charges dessinées (interactif, batch, audio temps réel), et la chaîne d\'états du nœud : HA Wake, POWER ON, boot de 50 s, READY · STREAM, puis 0 W STANDBY après 90 s idle.',
      'Reading the diagram: three workloads drawn (interactive, batch, realtime audio), and the node state chain: HA Wake, POWER ON, 50 s boot, READY · STREAM, then 0 W STANDBY after 90 s idle.'
    ],
    'memedl': [
      'Lecture du schéma : cinq étages. L\'étage 4 est l\'embranchement à trois formats (photo gallery-dl, vidéo yt-dlp bv*+ba, GIF ffprobe sans audio puis ffmpeg) ; les trois branches se rejoignent à l\'étage 5, le dossier Memes du NAS, avec renommage atomique.',
      'Reading the diagram: five stages. Stage 4 is the three-format branch (photo via gallery-dl, video via yt-dlp bv*+ba, GIF via ffprobe with no audio then ffmpeg); the three branches meet again at stage 5, the Memes folder on the NAS, with an atomic rename.'
    ],
    'tronic-printer-app': [
      'L\'image montre l\'atelier de ticket : le formulaire à gauche, l\'aperçu du papier dans l\'imprimante à droite, et la rangée de thèmes en bas.',
      'The image shows the receipt studio: the form on the left, the paper preview in the printer on the right, and the theme row at the bottom.'
    ],
    'bc250-ansible': [
      'Lecture du schéma : tuning (CPU, mémoire UMA, courbe thermique, ventilateur) et playbook Ansible convergent vers le BC-250, avec llama-swap, Vulkan, /health et /v1/models.',
      'Reading the diagram: tuning (CPU, UMA memory, thermal curve, fan) and the Ansible playbook converge on the BC-250, with llama-swap, Vulkan, /health and /v1/models.'
    ],
    'opencode-new-session': [
      'L\'icône du dépôt, agrandie : une fenêtre de terminal et un bouton plus vert.',
      'The repository icon, enlarged: a terminal window and a green plus button.'
    ],
    'opencode-model-presets': [
      'Lecture du schéma : un hook pré-exécution passe chaque requête par la porte du preset (session, projet ou défaut), qui autorise ou refuse, avec retour automatique au défaut.',
      'Reading the diagram: a pre-exec hook passes each request through the preset gate (session, project or default), which allows or denies, with automatic return to the default.'
    ],
    'opencode-a2a': [
      'Lecture du schéma : a2a_send lit la carte de l\'agent (.well-known/agent-card.json), retient l\'entrée JSONRPC et s\'authentifie en Bearer ; une tâche longue passe par a2a_task.',
      'Reading the diagram: a2a_send reads the agent card (.well-known/agent-card.json), keeps the JSONRPC entry and authenticates with Bearer; a long task goes through a2a_task.'
    ],
    'busybar-apps-dev': [
      'L\'écran 72 x 16 du boîtier officiel : l\'animation scanner par défaut du lab FUI, et l\'arborescence des sept sous-projets ci-dessous.',
      'The 72 x 16 screen of the official enclosure: the FUI lab\'s default scanner animation, and the tree of the seven subprojects below.'
    ],
    'busybar-halloween-clock': [
      'L\'écran 72 x 16 du boîtier officiel : arbre nu, citrouille à son pied, lune pâle et bande d\'herbe en pixel art.',
      'The 72 x 16 screen of the official enclosure: bare tree, pumpkin at its foot, pale moon and a strip of grass in pixel art.'
    ]
  };

  /* Le repli par famille, pour un projet qui n'a pas encore de phrase. */
  var LEGENDES_DEFAUT = {
    capture: ['Capture du produit', 'Product capture'],
    schema: ['Schéma du projet', 'Project diagram'],
    busybar: ['Écran de la BUSY Bar', 'BUSY Bar screen'],
    icone: ['Icône du projet', 'Project icon']
  };

  /* Carte #196 : les cinq animations réelles de busybar-apps-dev, telles que
     le lab FUI du dépôt les dessine. Le scanner est l'asset historique, sans
     suffixe, gardé tel quel ; les quatre autres portent le nom de leur scène
     dans apps/fui-lab/fui/scenes.py. Ce sont des noms propres : une seule
     chaîne pour les deux langues, comme le nom du projet dans la modale. */
  var ANIM_APPS_DEV = [
    { nom: 'scanner', asset: 'busybar-apps-dev', legende: [
      'Grille de points, ligne de balayage et réticule : SCAN, T-00 et LOCK.',
      'Dot grid, scanline and reticle: SCAN, T-00 and LOCK.'
    ] },
    { nom: 'scope', asset: 'busybar-apps-dev-scope', legende: [
      'Tracé d\'onde sur ligne de base et règle, avec SIG et la fréquence en Hz.',
      'Wave trace over a baseline and ruler, with SIG and the frequency in Hz.'
    ] },
    { nom: 'gauge', asset: 'busybar-apps-dev-gauge', legende: [
      'Barre de segments avec pic et seuil d\'alerte : PWR et le pourcentage.',
      'Segmented bar with peak and warning threshold: PWR and the percentage.'
    ] },
    { nom: 'telemetry', asset: 'busybar-apps-dev-telemetry', legende: [
      'Lectures ALT et VEL à gauche, courbe et colonne à droite.',
      'ALT and VEL readouts on the left, wave trace and filled column on the right.'
    ] },
    { nom: 'alert', asset: 'busybar-apps-dev-alert', legende: [
      'Bandes de danger rouges, triangle d\'avertissement, WARN, E-07 et TEMP.',
      'Red hazard stripes, warning triangle, WARN, E-07 and TEMP.'
    ] }
  ];

  /* #213 : notes de lecture des six autres sous-projets, ecrites dans les deux
     langues a partir des previews et des manifests du depot. Le sous-projet FUI
     utilise LEGENDES / ANIM_APPS_DEV, synchronise avec l\'animation choisie. */
  var LEGENDES_SOUS = {
    'busybar-apps-dev-doomsday-clock': [
      'L\'écran 72 x 16 : cinq phases, de NOEL à EVEIL, AGENTS, CRYPTO et AGI.',
      'The 72 x 16 screen: five phases from NOEL to EVEIL, AGENTS, CRYPTO and AGI.'
    ],
    'busybar-apps-dev-stb-clock': [
      'L\'écran 72 x 16 : un bouton web classique, avec l\'heure en transparent dans un coin.',
      'The 72 x 16 screen: a classic web button, with the time drawn transparently in a corner.'
    ],
    'busybar-apps-dev-noel-clock': [
      'L\'écran 72 x 16 : sapin, lune et neige sous l\'heure dorée et J-27.',
      'The 72 x 16 screen: fir tree, moon and snow under the gold time and J-27.'
    ],
    'busybar-apps-dev-prochain-ter': [
      'L\'écran 72 x 16 : logo TER, 06:58 / PARTIR A 06:49 et barre de compte à rebours.',
      'The 72 x 16 screen: TER logo, 06:58 / PARTIR A 06:49 and a countdown bar.'
    ],
    'busybar-apps-dev-notify': [
      'L\'écran 72 x 16 : bloc orange avec le piéton, l\'heure et la source ENTREE.',
      'The 72 x 16 screen: amber block with the walker, the time and the ENTREE source.'
    ],
    'busybar-apps-dev-jam-intro': [
      'L\'écran 72 x 16 : bandeau Stunfest / Octojam sur une animation de démonstration.',
      'The 72 x 16 screen: Stunfest / Octojam banner over a demoscene animation.'
    ]
  };

  var PARENT_APPS_DEV = 'busybar-apps-dev';
  var SOUS_FUI = 'busybar-apps-dev-fui';

  var racine = null;
  var courant = null;
  var marque = 0;
  var icones = null;
  /* Carte #196 : garde et derniere langue appliquee pour le selecteur. */
  var gardeLangueAnim = false;
  var langueAnim = null;
  /* #213 : donnees du catalogue et sous-projet courant sous busybar-apps-dev. */
  var donneesCatalogue = null;
  var sousCourant = null;

  /* Carte #148 : la fenetre agrandie. Le voile est pose une fois, a la
     premiere ouverture, dans la racine du module : il survit aux redessins de
     la figure et reste un petit-fils du slot, qui ne porte toujours que son
     enfant declare. Tant que personne n'a clique, rien de tout cela n'existe.
     Le dessin ouvert est deplace dans la fenetre (svgDeplace) et rendu a sa
     boite (boiteSource) a la fermeture. */
  var voile = null;
  var fenetre = null;
  var corpsFenetre = null;
  var titreFenetre = null;
  var boutonFermer = null;
  var declencheur = null;
  var svgDeplace = null;
  var boiteSource = null;
  var toileFenetre = null;
  var quadroFenetre = null;
  var niveauTexte = null;
  var boutonMoins = null;
  var boutonPlus = null;
  var boutonNiveau = null;
  var langueModale = null;
  var gardeXPose = false;
  /* #155 : le controleur de drag de la fenetre, pose au premier ensureVoile
     par le helper de pro.js (charge avant ce module en defer). Null si pro.js
     est absent : la fenetre garde alors son comportement d'avant. */
  var dragModale = null;
  var verrouPose = false;
  var ancreDefilement = null;
  var ancienScrollBehavior = '';

  /* #214 : etat du zoom de la fenetre agrandie. Un seul jeu de pointeurs
     actifs, une transformation CSS sur le SVG deplace, aucune ecoute posee
     par ouverture : les ecouteurs vivent sur les elements crees une fois.
     echelle est dans [1, 4] ; tx / ty sont les translations en pixels.
     dernierDoubleTap evite qu'un double-tap tactile declenche aussi le
     dblclick synthetique du navigateur. */
  var ZOOM_MIN = 1;
  var ZOOM_MAX = 4;
  var etatZoom = { echelle: 1, tx: 0, ty: 0 };
  var pointeurs = new Map();
  var pince = null;
  var glissement = null;
  var gestePince = false;
  var dernierTap = null;
  var dernierDoubleTap = 0;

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
  function fausseBar(slug, generation, visual, avecSelecteur, legendeNoeud) {
    var corps = document.createElement('div');
    corps.className = 'ea-bar';

    var source = visual && visual.screen ? visual.screen : 'img/projects/anim/' + slug + '.webp';
    var afficheSource = visual && visual.poster ? visual.poster : 'img/projects/anim/' + slug + '-poster.webp';
    var ecranId = 'ea-bar-ecran-' + slug;

    var ecran = document.createElement('picture');
    ecran.className = 'ea-bar-ecran';
    ecran.id = ecranId;
    var affiche = document.createElement('source');
    affiche.setAttribute('media', '(prefers-reduced-motion: reduce)');
    affiche.setAttribute('srcset', afficheSource);
    ecran.appendChild(affiche);
    var vue = image('', source, 288, 64);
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
    /* Carte #196 : le selecteur n'est pose que pour le sous-projet FUI (#213). Il vit
       hors du boitier, en frere, pour ne pas changer le ratio du dessin. */
    var selecteur = avecSelecteur
      ? selecteurAnim(ecran, vue, affiche, ecranId, legendeNoeud)
      : null;
    return { corps: corps, selecteur: selecteur };
  }

  /* -------------------------------------------- selecteur d'animations #196 */

  /* Le nom accessible des boutons suit la langue de la page, comme le nom
     fermer de la modale : l'evenement tombe a chaque application de la langue,
     init comprise, et n'ecrire que des attributs ne boucle pas. */
  function poserLabelsAnim(choix, langue) {
    langueAnim = langue;
    var boutons = choix.querySelectorAll('.ea-bar-onglet');
    for (var i = 0; i < boutons.length; i += 1) {
      var nom = net(boutons[i].textContent);
      boutons[i].setAttribute('aria-label', langue === 'en'
        ? 'Show the ' + nom + ' animation'
        : 'Afficher l\'animation ' + nom);
    }
  }

  /* Cinq boutons, un par animation reelle du depot. Le redessin ne touche que
     src/srcset de l'ecran, le nom courant, le compteur et aria-pressed : aucun
     noeud n'est ajoute ni retire au clic, donc la hauteur de la figure reste
     la meme. Les deux langues sont ecrites en paires .l-fr / .l-en, comme la
     legende : c'est le garde-fou inline de la page qui choisit quoi afficher. */
  function selecteurAnim(ecran, vue, affiche, ecranId, legendeNoeud) {
    var choix = document.createElement('div');
    choix.className = 'ea-bar-choix';
    choix.setAttribute('role', 'group');
    choix.setAttribute('aria-labelledby', 'ea-bar-choix-titre');

    var titre = document.createElement('span');
    titre.className = 'ea-bar-sr';
    titre.id = 'ea-bar-choix-titre';
    titre.appendChild(paire('l-fr', 'fr', 'Animations de busybar-apps-dev'));
    titre.appendChild(paire('l-en', 'en', 'busybar-apps-dev animations'));
    choix.appendChild(titre);

    var tete = document.createElement('div');
    tete.className = 'ea-bar-choix-tete';
    var intitule = document.createElement('span');
    intitule.className = 'ea-bar-choix-intitule';
    intitule.appendChild(paire('l-fr', 'fr', 'Animation affichée'));
    intitule.appendChild(paire('l-en', 'en', 'Displayed animation'));
    var nom = document.createElement('span');
    nom.className = 'ea-bar-choix-nom';
    var compte = document.createElement('span');
    compte.className = 'ea-bar-choix-compte';
    tete.appendChild(intitule);
    tete.appendChild(nom);
    tete.appendChild(compte);
    choix.appendChild(tete);

    var rangee = document.createElement('div');
    rangee.className = 'ea-bar-choix-boutons';
    var boutons = [];
    for (var i = 0; i < ANIM_APPS_DEV.length; i += 1) {
      var bouton = document.createElement('button');
      bouton.type = 'button';
      bouton.className = 'ea-bar-onglet';
      bouton.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
      bouton.setAttribute('aria-controls', ecranId);
      bouton.textContent = ANIM_APPS_DEV[i].nom.toUpperCase();
      boutons.push(bouton);
      rangee.appendChild(bouton);
    }
    choix.appendChild(rangee);

    function appliquer(index) {
      var entree = ANIM_APPS_DEV[index];
      if (index < 0 || index >= ANIM_APPS_DEV.length || !entree) {
        return;
      }
      var source = 'img/projects/anim/' + entree.asset;
      /* Poster et WebP changent ensemble : en prefers-reduced-motion c'est
         l'affiche qui peint, sans boucle ni clignotement. */
      affiche.setAttribute('srcset', source + '-poster.webp');
      if (vue.getAttribute('src') !== source + '.webp') {
        vue.src = source + '.webp';
      }
      nom.textContent = entree.nom.toUpperCase();
      compte.textContent = (index + 1) + ' / ' + ANIM_APPS_DEV.length;
      /* #213 : la legende suit l'animation choisie, dans les deux langues, sans
         ajouter ni retirer de noeud : la hauteur de la figure reste stable. */
      if (legendeNoeud) {
        var fr = legendeNoeud.querySelector('.l-fr');
        var en = legendeNoeud.querySelector('.l-en');
        if (fr) { fr.textContent = entree.legende[0]; }
        if (en) { en.textContent = entree.legende[1]; }
      }
      for (var j = 0; j < boutons.length; j += 1) {
        boutons[j].setAttribute('aria-pressed', j === index ? 'true' : 'false');
      }
      poserLabelsAnim(choix, languePage());
    }

    for (var k = 0; k < boutons.length; k += 1) {
      (function (index, bouton) {
        bouton.addEventListener('click', function () {
          appliquer(index);
        });
        bouton.addEventListener('keydown', function (ev) {
          var cible = -1;
          if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') {
            cible = (index + 1) % boutons.length;
          } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') {
            cible = (index - 1 + boutons.length) % boutons.length;
          } else if (ev.key === 'Home') {
            cible = 0;
          } else if (ev.key === 'End') {
            cible = boutons.length - 1;
          }
          if (cible >= 0) {
            ev.preventDefault();
            boutons[cible].focus();
            appliquer(cible);
          }
        });
      })(k, boutons[k]);
    }

    /* Un seul ecouteur pour toute la vie du module, pose au premier
       selecteur : un rejeu du fichier est stoppe par la garde en tete, et un
       changement de projet retrouve le selecteur courant dans la racine. */
    if (!gardeLangueAnim) {
      gardeLangueAnim = true;
      document.addEventListener('profile-langchange', function (ev) {
        var present = racine ? racine.querySelector('.ea-bar-choix') : null;
        if (!present) {
          return;
        }
        var demandee = ev.detail && ev.detail.lang === 'en' ? 'en' : 'fr';
        if (demandee === langueAnim) {
          return;
        }
        poserLabelsAnim(present, demandee);
      });
    }

    appliquer(0);
    return choix;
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
        donneesCatalogue = donnees;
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
      var source = trouve && trouve.icon ? String(trouve.icon).replace(/^\.\//, '') : '';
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

  function chargerSchema(fichier, boite, generation, outils) {
    if (typeof fetch !== 'function') {
      masquer(boite);
      if (outils) {
        masquer(outils);
      }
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
        /* Le dessin est la : le bouton d'agrandissement s'active. Tant qu'il
           n'est pas la, le bouton reste desactive plutot que de ne rien faire
           au clic. */
        var bouton = outils ? outils.querySelector('.ea-agrandir') : null;
        if (bouton) {
          bouton.disabled = false;
        }
      })
      .catch(function () {
        if (generation === marque) {
          masquer(boite);
          if (outils) {
            masquer(outils);
          }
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

  /* ------------------------------------------- fenetre agrandie (carte #148) */

  function languePage() {
    return document.documentElement.lang === 'en' ? 'en' : 'fr';
  }

  /* Le nom du projet dans la barre de titre : celui que la feuille de l'arbre
     porte deja (.leaf-name), dans le meme DOM que ce module lit deja pour
     l'icone de repli ; le slug en repli. Un nom propre, identique dans les
     deux langues, donc une seule chaine suffit. */
  function nomProjet(feuille, slug) {
    var etiquette = feuille ? feuille.querySelector('.leaf-name') : null;
    var nom = etiquette ? net(etiquette.textContent) : '';
    return nom || slug;
  }

  /* Le voile, la fenetre et leurs ecouteurs ne sont poses qu'au premier clic :
     tant que personne n'a demande le grand format, le module n'a rien ajoute
     hors de sa figure, et la porte ne mesure rien de plus qu'avant. */
  function ensureVoile() {
    if (voile || !racine) {
      return;
    }
    voile = document.createElement('div');
    voile.className = 'ea-veil';
    voile.hidden = true;

    fenetre = document.createElement('div');
    fenetre.className = 'ea-win';
    fenetre.setAttribute('role', 'dialog');
    fenetre.setAttribute('aria-modal', 'true');
    /* Le dialogue se nomme par le titre de sa barre, le nom du projet, plutot
       que par un aria-label fige dans une langue. */
    fenetre.setAttribute('aria-labelledby', 'ea-win-titre');

    var barre = document.createElement('div');
    barre.className = 'ea-win-barre';
    titreFenetre = document.createElement('span');
    titreFenetre.className = 'ea-win-titre';
    titreFenetre.id = 'ea-win-titre';
    barre.appendChild(titreFenetre);

    boutonFermer = document.createElement('button');
    boutonFermer.type = 'button';
    boutonFermer.className = 'ea-win-fermer';
    var croix = document.createElement('span');
    croix.setAttribute('aria-hidden', 'true');
    croix.textContent = '×';
    /* #214 : les controles non gestuels du zoom, dans la barre de la
       fenetre. boutonNiveau est un bouton natif : un clic remet a 100 %,
       et sa valeur est annoncee par un span aria-live. Les symboles sont
       caches aux lecteurs d'ecran, qui lisent les aria-label bilingues. */
    var outilsZoom = document.createElement('div');
    outilsZoom.className = 'ea-win-zoom';

    boutonMoins = document.createElement('button');
    boutonMoins.type = 'button';
    boutonMoins.className = 'ea-win-zoom-btn ea-win-zoom-moins';
    var symboleMoins = document.createElement('span');
    symboleMoins.setAttribute('aria-hidden', 'true');
    symboleMoins.textContent = '−';
    boutonMoins.appendChild(symboleMoins);
    outilsZoom.appendChild(boutonMoins);

    boutonNiveau = document.createElement('button');
    boutonNiveau.type = 'button';
    boutonNiveau.className = 'ea-win-zoom-niveau';
    niveauTexte = document.createElement('span');
    niveauTexte.className = 'ea-win-zoom-valeur';
    niveauTexte.setAttribute('aria-live', 'polite');
    niveauTexte.textContent = '100 %';
    boutonNiveau.appendChild(niveauTexte);
    outilsZoom.appendChild(boutonNiveau);

    boutonPlus = document.createElement('button');
    boutonPlus.type = 'button';
    boutonPlus.className = 'ea-win-zoom-btn ea-win-zoom-plus';
    var symbolePlus = document.createElement('span');
    symbolePlus.setAttribute('aria-hidden', 'true');
    symbolePlus.textContent = '+';
    boutonPlus.appendChild(symbolePlus);
    outilsZoom.appendChild(boutonPlus);
    barre.appendChild(outilsZoom);

    boutonFermer.appendChild(croix);
    barre.appendChild(boutonFermer);
    fenetre.appendChild(barre);

    corpsFenetre = document.createElement('div');
    corpsFenetre.className = 'ea-win-corps';
    /* La zone tactile et la cible de la transformation : le SVG ne deborde
       jamais de cette boite, qui clippe le zoom et le pan. */
    toileFenetre = document.createElement('div');
    toileFenetre.className = 'ea-win-toile';
    /* Le quadro porte la transformation : sa boite de mise en page
       (offsetLeft/Top/Width/Height, relative a la toile positionnee) reste
       independante de la transition CSS, meme interrompue en cours. */
    quadroFenetre = document.createElement('div');
    quadroFenetre.className = 'ea-win-quadro';
    toileFenetre.appendChild(quadroFenetre);
    corpsFenetre.appendChild(toileFenetre);
    fenetre.appendChild(corpsFenetre);

    voile.appendChild(fenetre);
    racine.appendChild(voile);

    /* #155 : la fenetre se deplace en attrapant sa barre de titre. Le helper
       vient de pro.js ; sans lui, rien ne change. */
    dragModale = window.proFenetreDeplacable
      ? window.proFenetreDeplacable(fenetre, barre)
      : null;

    boutonFermer.addEventListener('click', function () {
      fermerModale();
    });
    installerZoom();
    /* Le clic sur le fond assombri ferme, le clic dans la fenetre n'y touche
       pas : seule la cible qui est le voile lui-meme compte. */
    voile.addEventListener('click', function (ev) {
      if (ev.target === voile) {
        fermerModale();
      }
    });

    /* Echap ferme la fenetre et rend le focus au declencheur, et Tab reste
       dans la fenetre : le piege est sur document parce qu'un focus qui
       sortirait de la boite ne remonterait plus jusqu'au voile. Il ne fait
       rien quand la fenetre est fermee, donc il ne peut pas gener la boite du
       mode. */
    document.addEventListener('keydown', function (ev) {
      if (!voile || voile.hidden) {
        return;
      }
      if (ev.key === 'Escape' || ev.key === 'Esc') {
        ev.preventDefault();
        fermerModale();
        return;
      }
      if (ev.key !== 'Tab') {
        return;
      }
      var pieges = focusablesFenetre();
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

    /* Le nom accessible du bouton fermer suit la langue de la page. L'evenement
       tombe a chaque application de la langue, init comprise : l'auditeur
       compare la langue demandee a la derniere appliquee avant d'ecrire, et
       n'ecrire que des attributs ne boucle pas. En pratique la bascule est
       impossible voile ouvert (le voile couvre la bascule et le focus est
       piege), mais le garde coute moins cher que le mensonge. */
    document.addEventListener('profile-langchange', function (ev) {
      if (!voile || voile.hidden) {
        return;
      }
      var demandee = ev.detail && ev.detail.lang === 'en' ? 'en' : 'fr';
      if (demandee === langueModale) {
        return;
      }
      poserLabelsModale();
    });
  }

  function poserLabelsModale() {
    if (!boutonFermer) {
      return;
    }
    langueModale = languePage();
    var en = langueModale === 'en';
    boutonFermer.setAttribute('aria-label', en ? 'Close' : 'Fermer');
    boutonMoins.setAttribute('aria-label', en ? 'Zoom out' : 'Dézoomer');
    boutonPlus.setAttribute('aria-label', en ? 'Zoom in' : 'Zoomer');
    boutonNiveau.setAttribute('aria-label', en
      ? 'Zoom level, activate to reset to 100%'
      : 'Niveau de zoom, activer pour revenir à 100 %');
  }

  function focusablesFenetre() {
    return Array.prototype.slice
      .call(fenetre.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])'))
      .filter(function (e) {
        return !e.disabled && e.tabIndex >= 0 && e.offsetParent !== null;
      });
  }


  /* -------------------------------------------- #214 : zoom et pan tactiles */

  /* Boite de mise en page du quadro a l'echelle 1, dans le repere de la toile.
     Les offset* et client* lisent la geometrie de layout, jamais le rect
     transforme : une transition interrompue ne peut donc pas fausser les
     bornes ni laisser de translation residuelle au retour a 1x. */
  function bornesZoom() {
    if (!toileFenetre || !quadroFenetre || !svgDeplace) {
      return { ox: 0, oy: 0, vw: 0, vh: 0, w0: 0, h0: 0 };
    }
    return {
      ox: quadroFenetre.offsetLeft,
      oy: quadroFenetre.offsetTop,
      vw: toileFenetre.clientWidth,
      vh: toileFenetre.clientHeight,
      w0: quadroFenetre.offsetWidth,
      h0: quadroFenetre.offsetHeight
    };
  }

  /* Le texte aria-live n'est ecrit que sur une action discrete ou en fin de
     geste, et seulement s'il change : un pinch ou un pan ne doit pas envoyer
     une annonce a chaque pointermove. */
  function mettreAJourNiveau() {
    if (!niveauTexte) {
      return;
    }
    var valeur = Math.round(etatZoom.echelle * 100) + ' %';
    if (niveauTexte.textContent !== valeur) {
      niveauTexte.textContent = valeur;
    }
  }

  /* Le dessin reste dans sa boite : aucune translation ne peut le faire sortir
     de la toile, donc jamais de la fenetre ni de l'ecran. Si le dessin zoom est
     plus petit que la boite, il est centre. */
  function bornerTranslation(tx, ty, echelle) {
    var b = bornesZoom();
    var minX = b.vw - b.ox - b.w0 * echelle;
    var maxX = -b.ox;
    var minY = b.vh - b.oy - b.h0 * echelle;
    var maxY = -b.oy;
    if (minX > maxX) { minX = maxX = (minX + maxX) / 2; }
    if (minY > maxY) { minY = maxY = (minY + maxY) / 2; }
    return {
      tx: Math.min(maxX, Math.max(minX, tx)),
      ty: Math.min(maxY, Math.max(minY, ty))
    };
  }

  function appliquerZoom(echelle, tx, ty, anime, annoncer) {
    etatZoom.echelle = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, echelle));
    var borne = bornerTranslation(tx, ty, etatZoom.echelle);
    etatZoom.tx = borne.tx;
    etatZoom.ty = borne.ty;
    if (quadroFenetre) {
      quadroFenetre.style.transform = etatZoom.echelle === ZOOM_MIN && etatZoom.tx === 0 && etatZoom.ty === 0
        ? ''
        : 'translate(' + etatZoom.tx.toFixed(2) + 'px, ' + etatZoom.ty.toFixed(2) + 'px) scale(' + etatZoom.echelle.toFixed(4) + ')';
    }
    if (annoncer === undefined ? anime : annoncer) {
      mettreAJourNiveau();
    }
    /* aria-disabled plutot que disabled : le bouton reste dans l'ordre de tab
       et garde le focus quand il atteint une borne. */
    if (boutonMoins) {
      boutonMoins.setAttribute('aria-disabled', String(etatZoom.echelle <= ZOOM_MIN));
    }
    if (boutonPlus) {
      boutonPlus.setAttribute('aria-disabled', String(etatZoom.echelle >= ZOOM_MAX));
    }
    if (toileFenetre) {
      toileFenetre.classList.toggle('ea-win-geste', !anime);
    }
  }

  function reinitialiserZoom() {
    pointeurs.clear();
    pince = null;
    glissement = null;
    gestePince = false;
    dernierTap = null;
    appliquerZoom(ZOOM_MIN, 0, 0, false, true);
    if (toileFenetre) {
      toileFenetre.classList.remove('ea-win-geste');
    }
  }

  /* Zoom centré sur un point de la toile (coordonnees locales), en gardant
     le contenu qui se trouve sous ce point a la meme place. */
  function zoomVersPoint(cible, point) {
    var echelle = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, cible));
    var b = bornesZoom();
    if (!point) {
      point = { x: b.vw / 2, y: b.vh / 2 };
    }
    var cx = (point.x - b.ox - etatZoom.tx) / etatZoom.echelle;
    var cy = (point.y - b.oy - etatZoom.ty) / etatZoom.echelle;
    appliquerZoom(echelle, point.x - b.ox - cx * echelle, point.y - b.oy - cy * echelle, true);
  }

  function doubleTapZoom(point) {
    dernierDoubleTap = Date.now();
    if (etatZoom.echelle > ZOOM_MIN + 0.01) {
      appliquerZoom(ZOOM_MIN, 0, 0, true);
    } else {
      zoomVersPoint(2, point);
    }
  }

  function pointToile(ev) {
    var r = toileFenetre.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  }

  function ecart(a, b) {
    var dx = a.x - b.x;
    var dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function milieu(a, b) {
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }

  function deuxPointeurs() {
    var it = pointeurs.values();
    return [it.next().value, it.next().value];
  }

  function surPointeurBas(ev) {
    if (voile.hidden || !svgDeplace) {
      return;
    }
    if (ev.pointerType === 'mouse' && ev.button !== 0) {
      return;
    }
    if (ev.pointerType !== 'mouse') {
      ev.preventDefault();
    }
    toileFenetre.classList.add('ea-win-geste');
    try { toileFenetre.setPointerCapture(ev.pointerId); } catch (e) {}
    var pt = pointToile(ev);
    pointeurs.set(ev.pointerId, pt);
    if (pointeurs.size === 2) {
      var p = deuxPointeurs();
      pince = {
        dist: Math.max(1, ecart(p[0], p[1])),
        echelle: etatZoom.echelle,
        mid: milieu(p[0], p[1]),
        tx: etatZoom.tx,
        ty: etatZoom.ty
      };
      glissement = null;
      gestePince = true;
      dernierTap = null;
    } else if (pointeurs.size === 1) {
      glissement = {
        x: pt.x, y: pt.y, tx: etatZoom.tx, ty: etatZoom.ty,
        deplace: false, heure: Date.now(), type: ev.pointerType
      };
    }
  }

  function surPointeurBouge(ev) {
    if (!pointeurs.has(ev.pointerId)) {
      return;
    }
    var pt = pointToile(ev);
    pointeurs.set(ev.pointerId, pt);
    if (pointeurs.size >= 2 && pince) {
      ev.preventDefault();
      var p = deuxPointeurs();
      var dist = Math.max(1, ecart(p[0], p[1]));
      var echelle = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, pince.echelle * dist / pince.dist));
      var b = bornesZoom();
      var cx = (pince.mid.x - b.ox - pince.tx) / pince.echelle;
      var cy = (pince.mid.y - b.oy - pince.ty) / pince.echelle;
      var m = milieu(p[0], p[1]);
      appliquerZoom(echelle, m.x - b.ox - cx * echelle, m.y - b.oy - cy * echelle, false);
      gestePince = true;
      dernierTap = null;
      return;
    }
    if (pointeurs.size === 1 && glissement && etatZoom.echelle > ZOOM_MIN + 0.001) {
      ev.preventDefault();
      var dx = pt.x - glissement.x;
      var dy = pt.y - glissement.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) {
        glissement.deplace = true;
      }
      appliquerZoom(etatZoom.echelle, glissement.tx + dx, glissement.ty + dy, false);
    }
  }

  function surPointeurFin(ev) {
    if (!pointeurs.has(ev.pointerId)) {
      return;
    }
    var pt = pointToile(ev);
    pointeurs.delete(ev.pointerId);
    try {
      if (toileFenetre.hasPointerCapture(ev.pointerId)) {
        toileFenetre.releasePointerCapture(ev.pointerId);
      }
    } catch (e) {}
    if (pince && pointeurs.size < 2) {
      pince = null;
      glissement = null;
      gestePince = true;
      dernierTap = null;
    }
    if (pointeurs.size === 0) {
      toileFenetre.classList.remove('ea-win-geste');
      /* Une seule annonce en fin de geste, jamais pendant les moves. */
      mettreAJourNiveau();
      var tap = glissement && !gestePince && !glissement.deplace
        && (Date.now() - glissement.heure) < 350
        && ev.type !== 'pointercancel'
        && glissement.type !== 'mouse';
      if (tap) {
        var maintenant = Date.now();
        if (dernierTap && maintenant - dernierTap.heure < 320
          && ecart(pt, dernierTap.point) < 32) {
          doubleTapZoom(pt);
          dernierTap = null;
        } else {
          dernierTap = { heure: maintenant, point: pt };
        }
      } else if (!gestePince) {
        dernierTap = null;
      }
      glissement = null;
      gestePince = false;
    }
  }

  function installerZoom() {
    toileFenetre.addEventListener('pointerdown', surPointeurBas);
    toileFenetre.addEventListener('pointermove', surPointeurBouge);
    toileFenetre.addEventListener('pointerup', surPointeurFin);
    toileFenetre.addEventListener('pointercancel', surPointeurFin);
    toileFenetre.addEventListener('dblclick', function (ev) {
      if (Date.now() - dernierDoubleTap < 600) {
        return;
      }
      doubleTapZoom(pointToile(ev));
    });
    toileFenetre.addEventListener('wheel', function (ev) {
      if (!ev.ctrlKey) {
        return;
      }
      ev.preventDefault();
      zoomVersPoint(etatZoom.echelle + (ev.deltaY < 0 ? 0.5 : -0.5), pointToile(ev));
    }, { passive: false });
    boutonMoins.addEventListener('click', function () {
      zoomVersPoint(etatZoom.echelle - 0.5, null);
    });
    boutonPlus.addEventListener('click', function () {
      zoomVersPoint(etatZoom.echelle + 0.5, null);
    });
    boutonNiveau.addEventListener('click', function () {
      appliquerZoom(ZOOM_MIN, 0, 0, true);
    });
  }

  function ouvrirModale(boite, bouton, nom) {
    var svg = boite ? boite.querySelector('svg') : null;
    if (!svg || (voile && !voile.hidden)) {
      return;
    }
    ensureVoile();
    if (!voile) {
      return;
    }
    /* #155 : la position reprise a zero a chaque ouverture. */
    if (dragModale) {
      dragModale.reinitialiser();
    }
    declencheur = bouton || null;
    boiteSource = boite;
    svgDeplace = svg;
    titreFenetre.textContent = nom;
    poserLabelsModale();
    /* Le dessin est deplace, pas clone : les fichiers de pro/visuels/ portent
       des ids (degrades, clips), et une copie les dupliquerait dans le
       document. La boite se vide le temps de l'ouverture, derriere le voile,
       et le dessin est rendu a sa place a la fermeture. */
    quadroFenetre.appendChild(svg);
    reinitialiserZoom();
    verrouillerDefilement();
    poserGardeX();
    voile.hidden = false;
    boutonFermer.focus();
  }

  /* Le focus revient au declencheur qui a ouvert la fenetre, sauf quand la
     figure se redessine sous elle : le declencheur est alors efface par le
     redessin, et rendre appelle fermerModale(false). */
  function fermerModale(rendreFocus) {
    if (!voile || voile.hidden) {
      return;
    }
    voile.hidden = true;
    /* Le dessin retourne a sa boite sans transformation residuelle. */
    reinitialiserZoom();
    if (svgDeplace && boiteSource) {
      boiteSource.appendChild(svgDeplace);
    }
    svgDeplace = null;
    boiteSource = null;
    retirerGardeX();
    libererDefilement();
    if (rendreFocus !== false && declencheur && document.contains(declencheur)) {
      declencheur.focus();
    }
    declencheur = null;
  }

  /* Le raccourci global X de pro.js bascule le mode depuis n'importe ou. Sous
     un dialogue aria-modal, cette bascule changerait le theme de la page
     derriere la fenetre, et l'aria-modal deviendrait un mensonge sur un chemin
     clavier reel. Le garde avale la touche en phase de capture, avant le
     raccourci, et n'existe que tant que le voile est ouvert : pose a
     l'ouverture, retire a la fermeture. Meme protection que la fenetre Coco de
     #33, qui ne demande rien a pro.js. */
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
    if (gardeXPose) {
      return;
    }
    gardeXPose = true;
    document.addEventListener('keydown', bloquerRaccourci, true);
  }

  function retirerGardeX() {
    if (!gardeXPose) {
      return;
    }
    gardeXPose = false;
    document.removeEventListener('keydown', bloquerRaccourci, true);
  }

  /* Le fond ne defile pas sous la modale, et la barre de defilement reste en
     place. Pas d'overflow: hidden sur <html> : mesure sur #33, la barre
     disparait, le viewport s'elargit de sa largeur et les elements fixed se
     recentrent sous le voile. Le verrou est donc tenu par les gestes, comme la
     fenetre Coco : molette et touchmove avales, touches de defilement avalees,
     et position rappelee des qu'elle bouge malgre tout, ce qui couvre le
     glisser du pouce de la barre. Le corps de la fenetre, lui, defile quand le
     dessin depasse la hauteur du viewport : un geste n'est rendu que si la
     fenetre peut lui-meme le consommer. scroll-behavior passe en auto le temps
     du verrou, seule ecriture transitoire sur l'element racine, que le contrat
     autorise et que la fermeture retire. */
  var TOUCHES_DEFILEMENT = {
    PageDown: 1, PageUp: 1, Home: 1, End: 1, ArrowUp: 1, ArrowDown: 1,
    ArrowLeft: 1, ArrowRight: 1, ' ': 1, Spacebar: 1
  };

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
    /* La toile porte touch-action: none : le navigateur ne prend pas le
       geste, et le controleur de zoom traite les pointer events sans qu'un
       touchmove preventDefault vienne les interrompre. */
    if (toileFenetre && toileFenetre.contains(ev.target)) {
      return;
    }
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
    /* Espace active le controle qui a le focus sans defiler la page : on le
       laisse faire. Les fleches et les touches de page, non. */
    if ((ev.key === ' ' || ev.key === 'Spacebar') && ev.target && ev.target.closest
      && ev.target.closest('button, a[href], input, select, textarea')) {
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
    ancienScrollBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'auto';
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
    document.documentElement.style.scrollBehavior = ancienScrollBehavior;
    ancienScrollBehavior = '';
    ancreDefilement = null;
    /* Un style inline redevenu vide laisserait un style="" sur l'element
       racine : on retire l'attribut plutot que de laisser ce residu. */
    if (document.documentElement.getAttribute('style') !== null
      && document.documentElement.style.length === 0) {
      document.documentElement.removeAttribute('style');
    }
  }

  /* ----------------------------------------- arborescence #213 (sous-projets) */

  /* Les sept sous-projets sont lus dans data/projects.json, sous l'entree
     busybar-apps-dev : aucune liste ecrite en dur ici. Le groupe est pose dans
     le slot du module, hors de l'arbre .tree de pro.js, donc il ne compte pas
     parmi les dix-huit feuilles et ne derange pas la selection du parent.
     Chaque entree est un bouton : clic, Entree et Espace natifs, plus les
     fleches et Home / End pour parcourir le groupe sans piege clavier. */
  function sousDeParent(projets) {
    if (!donneesCatalogue || !donneesCatalogue.projects) {
      return [];
    }
    for (var i = 0; i < projets.length; i += 1) {
      if (projets[i] && projets[i].id === PARENT_APPS_DEV && projets[i].subprojects instanceof Array) {
        return projets[i].subprojects;
      }
    }
    return [];
  }

  function rendreSous(sous, conteneur, generation) {
    var enfants = Array.prototype.slice.call(conteneur.childNodes);
    for (var i = 0; i < enfants.length; i += 1) {
      conteneur.removeChild(enfants[i]);
    }
    if (!sous) {
      return;
    }

    var fiche = document.createElement('div');
    fiche.className = 'ea-sous-fiche';
    var titre = document.createElement('h4');
    titre.className = 'ea-sous-nom';
    titre.textContent = sous.name || sous.id;
    fiche.appendChild(titre);

    var desc = document.createElement('p');
    desc.className = 'ea-sous-desc';
    desc.appendChild(paire('l-fr', 'fr', sous.description ? sous.description.fr : ''));
    desc.appendChild(paire('l-en', 'en', sous.description ? sous.description.en : ''));
    fiche.appendChild(desc);

    var lien = document.createElement('p');
    lien.className = 'ea-sous-lien';
    var ancre = document.createElement('a');
    ancre.href = sous.github || '';
    ancre.appendChild(paire('l-fr', 'fr', 'Code sur GitHub'));
    ancre.appendChild(paire('l-en', 'en', 'Code on GitHub'));
    lien.appendChild(ancre);
    fiche.appendChild(lien);
    conteneur.appendChild(fiche);

    var figure = document.createElement('figure');
    figure.className = 'ea-figure ea-sous-figure';
    var note = LEGENDES[sous.id] || LEGENDES_SOUS[sous.id] || LEGENDES_DEFAUT.busybar;
    var leg = legende(note[0], note[1]);
    /* Le selecteur #196 n'est pose que sur le sous-projet FUI. */
    var barre = fausseBar(sous.id, generation, sous.visual, sous.id === SOUS_FUI, leg);
    figure.appendChild(barre.corps);
    if (barre.selecteur) {
      figure.appendChild(barre.selecteur);
    }
    figure.appendChild(leg);
    conteneur.appendChild(figure);
  }

  function monterArborescence(groupe, detail, projets) {
    var sous = sousDeParent(projets);
    if (!sous.length) {
      return;
    }
    var rangee = groupe.querySelector('.ea-sous-boutons');
    if (!rangee || rangee.childNodes.length) {
      return;
    }
    var boutons = [];
    for (var i = 0; i < sous.length; i += 1) {
      (function (entree, index) {
        var bouton = document.createElement('button');
        bouton.type = 'button';
        bouton.className = 'ea-sous-bouton';
        bouton.setAttribute('data-sous', entree.id);
        bouton.setAttribute('aria-pressed', entree.id === sousCourant ? 'true' : 'false');
        bouton.appendChild(paire('l-fr', 'fr', entree.name));
        bouton.appendChild(paire('l-en', 'en', entree.name));
        bouton.addEventListener('click', function () {
          choisirSous(entree, boutons, detail);
        });
        bouton.addEventListener('keydown', function (ev) {
          var cible = -1;
          if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') {
            cible = (index + 1) % boutons.length;
          } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') {
            cible = (index - 1 + boutons.length) % boutons.length;
          } else if (ev.key === 'Home') {
            cible = 0;
          } else if (ev.key === 'End') {
            cible = boutons.length - 1;
          }
          if (cible >= 0 && boutons[cible]) {
            ev.preventDefault();
            boutons[cible].focus();
            choisirSous(sous[cible], boutons, detail);
          }
        });
        boutons.push(bouton);
        rangee.appendChild(bouton);
      })(sous[i], i);
    }
    /* Le detail reste vide jusqu'au premier choix : le parent seul n'affiche
       aucun selecteur, comme demande. */
  }

  function choisirSous(entree, boutons, detail) {
    sousCourant = entree.id;
    for (var i = 0; i < boutons.length; i += 1) {
      boutons[i].setAttribute('aria-pressed', boutons[i].getAttribute('data-sous') === entree.id ? 'true' : 'false');
    }
    marque += 1;
    rendreSous(entree, detail, marque);
  }

  /* ---------------------------------------------------------------- rendre */

  function rendre(slug, feuille) {
    courant = slug;
    if (slug !== PARENT_APPS_DEV) {
      sousCourant = null;
    }
    marque += 1;
    var generation = marque;
    if (!racine) {
      racine = document.createElement('div');
      racine.className = 'ea-root';
      slot.appendChild(racine);
    }
    /* La racine garde son voile d'une figure a l'autre (carte #148) : pose une
       fois a la premiere ouverture, il survit aux redessins, et le slot ne
       porte toujours que son enfant declare. Un textContent = '' l'emporterait
       avec la figure. Si la fenetre est ouverte quand la figure se redessine,
       elle se ferme d'abord, sans rendre le focus a un declencheur que le
       redessin efface. */
    if (voile && !voile.hidden) {
      fermerModale(false);
    }
    var enfants = Array.prototype.slice.call(racine.childNodes);
    for (var i = 0; i < enfants.length; i += 1) {
      if (enfants[i] !== voile) {
        racine.removeChild(enfants[i]);
      }
    }
    racine.removeAttribute('data-degrade');

    var famille = familleDe(slug);
    racine.setAttribute('data-famille', famille);

    var figure = document.createElement('figure');
    figure.className = 'ea-figure';

    if (famille === 'capture') {
      figure.appendChild(image('ea-capture', 'img/projects/headers/' + slug + '.webp'));
    } else if (famille === 'schema') {
      var boite = document.createElement('div');
      boite.className = 'ea-schema';
      figure.appendChild(boite);

      /* Carte #148 : la rangee d'outils et son bouton ouvrent le schema en
         grand, dans la fenetre modale du module. Pose par le module, donc
         absent sans JavaScript ; le libelle est une paire l-fr / l-en comme le
         reste de la figure, et le bouton reste desactive tant que le dessin
         n'est pas la. La rangee vit hors de la boite : la regle
         .ea-schema:empty doit pouvoir masquer la boite seule quand le fichier
         manque, sans emporter le bouton avec elle. */
      var outils = document.createElement('div');
      outils.className = 'ea-outils';
      var bouton = document.createElement('button');
      bouton.type = 'button';
      bouton.className = 'ea-agrandir';
      bouton.disabled = true;
      bouton.setAttribute('aria-haspopup', 'dialog');
      bouton.appendChild(paire('l-fr', 'fr', 'Agrandir le schéma'));
      bouton.appendChild(paire('l-en', 'en', 'Enlarge diagram'));
      outils.appendChild(bouton);
      figure.appendChild(outils);

      var nom = nomProjet(feuille, slug);
      bouton.addEventListener('click', function () {
        ouvrirModale(boite, bouton, nom);
      });
      /* Le cadre du schema est cliquable aussi : meme geste, meme ouverture.
         Tant que le dessin n'est pas la, la boite est masquee et le clic
         n'atteint rien. */
      boite.addEventListener('click', function () {
        ouvrirModale(boite, bouton, nom);
      });

      chargerSchema(SCHEMAS[slug], boite, generation, outils);
    } else if (famille === 'busybar') {
      /* Le parent busybar-apps-dev n'a jamais de selecteur : le selecteur #196
         est reserve au sous-projet FUI (#213). */
      var barre = fausseBar(slug, generation, null, false);
      figure.appendChild(barre.corps);
    } else {
      figure.appendChild(iconeDe(slug, feuille));
    }

    /* La legende vient toujours apres le visuel, dans les deux langues : la
       note de lecture quand la table la porte, le repli de la famille
       sinon. C'est elle qui dit ce qu'on regarde, meme quand le visuel
       manque, sans redire l'accroche du projet. */
    var texte = LEGENDES[slug] || LEGENDES_DEFAUT[famille];
    figure.appendChild(legende(texte[0], texte[1]));

    racine.appendChild(figure);

    /* #213 : sous l'entree parent, l'arborescence des sept sous-projets et le
       Conteneur de leur fiche. Les deux noeuds sont poses des que le parent est
       choisi, avant l'arrivee du JSON : la forme du panneau ne bouge pas au
       chargement ni d'un sous-projet a l'autre. */
    if (slug === PARENT_APPS_DEV) {
      var groupe = document.createElement('div');
      groupe.className = 'ea-sous';
      groupe.setAttribute('role', 'group');
      var titreSous = document.createElement('p');
      titreSous.className = 'ea-sous-titre';
      titreSous.id = 'ea-sous-titre';
      titreSous.appendChild(paire('l-fr', 'fr', 'Sous-projets de busybar-apps-dev'));
      titreSous.appendChild(paire('l-en', 'en', 'Subprojects of busybar-apps-dev'));
      groupe.setAttribute('aria-labelledby', 'ea-sous-titre');
      groupe.appendChild(titreSous);
      var rangee = document.createElement('div');
      rangee.className = 'ea-sous-boutons';
      groupe.appendChild(rangee);
      var detail = document.createElement('div');
      detail.className = 'ea-sous-detail';
      racine.appendChild(groupe);
      racine.appendChild(detail);
      tableIcones().then(function (projets) {
        if (courant === PARENT_APPS_DEV && racine && racine.contains(groupe)) {
          monterArborescence(groupe, detail, projets);
        }
      });
    }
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
