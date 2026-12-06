/* Projects suite: the open source section, the desktop Explorer window and
   the Properties window it opens beside it. The body is exported instead of
   registered on its own: the harness runs exactly ten named tests, so
   tests/suite-desktop.js calls it at the end of its shell entry, and this
   file is loaded before that one for the export to exist. */
window.__PROJECTS_CHECKS = async () => {
      /* AT-DESKTOP-2 + amendement AT-PROJ-1 (2026-12-05): the hero accordion
         and quicklinks are gone; the nine projects stay in the open-source
         section (both languages) and in the Explorer window opened from the
         desktop icon, which is now the official GitHub Mark served from this
         repo. The window is pixel-perfect XP (Luna gradient bar with icon and
         red close button, 3px #0054e3 frame, white 32px grid, #316AC5
         selection, status bar) and a click on a project opens the Properties
         window (tab, GitHub/Marketplace buttons when projects.md has a link,
         inventory fields) beside it. */
      await setTheme('xp');
      await ensureEnglish();
      const heroGone = !q('#lang-en details.projects-details') && !q('#lang-fr details.projects-details') &&
                       qa('#lang-en .quicklinks, #lang-fr .quicklinks').length === 0;
      const secEn = q('#lang-en section[aria-labelledby="open-source-projects"]');
      const secFr = q('#lang-fr section[aria-labelledby="open-source-projects-fr"]');
      /* nine projects = nine li; some li carry a second (Code) link */
      const enLinks = secEn ? secEn.querySelectorAll(':scope > ul > li').length : 0;
      const frLinks = secFr ? secFr.querySelectorAll(':scope > ul > li').length : 0;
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
      const winItems = qa('#proj-win .proj-item[data-proj]').length;
      let imgsOk = 0;
      for (const im of qa('#proj-win .proj-item img')) {
        try {
          const r = await fetch(new URL(im.getAttribute('src'), w().location.href), { cache: 'no-store' });
          if (r.status === 200) imgsOk++;
        } catch (e) {}
      }
      /* pixel-perfect XP Explorer window */
      const winCs = w().getComputedStyle(q('#proj-win'));
      const frameOk = winCs.borderTopWidth === '3px' && winCs.borderTopStyle === 'solid' &&
                      winCs.borderTopColor === 'rgb(0, 84, 227)';
      const barCs = w().getComputedStyle(q('#proj-bar'));
      const barGrad = barCs.backgroundImage;
      const barOk = barGrad.indexOf('linear-gradient') >= 0 &&
                    barGrad.indexOf('rgb(9, 151, 255)') >= 0 &&
                    barGrad.indexOf('rgb(0, 61, 217)') >= 0 &&
                    barCs.color === 'rgb(255, 255, 255)';
      const barIco = q('#proj-bar .proj-bar-ico');
      const barIcoOk = !!barIco && barIco.naturalWidth > 0 &&
                       new URL(barIco.getAttribute('src'), w().location.href).pathname.endsWith('/img/xp/github-mark.png');
      const closeCs = w().getComputedStyle(q('#proj-close'));
      const closeOk = closeCs.backgroundImage.indexOf('radial-gradient') >= 0 &&
                      closeCs.backgroundImage.indexOf('rgb(217, 64, 43)') >= 0;
      const bodyOk = w().getComputedStyle(q('#proj-win .proj-body')).backgroundColor === 'rgb(255, 255, 255)';
      const gridOk = qa('#proj-win .proj-item img').length === 9 &&
                     qa('#proj-win .proj-item img').every(im => Math.round(im.getBoundingClientRect().width) === 32 &&
                                                               Math.round(im.getBoundingClientRect().height) === 32);
      const statusEl = q('#proj-status');
      const statusOk = visible(statusEl) &&
                       w().getComputedStyle(statusEl).backgroundColor === 'rgb(236, 233, 216)' &&
                       (statusEl.textContent || '').indexOf('9') >= 0 &&
                       !!statusEl.querySelector('a[href="/projects.md"]');
      /* AT-STATUSBAR-1: the folder window status bar also carries the scroll
         cell and the XP resize grip. */
      const winSbPos = q('#proj-status .sb-pos');
      const winSbGrip = q('#proj-status .sb-grip');
      const winSbOk = visible(winSbPos) && /^\d+ %$/.test((winSbPos || {}).textContent || '') &&
                      visible(winSbGrip) &&
                      w().getComputedStyle(winSbGrip).backgroundImage.indexOf('repeating-linear-gradient') >= 0;
      /* click a project that has both links: selection #316AC5 + Properties */
      click('#proj-win [data-proj="hermes-whoami"]');
      const detailOpen = await waitFor(() => visible(q('#proj-detail')) &&
                                    q('#proj-detail .proj-card[data-proj="hermes-whoami"]') &&
                                    !q('#proj-detail .proj-card[data-proj="hermes-whoami"]').hidden, 800);
      const selCs = w().getComputedStyle(q('#proj-win [data-proj="hermes-whoami"]'));
      const selOk = selCs.backgroundColor === 'rgb(49, 106, 197)' && selCs.color === 'rgb(255, 255, 255)';
      const tab = q('#proj-detail .proj-tab.is-active');
      const tabOk = !!tab && tab.getAttribute('role') === 'tab' && tab.textContent.trim() === 'General';
      const name = (q('#proj-detail-name') || {}).textContent || '';
      const lblWhoami = ((q('#proj-win [data-proj="hermes-whoami"] .proj-lbl') || {}).textContent || '').trim();
      const titleOk = name.length > 0 && name === lblWhoami &&
                      ((q('#proj-detail-title') || {}).textContent || '').indexOf('Properties of') === 0;
      /* AT-STATUSBAR-1: the Properties window has its own XP status bar, with
         the project name in the info cell, a scroll cell and the grip. */
      const dStatus = q('#proj-detail .xp-statusbar');
      const dStatusOk = visible(dStatus) && visible(dStatus.querySelector('.sb-grip')) &&
                        ((dStatus.querySelector('.sb-info') || {}).textContent || '').trim() === lblWhoami &&
                        /^\d+ %$/.test((dStatus.querySelector('.sb-pos') || {}).textContent || '');
      const card = q('#proj-detail .proj-card[data-proj="hermes-whoami"]');
      const ghBtn = card ? card.querySelector('.proj-actions .proj-pbtn[href="https://github.com/atostivint/hermes-whoami"]') : null;
      const mkBtn = card ? card.querySelector('.proj-actions .proj-pbtn[href="https://hermes-agent.nousresearch.com/marketplace/whoami"]') : null;
      const btnsOk = !!ghBtn && !!mkBtn && !!card.querySelector('.proj-actions [data-close-detail]');
      const fieldsOk = !!card && qa('#proj-detail .proj-card[data-proj="hermes-whoami"] .proj-f').length === 4 &&
                       !!card.querySelector('.proj-fields a[href="https://github.com/atostivint/hermes-whoami"]') &&
                       ((card.querySelector('.proj-desc') || {}).textContent || '').length > 10 &&
                       card.querySelectorAll('.proj-empty').length === 3;
      /* a project without a marketplace link has no Marketplace button */
      click('#proj-detail-close');
      await waitFor(() => hidden(q('#proj-detail')), 600);
      click('#proj-win [data-proj="memedl"]');
      const detailOpen2 = await waitFor(() => visible(q('#proj-detail')) &&
                                     !q('#proj-detail .proj-card[data-proj="memedl"]').hidden, 800);
      const card2 = q('#proj-detail .proj-card[data-proj="memedl"]');
      const noMk = card2 ? card2.querySelectorAll('.proj-actions .proj-pbtn[href*="marketplace"]').length === 0 : false;
      const ghBtn2 = card2 ? !!card2.querySelector('.proj-actions .proj-pbtn[href="https://github.com/atostivint/memedl"]') : false;
      const dds2 = card2 ? card2.querySelectorAll('.proj-f dd') : [];
      const stackOk = dds2.length > 0 && (dds2[0].textContent || '') === 'Python';
      click('#proj-detail [data-close-detail]');
      const detailClosed = await waitFor(() => hidden(q('#proj-detail')), 600);
      click('#proj-close');
      const winClosed = await waitFor(() => hidden(q('#proj-win')), 600);
      /* AT-STATUSBAR-1: the System Properties window has the same XP status
         bar (info cell, scroll cell, grip). */
      click('#desk-props');
      const propsOpen = await waitFor(() => visible(q('#props-panel')), 2000);
      const pStatus = q('#props-panel .xp-statusbar');
      const pStatusOk = propsOpen && visible(pStatus) && visible(pStatus.querySelector('.sb-grip')) &&
                        ((pStatus.querySelector('.sb-info') || {}).textContent || '').trim().length > 0 &&
                        /^\d+ %$/.test((pStatus.querySelector('.sb-pos') || {}).textContent || '');
      click('#props-close');
      const propsClosed = await waitFor(() => hidden(q('#props-panel')), 800);
      const ok = heroGone && enLinks === 9 && frLinks === 9 && markOk && winOpen && winItems === 9 &&
                 imgsOk === 9 && frameOk && barOk && barIcoOk && closeOk && bodyOk && gridOk && statusOk &&
                 winSbOk && detailOpen && selOk && tabOk && titleOk && dStatusOk && btnsOk && fieldsOk &&
                 detailOpen2 && noMk && ghBtn2 && stackOk && detailClosed && winClosed &&
                 pStatusOk && propsClosed;
      return { ok, detail: 'heroGone=' + heroGone + ', section=' + enLinks + '/' + frLinks +
                          ', mark=' + markOk + ' (' + markPath + '/' + markServed + ')' +
                          ', win=' + winOpen + '/' + winItems + '/' + winClosed + ', imgs=' + imgsOk +
                          ', xp=' + frameOk + '/' + barOk + '/' + barIcoOk + '/' + closeOk + '/' + bodyOk + '/' + gridOk + '/' + statusOk +
                          ', statusbar=' + winSbOk + '/' + dStatusOk + '/' + pStatusOk + '/' + propsClosed +
                          ', detail=' + detailOpen + '/' + selOk + '/' + tabOk + '/' + titleOk + '/' + btnsOk + '/' + fieldsOk +
                          ', memedl=' + detailOpen2 + '/' + noMk + '/' + ghBtn2 + '/' + stackOk +
                          ', closed=' + detailClosed + '/' + winClosed };
};
