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
  /* The name under the icon of the list, and the repository the status bar
     names, are read from the rendered node, never recomputed from the file. */
  const select = item => {
    if (!item) return;
    const slug = item.dataset.proj;
    const card = cardOf(slug);
    if (!card) return;
    current = slug;
    cards.forEach(c => { c.hidden = c !== card; });
    items.forEach(i => i.setAttribute('aria-expanded', String(i === item)));
    const labelNode = item.querySelector('.proj-lbl');
    const name = labelNode ? labelNode.textContent.trim() : slug;
    if (detailName) detailName.textContent = name;
    /* AT-STATUSBAR-1: the pane status line names the repository of the
       project, the way an XP status bar names the selected item. */
    const repo = card.querySelector('.proj-f dd a');
    if (detailStatus) detailStatus.textContent = repo ? repo.textContent.trim() : name;
    const ico = item.querySelector('img');
    if (detailIco && ico) detailIco.setAttribute('src', ico.getAttribute('src'));
    if (detailBody) detailBody.scrollTop = 0;
  };
  const openWin = from => {
    opener = from || null;
    win.hidden = false;
    win.classList.remove('is-moved');
    win.style.left = '';
    win.style.top = '';
    if (detail) detail.hidden = false;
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
    if (detail) detail.hidden = true;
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
      if (item && nav.contains(item)) select(item);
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
    ico.setAttribute('src', project.icon);
    ico.setAttribute('alt', '');
    ico.setAttribute('width', '32');
    ico.setAttribute('height', '32');
    const name = node('span', 'proj-lbl');
    name.textContent = project.name;
    button.appendChild(ico);
    button.appendChild(name);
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
      img.setAttribute('src', header.src);
      if (header.width) img.setAttribute('width', String(header.width));
      if (header.height) img.setAttribute('height', String(header.height));
      const altEn = header.altEn || project.name;
      const altFr = header.altFr || altEn;
      img.setAttribute('data-alt-en', altEn);
      img.setAttribute('data-alt-fr', altFr);
      img.setAttribute('alt', langNow() === 'fr' ? altFr : altEn);
    } else {
      img.setAttribute('src', project.icon);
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
  const boot = async () => {
    let catalogue = null;
    try {
      const res = await fetch('data/projects.json', { cache: 'no-store' });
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
  /* The window drags by its own title bar through the shared helper. The pane
     is not a window any more, so it does not drag and has no geometry. */
  if (winBar && Profile.drag) Profile.drag.attach(winBar, win, { moved: true, pin: true });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || win.hidden) return;
    e.preventDefault();
    closeWin();
  });
  document.addEventListener('profile-langchange', () => {
    relabel();
    syncAlts(langNow());
  });
  if (detail) detail.hidden = true;
  boot();
})();
