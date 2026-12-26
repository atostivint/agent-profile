(() => {
  /* Projets folder: one Explorer window inside the page, not two. AT-PROJ-3
     (2026-12-06) merged the Properties sheet into the folder window: the left
     pane lists the projects grouped by the app they belong to, and the right
     pane is the preview pane of that same window.
     AT-PROJ-18 (2026-12-07): the window is no longer markup. data/projects.json
     is the single source of truth of the nineteen projects, the same file the
     listProjects tool of js/webmcp.js reads, and this file renders both panes
     from it: one heading and one count per category, one button per project in
     the list, one card per project in the preview pane, with the header image
     the repository publishes (its icon when it publishes none), the name, the
     description in both languages, the tags, the stack, the licence, the
     maintenance note, the last update, the related app and the repository and
     Marketplace links the file carries. A field without a value is never
     printed: its row is not created, so neither language can show a placeholder.
     AT-PROJ-MOBILE-RICH-1 (2026-12-08): under 600px the window stops being a
     split pane. One screen at a time: the list of projects as a column of
     tappable cards, then the detail of the project the visitor tapped, with a
     back button the list returns from; Escape leaves the detail before it
     closes the window. The breakpoint is the one css/mobile.css styles (599px
     here and there), the frame above stays the markup's, and the desktop split
     pane is untouched. The same change renders four optional fields of
     data/projects.json when, and only when, the file carries them: features,
     why, models and related links. A project the file does not describe any
     further prints no empty section in either language, and this file writes
     no value into that file: it renders what it is given.
     This file adds no content of its own and keeps the behaviours it had: open
     and close from the desktop shortcut, one selection at a time, the arrow
     keys with Home and End, Escape, the language switch and the four themes. */
  const Profile = window.Profile || (window.Profile = {});
  const win = document.getElementById('proj-win');
  if (!win) return;
  const deskBtn = document.getElementById('desk-projets');
  const winBar = document.getElementById('proj-bar');
  const winClose = document.getElementById('proj-close');
  const nav = document.getElementById('proj-nav');
  const detail = document.getElementById('proj-detail');
  const detailBody = document.getElementById('proj-detail-body');
  const detailName = document.getElementById('proj-detail-name');
  const detailIco = document.getElementById('proj-detail-ico');
  const detailStatus = document.getElementById('proj-detail-status-name');
  const statusCount = document.getElementById('proj-status-count');
  /* The frame is the markup's job: without both panes there is nothing to
     render into, and the window keeps working as the page wrote it. */
  if (!nav || !detail || !detailBody) return;
  /* The two lists are read back from the rendered DOM after every render, so
     they always describe what the visitor sees. */
  let items = [];
  let cards = [];
  /* #213 : les sept sous-projets de busybar-apps-dev, sous l'entree parent.
     Leurs noeuds portent des classes dediees (.proj-subitem, .proj-subcard)
     et ne comptent ni dans les 19 .proj-item[data-proj] ni dans les 19
     .proj-card[data-proj]. */
  let subitems = [];
  let subcards = [];
  let subCurrent = null;
  /* The labels this file writes, in both languages, with the node that carries
     them: js/lang.js only rewrites the nodes it found when it loaded, and these
     are created afterwards, so the language switch is applied here. */
  const labels = [];
  let opener = null;
  let current = null;
  /* AT-PROJ-MOBILE-RICH-1: the phone layout runs the window as two screens, the
     list and the detail of one project, instead of two panes side by side. The
     breakpoint here is the one css/mobile.css styles, and the class it toggles
     is the one that sheet reads: the desktop split pane keeps the markup and
     the rules it always had. */
  const MOBILE = '(max-width: 599px)';
  const mq = typeof window.matchMedia === 'function' ? window.matchMedia(MOBILE) : null;
  const isMobile = () => !!mq && mq.matches;

  const langNow = () => (document.documentElement.lang === 'fr' ? 'fr' : 'en');
  /* Bilingual fields are {en, fr} objects in data/projects.json: read the
     language on screen, and fall back to the other one rather than printing
     nothing when a translation is missing. */
  const bi = (value, lang) => {
    if (value == null) return '';
    if (typeof value === 'object') {
      const mine = value[lang] == null ? '' : String(value[lang]).trim();
      if (mine) return mine;
      const other = value[lang === 'fr' ? 'en' : 'fr'];
      return other == null ? '' : String(other).trim();
    }
    return String(value).trim();
  };
  /* #213 : arborescence des sous-projets de busybar-apps-dev dans l'explorateur
     XP. Les boutons de la liste et les fiches du panneau portent des classes
     dediees, donc les 19 .proj-item[data-proj] et les 19 .proj-card[data-proj]
     verifies par AT-PROJ-18 et tests/suite-projects.js restent intacts.
     Chaque sous-projet affiche son nom, sa description FR/EN et un lien vers
     son dossier GitHub ; la fiche ajoute le visuel WebP/poster du lot B.
     #253 : le seul sous-projet FUI porte en plus le selecteur des cinq
     animations du lab (parite Pro #196), voir ANIM_FUI plus bas. */
  /* #253 : les cinq animations reelles du lab FUI, lues comme cote Pro
     (explorer-anim.js, ANIM_APPS_DEV) : memes assets locaux, memes legendes
     FR/EN, synchronisees avec l'animation affichee. Classes dediees
     (.proj-fui-*) : ce selecteur ne compte ni dans les .proj-item[data-proj]
     ni dans les .proj-card[data-proj] verifies par AT-PROJ-18. */
  const SOUS_FUI = 'busybar-apps-dev-fui';
  const ANIM_FUI = [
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
  const subOf = id => subcards.filter(c => c.dataset.sub === id)[0] || null;
  const syncSubPressed = () => {
    subitems.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.sub === subCurrent)));
  };
  const showSub = id => {
    subCurrent = id || null;
    subcards.forEach(c => { c.hidden = c.dataset.sub !== subCurrent; });
    const card = subCurrent ? subOf(subCurrent) : null;
    cards.forEach(c => { c.hidden = !!card || c !== currentCard(); });
    syncSubPressed();
    if (detailBody) detailBody.scrollTop = 0;
    return card;
  };
  const currentCard = () => cardOf(current);
  const selectSub = id => {
    const sub = subOf(id);
    if (!sub) return;
    showSub(id);
    if (detailName) {
      const titre = sub.querySelector('.proj-sub-nom');
      if (titre) detailName.textContent = titre.textContent.trim();
    }
  };
  const subitemFor = sub => {
    const li = node('li', 'proj-subnode');
    const row = node('div', 'proj-subrow');
    const btn = node('button', 'proj-subitem');
    btn.type = 'button';
    btn.dataset.sub = sub.id;
    btn.setAttribute('aria-pressed', 'false');
    const title = node('span', 'proj-subname');
    title.textContent = sub.name || sub.id;
    const desc = node('span', 'proj-subdesc');
    const descFr = node('span', 'proj-l');
    descFr.dataset.lang = 'fr';
    descFr.textContent = sub.description ? bi(sub.description, 'fr') : '';
    const descEn = node('span', 'proj-l');
    descEn.dataset.lang = 'en';
    descEn.textContent = sub.description ? bi(sub.description, 'en') : '';
    desc.appendChild(descFr);
    desc.appendChild(descEn);
    btn.appendChild(title);
    btn.appendChild(desc);
    row.appendChild(btn);
    if (sub.github) {
      const link = node('a', 'proj-sublink');
      link.setAttribute('href', sub.github);
      link.setAttribute('rel', 'noopener');
      link.textContent = 'GitHub';
      label(link, 'Open ' + (sub.name || sub.id) + ' on GitHub', 'Ouvrir ' + (sub.name || sub.id) + ' sur GitHub', { aria: true });
      row.appendChild(link);
    }
    li.appendChild(row);
    return li;
  };
  const subcardFor = sub => {
    const card = node('section', 'proj-subcard');
    card.dataset.sub = sub.id;
    card.hidden = true;
    const nameId = 'proj-sub-name-' + sub.id;
    card.setAttribute('aria-labelledby', nameId);
    const retour = node('button', 'proj-subretour');
    retour.type = 'button';
    label(retour, 'Back to busybar-apps-dev', 'Retour à busybar-apps-dev');
    retour.addEventListener('click', () => {
      showSub(null);
      const parent = itemOf('busybar-apps-dev');
      if (parent) {
        select(parent);
        parent.focus();
      }
    });
    card.appendChild(retour);

    let vue = null;
    let affiche = null;
    let ecranId = null;
    if (sub.visual && sub.visual.screen) {
      const fig = node('figure', 'proj-sub-hero');
      fig.dataset.kind = 'busybar';
      const box = node('div', 'proj-sub-hero-box');
      const ecran = node('picture', 'proj-sub-ecran');
      ecranId = 'proj-sub-ecran-' + sub.id;
      ecran.id = ecranId;
      if (sub.visual.poster) {
        affiche = node('source');
        affiche.setAttribute('media', '(prefers-reduced-motion: reduce)');
        affiche.setAttribute('srcset', srcCatalogue(sub.visual.poster));
        ecran.appendChild(affiche);
      }
      vue = node('img');
      vue.alt = '';
      vue.decoding = 'async';
      vue.setAttribute('width', '288');
      vue.setAttribute('height', '64');
      vue.src = srcCatalogue(sub.visual.screen);
      ecran.appendChild(vue);
      box.appendChild(ecran);
      fig.appendChild(box);
      card.appendChild(fig);
    }

    /* #253 : le sous-projet FUI seul porte le selecteur des cinq animations
       (parite Pro #196). Il vit hors de la figure, en frere, pour ne pas
       changer le ratio de l'ecran. Le clic ou les fleches ne touchent que
       src/srcset de l'ecran, le nom courant, le compteur, la note de lecture
       et aria-pressed : aucun noeud n'est ajoute ni retire, donc la hauteur
       de la fiche reste la meme. Les libelles bilingues passent par label(),
       que relabel() reecrit a chaque bascule de langue ; la note porte ses
       deux langues en paires .proj-l, comme les autres fiches. A la creation
       le scanner est affiche ; cacher puis montrer la fiche garde le choix,
       et un re-rendu repart du scanner, toujours coherent. */
    if (sub.id === SOUS_FUI && vue && affiche) {
      const choix = node('div', 'proj-fui-choix');
      const titreId = 'proj-fui-titre-' + sub.id;
      choix.setAttribute('role', 'group');
      choix.setAttribute('aria-labelledby', titreId);
      const titreChoix = node('span', 'proj-fui-sr');
      titreChoix.id = titreId;
      const titreFr = node('span', 'proj-l');
      titreFr.dataset.lang = 'fr';
      titreFr.textContent = 'Animations de busybar-apps-dev';
      const titreEn = node('span', 'proj-l');
      titreEn.dataset.lang = 'en';
      titreEn.textContent = 'busybar-apps-dev animations';
      titreChoix.appendChild(titreFr);
      titreChoix.appendChild(titreEn);
      choix.appendChild(titreChoix);

      const tete = node('div', 'proj-fui-tete');
      const intitule = node('span', 'proj-fui-intitule');
      label(intitule, 'Displayed animation', 'Animation affichée');
      const nomChoix = node('span', 'proj-fui-nom');
      const compte = node('span', 'proj-fui-compte');
      tete.appendChild(intitule);
      tete.appendChild(nomChoix);
      tete.appendChild(compte);
      choix.appendChild(tete);

      const rangee = node('div', 'proj-fui-boutons');
      const boutons = [];
      ANIM_FUI.forEach((entree, i) => {
        const bouton = node('button', 'proj-fui-btn');
        bouton.type = 'button';
        bouton.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
        bouton.setAttribute('aria-controls', ecranId);
        bouton.textContent = entree.nom.toUpperCase();
        label(bouton, 'Show the ' + entree.nom.toUpperCase() + ' animation', 'Afficher l\'animation ' + entree.nom.toUpperCase(), { aria: true });
        rangee.appendChild(bouton);
        boutons.push(bouton);
      });
      choix.appendChild(rangee);
      card.appendChild(choix);

      const note = node('p', 'proj-sub-note');
      const noteFr = node('span', 'proj-l');
      noteFr.dataset.lang = 'fr';
      const noteEn = node('span', 'proj-l');
      noteEn.dataset.lang = 'en';
      note.appendChild(noteFr);
      note.appendChild(noteEn);
      card.appendChild(note);

      const appliquer = index => {
        const entree = ANIM_FUI[index];
        if (!entree) return;
        const source = srcCatalogue(ANIMS + entree.asset);
        /* Poster et WebP changent ensemble : en prefers-reduced-motion
           c'est l'affiche qui peint, sans boucle ni clignotement. */
        affiche.setAttribute('srcset', source + '-poster.webp');
        if (vue.getAttribute('src') !== source + '.webp') {
          vue.src = source + '.webp';
        }
        nomChoix.textContent = entree.nom.toUpperCase();
        compte.textContent = (index + 1) + ' / ' + ANIM_FUI.length;
        noteFr.textContent = entree.legende[0];
        noteEn.textContent = entree.legende[1];
        boutons.forEach((b, j) => b.setAttribute('aria-pressed', j === index ? 'true' : 'false'));
      };
      boutons.forEach((bouton, index) => {
        bouton.addEventListener('click', () => appliquer(index));
        bouton.addEventListener('keydown', ev => {
          let cible = -1;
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
      });
      appliquer(0);
    }

    const titre = node('h3', 'proj-sub-nom');
    titre.id = nameId;
    titre.textContent = sub.name || sub.id;
    card.appendChild(titre);
    const desc = node('p', 'proj-sub-desc');
    const descFr = node('span', 'proj-l');
    descFr.dataset.lang = 'fr';
    descFr.textContent = sub.description ? bi(sub.description, 'fr') : '';
    const descEn = node('span', 'proj-l');
    descEn.dataset.lang = 'en';
    descEn.textContent = sub.description ? bi(sub.description, 'en') : '';
    desc.appendChild(descFr);
    desc.appendChild(descEn);
    card.appendChild(desc);

    if (sub.github) {
      const actions = node('div', 'proj-actions');
      const gh = node('a', 'proj-pbtn');
      gh.setAttribute('href', sub.github);
      gh.setAttribute('rel', 'noopener');
      label(gh, 'Code on GitHub', 'Code sur GitHub');
      actions.appendChild(gh);
      card.appendChild(actions);
    }
    return card;
  };
  /* Parite Backport + Split-Pane Pattern (at-agent-profile#172). Le panneau
     de droite garde le chrome Windows XP, mais il ne montre plus une icone
     geante la ou la page Pro a un schema : les neuf dessins de pro/visuels/
     et le boitier BUSY Bar sont lus et injectes ici, exactement comme le module
     pro/js/explorer-anim.js le fait dans son slot. Aucune fiche n'est recopiee :
     les noms, descriptions et liens viennent toujours de data/projects.json ;
     seules les correspondances slug -> fichier et les notes de lecture, qui
     sont du mere affichage, vivent ici. Un fichier absent replie sur l'icone
     que la carte porte deja, sans exception ni case vide.
     Les trois projets sans schema ni boitier (hermes-hindsight-plus,
     opencode-new-session, ha-carel-pcoweb) gardent leur icone, comme sur la
     page Pro. Les quatre captures ont deja leur image d'en-tete dans la carte. */
  const VISUELS = 'pro/visuels/';
  const ANIMS = 'img/projects/anim/';
  const SCHEMAS = {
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
  /* Notes de lecture [fr, en], identiques a celles de explorer-anim.js : elles
     disent ce qu'on REGARDE dans le visuel, en complement de l'accroche, sans
     la redire. Un slug absent retombe sur la note de sa famille. */
  const NOTES = {
    'hermes-adaptive-effort': [
      'Lecture du schéma : décision en moins de 2 s vers low, medium ou high, repli direct (fallback) et budget pour le LLM.',
      'Reading the diagram: a decision in under 2 s towards low, medium or high, a direct fallback and a budget for the LLM.'
    ],
    'bc250-gateway': [
      'Lecture du schéma : trois charges dessinées (interactif, batch, audio temps réel), et la chaîne d’états du nœud : HA Wake, POWER ON, boot de 50 s, READY · STREAM, puis 0 W STANDBY après 90 s idle.',
      'Reading the diagram: three workloads drawn (interactive, batch, realtime audio), and the node state chain: HA Wake, POWER ON, 50 s boot, READY · STREAM, then 0 W STANDBY after 90 s idle.'
    ],
    'memedl': [
      'Lecture du schéma : cinq étages. L’étage 4 est l’embranchement à trois formats (photo gallery-dl, vidéo yt-dlp bv*+ba, GIF ffprobe sans audio puis ffmpeg) ; les trois branches se rejoignent à l’étage 5, le dossier Memes du NAS, avec renommage atomique.',
      'Reading the diagram: five stages. Stage 4 is the three-format branch (photo via gallery-dl, video via yt-dlp bv*+ba, GIF via ffprobe with no audio then ffmpeg); the three branches meet again at stage 5, the Memes folder on the NAS, with an atomic rename.'
    ],
    'bc250-ansible': [
      'Lecture du schéma : tuning (CPU, mémoire UMA, courbe thermique, ventilateur) et playbook Ansible convergent vers le BC-250, avec llama-swap, Vulkan, /health et /v1/models.',
      'Reading the diagram: tuning (CPU, UMA memory, thermal curve, fan) and the Ansible playbook converge on the BC-250, with llama-swap, Vulkan, /health and /v1/models.'
    ],
    'hermes-model-presets': [
      'Lecture du schéma : la requête passe la porte du preset actif (conversation, projet ou défaut), qui autorise, refuse ou accorde un accès temporaire via /preset.',
      'Reading the diagram: the request passes the active preset gate (chat, project or default), which allows, denies or grants temporary access via /preset.'
    ],
    'opencode-model-presets': [
      'Lecture du schéma : un hook pré-exécution passe chaque requête par la porte du preset (session, projet ou défaut), qui autorise ou refuse, avec retour automatique au défaut.',
      'Reading the diagram: a pre-exec hook passes each request through the preset gate (session, project or default), which allows or denies, with automatic return to the default.'
    ],
    'hermes-plugin-lanes': [
      'Lecture du schéma : une carte Kanzo est claimée, dispatchée par les lanes via Paseo vers un agent et son modèle, puis done, blocked ou reclaimée après 90 s.',
      'Reading the diagram: a Kanzo card is claimed, dispatched through lanes via Paseo to an agent and its model, then done, blocked or reclaimed after 90 s.'
    ],
    'opencode-a2a': [
      'Lecture du schéma : a2a_send lit la carte de l’agent (.well-known/agent-card.json), retient l’entrée JSONRPC et s’authentifie en Bearer ; une tâche longue passe par a2a_task.',
      'Reading the diagram: a2a_send reads the agent card (.well-known/agent-card.json), keeps the JSONRPC entry and authenticates with Bearer; a long task goes through a2a_task.'
    ],
    'hermes-compute-priority': [
      'Lecture du schéma : avant, à priorité égale, la passerelle se bat avec les workers ; après, les workers passent à nice +10 et la passerelle à -5 garde toujours un slot.',
      'Reading the diagram: before, at equal priority, the gateway fights the workers; after, workers move to nice +10 and the gateway at -5 always keeps a slot.'
    ],
    'busybar-apps-dev': [
      'L’écran 72 × 16 du boîtier officiel : l’animation scanner par défaut du lab FUI, et l’arborescence des sept sous-projets ci-dessous.',
      'The 72 x 16 screen of the official enclosure: the FUI lab’s default scanner animation, and the tree of the seven subprojects below.'
    ],
    'busybar-halloween-clock': [
      'L’écran 72 × 16 du boîtier officiel : arbre nu, citrouille à son pied, lune pâle et bande d’herbe en pixel art.',
      'The 72 x 16 screen of the official enclosure: bare tree, pumpkin at its foot, pale moon and a strip of grass in pixel art.'
    ]
  };
  const NOTES_DEFAUT = {
    schema: ['Schéma du projet', 'Project diagram'],
    busybar: ['Écran de la BUSY Bar', 'BUSY Bar screen']
  };
  const visuelFor = project => {
    const id = project && project.id ? project.id : '';
    if (SCHEMAS[id]) return { kind: 'schema', file: SCHEMAS[id] };
    if (id.indexOf('busybar-') === 0) return { kind: 'busybar', file: 'busybar-device' };
    return null;
  };
  /* A field of a card: a label and its value, both carried in the two languages
     of the page and written in the one on screen. */
  const node = (tag, cls) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    return n;
  };
  const write = entry => {
    const value = langNow() === 'fr' ? entry.fr : entry.en;
    if (entry.aria) entry.n.setAttribute('aria-label', value);
    else entry.n.textContent = value;
  };
  const label = (n, en, fr, opts) => {
    const entry = { n, en: en == null ? '' : String(en), fr: fr == null ? en : String(fr), aria: !!(opts && opts.aria) };
    n.setAttribute('data-en', entry.en);
    n.setAttribute('data-fr', entry.fr);
    if (entry.aria) n.setAttribute('aria-label', entry.en);
    labels.push(entry);
    write(entry);
    return n;
  };
  const relabel = () => labels.forEach(write);
  /* AT-PROJ-MOBILE-RICH-1: the way back of the phone detail screen. Built here
     and hidden by css/mobile.css, so the desktop pane never shows it and the
     markup carries no button of its own. */
  const detailHead = document.getElementById('proj-detail-head');
  const backBtn = node('button', 'proj-back');
  backBtn.type = 'button';
  const backIco = node('span', 'proj-back-ico');
  backIco.setAttribute('aria-hidden', 'true');
  backIco.textContent = '\u2190';
  backBtn.appendChild(backIco);
  label(backBtn, 'All projects', 'Tous les projets', { aria: true });
  if (detailHead) detailHead.insertBefore(backBtn, detailHead.firstChild);
  /* AT-PROJ-2 (2026-12-13): the repository of the selected project in the head
     strip of the preview pane, beside its name, as the vedette of the detail.
     The URL and the owner/name path are the ones data/projects.json publishes
     in the github key of the project: nothing is composed here, and a project
     the file gives no repository for shows no chip at all rather than a link
     that goes nowhere. It is built once and rewritten on every selection, the
     way the status line names the repository of the selected item. */
  const repoLink = node('a', 'proj-repo');
  repoLink.hidden = true;
  const repoIco = node('span', 'proj-repo-ico');
  repoIco.setAttribute('aria-hidden', 'true');
  repoLink.appendChild(repoIco);
  const repoLbl = node('span', 'proj-repo-lbl');
  repoLink.appendChild(repoLbl);
  label(repoLink, 'Open the repository on GitHub', 'Ouvrir le dépôt sur GitHub', { aria: true });
  if (detailHead) detailHead.appendChild(repoLink);
  /* The optional rich fields of data/projects.json. Each of them is a value the
     file either carries or does not: a list of capabilities (features), why the
     project exists (why), the models a gateway serves (models) and the tools it
     sits next to (related, or relatedLinks when the project keeps the single
     related app of projects.md in related). Every entry is a plain string or a
     pair of languages, and no value is invented here. */
  const textPairs = value => {
    const list = Array.isArray(value) ? value : [value];
    return list.map(item => {
      if (item == null || item === '') return null;
      const en = bi(item, 'en');
      const fr = bi(item, 'fr') || en;
      return en || fr ? { en, fr } : null;
    }).filter(Boolean);
  };
  const linkPairs = value => {
    const list = Array.isArray(value) ? value : [value];
    return list.map(item => {
      if (item == null || item === '') return null;
      const named = typeof item === 'object' && !Array.isArray(item) && item.label != null ? item.label : item;
      const en = bi(named, 'en');
      const fr = bi(named, 'fr') || en;
      if (!en && !fr) return null;
      const raw = typeof item === 'object' && !Array.isArray(item) && item.href != null ? String(item.href).trim() : '';
      /* Only a target this page can follow becomes an anchor: a name that is not
         a URL stays text rather than a link that goes nowhere. */
      const href = /^(https?:\/\/|\/|#)/i.test(raw) ? raw : '';
      return { en, fr, href };
    }).filter(Boolean);
  };
  /* One optional section: its heading, then the nodes the caller builds into it.
     A section is only created when the file carries at least one value for it. */
  const richSection = (cls, headEn, headFr) => {
    const section = node('section', 'proj-rich ' + cls);
    const head = node('h4', 'proj-rich-h');
    head.appendChild(label(node('span', 'proj-rich-lbl'), headEn, headFr));
    section.appendChild(head);
    return section;
  };
  const richList = (section, entries, listCls, itemCls, asLink) => {
    const list = node('ul', listCls);
    entries.forEach(entry => {
      const li = node('li', itemCls);
      if (asLink && entry.href) {
        const anchor = node('a');
        anchor.setAttribute('href', entry.href);
        anchor.setAttribute('rel', 'noopener');
        label(anchor, entry.en, entry.fr);
        li.appendChild(anchor);
      } else {
        label(li, entry.en, entry.fr);
      }
      list.appendChild(li);
    });
    section.appendChild(list);
    return section;
  };
  /* The three sections that follow the description of a card, in reading order. */
  const richFor = project => {
    const parts = [];
    const why = textPairs(project.why);
    if (why.length) {
      const section = richSection('proj-why-sec', 'Why I built it', "Pourquoi je l'ai construit");
      why.forEach(entry => {
        const para = node('p', 'proj-why');
        label(para, entry.en, entry.fr);
        section.appendChild(para);
      });
      parts.push(section);
    }
    const features = textPairs(project.features);
    if (features.length) {
      parts.push(richList(richSection('proj-feats', 'Key features', 'Fonctionnalités clés'),
        features, 'proj-feat-list', 'proj-feat', false));
    }
    const models = textPairs(project.models);
    if (models.length) {
      parts.push(richList(richSection('proj-models', 'Models served', 'Modèles servis'),
        models, 'proj-model-list', 'proj-model', false));
    }
    return parts;
  };
  /* The tools a project sits next to, when the file lists them as links. A
     project whose related key is still the single related app of projects.md
     keeps its row in the metadata table of the card instead, as before. */
  const richRelated = project => {
    const links = linkPairs(Array.isArray(project.related) ? project.related : null)
      .concat(linkPairs(project.relatedLinks));
    if (!links.length) return null;
    return richList(richSection('proj-related', 'Related tools', 'Outils proches'),
      links, 'proj-rel-list', 'proj-rel', true);
  };
  /* The header image alt text follows the page language, like every other
     string of the pane. */
  const syncAlts = lang => {
    win.querySelectorAll('.proj-hero-img[data-alt-en]').forEach(img => {
      const alt = lang === 'fr' ? img.dataset.altFr : img.dataset.altEn;
      if (alt) img.setAttribute('alt', alt);
    });
  };
  /* AT-PROJ-5: the buttons at the bottom of the pane carry a real icon, the
     official GitHub mark and the Bootstrap Icons store glyph, both served by
     this repository (img/MANIFEST.md) and tinted by css/projects-explorer.css
     in the colour of the button text, so every theme keeps its contrast. The
     target of the link picks the icon; the label stays in the markup. */
  const decoratePbtn = () => {
    detail.querySelectorAll('.proj-actions .proj-pbtn').forEach(btn => {
      if (btn.querySelector('.proj-pbtn-ico')) return;
      const href = btn.getAttribute('href') || '';
      const key = /\/\/github\.com\//.test(href) ? 'github'
        : /\/marketplace\//.test(href) ? 'marketplace' : '';
      if (!key) return;
      const ico = document.createElement('span');
      ico.className = 'proj-pbtn-ico';
      ico.dataset.ico = key;
      ico.setAttribute('aria-hidden', 'true');
      btn.insertBefore(ico, btn.firstChild);
    });
  };
  const cardOf = slug => cards.filter(card => card.dataset.proj === slug)[0] || null;
  const itemOf = slug => items.filter(item => item.dataset.proj === slug)[0] || null;
  /* AT-PROJ-MOBILE-RICH-1: which item claims to have the detail open. On the
     phone the detail is a screen of its own, so an item only carries the mark
     while that screen is on; on the desktop the selected item keeps the mark it
     always had, whether the window is open or not. */
  const syncExpanded = () => {
    const open = !isMobile() || win.classList.contains('is-detail');
    items.forEach(item => item.setAttribute('aria-expanded',
      String(open && item.dataset.proj === current)));
  };
  /* The name under the icon of the list, and the repository the status bar
     names, are read from the rendered node, never recomputed from the file. */
  const select = item => {
    fermerZoom(false);
    if (!item) return;
    const slug = item.dataset.proj;
    const card = cardOf(slug);
    if (!card) return;
    current = slug;
    showSub(null);
    syncExpanded();
    const labelNode = item.querySelector('.proj-lbl');
    const name = labelNode ? labelNode.textContent.trim() : slug;
    if (detailName) detailName.textContent = name;
    /* AT-STATUSBAR-1: the pane status line names the repository of the
       project, the way an XP status bar names the selected item. */
    const repo = card.querySelector('.proj-f dd a');
    if (detailStatus) detailStatus.textContent = repo ? repo.textContent.trim() : name;
    /* AT-PROJ-2: the head chip names the same repository, read from the GitHub
       button of the card, which is the href data/projects.json carries. A card
       without one hides the chip and drops its href. */
    const ghAnchor = card.querySelector('.proj-actions a[href*="github.com"]') || repo;
    const ghHref = ghAnchor ? ghAnchor.getAttribute('href') : '';
    if (repoLink) {
      if (ghHref) {
        repoLink.setAttribute('href', ghHref);
        repoLink.setAttribute('rel', 'noopener');
        repoLbl.textContent = repoName(ghHref);
        repoLink.hidden = false;
      } else {
        repoLink.removeAttribute('href');
        repoLink.removeAttribute('rel');
        repoLbl.textContent = '';
        repoLink.hidden = true;
      }
    }
    const ico = item.querySelector('img');
    if (detailIco && ico) detailIco.setAttribute('src', ico.getAttribute('src'));
    if (detailBody) detailBody.scrollTop = 0;
  };
  /* AT-PROJ-MOBILE-RICH-1: which of the two screens the phone shows. The list
     is the screen the window opens on, a tap on a project moves to its detail,
     and the back button of the detail head returns. On the desktop both panes
     are on screen, so the class is never set and the pane stays visible with
     its window. */
  const setScreen = mode => {
    const mob = isMobile();
    const detailScreen = mob && mode === 'detail';
    win.classList.toggle('is-detail', detailScreen);
    if (detail) detail.hidden = win.hidden ? true : (mob ? !detailScreen : false);
    syncExpanded();
  };
  /* Crossing the breakpoint leaves no state behind: entering the phone layout
     drops the geometry a drag wrote and returns to the list, leaving it restores
     the split pane with the project that was selected. */
  const applyMode = () => {
    const mob = isMobile();
    win.classList.toggle('is-mob', mob);
    if (mob) {
      win.classList.remove('is-moved');
      win.style.left = '';
      win.style.top = '';
    }
    setScreen('list');
  };
  const openWin = from => {
    opener = from || null;
    win.hidden = false;
    win.classList.remove('is-moved');
    win.style.left = '';
    win.style.top = '';
    setScreen('list');
    if (deskBtn) deskBtn.setAttribute('aria-expanded', 'true');
    /* A project is always selected when the window opens: the one that was
       picked last, or the first one of the list. The list may still be empty
       while data/projects.json is on its way; the render below selects the
       first project as soon as it lands. */
    const keep = itemOf(current);
    const back = keep && keep.getClientRects().length ? keep : items[0];
    select(back);
    if (back) back.focus();
  };
  const closeWin = () => {
    if (win.hidden) return;
    win.hidden = true;
    /* The pane is hidden with its window, so the Escape key of the other
       in page windows keeps belonging to them (js/context-menu.js,
       js/desktop-icons.js read this flag). */
    setScreen('list');
    if (deskBtn) deskBtn.setAttribute('aria-expanded', 'false');
    if (opener && opener.getClientRects().length) opener.focus();
  };
  /* The list behaves like an Explorer icon view: the arrow keys move the
     selection, Home and End jump to its ends. One delegated handler on the
     pane covers the buttons this file renders. */
  const moveTo = index => {
    if (!items.length) return;
    const at = Math.min(items.length - 1, Math.max(0, index));
    items[at].focus();
    select(items[at]);
  };
  if (nav) {
    nav.addEventListener('click', e => {
      const target = e.target;
      /* #213 : un clic sur un sous-projet ne selectionne pas l'entree parent :
         il ouvre sa fiche XP, sans selecteur d'animations. */
      const sub = target && target.closest ? target.closest('.proj-subitem[data-sub]') : null;
      if (sub && nav.contains(sub)) {
        selectSub(sub.dataset.sub);
        if (isMobile()) {
          setScreen('detail');
          backBtn.focus();
        }
        return;
      }
      const item = target && target.closest ? target.closest('.proj-item[data-proj]') : null;
      if (!item || !nav.contains(item)) return;
      select(item);
      /* AT-PROJ-MOBILE-RICH-1: on the phone the tap opens the detail screen of
         that project, and the back button of its head brings the list back. */
      if (isMobile()) {
        setScreen('detail');
        backBtn.focus();
      }
    });
    nav.addEventListener('keydown', e => {
      const active = document.activeElement;
      if (active && active.classList && active.classList.contains('proj-subitem')) {
        const at = subitems.indexOf(active);
        const goto = key => {
          let cible = -1;
          if (key === 'ArrowDown' || key === 'ArrowRight') cible = at + 1;
          else if (key === 'ArrowUp' || key === 'ArrowLeft') cible = at - 1;
          else if (key === 'Home') cible = 0;
          else if (key === 'End') cible = subitems.length - 1;
          if (cible >= 0 && cible < subitems.length) {
            e.preventDefault();
            subitems[cible].focus();
            selectSub(subitems[cible].dataset.sub);
          }
        };
        goto(e.key);
        return;
      }
      if (!active || !active.classList || !active.classList.contains('proj-item')) return;
      const at = items.indexOf(active);
      if (e.key === 'ArrowDown') { e.preventDefault(); moveTo(at + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); moveTo(at - 1); }
      else if (e.key === 'Home') { e.preventDefault(); moveTo(0); }
      else if (e.key === 'End') { e.preventDefault(); moveTo(items.length - 1); }
    });
  }
  /* One button of the list pane: the icon the file gives the project and its
     name, exactly as data/projects.json writes them. */
  const itemFor = (project, subs) => {
    const li = node('li');
    const button = node('button', 'proj-item');
    button.type = 'button';
    button.dataset.proj = project.id;
    button.setAttribute('aria-controls', 'proj-detail');
    button.setAttribute('aria-expanded', 'false');
    const ico = node('img');
    ico.setAttribute('src', srcCatalogue(project.icon));
    ico.setAttribute('alt', '');
    ico.setAttribute('width', '32');
    ico.setAttribute('height', '32');
    const name = node('span', 'proj-lbl');
    name.textContent = project.name;
    button.appendChild(ico);
    button.appendChild(name);
    /* AT-PROJ-MOBILE-RICH-1: the phone list is a column of scannable cards, so
       each row also carries the description the file publishes, in both
       languages like the description of a card. The desktop icon view hides it
       (css/mobile.css), so the 32px icon and the one name line it had are
       unchanged there. */
    const desc = node('span', 'proj-item-desc');
    const descEn = node('span', 'proj-l');
    descEn.setAttribute('data-lang', 'en');
    descEn.textContent = bi(project.description, 'en');
    const descFr = node('span', 'proj-l');
    descFr.setAttribute('data-lang', 'fr');
    descFr.textContent = bi(project.description, 'fr');
    desc.appendChild(descEn);
    desc.appendChild(descFr);
    button.appendChild(desc);
    li.appendChild(button);
    /* #213 : sous l'entree parent, l'arborescence des sept sous-projets. */
    if (subs && subs.length) {
      const sousListe = node('ul', 'proj-sublist');
      sousListe.setAttribute('role', 'group');
      label(sousListe, 'Subprojects of ' + project.name, 'Sous-projets de ' + project.name, { aria: true });
      subs.forEach(s => sousListe.appendChild(subitemFor(s)));
      li.appendChild(sousListe);
    }
    return li;
  };
  /* One row of the metadata table of a card. A row without a value is not
     created at all: the pane never prints an empty word in either language. */
  const fieldRow = (dtEn, dtFr, en, fr) => {
    if (!en && !fr) return null;
    const row = node('div', 'proj-f');
    const dt = label(node('dt'), dtEn, dtFr);
    const dd = label(node('dd'), en || fr, fr || en);
    row.appendChild(dt);
    row.appendChild(dd);
    return row;
  };
  /* The repository as projects.md writes it: the owner and the name of the
     repository, read from the link the file publishes. */
  const repoName = url => String(url).replace(/^https?:\/\/github\.com\//, '').replace(/\/$/, '');

  /* ------------------------------------------- visuels Pro dans le panneau XP

     Le schema est lu comme du texte et parse par un template : sa feuille
     <style> scopee arrive intacte, seuls les scripts sont retires, comme dans
     explorer-anim.js. Chaque figure a sa propre boite, donc une reponse ne
     peut pas peindre la figure d'un autre projet. Trois echecs sont prevus et traites
     de la meme facon : fichier absent, reponse en erreur, reseau muet. La
     boite est masquee, la legende reste, et l'icone de la carte redevient le
     visuel, exactement comme le repli data-degrade du module Pro. */
  const injectSvg = (texte, boite, avant) => {
    const gabarit = node('template');
    gabarit.innerHTML = texte;
    const dessin = gabarit.content.querySelector('svg');
    if (!dessin) return false;
    gabarit.content.querySelectorAll('script').forEach(s => s.parentNode.removeChild(s));
    const classes = String(dessin.getAttribute('class') || '').split(/\s+/).filter(Boolean);
    if (classes.indexOf('ea-svg') < 0) classes.push('ea-svg');
    dessin.setAttribute('class', classes.join(' '));
    dessin.setAttribute('aria-hidden', 'true');
    dessin.setAttribute('focusable', 'false');
    boite.insertBefore(document.importNode(dessin, true), avant || null);
    return true;
  };
  /* Chaque figure a sa propre boite : une reponse ne peut pas peindre la
     figure d'un autre projet. Le jeton de generation du module Pro n'a donc
     pas de sens ici ; seule la presence de la boite dans le document compte,
     si un rendu complet devait un jour remplacer les cartes. */
  const chargerSvg = (src, boite, outils, figure) => {
    const degrade = () => {
      boite.hidden = true;
      if (outils) outils.hidden = true;
      /* Sans dessin, la figure garde sa legende mais ne detient plus le
         visuel : l'icone de la carte redevient la image principale. */
      if (figure) figure.dataset.degrade = '1';
    };
    if (typeof fetch !== 'function') {
      degrade();
      return;
    }
    fetch(src, { credentials: 'same-origin' })
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(texte => {
        if (!boite.isConnected) return;
        if (injectSvg(texte, boite, boite.firstChild)) {
          const bouton = outils ? outils.querySelector('.proj-visuel-agrandir') : null;
          if (bouton) bouton.disabled = false;
        }
      })
      .catch(() => { degrade(); });
  };

  /* La fenetre d'agrandissement, en chrome XP : posee au premier clic seulement,
     une seule pour toute la page. Le dessin est deplace, pas clone : les fichiers
     de pro/visuels/ portent des ids (degrades, clips) et une copie les
     dupliquerait. Fermeture par le bouton, par le fond ou par Echap, avec retour
     du focus au bouton qui a ouvert la fenetre. */
  let zoom = null;
  let zoomCorps = null;
  let zoomTitre = null;
  let zoomFermer = null;
  let zoomDeclencheur = null;
  let zoomSvg = null;
  let zoomSource = null;
  let zoomToile = null;
  let zoomQuadro = null;
  let zoomMoins = null;
  let zoomPlus = null;
  let zoomNiveau = null;
  let zoomValeur = null;
  const zoomLabels = [];
  const zoomLabel = (n, en, fr, opts) => {
    label(n, en, fr, opts);
    zoomLabels.push(labels[labels.length - 1]);
  };
  const ZOOM_MIN = 1;
  const ZOOM_MAX = 4;
  const zoomEtat = { echelle: 1, tx: 0, ty: 0 };
  const zoomPointeurs = new Map();
  let zoomPince = null;
  let zoomGlissement = null;
  let zoomGestePince = false;
  let zoomDernierTap = null;
  let zoomDernierDoubleTap = 0;

  const ensureZoom = () => {
    if (zoom) return;
    zoom = node('div', 'proj-zoom');
    zoom.hidden = true;
    const fenetre = node('div', 'proj-zoom-win');
    fenetre.setAttribute('role', 'dialog');
    fenetre.setAttribute('aria-modal', 'true');
    fenetre.setAttribute('aria-labelledby', 'proj-zoom-titre');
    const barre = node('div', 'proj-zoom-bar');
    zoomTitre = node('span', 'proj-zoom-titre');
    zoomTitre.id = 'proj-zoom-titre';
    barre.appendChild(zoomTitre);
    /* #214 : controles non gestuels, bilingues via le registre label(). */
    const outils = node('div', 'proj-zoom-outils');
    zoomMoins = node('button', 'proj-zoom-btn proj-zoom-moins');
    zoomMoins.type = 'button';
    const moinsGlyphe = node('span');
    moinsGlyphe.setAttribute('aria-hidden', 'true');
    moinsGlyphe.textContent = '\u2212';
    zoomMoins.appendChild(moinsGlyphe);
    zoomLabel(zoomMoins, 'Zoom out', 'D\u00e9zoomer', { aria: true });
    outils.appendChild(zoomMoins);
    zoomNiveau = node('button', 'proj-zoom-niveau');
    zoomNiveau.type = 'button';
    zoomValeur = node('span', 'proj-zoom-valeur');
    zoomValeur.setAttribute('aria-live', 'polite');
    zoomValeur.textContent = '100 %';
    zoomNiveau.appendChild(zoomValeur);
    zoomLabel(zoomNiveau, 'Zoom level, activate to reset to 100%',
      'Niveau de zoom, activer pour revenir \u00e0 100 %', { aria: true });
    outils.appendChild(zoomNiveau);
    zoomPlus = node('button', 'proj-zoom-btn proj-zoom-plus');
    zoomPlus.type = 'button';
    const plusGlyphe = node('span');
    plusGlyphe.setAttribute('aria-hidden', 'true');
    plusGlyphe.textContent = '+';
    zoomPlus.appendChild(plusGlyphe);
    zoomLabel(zoomPlus, 'Zoom in', 'Zoomer', { aria: true });
    outils.appendChild(zoomPlus);
    barre.appendChild(outils);
    zoomFermer = node('button', 'proj-zoom-fermer');
    zoomFermer.type = 'button';
    const croix = node('span');
    croix.setAttribute('aria-hidden', 'true');
    croix.textContent = '\u00d7';
    zoomFermer.appendChild(croix);
    barre.appendChild(zoomFermer);
    fenetre.appendChild(barre);
    zoomCorps = node('div', 'proj-zoom-corps');
    zoomToile = node('div', 'proj-zoom-toile');
    zoomQuadro = node('div', 'proj-zoom-quadro');
    zoomToile.appendChild(zoomQuadro);
    zoomCorps.appendChild(zoomToile);
    fenetre.appendChild(zoomCorps);
    zoom.appendChild(fenetre);
    document.body.appendChild(zoom);
    zoomFermer.addEventListener('click', () => fermerZoom());
    zoom.addEventListener('click', e => { if (e.target === zoom) fermerZoom(); });
    installerZoomZoom();
  };

  /* #214 : le meme controleur de zoom que cote Pro, adapte a la fenetre XP.
     Une seule transformation CSS sur le SVG, clippee par .proj-zoom-toile,
     et des ecouteurs poses une fois pour toutes a la creation de la fenetre. */
  /* La geometrie de layout du quadro, independante de la transition CSS :
     interrompre une animation ne peut pas fausser les bornes ni laisser de
     translation residuelle au retour a 1x. */
  const zoomBornes = () => {
    if (!zoomToile || !zoomQuadro || !zoomSvg) return { ox: 0, oy: 0, vw: 0, vh: 0, w0: 0, h0: 0 };
    return {
      ox: zoomQuadro.offsetLeft,
      oy: zoomQuadro.offsetTop,
      vw: zoomToile.clientWidth, vh: zoomToile.clientHeight,
      w0: zoomQuadro.offsetWidth,
      h0: zoomQuadro.offsetHeight
    };
  };
  const mettreAJourNiveauZoom = () => {
    const valeur = Math.round(zoomEtat.echelle * 100) + ' %';
    if (zoomValeur.textContent !== valeur) zoomValeur.textContent = valeur;
  };
  const zoomBorner = (tx, ty, echelle) => {
    const b = zoomBornes();
    let minX = b.vw - b.ox - b.w0 * echelle, maxX = -b.ox;
    let minY = b.vh - b.oy - b.h0 * echelle, maxY = -b.oy;
    if (minX > maxX) minX = maxX = (minX + maxX) / 2;
    if (minY > maxY) minY = maxY = (minY + maxY) / 2;
    return {
      tx: Math.min(maxX, Math.max(minX, tx)),
      ty: Math.min(maxY, Math.max(minY, ty))
    };
  };
  const appliquerZoomZoom = (echelle, tx, ty, anime, annoncer) => {
    zoomEtat.echelle = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, echelle));
    const borne = zoomBorner(tx, ty, zoomEtat.echelle);
    zoomEtat.tx = borne.tx;
    zoomEtat.ty = borne.ty;
    if (zoomQuadro) {
      zoomQuadro.style.transform = zoomEtat.echelle === ZOOM_MIN && zoomEtat.tx === 0 && zoomEtat.ty === 0
        ? ''
        : 'translate(' + zoomEtat.tx.toFixed(2) + 'px, ' + zoomEtat.ty.toFixed(2) + 'px) scale(' + zoomEtat.echelle.toFixed(4) + ')';
    }
    if (annoncer === undefined ? anime : annoncer) mettreAJourNiveauZoom();
    zoomMoins.setAttribute('aria-disabled', String(zoomEtat.echelle <= ZOOM_MIN));
    zoomPlus.setAttribute('aria-disabled', String(zoomEtat.echelle >= ZOOM_MAX));
    zoomToile.classList.toggle('proj-zoom-geste', !anime);
  };
  const reinitialiserZoomZoom = () => {
    zoomPointeurs.clear();
    zoomPince = null;
    zoomGlissement = null;
    zoomGestePince = false;
    zoomDernierTap = null;
    appliquerZoomZoom(ZOOM_MIN, 0, 0, false, true);
    zoomToile.classList.remove('proj-zoom-geste');
  };
  const zoomVersPoint = (cible, point) => {
    const echelle = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, cible));
    const b = zoomBornes();
    const p = point || { x: b.vw / 2, y: b.vh / 2 };
    const cx = (p.x - b.ox - zoomEtat.tx) / zoomEtat.echelle;
    const cy = (p.y - b.oy - zoomEtat.ty) / zoomEtat.echelle;
    appliquerZoomZoom(echelle, p.x - b.ox - cx * echelle, p.y - b.oy - cy * echelle, true);
  };
  const zoomDoubleTap = point => {
    zoomDernierDoubleTap = Date.now();
    if (zoomEtat.echelle > ZOOM_MIN + 0.01) appliquerZoomZoom(ZOOM_MIN, 0, 0, true);
    else zoomVersPoint(2, point);
  };
  const zoomPoint = ev => {
    const r = zoomToile.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  };
  const zoomEcart = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
  const zoomMilieu = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const zoomDeux = () => {
    const it = zoomPointeurs.values();
    return [it.next().value, it.next().value];
  };
  const surZoomBas = ev => {
    if (zoom.hidden || !zoomSvg) return;
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    if (ev.pointerType !== 'mouse') ev.preventDefault();
    zoomToile.classList.add('proj-zoom-geste');
    try { zoomToile.setPointerCapture(ev.pointerId); } catch (e) {}
    const pt = zoomPoint(ev);
    zoomPointeurs.set(ev.pointerId, pt);
    if (zoomPointeurs.size === 2) {
      const p = zoomDeux();
      zoomPince = {
        dist: Math.max(1, zoomEcart(p[0], p[1])),
        echelle: zoomEtat.echelle,
        mid: zoomMilieu(p[0], p[1]),
        tx: zoomEtat.tx, ty: zoomEtat.ty
      };
      zoomGlissement = null;
      zoomGestePince = true;
      zoomDernierTap = null;
    } else if (zoomPointeurs.size === 1) {
      zoomGlissement = {
        x: pt.x, y: pt.y, tx: zoomEtat.tx, ty: zoomEtat.ty,
        deplace: false, heure: Date.now(), type: ev.pointerType
      };
    }
  };
  const surZoomBouge = ev => {
    if (!zoomPointeurs.has(ev.pointerId)) return;
    const pt = zoomPoint(ev);
    zoomPointeurs.set(ev.pointerId, pt);
    if (zoomPointeurs.size >= 2 && zoomPince) {
      ev.preventDefault();
      const p = zoomDeux();
      const dist = Math.max(1, zoomEcart(p[0], p[1]));
      const echelle = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoomPince.echelle * dist / zoomPince.dist));
      const b = zoomBornes();
      const cx = (zoomPince.mid.x - b.ox - zoomPince.tx) / zoomPince.echelle;
      const cy = (zoomPince.mid.y - b.oy - zoomPince.ty) / zoomPince.echelle;
      const m = zoomMilieu(p[0], p[1]);
      appliquerZoomZoom(echelle, m.x - b.ox - cx * echelle, m.y - b.oy - cy * echelle, false);
      zoomGestePince = true;
      zoomDernierTap = null;
      return;
    }
    if (zoomPointeurs.size === 1 && zoomGlissement && zoomEtat.echelle > ZOOM_MIN + 0.001) {
      ev.preventDefault();
      const dx = pt.x - zoomGlissement.x;
      const dy = pt.y - zoomGlissement.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) zoomGlissement.deplace = true;
      appliquerZoomZoom(zoomEtat.echelle, zoomGlissement.tx + dx, zoomGlissement.ty + dy, false);
    }
  };
  const surZoomFin = ev => {
    if (!zoomPointeurs.has(ev.pointerId)) return;
    const pt = zoomPoint(ev);
    zoomPointeurs.delete(ev.pointerId);
    try {
      if (zoomToile.hasPointerCapture(ev.pointerId)) zoomToile.releasePointerCapture(ev.pointerId);
    } catch (e) {}
    if (zoomPince && zoomPointeurs.size < 2) {
      zoomPince = null;
      zoomGlissement = null;
      zoomGestePince = true;
      zoomDernierTap = null;
    }
    if (zoomPointeurs.size === 0) {
      zoomToile.classList.remove('proj-zoom-geste');
      /* Une seule annonce en fin de geste, jamais pendant les moves. */
      mettreAJourNiveauZoom();
      const tap = zoomGlissement && !zoomGestePince && !zoomGlissement.deplace
        && (Date.now() - zoomGlissement.heure) < 350
        && ev.type !== 'pointercancel' && zoomGlissement.type !== 'mouse';
      if (tap) {
        const maintenant = Date.now();
        if (zoomDernierTap && maintenant - zoomDernierTap.heure < 320
          && zoomEcart(pt, zoomDernierTap.point) < 32) {
          zoomDoubleTap(pt);
          zoomDernierTap = null;
        } else {
          zoomDernierTap = { heure: maintenant, point: pt };
        }
      } else if (!zoomGestePince) {
        zoomDernierTap = null;
      }
      zoomGlissement = null;
      zoomGestePince = false;
    }
  };
  const installerZoomZoom = () => {
    zoomToile.addEventListener('pointerdown', surZoomBas);
    zoomToile.addEventListener('pointermove', surZoomBouge);
    zoomToile.addEventListener('pointerup', surZoomFin);
    zoomToile.addEventListener('pointercancel', surZoomFin);
    zoomToile.addEventListener('dblclick', ev => {
      if (Date.now() - zoomDernierDoubleTap < 600) return;
      zoomDoubleTap(zoomPoint(ev));
    });
    zoomToile.addEventListener('wheel', ev => {
      if (!ev.ctrlKey) return;
      ev.preventDefault();
      zoomVersPoint(zoomEtat.echelle + (ev.deltaY < 0 ? 0.5 : -0.5), zoomPoint(ev));
    }, { passive: false });
    zoomMoins.addEventListener('click', () => zoomVersPoint(zoomEtat.echelle - 0.5, null));
    zoomPlus.addEventListener('click', () => zoomVersPoint(zoomEtat.echelle + 0.5, null));
    zoomNiveau.addEventListener('click', () => appliquerZoomZoom(ZOOM_MIN, 0, 0, true));
  };
  const ouvrirZoom = (figure, bouton) => {
    const boite = figure ? figure.querySelector('.proj-visuel-box') : null;
    const svg = boite ? boite.querySelector('svg') : null;
    if (!svg || (zoom && !zoom.hidden)) return;
    ensureZoom();
    if (!zoom) return;
    zoomDeclencheur = bouton || null;
    zoomSvg = svg;
    zoomSource = boite;
    zoomTitre.textContent = (detailName ? detailName.textContent.trim() : '') || figure.dataset.proj;
    zoomFermer.setAttribute('aria-label', langNow() === 'fr' ? 'Fermer' : 'Close');
    zoomLabels.forEach(write);
    zoomQuadro.appendChild(svg);
    reinitialiserZoomZoom();
    zoom.hidden = false;
    zoomFermer.focus();
  };
  function fermerZoom(rendreFocus) {
    if (!zoom || zoom.hidden) return;
    zoom.hidden = true;
    reinitialiserZoomZoom();
    if (zoomSvg && zoomSource) zoomSource.insertBefore(zoomSvg, zoomSource.firstChild);
    zoomSvg = null;
    zoomSource = null;
    if (rendreFocus !== false && zoomDeclencheur && document.contains(zoomDeclencheur)) {
      zoomDeclencheur.focus();
    }
    zoomDeclencheur = null;
  }

  /* Une figure de visuel, unique par carte, inseree avant le nom : la carte
     garde son .proj-hero (image d'en-tete ou icone) pour les assertions et le
     repli, mais c'est le schema ou le boitier qui devient le visuel principal. */
  const appendVisuel = (card, project) => {
    const visuel = visuelFor(project);
    if (!visuel) return;
    const figure = node('figure', 'proj-visuel');
    figure.dataset.kind = visuel.kind;
    figure.dataset.proj = project.id;
    const boite = node('div', 'proj-visuel-box');

    if (visuel.kind === 'busybar') {
      const ecran = node('picture', 'proj-visuel-ecran');
      const affiche = node('source');
      affiche.setAttribute('media', '(prefers-reduced-motion: reduce)');
      affiche.setAttribute('srcset', srcCatalogue(ANIMS + project.id + '-poster.webp'));
      const vue = node('img');
      vue.alt = '';
      vue.decoding = 'async';
      vue.setAttribute('width', '288');
      vue.setAttribute('height', '64');
      vue.src = srcCatalogue(ANIMS + project.id + '.webp');
      vue.addEventListener('load', () => { if (figure.isConnected) figure.dataset.ecran = '1'; });
      vue.addEventListener('error', () => { ecran.hidden = true; figure.dataset.degrade = '1'; });
      ecran.appendChild(affiche);
      ecran.appendChild(vue);
      boite.appendChild(ecran);
    }

    const outils = node('div', 'proj-visuel-outils');
    const bouton = node('button', 'proj-visuel-agrandir');
    bouton.type = 'button';
    bouton.disabled = true;
    bouton.setAttribute('aria-haspopup', 'dialog');
    /* La etiquette du bouton suit la langue par la paire .proj-l, comme le
       reste du panneau. */
    const boutonFr = node('span', 'proj-l');
    boutonFr.dataset.lang = 'fr';
    boutonFr.textContent = 'Agrandir le schéma';
    const boutonEn = node('span', 'proj-l');
    boutonEn.dataset.lang = 'en';
    boutonEn.textContent = 'Enlarge diagram';
    bouton.textContent = '';
    bouton.appendChild(boutonFr);
    bouton.appendChild(boutonEn);
    outils.appendChild(bouton);
    bouton.addEventListener('click', () => ouvrirZoom(figure, bouton));
    boite.addEventListener('click', () => ouvrirZoom(figure, bouton));

    const note = NOTES[project.id] || NOTES_DEFAUT[visuel.kind];
    const legende = node('figcaption', 'proj-visuel-note');
    const noteFr = node('span', 'proj-l');
    noteFr.dataset.lang = 'fr';
    noteFr.textContent = note[0];
    const noteEn = node('span', 'proj-l');
    noteEn.dataset.lang = 'en';
    noteEn.textContent = note[1];
    legende.appendChild(noteFr);
    legende.appendChild(noteEn);

    figure.appendChild(boite);
    figure.appendChild(outils);
    figure.appendChild(legende);
    card.appendChild(figure);

    chargerSvg(srcCatalogue(VISUELS + visuel.file + '.svg'), boite, outils, figure);
  };

  const cardFor = project => {
    const card = node('article', 'proj-card');
    card.dataset.proj = project.id;
    card.hidden = true;
    const nameId = 'proj-name-' + project.id;
    card.setAttribute('aria-labelledby', nameId);
    /* AT-PROJ-3: the header image of the repository sits at the top of the
       pane. A repository that publishes none falls back to its big icon:
       nothing is drawn or invented to fill the band. */
    const header = project.header;
    const fig = node('figure', header ? 'proj-hero' : 'proj-hero proj-hero-icon');
    const img = node('img');
    img.setAttribute('loading', 'lazy');
    img.setAttribute('decoding', 'async');
    if (header && header.src) {
      img.className = 'proj-hero-img';
      img.setAttribute('src', srcCatalogue(header.src));
      if (header.width) img.setAttribute('width', String(header.width));
      if (header.height) img.setAttribute('height', String(header.height));
      const altEn = header.altEn || project.name;
      const altFr = header.altFr || altEn;
      img.setAttribute('data-alt-en', altEn);
      img.setAttribute('data-alt-fr', altFr);
      img.setAttribute('alt', langNow() === 'fr' ? altFr : altEn);
    } else {
      img.setAttribute('src', srcCatalogue(project.icon));
      img.setAttribute('width', '96');
      img.setAttribute('height', '96');
      img.setAttribute('alt', '');
    }
    fig.appendChild(img);
    card.appendChild(fig);
    /* Le visuel dedie remplace l'icone geante comme image principale ; la
       carte garde son .proj-hero comme repli et comme source des assertions. */
    appendVisuel(card, project);
    const name = node('h3', 'proj-name');
    name.id = nameId;
    name.textContent = project.name;
    card.appendChild(name);
    const desc = node('p', 'proj-desc');
    const descEn = node('span', 'proj-l');
    descEn.setAttribute('data-lang', 'en');
    descEn.textContent = bi(project.description, 'en');
    const descFr = node('span', 'proj-l');
    descFr.setAttribute('data-lang', 'fr');
    descFr.textContent = bi(project.description, 'fr');
    desc.appendChild(descEn);
    desc.appendChild(descFr);
    card.appendChild(desc);
    /* AT-PROJ-MOBILE-RICH-1: why the project exists, what it does and the models
       it serves, when data/projects.json carries them. Nothing is printed for a
       key the file leaves out, so no heading ever sits over an empty list. */
    richFor(project).forEach(part => card.appendChild(part));
    /* Tags: the first language of the stack and the licence, as projects.md
       states them, plus the experimental mark of the projects it flags. */
    const badges = node('ul', 'proj-badges');
    label(badges, 'Tags', 'Étiquettes', { aria: true });
    const firstWord = value => String(value || '').split(',')[0].trim();
    const stackEn = bi(project.language, 'en');
    const stackFr = bi(project.language, 'fr');
    const tagEn = firstWord(stackEn);
    const tagFr = firstWord(stackFr) || tagEn;
    if (tagEn) { const li = node('li', 'proj-badge'); label(li, tagEn, tagFr); badges.appendChild(li); }
    const licEn = bi(project.license, 'en');
    const licFr = bi(project.license, 'fr');
    if (licEn || licFr) { const li = node('li', 'proj-badge'); label(li, licEn || licFr, licFr || licEn); badges.appendChild(li); }
    if (project.experimental) {
      const li = node('li', 'proj-badge proj-badge-warn');
      label(li, 'Experimental', 'Expérimental');
      badges.appendChild(li);
    }
    card.appendChild(badges);
    const fields = node('dl', 'proj-fields');
    [
      fieldRow('Language / stack', 'Langage / stack', stackEn, stackFr),
      fieldRow('License', 'Licence', licEn, licFr),
      /* La page Pro ne publie pas ce champ : la source donnait un doute,
         pas un etat (carte #31). La categorie du catalogue prend la place de
         cette ligne, sans inventer de fait ni laisser de mention brouillon. */
      fieldRow('Category', 'Catégorie', bi(project.categoryLabel, 'en'), bi(project.categoryLabel, 'fr')),
      fieldRow('Last update', 'Dernière mise à jour', project.lastUpdate, project.lastUpdate),
      fieldRow('Related app', 'Application liée', bi(project.related, 'en'), bi(project.related, 'fr'))
    ].forEach(row => { if (row) fields.appendChild(row); });
    if (project.github) {
      const row = node('div', 'proj-f');
      const dt = label(node('dt'), 'Repository', 'Dépôt');
      const dd = node('dd');
      const link = node('a');
      link.setAttribute('href', project.github);
      link.textContent = repoName(project.github);
      dd.appendChild(link);
      row.appendChild(dt);
      row.appendChild(dd);
      fields.appendChild(row);
    }
    card.appendChild(fields);
    /* The tools the project sits next to, once the metadata table has named the
       related app: a project the file gives no link list for keeps the row and
       gets no section here. */
    const relatedPart = richRelated(project);
    if (relatedPart) card.appendChild(relatedPart);
    const actions = node('div', 'proj-actions');
    if (project.github) {
      const gh = node('a', 'proj-pbtn');
      gh.setAttribute('href', project.github);
      gh.textContent = 'GitHub';
      actions.appendChild(gh);
    }
    if (project.marketplace) {
      const mk = node('a', 'proj-pbtn');
      mk.setAttribute('href', project.marketplace);
      mk.textContent = 'Marketplace';
      actions.appendChild(mk);
    }
    if (project.homepage) {
      const hp = node('a', 'proj-pbtn');
      hp.setAttribute('href', project.homepage);
      hp.textContent = 'Site';
      actions.appendChild(hp);
    }
    card.appendChild(actions);
    return card;
  };
  /* The two panes, in one pass: the categories in the order the file lists
     them, the projects in the order the file lists them, each one under its own
     category. A category the file does not declare still gets its own heading,
     so no approved project is dropped silently. */
  const render = catalogue => {
    const groups = [];
    const groupOf = (id, project) => {
      let group = groups.filter(g => g.id === id)[0];
      if (!group) {
        const declared = (catalogue.categories || []).filter(c => c.id === id)[0];
        const labelEn = declared ? bi(declared.label, 'en') : '';
        const labelFr = declared ? bi(declared.label, 'fr') : '';
        const shownEn = labelEn || (project ? bi(project.categoryLabel, 'en') : '') || id;
        const shownFr = labelFr || (project ? bi(project.categoryLabel, 'fr') : '') || shownEn;
        group = { id, en: shownEn, fr: shownFr, list: [] };
        groups.push(group);
      }
      return group;
    };
    (catalogue.categories || []).forEach(c => groupOf(c.id, null));
    const projects = Array.isArray(catalogue.projects) ? catalogue.projects.filter(p => p && p.id) : [];
    const parent = projects.filter(p => p.id === 'busybar-apps-dev')[0];
    const subprojects = parent && Array.isArray(parent.subprojects) ? parent.subprojects : [];
    projects.forEach(p => groupOf(p.category, p).list.push(p));
    nav.textContent = '';
    detailBody.textContent = '';
    subCurrent = null;
    groups.forEach(group => {
      if (!group.list.length) return;
      const head = node('p', 'proj-cat');
      head.appendChild(label(node('span', 'proj-cat-lbl'), group.en, group.fr));
      const count = node('span', 'proj-cat-n');
      count.textContent = String(group.list.length);
      head.appendChild(count);
      nav.appendChild(head);
      const list = node('ul', 'proj-list');
      list.setAttribute('role', 'list');
      group.list.forEach(p => list.appendChild(itemFor(p, p.id === 'busybar-apps-dev' ? subprojects : [])));
      nav.appendChild(list);
    });
    projects.forEach(p => detailBody.appendChild(cardFor(p)));
    subprojects.forEach(s => detailBody.appendChild(subcardFor(s)));
    items = [...nav.querySelectorAll('.proj-item[data-proj]')];
    cards = [...detailBody.querySelectorAll('.proj-card[data-proj]')];
    subitems = [...nav.querySelectorAll('.proj-subitem[data-sub]')];
    subcards = [...detailBody.querySelectorAll('.proj-subcard[data-sub]')];
    decoratePbtn();
    syncAlts(langNow());
    /* The object count of the status bar is the number of projects the file
       holds, in the language on screen: js/lang.js rewrites this cell on a
       language switch, so both attributes are set from the same number. */
    if (statusCount) {
      const n = projects.length;
      statusCount.setAttribute('data-en', n + ' objects');
      statusCount.setAttribute('data-fr', n + ' objets');
      statusCount.textContent = langNow() === 'fr' ? n + ' objets' : n + ' objects';
    }
  };
  /* A file that cannot be read leaves one line in the list pane, never a list
     that pretends to be the inventory. The object count of the status bar goes
     with it: with nothing to count, the window shows no count rather than a
     number that would claim a floor of the inventory. */
  const failed = () => {
    if (!nav) return;
    nav.textContent = '';
    const note = node('p', 'proj-note');
    label(note, 'The project list is unavailable.', 'La liste des projets est indisponible.');
    nav.appendChild(note);
    /* The caption strip and the status line named the project the markup used
       to carry. With no file there is no project, so they name nothing. */
    if (detailName) detailName.textContent = '';
    if (detailIco) detailIco.hidden = true;
    if (detailStatus) detailStatus.textContent = '';
    if (statusCount) {
      const cell = statusCount.closest('.proj-st-cell');
      if (cell) cell.hidden = true; else statusCount.hidden = true;
    }
  };
  /* Les chemins du catalogue (icon, header.src) sont relatifs a la racine
     du site ; cette page est servie a /legacy/ depuis at-agent-profile#152,
     donc un chemin relatif y est prefixe par '../'. Un chemin deja absolu
     (racine ou URL complete) est laisse tel quel. */
  const srcCatalogue = chemin => {
    const c = String(chemin == null ? '' : chemin);
    return /^(?:[a-z]+:)?\/\//i.test(c) || c.charAt(0) === '/' ? c : '../' + c.replace(/^\.\//, '');
  };
  const boot = async () => {
    let catalogue = null;
    try {
      const res = await fetch('../data/projects.json', { cache: 'no-store' });
      if (res.ok) catalogue = await res.json();
    } catch (e) { catalogue = null; }
    if (!catalogue || !Array.isArray(catalogue.projects) || !catalogue.projects.length) { failed(); return; }
    render(catalogue);
    /* A window opened before the file landed gets its selection now. */
    if (!win.hidden) {
      const item = itemOf(current) || items[0] || null;
      select(item);
      if (item) item.focus();
    }
  };
  if (deskBtn) deskBtn.addEventListener('click', () => {
    if (win.hidden) openWin(deskBtn);
    else closeWin();
  });
  if (winClose) winClose.addEventListener('click', closeWin);
  /* AT-PROJ-MOBILE-RICH-1: the back button is the way out of the detail screen
     of a phone, and it keeps the project selected so the list marks it. */
  backBtn.addEventListener('click', () => {
    setScreen('list');
    const item = itemOf(current);
    if (item) item.focus();
  });
  /* The window drags by its own title bar through the shared helper. The pane
     is not a window any more, so it does not drag and has no geometry. The
     phone screen fills the viewport, so the bar stops dragging there: the press
     is swallowed before the helper sees it. */
  if (winBar && Profile.drag && !isMobile()) {
    Profile.drag.attach(winBar, win, { moved: true, pin: true });
  }
  if (winBar) {
    win.addEventListener('pointerdown', e => {
      if (!isMobile()) return;
      if (e.target === winBar || (winBar.contains(e.target) && !e.target.closest('button'))) {
        e.stopPropagation();
      }
    }, true);
  }
  document.addEventListener('keydown', e => {
    /* La fenetre d'agrandissement est modale : Echap la ferme avant de
       toucher a la fenetre Projets. */
    if (e.key === 'Escape' && zoom && !zoom.hidden) {
      e.preventDefault();
      fermerZoom();
      return;
    }
    if (e.key !== 'Escape' || win.hidden) return;
    e.preventDefault();
    /* On the phone Escape leaves the detail screen before it closes the window,
       the way the back button does. */
    if (isMobile() && win.classList.contains('is-detail')) {
      setScreen('list');
      const item = itemOf(current);
      if (item) item.focus();
      return;
    }
    closeWin();
  });
  document.addEventListener('profile-langchange', () => {
    relabel();
    syncAlts(langNow());
    if (zoom && !zoom.hidden && zoomFermer) {
      zoomFermer.setAttribute('aria-label', langNow() === 'fr' ? 'Fermer' : 'Close');
    }
  });
  /* The layout follows the viewport it is drawn in, at load and on every cross
     of the breakpoint, so a window resized from the desktop to a phone width
     returns to the list instead of keeping a two pane state. */
  if (mq) {
    if (typeof mq.addEventListener === 'function') mq.addEventListener('change', applyMode);
    else if (typeof mq.addListener === 'function') mq.addListener(applyMode);
  }
  applyMode();
  boot();
})();
