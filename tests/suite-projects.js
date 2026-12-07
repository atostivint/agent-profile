/* Projects suite: the open-source section of the page, the single Projets
   Explorer window opened from the desktop icon, and the preview pane it
   carries instead of a second window. AT-PROJ-5 adds a last block that reads
   data/projects.json, projects.md and projects.html, the three files that
   carry the eighteen approved projects; index.html still renders the first
   nine, so the window checks keep their nine. The body is exported instead of
   registered on its own: the harness runs exactly ten named tests, so
   tests/suite-desktop.js calls it at the end of its shell entry, and this
   file is loaded before that one for the export to exist. */
window.__PROJECTS_CHECKS = async () => {
      /* AT-PROJ-DEDUP-1: the nine bullet lines of the open-source block are
         gone, because the window already lists them. AT-PAGE-REORG-2 folded
         that block into the Selected work section: the lab-note carries the
         anchor id the menus still target, one button that opens the window
         and the projects.md link for agents.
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
        const cta = block.querySelector('[data-open-projects]');
        return block.querySelectorAll('ul, ol, li').length === 0 &&
               block.querySelectorAll('[data-open-projects]').length === 1 &&
               !!cta && cta.getAttribute('aria-controls') === 'proj-win' &&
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
      const items = qa('#proj-win .proj-item[data-proj]');
      const cats = qa('#proj-win .proj-cat');
      const catNames = cats.map(c => (c.querySelector('.proj-cat-lbl') || {}).textContent || '');
      const catCounts = cats.map(c => parseInt((c.querySelector('.proj-cat-n') || {}).textContent || '0', 10));
      const grouped = items.length === 9 && cats.length === 3 &&
                      catNames.join('|') === 'Hermes Agent|Home Assistant|Standalone' &&
                      catCounts.join(',') === '5,1,3';
      /* the nine list icons are real 32x32 files, each served 200 */
      let imgsOk = 0;
      for (const im of qa('#proj-win .proj-item img')) {
        try {
          const r = await fetch(new URL(im.getAttribute('src'), w().location.href), { cache: 'no-store' });
          if (r.status === 200) imgsOk++;
        } catch (e) {}
      }
      const gridOk = qa('#proj-win .proj-item img').length === 9 &&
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
         pane. Five repositories publish one (img/projects/MANIFEST.md), the
         four others fall back to their big icon. */
      const heroes = qa('#proj-detail .proj-hero-img');
      const iconHeroes = qa('#proj-detail .proj-hero-icon');
      let heroesOk = 0;
      for (const im of heroes) {
        try {
          const r = await fetch(new URL(im.getAttribute('src'), w().location.href), { cache: 'no-store' });
          if (r.status === 200) heroesOk++;
        } catch (e) {}
      }
      const heroFirst = qa('#proj-detail .proj-card .proj-hero').length === 9 &&
                        qa('#proj-detail .proj-card').every(card => {
                          const fig = card.querySelector('.proj-hero');
                          const name = card.querySelector('.proj-name');
                          return !!fig && !!name &&
                                 (fig.compareDocumentPosition(name) & 4) !== 0;
                        });
      const heroOk = heroes.length === 5 && heroesOk === 5 && iconHeroes.length === 4 &&
                     iconHeroes.every(f => w().getComputedStyle(f.querySelector('img')).width === '96px') &&
                     heroFirst;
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
      const winStatusOk = visible(statusEl) &&
                          w().getComputedStyle(statusEl).backgroundColor === 'rgb(236, 233, 216)' &&
                          (statusEl.textContent || '').indexOf('9') >= 0 &&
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
      /* real metadata, and no placeholder: the pane never prints an empty word */
      const fieldsOk = !!card && card.querySelectorAll('.proj-f:not([hidden])').length === 6 &&
                       /\bMIT\b/.test(card.textContent) && /\bJavaScript\b/.test(card.textContent) &&
                       /2026-11-28/.test(card.textContent) &&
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
      /* Escape closes the single window and takes the pane with it */
      w().document.dispatchEvent(new (w().KeyboardEvent)('keydown', { key: 'Escape', bubbles: true }));
      const winClosed = await waitFor(() => hidden(q('#proj-win')), 700);
      const paneClosed = q('#proj-detail').hidden;
      click('#desk-projets');
      await waitFor(() => visible(q('#proj-win')), 800);
      const reopened = visible(q('#proj-win')) && qa('#proj-detail .proj-card:not([hidden])').length === 1;
      /* phones: the two panes stack and the pane keeps the full width */
      frame.style.width = '390px';
      frame.style.height = '760px';
      await sleep(220);
      const stackCs = w().getComputedStyle(q('#proj-win .proj-body')).flexDirection;
      const paneMargin = w().getComputedStyle(pane).marginTop;
      const mobileOk = stackCs === 'column' && paneMargin === '0px' &&
                       pane.getBoundingClientRect().width >= q('#proj-win').getBoundingClientRect().width - 8;
      frame.style.width = '1000px';
      frame.style.height = '700px';
      await sleep(160);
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
         Eighteen icons and seven header images must answer 200, and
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
        const html = await (await fetch('projects.html', { cache: 'no-store' })).text();
        htmlEntries = (html.match(/<article class="entry"/g) || []).length;
        htmlTiles = (html.match(/<li><a href="#/g) || []).length;
        ghMissing = cat.projects.filter(p => md.indexOf(p.github) < 0 || html.indexOf(p.github) < 0).length;
        catalogueOk = cat.projects.length === 18 && cat.categories.length === 5 &&
                      new Set(ids).size === 18 && catalogueComplete &&
                      fileIcons === 18 && fileHeaders === 7 &&
                      mdRows === 18 && htmlEntries === 18 && htmlTiles === 18 &&
                      ghMissing === 0 && /18 objets|18 objects/.test(html);
        catalogueDetail = cat.projects.length + ' proj/' + cat.categories.length + ' cat' +
                          ', ' + fileIcons + ' icons/' + fileHeaders + ' headers' +
                          ', md=' + mdRows + ' html=' + htmlEntries + '/' + htmlTiles +
                          ', gh-missing=' + ghMissing + ', complete=' + catalogueComplete;
      } catch (e) {
        catalogueDetail = 'error=' + (e && e.message);
      }
      const ok = dedupEn && dedupFr && noHeroDetails && markOk && winOpen && grouped && paneInWin &&
                 firstOk && heroOk && imgsOk === 9 && gridOk && frameOk && barOk && barIcoOk && barIcoSingle && closeOk &&
                 winStatusOk && panelOk && swapped && selOk && titleOk &&
                 statusOk && btnsOk && btnIconsOk && fieldsOk && swapped2 && noMk && licNotSpecified &&
                 winClosed && paneClosed && reopened && mobileOk && closed && pStatusOk && propsClosed &&
                 catalogueOk;
      return { ok, detail: 'dedup=' + dedupEn + '/' + dedupFr + '/' + noHeroDetails +
                          ', mark=' + markOk + ' (' + markPath + '/' + markServed + ')' +
                          ', win=' + winOpen + '/' + grouped + ', imgs=' + imgsOk + '/' + gridOk +
                          ', cats=' + catNames.join('|') + ':' + catCounts.join(',') +
                          ', pane=' + paneInWin + '/' + firstOk + '/' + heroOk +
                          ' (hero=' + heroes.length + '/' + heroesOk + ', icon=' + iconHeroes.length + ')' +
                          ', xp=' + frameOk + '/' + barOk + '/' + barIcoOk + '/' + barIcoSingle + '/' + closeOk + '/' + winStatusOk + '/' + panelOk +
                          ', pick=' + swapped + '/' + selOk + '/' + titleOk + '/' + statusOk + '/' + btnsOk +
                          ', pbtn=' + btnIconsOk + ' (' + ghIco.w + 'x' + ghIco.h + '/' + ghIcoServed +
                          ' ' + mkIco.w + 'x' + mkIco.h + '/' + mkIcoServed + ')' +
                          ', fields=' + fieldsOk + ', memedl=' + swapped2 + '/' + noMk + '/' + licNotSpecified +
                          ', close=' + winClosed + '/' + paneClosed + '/' + reopened +
                          ', mobile=' + mobileOk + ' (' + stackCs + '/' + paneMargin + ')' +
                          ', props=' + pStatusOk + '/' + propsClosed +
                          ', catalogue=' + catalogueOk + ' (' + catalogueDetail + ')' };
};
