(() => {
  /* Projets folder: one Explorer window inside the page, not two. AT-PROJ-3
     (2026-12-06) merged the Properties sheet into the folder window: the left
     pane lists the projects grouped by the app they belong to, and the right
     pane is the preview pane of that same window.
     AT-PROJ-18 (2026-12-07): the window is no longer markup. data/projects.json
     is the single source of truth of the eighteen projects, the same file the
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
    if (!item) return;
    const slug = item.dataset.proj;
    const card = cardOf(slug);
    if (!card) return;
    current = slug;
    cards.forEach(c => { c.hidden = c !== card; });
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
  const itemFor = project => {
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
      fieldRow('Maintained', 'Maintenu', bi(project.maintained, 'en'), bi(project.maintained, 'fr')),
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
    projects.forEach(p => groupOf(p.category, p).list.push(p));
    nav.textContent = '';
    detailBody.textContent = '';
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
      group.list.forEach(p => list.appendChild(itemFor(p)));
      nav.appendChild(list);
    });
    projects.forEach(p => detailBody.appendChild(cardFor(p)));
    items = [...nav.querySelectorAll('.proj-item[data-proj]')];
    cards = [...detailBody.querySelectorAll('.proj-card[data-proj]')];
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
