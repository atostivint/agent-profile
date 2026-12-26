/* Projects suite: the open-source section of the page, the single Projets
   Explorer window opened from the desktop icon, and the preview pane it
   carries instead of a second window. AT-PROJ-18: both panes of that window are
   rendered at runtime from data/projects.json, the single source of truth of
   the nineteen projects, so this suite reads that file first and compares it
   with what the panes show, matching by project id rather than by rank (the
   list is grouped by category, the file is not). A last block reads
   projects.md and projects.html, the other two files that publish the same
   eighteen projects. The body is exported instead of registered on its own:
   the harness runs exactly ten named tests, so tests/suite-desktop.js calls it
   at the end of its shell entry, and this file is loaded before that one for
   the export to exist. */
window.__PROJECTS_CHECKS = async () => {
      /* AT-PROJ-DEDUP-1: the nine bullet lines of the open-source block are
         gone, because the window already lists them. AT-PAGE-REORG-2 folded
         that block into the Selected work section: the lab-note carries the
         anchor id the menus still target, one button that opens the window
         and the projects.md link for agents.
         AT-V2-COHESION-1 (EARS 2, MECE): the button that opens the window now
         lives in the header of the sheet and nowhere else, so the case article
         carries none and the layer carries exactly one, in
         .retro-header-actions.
         AT-PROJ-3: the folder window and the Properties sheet are one window
         now. The left pane groups the nine projects by the app they belong to
         (projects.md "Related app"), the right pane is the preview pane of the
         same window: header image of the repository, name, description, tags,
         real metadata, GitHub and Marketplace buttons. A field without a value
         is hidden, never printed as an empty word. */
      await setTheme('xp');
      await ensureEnglish();
      /* AT-V2-PORTAL-1: the open-source block is the first case article of the
         Parcours panel, inside its own #open-source-projects anchor, so the
         slim() check reads the article itself and not the tabpanel a
         closest('section') walk would reach. The projects.md link the agent
         path needs is the one the Projets window carries in its status bar,
         asserted by winStatusOk below, so the block keeps only its one call to
         action: a button that opens that window and says which window it
         controls. */
      const anchorEn = q('#lang-en #open-source-projects');
      const anchorFr = q('#lang-fr #open-source-projects-fr');
      const secEn = anchorEn;
      const secFr = anchorFr;
      const slim = block => {
        if (!block) return false;
        const layer = block.closest('.lang');
        const openers = layer ? [...layer.querySelectorAll('[data-open-projects]')] : [];
        return block.querySelectorAll('ul, ol, li').length === 0 &&
               block.querySelectorAll('[data-open-projects]').length === 0 &&
               openers.length === 1 &&
               !!openers[0].closest('.retro-header-actions') &&
               openers[0].getAttribute('aria-controls') === 'proj-win' &&
               block.tagName === 'ARTICLE';
      };
      const dedupEn = slim(secEn);
      const dedupFr = slim(secFr);
      const noHeroDetails = !q('#lang-en details.projects-details') && !q('#lang-fr details.projects-details');
      /* desktop icon: the XP folder bitmap (AT-DESK-ICONS-1), a real 32x32 file served 200 */
      const deskImg = q('#desk-projets .desk-ico img:not(.desk-arrow)');
      let markPath = '', markServed = 0;
      if (deskImg) {
        markPath = new URL(deskImg.getAttribute('src'), w().location.href).pathname;
        try {
          markServed = (await fetch(new URL(deskImg.getAttribute('src'), w().location.href), { cache: 'no-store' })).status;
        } catch (e) {}
      }
      const markOk = !!deskImg && markPath.endsWith('/img/xp/xp-folder.png') && markServed === 200 &&
                     deskImg.naturalWidth === 32 && deskImg.naturalHeight === 32 &&
                     Math.round(deskImg.getBoundingClientRect().width) === 32 &&
                     Math.round(deskImg.getBoundingClientRect().height) === 32;
      click('#desk-projets');
      const winOpen = await waitFor(() => visible(q('#proj-win')), 1200);
      const nav = q('#proj-win .proj-nav');
      /* AT-PROJ-18: the two panes are rendered from data/projects.json at
         runtime, so the assertions read that file here and compare it with what
         the window shows. Nothing is written down twice: the number of
         categories, their labels, their counts and the order of the list all
         come from the file, and the comparison is made by project id. */
      let file = [];
      let fileCats = [];
      try {
        const res = await fetch('data/projects.json', { cache: 'no-store' });
        const json = await res.json();
        file = Array.isArray(json.projects) ? json.projects : [];
        fileCats = Array.isArray(json.categories) ? json.categories : [];
      } catch (e) { file = []; fileCats = []; }
      const flat = value => String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
      const biText = (value, lang) => flat(value && typeof value === 'object'
        ? (value[lang] == null ? value.en : value[lang]) : value);
      const pathOf = src => new URL(src, w().location.href).pathname;
      /* Les chemins du catalogue (data/projects.json) sont relatifs a la racine
         du site, pas a la page sous test, servie a /legacy/ depuis #152. */
      const pathOfRacine = src => new URL(String(src).replace(/^\.\//, ''), w().location.origin + '/').pathname;
      const inCat = id => file.filter(p => p.category === id);
      const fileOrder = fileCats.map(c => c.id).filter(id => inCat(id).length)
        .reduce((all, id) => all.concat(inCat(id).map(p => p.id)), []).join('|');
      const fileHeroes = file.filter(p => p.header && p.header.src).length;
      const fileCount = file.length;
      const items = qa('#proj-win .proj-item[data-proj]');
      const itemIds = items.map(i => i.dataset.proj);
      const cats = qa('#proj-win .proj-cat');
      const catNames = cats.map(c => flat((c.querySelector('.proj-cat-lbl') || {}).textContent));
      const catCounts = cats.map(c => parseInt((c.querySelector('.proj-cat-n') || {}).textContent || '0', 10));
      const grouped = fileCount === 19 && items.length === fileCount &&
                      new Set(itemIds).size === fileCount &&
                      itemIds.join('|') === fileOrder &&
                      cats.length === fileCats.length &&
                      catNames.join('|') === fileCats.map(c => biText(c.label, 'en')).join('|') &&
                      catCounts.join(',') === fileCats.map(c => inCat(c.id).length).join(',');
      /* every list icon is a real 32x32 file, each served 200 */
      let imgsOk = 0;
      for (const im of qa('#proj-win .proj-item img')) {
        try {
          const r = await fetch(new URL(im.getAttribute('src'), w().location.href), { cache: 'no-store' });
          if (r.status === 200) imgsOk++;
        } catch (e) {}
      }
      const gridOk = qa('#proj-win .proj-item img').length === fileCount &&
                     qa('#proj-win .proj-item img').every(im => Math.round(im.getBoundingClientRect().width) === 32 &&
                                                               Math.round(im.getBoundingClientRect().height) === 32);
      /* the preview pane belongs to the folder window: nothing is left outside */
      const pane = q('#proj-detail');
      const paneInWin = !!pane && !!q('#proj-win') && q('#proj-win').contains(pane) &&
                        qa('#proj-detail').length === 1 && w().getComputedStyle(pane).position !== 'fixed';
      /* one project is selected as soon as the window opens, and its card is the
         only visible one */
      const firstSel = qa('#proj-win .proj-item[aria-expanded="true"]');
      const openCards = qa('#proj-detail .proj-card:not([hidden])');
      const firstLbl = firstSel.length ? (firstSel[0].querySelector('.proj-lbl') || {}).textContent.trim() : '';
      const firstOk = firstSel.length === 1 && openCards.length === 1 &&
                      openCards[0].dataset.proj === firstSel[0].dataset.proj &&
                      ((q('#proj-detail-name') || {}).textContent || '').trim() === firstLbl;
      /* AT-PROJ-3: the header image of the repository sits at the top of the
         pane; a repository that publishes none falls back to its big icon.
         AT-PROJ-18: both numbers come from data/projects.json, never from a
         count written here. */
      const heroes = qa('#proj-detail .proj-hero-img');
      const iconHeroes = qa('#proj-detail .proj-hero-icon');
      let heroesOk = 0;
      for (const im of heroes) {
        try {
          const r = await fetch(new URL(im.getAttribute('src'), w().location.href), { cache: 'no-store' });
          if (r.status === 200) heroesOk++;
        } catch (e) {}
      }
      const heroFirst = qa('#proj-detail .proj-card .proj-hero').length === fileCount &&
                        qa('#proj-detail .proj-card').every(card => {
                          const fig = card.querySelector('.proj-hero');
                          const name = card.querySelector('.proj-name');
                          return !!fig && !!name &&
                                 (fig.compareDocumentPosition(name) & 4) !== 0;
                        });
      const heroOk = heroes.length === fileHeroes && heroesOk === fileHeroes &&
                     iconHeroes.length === fileCount - fileHeroes &&
                     iconHeroes.every(f => w().getComputedStyle(f.querySelector('img')).width === '96px') &&
                     heroFirst;
      /* AT-PROJ-18: each card is the project of the file, matched by id: the
         name, the description in both languages, the stack, the repository and
         the Marketplace listing it publishes, and the header image or icon it
         serves. A project the file approves can neither be missing nor carry
         the metadata of another one. */
      const cardsById = {};
      qa('#proj-detail .proj-card').forEach(card => { cardsById[card.dataset.proj] = card; });
      let cardsMatch = 0;
      file.forEach(p => {
        const card = cardsById[p.id];
        if (!card) return;
        const name = flat((card.querySelector('.proj-name') || {}).textContent);
        const descEn = flat((card.querySelector('.proj-desc .proj-l[data-lang="en"]') || {}).textContent);
        const descFr = flat((card.querySelector('.proj-desc .proj-l[data-lang="fr"]') || {}).textContent);
        const gh = (card.querySelector('.proj-actions a[href*="github.com"]') || {}).href || '';
        const mk = (card.querySelector('.proj-actions a[href*="marketplace"]') || {}).href || '';
        const hp = [...card.querySelectorAll('.proj-actions a')].some(a => a.getAttribute('href') === (p.homepage || null));
        const hero = card.querySelector('.proj-hero img');
        const stackRow = [...card.querySelectorAll('.proj-f')].filter(row => {
          const dt = row.querySelector('dt');
          return !!dt && dt.getAttribute('data-en') === 'Language / stack';
        })[0];
        const ok = name === flat(p.name) &&
                   descEn === biText(p.description, 'en') &&
                   descFr === biText(p.description, 'fr') &&
                   gh === p.github && mk === (p.marketplace || '') && (!p.homepage || hp) &&
                   !!hero && pathOf(hero.getAttribute('src')) ===
                     pathOfRacine(p.header && p.header.src ? p.header.src : p.icon) &&
                   !!stackRow &&
                   flat(stackRow.querySelector('dd').textContent) === biText(p.language, 'en');
        if (ok) cardsMatch++;
      });
      const cardsOk = fileCount === 19 && qa('#proj-detail .proj-card').length === fileCount &&
                      cardsMatch === fileCount;
      /* The page carries no project of its own any more: a card or a row written
         by hand in index.html would be a fourth copy of the inventory. */
      let singleSource = false;
      try {
        const html = await (await fetch('legacy/index.html', { cache: 'no-store' })).text();
        singleSource = html.indexOf('class="proj-card"') < 0 && html.indexOf('class="proj-item"') < 0;
      } catch (e) { singleSource = false; }
      /* XP Luna: 3px #0054e3 frame, Luna gradient bar, white client area, and
         the pane's frame pulled under the window frame so only its divider
         shows between the two panes */
      const winCs = w().getComputedStyle(q('#proj-win'));
      const frameOk = winCs.borderTopWidth === '3px' && winCs.borderTopStyle === 'solid' &&
                      winCs.borderTopColor === 'rgb(0, 84, 227)';
      const barCs = w().getComputedStyle(q('#proj-bar'));
      const barGrad = barCs.backgroundImage;
      const barOk = barGrad.indexOf('linear-gradient') >= 0 &&
                    barGrad.indexOf('rgb(9, 151, 255)') >= 0 &&
                    barGrad.indexOf('rgb(0, 61, 217)') >= 0 &&
                    barCs.color === 'rgb(255, 255, 255)';
      /* AT-PROJ-4: the single title bar carries the XP folder bitmap, the same
         file as the desktop shortcut (img/MANIFEST.md AT-DESK-ICONS-1). */
      const barIco = q('#proj-bar .proj-bar-ico:not(.konq-fm-ico)');
      const barIcoOk = !!barIco && barIco.naturalWidth > 0 &&
                       new URL(barIco.getAttribute('src'), w().location.href).pathname.endsWith('/img/xp/xp-folder.png');
      /* AT-PROJ-5: one icon on the title bar, never two. The Konqueror bitmap
         of the kde3 theme stays in the markup but is hidden everywhere else. */
      const barIconsSeen = qa('#proj-bar .proj-bar-ico').filter(visible);
      const barIcoSingle = barIconsSeen.length === 1 && barIconsSeen[0] === barIco;
      const closeCs = w().getComputedStyle(q('#proj-close'));
      const closeOk = closeCs.backgroundImage.indexOf('radial-gradient') >= 0 &&
                      closeCs.backgroundImage.indexOf('rgb(217, 64, 43)') >= 0;
      const statusEl = q('#proj-status');
      /* AT-PROJ-18: the object count of the status bar is the number of
         projects of data/projects.json, written in the language on screen. */
      const countCell = q('#proj-status-count');
      const winStatusOk = visible(statusEl) &&
                          w().getComputedStyle(statusEl).backgroundColor === 'rgb(236, 233, 216)' &&
                          !!countCell && flat(countCell.textContent) === fileCount + ' objects' &&
                          !!statusEl.querySelector('a[href="/projects.md"]');
      const bodyCs = w().getComputedStyle(q('#proj-win .proj-body'));
      const navCs = w().getComputedStyle(nav);
      const paneCs = w().getComputedStyle(pane);
      const winRect = q('#proj-win').getBoundingClientRect();
      const paneRect = pane.getBoundingClientRect();
      const panelOk = bodyCs.backgroundColor === 'rgb(255, 255, 255)' &&
                      navCs.backgroundColor === 'rgb(255, 255, 255)' &&
                      w().getComputedStyle(q('#proj-detail-body')).backgroundColor === 'rgb(255, 255, 255)' &&
                      /* AT-PROJ-4: no window in the window. One title bar and one
                         status bar for the whole folder, the right pane is a
                         plain flex child (no frame, no own bar/status line), the
                         selected project is named by the pane head and its
                         repository by the single status bar, and the only
                         divider is the 1px right border of the list pane */
                      qa('#proj-win .proj-bar').length === 1 &&
                      !!q('#proj-detail .proj-head') && !q('#proj-detail .proj-bar') &&
                      !q('#proj-detail-status') && !q('#proj-detail-min') && !q('#proj-detail-close') &&
                      !!q('#proj-status #proj-detail-status-name') &&
                      navCs.borderRightWidth === '1px' && paneCs.borderLeftWidth === '0px' &&
                      Math.abs(nav.getBoundingClientRect().right - paneRect.left) <= 1 &&
                      paneRect.top >= nav.getBoundingClientRect().top - 1 &&
                      /* the pane stays inside the window frame (3px in XP) */
                      paneRect.right <= winRect.right + 1 && winRect.right - paneRect.right <= 4 &&
                      paneRect.left >= winRect.left + 120 &&
                      w().getComputedStyle(pane).flexDirection === 'column';
      /* selection: #316AC5 icon view, caption and status line follow, and the
         window stays the only window */
      click('#proj-win [data-proj="hermes-whoami"]');
      const swapped = await waitFor(() => {
        const card = q('#proj-detail .proj-card[data-proj="hermes-whoami"]');
        return !!card && !card.hidden && qa('#proj-detail .proj-card:not([hidden])').length === 1;
      }, 800);
      const selCs = w().getComputedStyle(q('#proj-win [data-proj="hermes-whoami"]'));
      const selOk = selCs.backgroundColor === 'rgb(49, 106, 197)' && selCs.color === 'rgb(255, 255, 255)';
      const lblWhoami = ((q('#proj-win [data-proj="hermes-whoami"] .proj-lbl') || {}).textContent || '').trim();
      const titleOk = ((q('#proj-detail-name') || {}).textContent || '').trim() === lblWhoami && lblWhoami === 'whoami';
      const statusOk = ((q('#proj-detail-status-name') || {}).textContent || '').trim() === 'atostivint/hermes-whoami';
      const card = q('#proj-detail .proj-card[data-proj="hermes-whoami"]');
      const ghBtn = card ? card.querySelector('.proj-actions a.proj-pbtn[href="https://github.com/atostivint/hermes-whoami"]') : null;
      const mkBtn = card ? card.querySelector('.proj-actions a.proj-pbtn[href="https://hermes-agent.nousresearch.com/marketplace/whoami"]') : null;
      const btnsOk = !!ghBtn && !!mkBtn && ((q('#proj-win .proj-item[data-proj="hermes-whoami"]').getAttribute('aria-expanded')) === 'true');
      /* AT-PROJ-5: both buttons carry a real icon, served by this repository
         (img/MANIFEST.md): the official GitHub mark and the Bootstrap Icons
         shop glyph, painted as a mask so they take the colour of the button
         text. 13 px box, first child of the link, before the label. */
      const icoInfo = el => {
        if (!el) return { path: '', w: 0, h: 0, first: false };
        const cs = w().getComputedStyle(el);
        const mask = cs.maskImage || cs.webkitMaskImage || '';
        const hit = /url\("?([^")]+)"?\)/.exec(mask);
        const r = el.getBoundingClientRect();
        return { path: hit ? new URL(hit[1], w().location.href).pathname : '',
                 w: Math.round(r.width), h: Math.round(r.height),
                 first: !!el.parentElement && el.parentElement.firstElementChild === el };
      };
      const ghIco = icoInfo(ghBtn && ghBtn.querySelector('.proj-pbtn-ico'));
      const mkIco = icoInfo(mkBtn && mkBtn.querySelector('.proj-pbtn-ico'));
      const icoServed = async path => {
        if (!path) return 0;
        try { return (await fetch(new URL(path, w().location.href), { cache: 'no-store' })).status; } catch (e) { return 0; }
      };
      const ghIcoServed = await icoServed(ghIco.path);
      const mkIcoServed = await icoServed(mkIco.path);
      const btnIconsOk = ghIco.path.endsWith('/img/icons/brand/github-mark.png') && ghIcoServed === 200 &&
                         mkIco.path.endsWith('/img/icons/brand/bootstrap-shop.svg') && mkIcoServed === 200 &&
                         ghIco.w === 13 && ghIco.h === 13 && mkIco.w === 13 && mkIco.h === 13 &&
                         ghIco.first && mkIco.first;
      /* real metadata, and no placeholder: the pane never prints an empty word.
         AT-PROJ-18: the values are read from the row they belong to, by the
         label of that row, and compared with what the file states for the
         project: the cards are built at runtime, so their text is the text the
         file carries, not a copy written here. */
      const whoami = file.filter(p => p.id === 'hermes-whoami')[0] || {};
      /* AT-PROJ-2: the repository of the selected project is the vedette of the
         detail. It sits in the head strip of the pane, beside the name, as the
         GitHub mark and the owner/name the github key of data/projects.json
         carries, in a link that points at that same repository. The chip is
         written on every selection, so it can never name the project that was
         selected before. */
      const chip = q('#proj-detail .proj-head .proj-repo');
      const chipIco = icoInfo(chip && chip.querySelector('.proj-repo-ico'));
      const chipServed = await icoServed(chipIco.path);
      const chipLabel = flat((chip && chip.querySelector('.proj-repo-lbl') || {}).textContent);
      const chipOk = !!chip && visible(chip) && chip.tagName === 'A' &&
                     chip.getAttribute('href') === whoami.github &&
                     chipLabel === whoami.github.replace(/^https?:\/\/github\.com\//, '') &&
                     chipIco.path.endsWith('/img/icons/brand/github-mark.png') && chipServed === 200 &&
                     chipIco.w > 0 && chipIco.h > 0 &&
                     Math.round(chip.getBoundingClientRect().width) >= 24 &&
                     qa('#proj-detail .proj-head .proj-repo').length === 1;
      /* AT-PROJ-2: the other branch of that chip, a project the file gives no
         repository for. All nineteen projects of data/projects.json carry a
         github key today, so the branch is held by mutating the card it belongs
         to: the two anchors that carry the URL lose their href, the card is
         selected again, and the chip has to go rather than keep the repository
         of the project selected before it. The attributes are put back and the
         card selected again afterwards, so the rest of this suite reads the
         pane the file describes. */
      const chipAnchors = [...card.querySelectorAll('.proj-actions a[href*="github.com"], .proj-f dd a')];
      const chipHrefs = chipAnchors.map(a => a.getAttribute('href'));
      chipAnchors.forEach(a => a.removeAttribute('href'));
      click('#proj-win [data-proj="hermes-whoami"]');
      await sleep(150);
      const chipAbsent = !!chip && chip.hidden && !chip.hasAttribute('href') &&
                         !(chip.textContent || '').trim() &&
                         w().getComputedStyle(chip).display === 'none';
      chipAnchors.forEach((a, i) => { if (chipHrefs[i] != null) a.setAttribute('href', chipHrefs[i]); });
      click('#proj-win [data-proj="hermes-whoami"]');
      await sleep(150);
      const chipRestored = !!chip && !chip.hidden && chip.getAttribute('href') === whoami.github;
      const chipGoneOk = chipAbsent && chipRestored;
      const fieldValue = (el, rowLabel) => {
        const row = el ? [...el.querySelectorAll('.proj-f')].filter(item => {
          const dt = item.querySelector('dt');
          return !!dt && dt.getAttribute('data-en') === rowLabel;
        })[0] : null;
        const dd = row ? row.querySelector('dd') : null;
        return dd ? flat(dd.textContent) : '';
      };
      const fieldsOk = !!card && card.querySelectorAll('.proj-f:not([hidden])').length === 6 &&
                       fieldValue(card, 'License') === biText(whoami.license, 'en') &&
                       fieldValue(card, 'Language / stack') === biText(whoami.language, 'en') &&
                       fieldValue(card, 'Last update') === flat(whoami.lastUpdate) &&
                       qa('#proj-detail .proj-f').every(f => {
                         const dd = f.querySelector('dd');
                         const txt = dd ? dd.textContent.trim() : '';
                         return f.hidden || (txt.length > 0 && !/^(vide|empty)$/i.test(txt));
                       }) &&
                       !/\bvide\b|\bempty\b/i.test(q('#proj-detail').textContent);
      /* a project without a marketplace link has no Marketplace button */
      click('#proj-win [data-proj="memedl"]');
      const swapped2 = await waitFor(() => {
        const c = q('#proj-detail .proj-card[data-proj="memedl"]');
        return !!c && !c.hidden;
      }, 800);
      const card2 = q('#proj-detail .proj-card[data-proj="memedl"]');
      const noMk = !!card2 && card2.querySelectorAll('.proj-actions a[href*="marketplace"]').length === 0;
      const licNotSpecified = !!card2 && /Not specified/.test(card2.textContent);
      /* AT-PROJ-18: the strings this file renders follow the language toggle:
         the category names, the licence tag projects.md does not state, the
         description that is shown and the object count of the status bar. Read
         back from the file, then the page is put back on English for the
         checks that follow. */
      const memedl = file.filter(p => p.id === 'memedl')[0] || {};
      const toFr = await setLang('fr');
      const frCats = qa('#proj-win .proj-cat .proj-cat-lbl').map(n => flat(n.textContent)).join('|');
      const frTags = card2 ? [...card2.querySelectorAll('.proj-badge')].map(n => flat(n.textContent)) : [];
      const frLicence = biText(memedl.license, 'fr');
      const frShown = card2 ? w().getComputedStyle(card2.querySelector('.proj-desc .proj-l[data-lang="fr"]')).display : '';
      const enHidden = card2 ? w().getComputedStyle(card2.querySelector('.proj-desc .proj-l[data-lang="en"]')).display : '';
      const frCount = flat((q('#proj-status-count') || {}).textContent);
      const backEn = await setLang('en');
      const langOk = toFr && backEn && !!frLicence &&
                     frCats === fileCats.map(c => biText(c.label, 'fr')).join('|') &&
                     frTags.indexOf(frLicence) >= 0 &&
                     frCount === fileCount + ' objets' &&
                     frShown === 'inline' && enHidden === 'none';
      /* Escape closes the single window and takes the pane with it */
      w().document.dispatchEvent(new (w().KeyboardEvent)('keydown', { key: 'Escape', bubbles: true }));
      const winClosed = await waitFor(() => hidden(q('#proj-win')), 700);
      const paneClosed = q('#proj-detail').hidden;
      click('#desk-projets');
      await waitFor(() => visible(q('#proj-win')), 800);
      const reopened = visible(q('#proj-win')) && qa('#proj-detail .proj-card:not([hidden])').length === 1;
      /* AT-PROJ-2: the band between the two behaviours. js/projects-explorer.js
         switches to the phone layout on '(max-width: 599px)' and
         css/projects-explorer.css stacks the panes on that same value, so the
         two must never disagree: above 599 the list and its preview pane are
         side by side, at 599 and under the body is a column with one screen at
         a time. The sheet used to stack at 620 while the script still believed
         it was on the desktop, which left a band of forty pixels where the
         frame and the script disagreed.
         The frame of this harness is two pixels wider than the viewport it
         gives its document (its border), so a width asked for in frame pixels
         is not the width the media query sees: the two borders are added here,
         and the three samples below are the viewports 620, 600 and 599, which
         straddle the breakpoint one pixel apart. An assertion that only read a
         viewport of 597 could not tell a sheet left at 600 from one at 599. */
      const frameBorders = () => Math.max(0, frame.offsetWidth - frame.clientWidth);
      /* AT-TESTS-FLAKE-1: a width written on the frame is not a layout yet.
         The samples below used to read the folder 240 ms after the resize,
         which on a loaded machine lands before the frame has its new width,
         before the media query has flipped, before the sheets are applied and
         before js/projects-explorer.js has crossed the breakpoint: band599
         then read two panes at a width that asks for one, and
         desktop_and_projects failed on a layout that was coming. The wait is
         every state the samples depend on, and the geometry the assertion
         keeps is untouched. */
      const sheetsApplied = () => {
        const links = [...d().querySelectorAll('link[rel~="stylesheet"][href]')];
        return links.every(link => { try { return !!link.sheet; } catch (e) { return false; } });
      };
      const settleFrame = width => waitFor(() => {
        const win = q('#proj-win');
        const mob = w().matchMedia('(max-width: 599px)').matches;
        return w().innerWidth === width && sheetsApplied() && mob === (width < 600) &&
               !!win && win.classList.contains('is-mob') === (width < 600);
      }, 3000);
      const bandAt = async width => {
        const borders = frameBorders();
        frame.style.width = (width + borders) + 'px';
        frame.style.height = '700px';
        await settleFrame(width);
        const n = q('#proj-win .proj-nav');
        const p = q('#proj-detail');
        if (!n || !p) return { vw: 0, agree: false, side: false, mob: false,
                              row: false, sheet: sheetsApplied(), list: false, pane: false };
        const nb = n.getBoundingClientRect();
        const pb = p.getBoundingClientRect();
        const cs = w().getComputedStyle(q('#proj-win .proj-body'));
        const vw = w().innerWidth;
        const mob = w().matchMedia('(max-width: 599px)').matches;
        const row = cs.flexDirection === 'row';
        /* side by side: the pane starts where the list ends */
        const side = row && visible(n) && visible(p) &&
                     Math.abs(pb.left - nb.right) <= 1 && Math.abs(pb.top - nb.top) <= 1 &&
                     Math.round(pb.width) > 200;
        /* one screen at a time: the list fills the window, the pane is away */
        const single = !row && mob && visible(n) && hidden(p);
        const agree = vw >= 600 ? (side && !mob) : (single && mob);
        return { vw, mob, side, single, agree, row, sheet: sheetsApplied(),
                 list: visible(n), pane: visible(p) };
      };
      const band620 = await bandAt(620);
      const band600 = await bandAt(600);
      const band599 = await bandAt(599);
      const bandOk = band620.vw === 620 && band600.vw === 600 && band599.vw === 599 &&
                     band620.agree && band600.agree && band599.agree &&
                     band600.side && band599.single;
      frame.style.width = '1000px';
      frame.style.height = '700px';
      await settleFrame(1000);
      /* AT-PROJ-MOBILE-RICH-1: under 600px the folder is one screen at a time,
         not two panes side by side. The list fills the window; a tap opens the
         detail of that project, which carries the back button of its head; the
         back button and Escape both return to the list before the window
         closes. Nothing overflows the document or the window, every row of the
         list is a card with the description of the file in it, and no target is
         under the 24px a finger needs. */
      frame.style.width = '390px';
      frame.style.height = '760px';
      await settleFrame(390);
      const winEl = q('#proj-win');
      const navEl = q('#proj-win .proj-nav');
      const rootEl = d().documentElement;
      const boxOf = el => el.getBoundingClientRect();
      const winBox = boxOf(winEl);
      const listOk = w().matchMedia('(max-width: 599px)').matches &&
                     w().getComputedStyle(q('#proj-win .proj-body')).flexDirection === 'column' &&
                     visible(navEl) && hidden(pane) && hidden(q('#proj-detail .proj-back')) &&
                     Math.round(boxOf(navEl).width) >= Math.round(winBox.width) - 8 &&
                     Math.round(winBox.width) >= rootEl.clientWidth - 1 &&
                     rootEl.scrollWidth === rootEl.clientWidth &&
                     winEl.scrollWidth <= winEl.clientWidth + 1;
      /* AT-PROJ-2: the group bands of the phone list are sticky over the rows
         they scroll past, so their mask has to be opaque. A palette tint
         carries an alpha of .06 to .08: painted as the background colour of a
         band, it let the rows read through the heading, which a capture taken
         at the top of the list cannot show. Each band is therefore measured as
         it is drawn, and its background colour must carry no alpha channel at
         all.
         AT-PROJ-2-FOLLOWUP-1: every band is measured, not the first one alone.
         The five bands share one rule today, so a check that reads the first
         band passes whatever the four others do: a rule that styled the first
         band only, or that dropped the sticky position, the opaque mask or the
         layer of the others, used to go unnoticed. Each band of the window has
         to be sticky, opaque, out of the auto z-index, and painted above the
         rows it covers. The stacking is measured rather than assumed: the pane
         is scrolled until the band sits over its own rows, and the element
         under the point the two boxes share has to belong to the band. The
         scrollport is shortened for the run so the last band can reach the top
         of the pane as well, and both its height and the scroll offset are
         given back before the rows are measured below. */
      const stickyBands = qa('#proj-win .proj-cat');
      const listRows = qa('#proj-win .proj-item');
      const portH = navEl.style.maxHeight;
      const portTop = navEl.scrollTop;
      const paneBox = boxOf(navEl);
      let bandNeed = 0;
      stickyBands.forEach(band => {
        const r = boxOf(band);
        bandNeed = Math.max(bandNeed, r.top - paneBox.top + portTop + Math.round(r.height * 0.6));
      });
      /* just short enough for the last band to be stuck over its own rows, and
         never under 64px, so a band and a row still fit in the pane. */
      const portWanted = Math.max(64, Math.min(140, Math.round(navEl.scrollHeight - bandNeed - 4)));
      navEl.style.maxHeight = portWanted + 'px';
      await sleep(200);
      const bandFails = [];
      for (let i = 0; i < stickyBands.length; i++) {
        const band = stickyBands[i];
        const name = flat((band.querySelector('.proj-cat-lbl') || {}).textContent || '') ||
                     ('band ' + (i + 1));
        const cs = w().getComputedStyle(band);
        const sticky = cs.position === 'sticky';
        const opaque = /^rgb\(\s*\d+,\s*\d+,\s*\d+\s*\)$/.test(cs.backgroundColor);
        const layered = cs.zIndex !== 'auto';
        /* scroll the band over its own rows: the point the band and a row both
           cover has to answer with the band, or the rows paint over it. */
        const natural = boxOf(band);
        navEl.scrollTop = Math.round(natural.top - boxOf(navEl).top + navEl.scrollTop +
                                    natural.height * 0.6);
        await sleep(140);
        const bb = boxOf(band);
        const over = listRows.map(el => boxOf(el))
          .filter(r => r.height > 0 && r.bottom > bb.top + 1 && r.top < bb.bottom - 1);
        let above = false;
        if (over.length) {
          const r0 = over[0];
          const x = (Math.max(bb.left, r0.left) + Math.min(bb.right, r0.right)) / 2;
          const y = (Math.max(bb.top, r0.top) + Math.min(bb.bottom, r0.bottom)) / 2;
          const hit = d().elementFromPoint(x, y);
          above = !!hit && (hit === band || band.contains(hit));
        }
        if (!(sticky && opaque && layered && above)) {
          bandFails.push(name + ' [sticky=' + sticky + ' opaque=' + opaque +
                          ' z=' + cs.zIndex + ' above=' + above + ']');
        }
      }
      navEl.style.maxHeight = portH;
      navEl.scrollTop = portTop;
      await sleep(180);
      const stickyOk = stickyBands.length > 0 && bandFails.length === 0;
      const stickyDiag = stickyOk
        ? stickyBands.length + ' bands measured'
        : stickyBands.length > 0
          ? bandFails.length + '/' + stickyBands.length + ' failed: ' + bandFails.join(', ')
          : 'no band in the list';
      const rows = qa('#proj-win .proj-item');
      const rowsOk = rows.length === fileCount &&
                     rows.every(el => Math.round(boxOf(el).height) >= 24) &&
                     /* a row fills the list pane, whatever its scrollbar */
                     rows.every(el => Math.abs(Math.round(boxOf(el).width) - navEl.clientWidth) <= 2) &&
                     rows.every(el => visible(el.querySelector('.proj-item-desc')) &&
                                      !!el.querySelector('.proj-item-desc .proj-l[data-lang="en"]').textContent.trim());
      /* measured here, read in the verdict line below: the window is closed by
         the time the line is built, so its boxes read 0x0 then. */
      const mobDiag = 'win' + Math.round(winBox.width) + ' viewport' + rootEl.clientWidth +
                      ' nav' + Math.round(boxOf(navEl).width) +
                      ' row' + (rows[0] ? Math.round(boxOf(rows[0]).width) + 'x' + Math.round(boxOf(rows[0]).height) : 'none');
      click('#proj-win .proj-item[data-proj="memedl"]');
      const detailOpened = await waitFor(() => visible(q('#proj-detail')) && hidden(navEl), 800);
      const backEl = q('#proj-detail .proj-back');
      const detailOk = detailOpened && visible(backEl) &&
                       Math.round(boxOf(backEl).width) >= 24 && Math.round(boxOf(backEl).height) >= 24 &&
                       ((q('#proj-detail-name') || {}).textContent || '').trim() === 'memedl' &&
                       Math.round(boxOf(pane).width) >= Math.round(winBox.width) - 8 &&
                       qa('#proj-detail .proj-card:not([hidden])').length === 1 &&
                       rootEl.scrollWidth === rootEl.clientWidth &&
                       winEl.scrollWidth <= winEl.clientWidth + 1;
      click('#proj-detail .proj-back');
      const backToList = await waitFor(() => visible(navEl) && hidden(q('#proj-detail')) && visible(winEl), 800);
      /* Escape leaves the detail screen before it closes the window, so a phone
         back gesture does not throw the visitor out of the folder. */
      click('#proj-win .proj-item[data-proj="memedl"]');
      await waitFor(() => visible(q('#proj-detail')), 800);
      w().document.dispatchEvent(new (w().KeyboardEvent)('keydown', { key: 'Escape', bubbles: true }));
      const escapeDetail = await waitFor(() => visible(navEl) && hidden(q('#proj-detail')) && visible(winEl), 800);
      const mobileOk = listOk && rowsOk && detailOk && backToList && escapeDetail && stickyOk;
      frame.style.width = '1000px';
      frame.style.height = '700px';
      await sleep(200);
      click('#proj-close');
      const closed = await waitFor(() => hidden(q('#proj-win')), 600);
      /* AT-STATUSBAR-1: the System Properties window keeps its XP status bar. */
      click('#desk-props');
      const propsOpen = await waitFor(() => visible(q('#props-panel')), 2000);
      const pStatus = q('#props-panel .xp-statusbar');
      const pStatusOk = propsOpen && visible(pStatus) && visible(pStatus.querySelector('.sb-grip')) &&
                        ((pStatus.querySelector('.sb-info') || {}).textContent || '').trim().length > 0 &&
                        /^\d+ %$/.test((pStatus.querySelector('.sb-pos') || {}).textContent || '');
      click('#props-close');
      const propsClosed = await waitFor(() => hidden(q('#props-panel')), 800);
      /* AT-PROJ-5: data/projects.json, projects.md and projects.html carry the
         eighteen projects Alexandre approved on 2026-12-07. index.html is on
         hold for a separate change, so its window still renders the first nine
         and the checks above keep asserting those nine: the block below reads
         the three files projects.md owns instead of editing that markup.
         Nineteen icons and eight header images must answer 200, and
         projects.html has to publish every GitHub link projects.md does. */
      let catalogueOk = false;
      let catalogueDetail = 'fetch-failed';
      let fileIcons = 0;
      let fileHeaders = 0;
      let mdRows = 0;
      let htmlEntries = 0;
      let htmlTiles = 0;
      let ghMissing = -1;
      let catalogueComplete = false;
      try {
        const res = await fetch('data/projects.json', { cache: 'no-store' });
        const cat = await res.json();
        const catIds = cat.categories.map(c => c.id);
        const ids = cat.projects.map(p => p.id);
        catalogueComplete = cat.projects.every(p => !!p.id && !!p.name && !!p.category &&
                                                    catIds.indexOf(p.category) >= 0 &&
                                                    !!p.description && !!p.description.en && !!p.description.fr &&
                                                    !!p.license && !!p.related && !!p.github &&
                                                    /^\d{4}-\d{2}-\d{2}$/.test(p.lastUpdate || ''));
        for (const p of cat.projects) {
          try {
            if ((await fetch(p.icon, { cache: 'no-store' })).status === 200) fileIcons += 1;
          } catch (e) {}
          if (p.header) {
            try {
              if ((await fetch(p.header.src, { cache: 'no-store' })).status === 200) fileHeaders += 1;
            } catch (e) {}
          }
        }
        const md = await (await fetch('projects.md', { cache: 'no-store' })).text();
        mdRows = md.split('\n').filter(l => /^\| /.test(l.trim()) && !/^\| (-|Project)/.test(l.trim())).length;
        const html = await (await fetch('legacy/projects.html', { cache: 'no-store' })).text();
        htmlEntries = (html.match(/<article class="entry"/g) || []).length;
        htmlTiles = (html.match(/<li><a href="#/g) || []).length;
        ghMissing = cat.projects.filter(p => md.indexOf(p.github) < 0 || html.indexOf(p.github) < 0).length;
        catalogueOk = cat.projects.length === 19 && cat.categories.length === 5 &&
                      new Set(ids).size === 19 && catalogueComplete &&
                      fileIcons === 19 && fileHeaders === 8 &&
                      mdRows === 19 && htmlEntries === 19 && htmlTiles === 19 &&
                      ghMissing === 0 && /19 objets|19 objects/.test(html);
        catalogueDetail = cat.projects.length + ' proj/' + cat.categories.length + ' cat' +
                          ', ' + fileIcons + ' icons/' + fileHeaders + ' headers' +
                          ', md=' + mdRows + ' html=' + htmlEntries + '/' + htmlTiles +
                          ', gh-missing=' + ghMissing + ', complete=' + catalogueComplete;
      } catch (e) {
        catalogueDetail = 'error=' + (e && e.message);
      }
      /* AT-PROJ-MOBILE-RICH-1: the four optional rich fields a card knows how to
         render (features, why, models, related links). The block reads the
         renderer back to prove it reads those four keys, then asserts the state
         the file is in: while no project declares one of them, the pane prints no
         section of theirs in either language (no heading over an empty list);
         and if a project does declare one, its card must carry the section, in
         both languages. The two halves keep the assertion honest whichever way
         Alexandre fills the file. */
      let richOk = false;
      let richDetail = 'fetch-failed';
      try {
        const src = await (await fetch('js/projects-explorer.js', { cache: 'no-store' })).text();
        const reads = ['project.features', 'project.why', 'project.models', 'project.relatedLinks']
          .filter(key => src.indexOf(key) >= 0).length;
        const richCat = await (await fetch('data/projects.json', { cache: 'no-store' })).json();
        const withRich = richCat.projects.filter(p => p.features || p.why || p.models ||
                                                    Array.isArray(p.related) || p.relatedLinks);
        const declared = withRich.length;
        const sections = qa('#proj-detail .proj-rich').length;
        const headings = qa('#proj-detail .proj-rich-h').length;
        const cardsWith = qa('#proj-detail .proj-card').filter(card =>
          withRich.some(p => p.id === card.dataset.proj));
        /* The headings of the four sections are the only place they could reach
           the pane, so the sweep reads the pane in both languages. */
        const LABELS_FR = /Fonctionnalités clés|Modèles servis|Pourquoi je l'ai construit|Outils proches/;
        const LABELS_EN = /Key features|Models served|Why I built it|Related tools/;
        await setLang('fr');
        const frText = (q('#proj-detail') || {}).textContent || '';
        await setLang('en');
        const enText = (q('#proj-detail') || {}).textContent || '';
        if (declared === 0) {
          richOk = sections === 0 && headings === 0 &&
                   !LABELS_FR.test(frText) && !LABELS_EN.test(enText);
        } else {
          richOk = cardsWith.length === declared &&
                   cardsWith.every(card => card.querySelectorAll('.proj-rich').length > 0) &&
                   LABELS_FR.test(frText) && LABELS_EN.test(enText);
        }
        richOk = richOk && reads === 4 && qa('#proj-detail .proj-card').length === fileCount;
        richDetail = reads + '/4 keys read, ' + declared + ' declared in the file, ' +
                     cardsWith.length + ' card(s) with a section, ' + sections + ' section(s), ' +
                     headings + ' heading(s), labels fr=' + LABELS_FR.test(frText) +
                     ' en=' + LABELS_EN.test(enText);
      } catch (e) {
        richDetail = 'error=' + (e && e.message);
      }
      const ok = dedupEn && dedupFr && noHeroDetails && markOk && winOpen && grouped && paneInWin &&
                 firstOk && heroOk && cardsOk && singleSource && langOk &&
                 imgsOk === fileCount && gridOk && frameOk && barOk && barIcoOk && barIcoSingle && closeOk &&
                 winStatusOk && panelOk && swapped && selOk && titleOk &&
                 statusOk && chipOk && chipGoneOk && btnsOk && btnIconsOk && fieldsOk && swapped2 && noMk && licNotSpecified &&
                 winClosed && paneClosed && reopened && bandOk && mobileOk && closed && pStatusOk && propsClosed &&
                 catalogueOk && richOk;
      return { ok, detail: 'dedup=' + dedupEn + '/' + dedupFr + '/' + noHeroDetails +
                          ', mark=' + markOk + ' (' + markPath + '/' + markServed + ')' +
                          ', win=' + winOpen + '/' + grouped + ', imgs=' + imgsOk + '/' + gridOk +
                          ', cats=' + catNames.join('|') + ':' + catCounts.join(',') +
                          ', pane=' + paneInWin + '/' + firstOk + '/' + heroOk +
                          ' (hero=' + heroes.length + '/' + heroesOk + ', icon=' + iconHeroes.length + ')' +
                          ', cards=' + cardsOk + ' (' + cardsMatch + '/' + fileCount + ')' +
                          ', source=' + singleSource + ', lang=' + langOk + ' (' + frCats + ' / ' + frCount + ')' +
                          ', xp=' + frameOk + '/' + barOk + '/' + barIcoOk + '/' + barIcoSingle + '/' + closeOk + '/' + winStatusOk + '/' + panelOk +
                          ', chip=' + chipOk + '/' + chipGoneOk + ' (' + chipLabel + '/' + chipIco.path + '/' + chipServed + ')' +
                          ', band=' + bandOk + ' (' + band620.vw + '=' + band620.side + ', ' + band600.vw + '=' + band600.side + ', ' + band599.vw + '=' + band599.single + ')' +
                          ' [' + [band620, band600, band599].map(b => b.vw + ':mob=' + b.mob +
                            ',row=' + b.row + ',sheet=' + b.sheet + ',list=' + b.list +
                            ',pane=' + b.pane).join(' ') + ']' +
                          ', pick=' + swapped + '/' + selOk + '/' + titleOk + '/' + statusOk + '/' + btnsOk +
                          ', pbtn=' + btnIconsOk + ' (' + ghIco.w + 'x' + ghIco.h + '/' + ghIcoServed +
                          ' ' + mkIco.w + 'x' + mkIco.h + '/' + mkIcoServed + ')' +
                          ', fields=' + fieldsOk + ', memedl=' + swapped2 + '/' + noMk + '/' + licNotSpecified +
                          ', close=' + winClosed + '/' + paneClosed + '/' + reopened +
                          ', mobile=' + mobileOk + ' (' + listOk + '/sticky=' + stickyOk +
                          (stickyOk ? '' : ' [' + stickyDiag + ']') + '/' + rowsOk + '/' + detailOk +
                          '/' + backToList + '/' + escapeDetail + ' ' + mobDiag + ')' +
                          ', rich=' + richOk + ' (' + richDetail + ')' +
                          ', props=' + pStatusOk + '/' + propsClosed +
                          ', catalogue=' + catalogueOk + ' (' + catalogueDetail + ')' };
};
