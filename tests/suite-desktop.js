/* Desktop suite: the shortcut strip, the main window and the pixel geometry
   at 1000 and 1370 px. The entry also runs the project window checks that
   tests/suite-projects.js exports, so the shell keeps one named test in the
   harness while the coverage of the Explorer and Properties windows stays
   whole, and the new geometry suite can take the freed slot. */
window.__TESTS.push(
    ['desktop_and_projects', async () => {
      await setTheme('xp');
      const sidebar = [], center = [], minosSizes = [];
      for (const width of [1000, 1370]) {
        frame.style.width = width + 'px';
        await sleep(200);
        /* AT-RAIL-REMOVE-1: the sidebar is gone, so the window starts where
           the shortcut strip ends and the shell is two tracks wide, not
           three. The old measurement of the rail left edge becomes the
           absence of the aside plus that seam, so the freed width stays
           under test instead of only the icon strip. */
        const deskRect = q('#desk').getBoundingClientRect();
        const mainRect = q('main').getBoundingClientRect();
        const mcs = w().getComputedStyle(q('main'));
        const left = mainRect.left + parseFloat(mcs.paddingLeft);
        const right = mainRect.right - parseFloat(mcs.paddingRight);
        const winRect = q('.win').getBoundingClientRect();
        sidebar.push(width + ':' + (!q('.rail') && !q('#site-rail') && !q('#rail-toggle') &&
                                    Math.abs(Math.round(mainRect.left - deskRect.right)) <= 1));
        center.push(width + ':' + Math.abs(Math.round(winRect.left - left) - Math.round(right - winRect.right)));
        const mw = parseFloat(w().getComputedStyle(q('#minos')).width);
        const expected = Math.min(96, Math.max(56, w().innerWidth * 0.06));
        minosSizes.push(width + ':' + (Math.abs(mw - expected) < 1));
      }
      frame.style.width = '';
      const win = q('.win');
      click('[data-window="max"]');
      await sleep(70);
      const maxed = win.classList.contains('is-maximized') &&
                    q('[data-window="max"]').getAttribute('aria-pressed') === 'true';
      click('[data-window="max"]');
      await sleep(70);
      const restored = !win.classList.contains('is-maximized') &&
                       q('[data-window="max"]').getAttribute('aria-pressed') === 'false';
      /* AT-STATUSBAR-1: the XP status bar of the main window: present with an
         info cell, a scroll cell and the CSS resize grip; 22px Tahoma; the
         scroll cell follows the page scroll; hidden outside the XP theme. */
      const sb = q('.win .xp-statusbar');
      const sbVisible = visible(sb);
      const sbInfo = ((q('.win .xp-statusbar .sb-info') || {}).textContent || '').trim();
      const sbPos = q('.win .xp-statusbar .sb-pos');
      const sbGrip = q('.win .xp-statusbar .sb-grip');
      const sbGripOk = visible(sbGrip) &&
                       w().getComputedStyle(sbGrip).backgroundImage.indexOf('repeating-linear-gradient') >= 0;
      const sbHeight = sb ? Math.round(sb.getBoundingClientRect().height) : 0;
      const sbFont = sb ? w().getComputedStyle(sb).fontFamily : '';
      const sbFace = sb ? w().getComputedStyle(sb).backgroundColor : '';
      /* AT-SCROLL-1: the desktop window scrolls its own panel, the page
         scrolls under 600px */
      const sbPanel = panelScroller();
      const scrollToPanel = y => {
        if (sbPanel) sbPanel.scrollTop = y;
        else w().scrollTo(0, y);
      };
      scrollToPanel(sbPanel ? Math.round((sbPanel.scrollHeight - sbPanel.clientHeight) / 2)
                            : Math.round((d().documentElement.scrollHeight - w().innerHeight) / 2));
      await sleep(150);
      const midTxt = (sbPos || {}).textContent || '';
      const midPct = parseInt(midTxt, 10);
      scrollToPanel(sbPanel ? sbPanel.scrollHeight : d().documentElement.scrollHeight);
      await sleep(150);
      const endPct = parseInt((sbPos || {}).textContent || '', 10);
      scrollToPanel(0);
      await sleep(150);
      const topTxt = (sbPos || {}).textContent || '';
      const sbScrollOk = /^\d+ %$/.test(midTxt) && midPct >= 40 && midPct <= 60 &&
                         endPct === 100 && topTxt === '0 %';
      const sbXpOk = sbVisible && sbInfo.length > 0 && !!sbPos && sbGripOk && sbScrollOk &&
                     sbHeight >= 20 && sbHeight <= 24 && /Tahoma/.test(sbFont) &&
                     sbFace === 'rgb(236, 233, 216)';
      /* AT-SCROLL-1: above 600px the window fills the viewport height, the
         page itself does not scroll, and the visible language panel is the
         scroll host: 17px XP scrollbar with grip lines and arrow buttons,
         and no sideways overflow inside the window. */
      const winRect = win.getBoundingClientRect();
      const viewH = w().innerHeight;
      const rootEl = d().documentElement;
      const winFills = winRect.height >= viewH - 90 && winRect.top >= -1 &&
                       winRect.bottom <= viewH + 1;
      const pageStill = rootEl.scrollHeight - rootEl.clientHeight <= 1;
      const panelCs = sbPanel ? w().getComputedStyle(sbPanel) : null;
      const panelOverflow = !!panelCs && panelCs.overflowY === 'auto';
      const sbWidth = sbPanel ? sbPanel.offsetWidth - sbPanel.clientWidth : 0;
      const panelNoOverflowX = !!sbPanel && sbPanel.scrollWidth <= sbPanel.clientWidth + 1;
      /* AT-SPLIT-1 + AT-SCROLL-2: the scrollbar rules live in
         css/scrollbars.css. Every skin covers the three scroll hosts of the
         desktop through one :where() host list, so a themed bar can never sit
         next to a plain one: XP Luna and XP dark at 17px with grip lines and
         arrow buttons, KDE 3.5 at 16px in its own Plastik relief, and the
         modern neutral bar at 12px with no arrow buttons. */
      const scrollCss = await stylesText();
      const hostList = ':where\\(\\.win \\.lang, \\.proj-body, \\.proj-detail-body\\)';
      const barRule = (theme, rest) => new RegExp(
        (theme ? 'html\\[data-theme="' + theme + '"\\] ' : '(?:^|\\n)\\s*') + hostList + rest);
      const skin = (theme, width, thumb, arrows) =>
        barRule(theme, '::-webkit-scrollbar\\s*\\{[^}]*width:\\s*' + width + 'px').test(scrollCss) &&
        barRule(theme, '::-webkit-scrollbar-track\\s*\\{[^}]*background').test(scrollCss) &&
        barRule(theme, '::-webkit-scrollbar-thumb\\s*\\{[^}]*' + thumb).test(scrollCss) &&
        (!arrows || (barRule(theme, '::-webkit-scrollbar-button:single-button\\s*\\{[^}]*display:\\s*block').test(scrollCss) &&
                     barRule(theme, '::-webkit-scrollbar-button:single-button:vertical:decrement').test(scrollCss) &&
                     barRule(theme, '::-webkit-scrollbar-button:single-button:vertical:increment').test(scrollCss)));
      const barCss = skin('xp', 17, 'repeating-linear-gradient', true) &&
                     skin('xp-dark', 17, 'repeating-linear-gradient', true) &&
                     skin('kde3', 16, 'linear-gradient', true) &&
                     skin('', 12, 'var\\(--line\\)', false) &&
                     !barRule('', '::-webkit-scrollbar-button').test(scrollCss) &&
                     [/html\[data-theme="xp"\] [^\n]*scrollbar-color: #0a5ad4 #f1efe2/,
                      /html\[data-theme="xp-dark"\] [^\n]*scrollbar-color: #33547d #26262b/,
                      /html\[data-theme="kde3"\] [^\n]*scrollbar-color: #c9c9c9 #e2e2e2/]
                       .every(re => re.test(scrollCss));
      const scrollXpOk = winFills && pageStill && panelOverflow && !!sbPanel && sbWidth === 17 &&
                         panelNoOverflowX && barCss;
      await setTheme('kde3');
      const sbKdeHidden = hidden(q('.win .xp-statusbar')) && hidden(q('#proj-detail .xp-statusbar')) &&
                          hidden(q('#props-panel .xp-statusbar')) && hidden(q('#proj-status .sb-grip')) &&
                          hidden(q('#proj-status .sb-pos'));
      /* AT-SCROLL-1: KDE 3.5 keeps the internal scroll but with its own 16px
         Plastik gutter, and the page still does not scroll. */
      await sleep(140);
      const kdePanel = panelScroller();
      const kdeSbWidth = kdePanel ? kdePanel.offsetWidth - kdePanel.clientWidth : 0;
      const kdePageStill = d().documentElement.scrollHeight - d().documentElement.clientHeight <= 1;
      const kdeScrollOk = !!kdePanel && kdeSbWidth === 16 && kdePageStill &&
                          w().getComputedStyle(kdePanel).overflowY === 'auto';
      await setTheme('xp-dark');
      /* The status bar is window chrome and XP dark keeps it, in the dark face
         of the theme (#2c2c30). The two in-page windows are closed here, so
         their own status bar is read from its computed display rather than
         from the layout: the theme must style it, not just show it. */
      const sbXdFace = q('.win .xp-statusbar') ? w().getComputedStyle(q('.win .xp-statusbar')).backgroundColor : '';
      const sbXpDarkOk = visible(q('.win .xp-statusbar')) &&
                         w().getComputedStyle(q('#proj-detail .xp-statusbar')).display === 'flex' &&
                         sbXdFace === 'rgb(44, 44, 48)';
      /* AT-SCROLL-1: XP dark keeps the same 17px geometry in its dark face. */
      await sleep(140);
      const xdPanel = panelScroller();
      const xdSbWidth = xdPanel ? xdPanel.offsetWidth - xdPanel.clientWidth : 0;
      const xdScrollOk = !!xdPanel && xdSbWidth === 17 &&
                         d().documentElement.scrollHeight - d().documentElement.clientHeight <= 1;
      await setTheme('xp');
      const sbBack = visible(q('.win .xp-statusbar'));
      /* AT-RESIZE-1: the three windows in the page expose the eight hit zones
         of a Windows frame (four edges, four corners) and their status bar grip
         is the bottom right one. A corner drag resizes the box, stops at the
         minimum size of the window, never leaves the viewport, and the locked
         Properties panel ignores it. Maximize keeps owning the width and
         restore brings the manual size back. */
      const rzDirs = 'e,n,ne,nw,s,se,sw,w';
      const rzHandles = ['.win', '#props-panel', '#proj-win'].every(sel =>
        [...q(sel).querySelectorAll('.rz')].map(h => h.dataset.rz).sort().join(',') === rzDirs);
      const rzGrips = ['.win .sb-grip', '#props-status .sb-grip', '#proj-status .sb-grip']
        .every(sel => !!q(sel) && w().getComputedStyle(q(sel)).cursor === 'nwse-resize');
      const pointerAt = (el, type, x, y) => el.dispatchEvent(new (w().PointerEvent)(type, {
        bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 7,
        pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1, isPrimary: true
      }));
      const dragSe = (el, dx, dy) => {
        const r = el.getBoundingClientRect();
        const grip = el.querySelector('.rz-se');
        pointerAt(grip, 'pointerdown', r.right - 4, r.bottom - 4);
        pointerAt(d().body, 'pointermove', r.right - 4 + dx, r.bottom - 4 + dy);
        pointerAt(d().body, 'pointerup', r.right - 4 + dx, r.bottom - 4 + dy);
      };
      click('#desk-props');
      await sleep(250);
      const rzProps = q('#props-panel');
      const rp0 = rzProps.getBoundingClientRect();
      dragSe(rzProps, 120, 90);
      await sleep(90);
      const rp1 = rzProps.getBoundingClientRect();
      const rzLocked = Math.abs(rp1.width - rp0.width) < 2 && Math.abs(rp1.height - rp0.height) < 2 &&
                       !rzProps.classList.contains('is-sized');
      click('#props-lock');
      await sleep(90);
      const rp2 = rzProps.getBoundingClientRect();
      dragSe(rzProps, 90, 60);
      await sleep(90);
      const rp3 = rzProps.getBoundingClientRect();
      const rzGrew = rzProps.classList.contains('is-sized') &&
                     rp3.width > rp2.width + 40 && rp3.height > rp2.height + 20;
      dragSe(rzProps, -3000, -3000);
      await sleep(90);
      const rp4 = rzProps.getBoundingClientRect();
      const rzFloor = rp4.width >= 410 && rp4.width <= 432 && rp4.height >= 330 && rp4.height <= 352;
      dragSe(rzProps, 4000, 4000);
      await sleep(90);
      const rp5 = rzProps.getBoundingClientRect();
      const rzRoot = d().documentElement;
      const rzClamped = rp5.width <= rzRoot.clientWidth - 15 && rp5.height <= w().innerHeight - 15 &&
                        rp5.right <= rzRoot.clientWidth + 1 && rp5.bottom <= w().innerHeight + 1 &&
                        rzRoot.scrollWidth === rzRoot.clientWidth;
      frame.style.width = '1370px';
      await sleep(250);
      const rzWin = q('.win');
      const rw0 = rzWin.getBoundingClientRect();
      dragSe(rzWin, 40, 40);
      await sleep(90);
      const rw1 = rzWin.getBoundingClientRect();
      const rzMain = q('main');
      const rzMainCs = w().getComputedStyle(rzMain);
      const rzMainRight = rzMain.getBoundingClientRect().right - parseFloat(rzMainCs.paddingRight);
      const rzFlow = rw1.width > rw0.width + 20 && rw1.right <= rzMainRight + 1 &&
                     w().getComputedStyle(rzWin).maxWidth === 'none' &&
                     d().documentElement.scrollWidth === d().documentElement.clientWidth;
      const rzManual = Math.round(rw1.width);
      click('[data-window="max"]');
      await sleep(140);
      const rzMaxed = Math.round(rzWin.getBoundingClientRect().width);
      click('[data-window="max"]');
      await sleep(140);
      const rzBack = Math.round(rzWin.getBoundingClientRect().width);
      const rzMaxKeeps = rzMaxed > rzManual + 30 && Math.abs(rzBack - rzManual) <= 2 &&
                         !rzWin.classList.contains('is-maximized');
      rzWin.classList.remove('is-sized');
      rzWin.style.width = '';
      rzWin.style.height = '';
      rzWin.style.marginLeft = '';
      rzWin.style.marginTop = '';
      await sleep(120);
      const rzRestored = Math.abs(rzWin.getBoundingClientRect().width - rw0.width) < 2;
      frame.style.width = '';
      await sleep(150);
      click('#props-close');
      await sleep(150);
      const rzOk = rzHandles && rzGrips && rzLocked && rzGrew && rzFloor && rzClamped &&
                   rzFlow && rzMaxKeeps && rzRestored;
      /* AT-MINIMIZE-1 + AT-MINIMIZE-2: XP-only minimize through local mini-bars
         in #min-dock, in the bottom right corner of the desktop. Minimizing
         .win hides the window and shows one 160x28 mini-bar; clicking the
         mini-bar restores the window. Two minimized windows give two mini-bars,
         each restores its own window. The dock sits in the right half of the
         viewport, flush with the right gutter, and above the two fixed controls
         of that corner (the Recycle Bin and the Minos launcher), so no bar
         covers them. Outside XP the minimize buttons are hidden and a no-op.
         At 390px the dock stays right aligned inside the viewport with no
         horizontal overflow. */
      const overlap = (a, b) => !!a && !!b &&
        a.left < b.right - 1 && b.left < a.right - 1 &&
        a.top < b.bottom - 1 && b.top < a.bottom - 1;
      const dock = q('#min-dock');
      const dockIdle = !!dock && dock.hidden && hidden(dock) && qa('#min-dock .min-bar').length === 0;
      click('.win [data-window="min"]');
      await sleep(70);
      const mainWinEl = q('.win');
      const minMainHidden = mainWinEl.classList.contains('is-minimized') &&
                            w().getComputedStyle(mainWinEl).display === 'none';
      const bars1 = qa('#min-dock .min-bar');
      const oneBar = bars1.length === 1 && !dock.hidden && visible(dock) &&
                     bars1[0].getAttribute('data-win') === 'main';
      const bb = oneBar ? bars1[0].getBoundingClientRect() : { left: -1, bottom: -1, width: 0, height: 0, right: -1, top: -1 };
      const vpW = d().documentElement.clientWidth;
      const vpH = w().innerHeight;
      const trashBox = visible(q('#desk-trash')) ? q('#desk-trash').getBoundingClientRect() : null;
      const launcherBox = visible(q('#minos-launcher')) ? q('#minos-launcher').getBoundingClientRect() : null;
      const cornerFree = !overlap(bb, trashBox) && !overlap(bb, launcherBox);
      const barGeom = oneBar && bb.right <= vpW + 1 && vpW - bb.right <= 24 &&
                      bb.left > vpW / 2 && bb.top >= 0 && bb.bottom <= vpH - 40 && cornerFree &&
                      bb.width >= 150 && bb.width <= 170 && bb.height >= 26 && bb.height <= 30 &&
                      (qa('#min-dock .min-bar .min-bar-lbl')[0].textContent || '').length > 3;
      click('#min-dock .min-bar');
      await sleep(70);
      const mainRestored = !mainWinEl.classList.contains('is-minimized') && visible(mainWinEl) &&
                           qa('#min-dock .min-bar').length === 0 && dock.hidden && hidden(dock);
      /* two windows minimized at once -> two mini-bars, each restores its own */
      click('#desk-projets');
      await sleep(150);
      const projOpened = !q('#proj-win').hidden && visible(q('#proj-win'));
      click('#proj-min');
      await sleep(70);
      const projMin = q('#proj-win').hidden && q('#proj-win').getAttribute('data-minimized') === 'true' &&
                      qa('#min-dock .min-bar[data-win="proj-win"]').length === 1;
      click('#desk-props');
      await sleep(150);
      click('#props-min');
      await sleep(70);
      /* the two mini-bars stack cleanly: same width, same right edge, no
         overlap, and both clear of the Recycle Bin and the Minos launcher */
      const stacked = qa('#min-dock .min-bar').map(b => b.getBoundingClientRect());
      const stackClean = stacked.length === 2 &&
                         Math.abs(stacked[0].right - stacked[1].right) <= 1 &&
                         Math.abs(stacked[0].width - stacked[1].width) <= 1 &&
                         !overlap(stacked[0], stacked[1]) &&
                         !overlap(stacked[0], trashBox) && !overlap(stacked[1], trashBox) &&
                         !overlap(stacked[0], launcherBox) && !overlap(stacked[1], launcherBox) &&
                         stacked.every(r => r.bottom <= vpH - 40 && r.right <= vpW + 1);
      const propsMin = q('#props-panel').hidden && q('#props-panel').getAttribute('data-minimized') === 'true' &&
                       qa('#min-dock .min-bar').length === 2 && !dock.hidden && visible(dock) &&
                       stackClean;
      click('#min-dock .min-bar[data-win="proj-win"]');
      await sleep(70);
      const projRestored = !q('#proj-win').hidden && visible(q('#proj-win')) &&
                           qa('#min-dock .min-bar').length === 1;
      click('#min-dock .min-bar[data-win="props"]');
      await sleep(70);
      const propsRestored = !q('#props-panel').hidden && visible(q('#props-panel')) &&
                            qa('#min-dock .min-bar').length === 0 && dock.hidden;
      click('#proj-close');
      click('#props-close');
      await sleep(120);
      const closedClean = q('#proj-win').hidden && q('#props-panel').hidden &&
                          qa('#min-dock .min-bar').length === 0 && dock.hidden;
      /* outside XP: minimize buttons hidden, and clicking them changes nothing */
      await setTheme('kde3');
      const kdeBtnsHidden = hidden(q('#proj-min')) && hidden(q('#props-min')) &&
                            hidden(q('#proj-detail-min')) && hidden(q('.win [data-window="min"]'));
      click('#desk-projets');
      await sleep(150);
      click('#proj-min');
      await sleep(70);
      const kdeNoEffect = !q('#proj-win').hidden && visible(q('#proj-win')) &&
                          !q('#proj-win').hasAttribute('data-minimized') &&
                          qa('#min-dock .min-bar').length === 0 && dock.hidden && hidden(dock);
      click('#proj-close');
      await sleep(70);
      click('.win [data-window="min"]');
      await sleep(70);
      const kdeMainNoEffect = !q('.win').classList.contains('is-minimized') && visible(q('.win')) &&
                              qa('#min-dock .min-bar').length === 0;
      /* XP dark is an XP shell, so its minimize behaves the same: it hides the
         window, leaves one mini-bar, and the mini-bar restores it. The dock is
         read again after the reload, the earlier node is detached by then. */
      await setTheme('xp-dark');
      const xpDarkDock = q('#min-dock');
      click('.win [data-window="min"]');
      await sleep(70);
      const xpDarkMin = q('.win').classList.contains('is-minimized') &&
                        qa('#min-dock .min-bar').length === 1 &&
                        !!xpDarkDock && !xpDarkDock.hidden && visible(xpDarkDock);
      click('#min-dock .min-bar');
      await sleep(70);
      const xpDarkRestore = !q('.win').classList.contains('is-minimized') &&
                            qa('#min-dock .min-bar').length === 0 &&
                            !!xpDarkDock && xpDarkDock.hidden && hidden(xpDarkDock);
      await setTheme('xp');
      /* 390px: mini-bar right aligned inside the viewport, clear of the Minos
         launcher, no horizontal overflow, restore ok */
      frame.style.width = '390px';
      await sleep(250);
      click('.win [data-window="min"]');
      await sleep(70);
      const root390 = d().documentElement;
      const bar390 = qa('#min-dock .min-bar')[0] ? qa('#min-dock .min-bar')[0].getBoundingClientRect() : null;
      const pet390 = visible(q('#minos-launcher')) ? q('#minos-launcher').getBoundingClientRect() : null;
      const mobileOk = !!bar390 && bar390.left >= 0 && bar390.right <= root390.clientWidth + 1 &&
                       root390.clientWidth - bar390.right <= 24 &&
                       bar390.bottom <= w().innerHeight - 40 &&
                       !overlap(bar390, pet390) &&
                       root390.scrollWidth === root390.clientWidth;
      click('#min-dock .min-bar');
      await sleep(70);
      const mobileRestore = !q('.win').classList.contains('is-minimized') &&
                            root390.scrollWidth === root390.clientWidth && dock.hidden;
      frame.style.width = '';
      await sleep(150);
      const minOk = dockIdle && minMainHidden && oneBar && barGeom && mainRestored &&
                    projOpened && projMin && propsMin && projRestored && propsRestored &&
                    closedClean && kdeBtnsHidden && kdeNoEffect && kdeMainNoEffect &&
                    xpDarkMin && xpDarkRestore && mobileOk && mobileRestore;
      /* AT-ZINDEX-1: the desktop furniture is the bottom layer, so a window
         always paints over it. The three boxes of that layer are read from
         their computed z-index, the dragged state of an icon included, and the
         order is proven by paint rather than by the numbers alone: the main
         window is pinned over the Recycle Bin for one hit test and released
         right after, so a shortcut drawn on a caption bar fails here. */
      const zIndexOf = sel => {
        const el = q(sel);
        const z = el ? w().getComputedStyle(el).zIndex : 'auto';
        return z === 'auto' || z === '' ? null : parseInt(z, 10);
      };
      const zWinEl = q('.win');
      const zIcon = q('#desk .desk-item');
      const zFloated = !!zIcon && !zIcon.classList.contains('is-floating');
      if (zFloated) zIcon.classList.add('is-floating');
      await sleep(60);
      const zDesk = zIndexOf('#desk');
      const zIconZ = zIndexOf('#desk .desk-item');
      const zTrash = zIndexOf('#desk-trash');
      const zWin = zIndexOf('.win');
      const zWinPos = w().getComputedStyle(zWinEl).position;
      if (zFloated) zIcon.classList.remove('is-floating');
      await sleep(60);
      const zTrashEl = q('#desk-trash');
      const zBox = zTrashEl ? zTrashEl.getBoundingClientRect() : null;
      const zSaved = zWinEl.style.cssText;
      const zWidth = zWinEl.getBoundingClientRect().width;
      let zOver = false;
      if (zBox && visible(zTrashEl)) {
        zWinEl.style.position = 'fixed';
        zWinEl.style.margin = '0';
        zWinEl.style.width = Math.round(zWidth) + 'px';
        zWinEl.style.left = Math.round(zBox.left + zBox.width / 2 - zWidth) + 'px';
        zWinEl.style.top = Math.round(zBox.top - zBox.height) + 'px';
        await sleep(80);
        const zHit = d().elementFromPoint(Math.round(zBox.left + zBox.width / 4),
                                         Math.round(zBox.top + zBox.height / 2));
        zOver = !!zHit && (zHit === zWinEl || zWinEl.contains(zHit));
        zWinEl.style.cssText = zSaved;
        await sleep(80);
      }
      const zOk = zWinPos === 'relative' && zWin === 10 && zDesk === 1 &&
                  zTrash === 1 && zIconZ === 2 && zOver &&
                  zWin > zDesk && zWin > zTrash && zWin > zIconZ;
      const ok = sidebar.every(x => x.endsWith(':true')) && center.every(x => x.endsWith(':0')) &&
                 minosSizes.every(x => x.endsWith(':true')) && maxed && restored &&
                 sbXpOk && sbKdeHidden && sbXpDarkOk && sbBack && rzOk &&
                 scrollXpOk && kdeScrollOk && xdScrollOk && minOk && zOk;
      const shell = { ok, detail: 'sidebarGone=' + sidebar.join(',') + ', centerDelta=' + center.join(',') +
                          ', minos=' + minosSizes.join(',') +
                          ', max=' + maxed + ', restore=' + restored +
                          ', statusbar=' + sbXpOk + ' (info=' + sbInfo + ', h=' + sbHeight +
                          ', grip=' + sbGripOk + ', scroll=' + midTxt + '/' + endPct + '/' + topTxt + ')' +
                          ', resize=' + rzOk + ' (handles=' + rzHandles + ', grips=' + rzGrips +
                          ', locked=' + rzLocked + ', grew=' + rzGrew + ', floor=' + rzFloor +
                          ', clamp=' + rzClamped + ', flow=' + rzFlow + ', max=' + rzMaxKeeps +
                          ', restored=' + rzRestored + ')' +
                          ', scrollWin=' + [scrollXpOk, barCss, sbWidth, winFills, pageStill, kdeScrollOk, xdScrollOk].join('/') +
                          ', off-xp=' + sbKdeHidden + '/' + sbXpDarkOk + ', back=' + sbBack +
                          ', minimize=' + minOk + ' (idle=' + dockIdle + ', hide=' + minMainHidden +
                          ', bar=' + oneBar + '/' + barGeom + ', restore=' + mainRestored +
                          ', two=' + projMin + '/' + propsMin + ', restores=' + projRestored + '/' +
                          propsRestored + '/' + closedClean + ', off-xp=' + kdeBtnsHidden + '/' +
                          kdeNoEffect + '/' + kdeMainNoEffect + '/' + xpDarkMin + '/' + xpDarkRestore +
                          ', 390=' + mobileOk + '/' + mobileRestore + ')' +
                          ', zindex=' + zOk + ' (desk=' + zDesk + ', icon=' + zIconZ +
                          ', trash=' + zTrash + ', win=' + zWin + '/' + zWinPos +
                          ', paintsOverTrash=' + zOver + ')' };
      const projects = await window.__PROJECTS_CHECKS();
      return { ok: shell.ok && projects.ok,
               detail: shell.detail + ', projects=' + projects.detail };
    }],
);
