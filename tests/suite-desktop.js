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
      /* AT-TESTS-FLAKE-1: the cell is what follows the scroll, so the cell is
         what the test waits on. Each of the three reads below used to be taken
         150 ms after the scroll was set, which on a loaded machine lands
         before the panel has laid out and before the scroll has reached the
         cell: the cell still said "0 %" and desktop_and_projects failed on a
         scroll that was coming. The scroll is repeated until the cell shows
         it, and the three figures the assertion keeps are the same. */
      const scrollCell = async (y, accept) => {
        const start = Date.now();
        let txt = '';
        for (;;) {
          scrollToPanel(y);
          await sleep(60);
          txt = (sbPos || {}).textContent || '';
          if (accept(parseInt(txt, 10)) || Date.now() - start > 2000) return txt;
        }
      };
      const midTxt = await scrollCell(
        sbPanel ? Math.round((sbPanel.scrollHeight - sbPanel.clientHeight) / 2)
                : Math.round((d().documentElement.scrollHeight - w().innerHeight) / 2),
        pct => pct >= 40 && pct <= 60);
      const midPct = parseInt(midTxt, 10);
      const endPct = parseInt(await scrollCell(
        sbPanel ? sbPanel.scrollHeight : d().documentElement.scrollHeight,
        pct => pct === 100), 10);
      const topTxt = await scrollCell(0, pct => pct === 0);
      const sbScrollOk = /^\d+ %$/.test(midTxt) && midPct >= 40 && midPct <= 60 &&
                         endPct === 100 && topTxt === '0 %';
      const sbXpOk = sbVisible && sbInfo.length > 0 && !!sbPos && sbGripOk && sbScrollOk &&
                     sbHeight >= 20 && sbHeight <= 24 && /Tahoma/.test(sbFont) &&
                     sbFace === 'rgb(236, 233, 216)';
      /* AT-SCROLL-1: above 600px the window fills the viewport height, the
         page itself does not scroll, and the panel of the sheet is the scroll
         host: the 15px gutter of css/portfolio.css, no sideways overflow
         inside the window. AT-V2-PORTAL-POLISH-1 moved the host one level
         down, from the language layer to .retro-scroll, because the retro
         sheet scrolls itself and the layer no longer overflows; the panel is
         resolved by panelScroller(), which reads whichever of the two is the
         scroller right now. */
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
      /* AT-V2-PORTAL-POLISH-1: the panel of the retro sheet is not one of the
         three chrome hosts of css/scrollbars.css, it carries the 15px IE6 era
         gutter of its own sheet, themed by the --rp-track and --rp-thumb
         tokens of the four theme blocks. The two asserts below are that rule
         and those tokens, so a theme that lost its retro palette is caught
         here and not only on a screenshot. */
      const retroBar = /\.retro-page \.retro-scroll::-webkit-scrollbar\s*\{[^}]*width:\s*15px/.test(scrollCss) &&
                       ['xp', 'xp-dark', 'kde3', 'xmas'].every(theme => new RegExp(
                         'html\\[data-theme="' + theme + '"\\] \\.retro-page \\{[^}]*' +
                         '--rp-track:[^}]*--rp-thumb-a:[^}]*--rp-thumb-b:[^}]*--rp-thumb-line:').test(scrollCss));
      const scrollXpOk = winFills && pageStill && panelOverflow && !!sbPanel && sbWidth === 15 &&
                         panelNoOverflowX && barCss && retroBar;
      await setTheme('kde3');
      const sbKdeHidden = hidden(q('.win .xp-statusbar')) && !q('#proj-detail .xp-statusbar') &&
                          hidden(q('#props-panel .xp-statusbar')) && hidden(q('#proj-status .sb-grip')) &&
                          hidden(q('#proj-status .sb-pos'));
      /* AT-SCROLL-1: KDE 3.5 keeps the internal scroll, and the page still
         does not scroll. AT-V2-PORTAL-POLISH-1: the host is the panel of the
         retro sheet, which keeps the 15px gutter of its own sheet on every
         theme instead of the 16px Plastik bar of the chrome hosts. */
      await sleep(140);
      const kdePanel = panelScroller();
      const kdeSbWidth = kdePanel ? kdePanel.offsetWidth - kdePanel.clientWidth : 0;
      const kdePageStill = d().documentElement.scrollHeight - d().documentElement.clientHeight <= 1;
      const kdeScrollOk = !!kdePanel && kdeSbWidth === 15 && kdePageStill &&
                          w().getComputedStyle(kdePanel).overflowY === 'auto';
      await setTheme('xp-dark');
      /* The status bar is window chrome and XP dark keeps it, in the dark face
         of the theme (#2c2c30). The two in-page windows are closed here, so
         their own status bar is read from its computed display rather than
         from the layout: the theme must style it, not just show it. */
      const sbXdFace = q('.win .xp-statusbar') ? w().getComputedStyle(q('.win .xp-statusbar')).backgroundColor : '';
      const sbXpDarkOk = visible(q('.win .xp-statusbar')) &&
                         !q('#proj-detail-status') &&
                         w().getComputedStyle(q('#proj-status')).display === 'flex' &&
                         sbXdFace === 'rgb(44, 44, 48)';
      /* AT-SCROLL-1: XP dark keeps the same geometry, on the 15px gutter of
         the retro sheet the panel now is. */
      await sleep(140);
      const xdPanel = panelScroller();
      const xdSbWidth = xdPanel ? xdPanel.offsetWidth - xdPanel.clientWidth : 0;
      const xdScrollOk = !!xdPanel && xdSbWidth === 15 &&
                         d().documentElement.scrollHeight - d().documentElement.clientHeight <= 1;
      await setTheme('xp');
      const sbBack = visible(q('.win .xp-statusbar'));
      /* AT-RESIZE-1: the three windows in the page expose the eight hit zones
         of a Windows frame (four edges, four corners) and their status bar grip
         is the bottom right one. A corner drag resizes the box, stops at the
         minimum size of the window, never leaves the viewport. Maximize keeps
         owning the width and restore brings the manual size back. AT-UNLOCK-1:
         the Properties sheet carries no lock control any more, so it moves by
         its title bar and resizes by its corner as soon as it opens, with no
         click on a control first. */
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
      /* A title bar drag moves the sheet straight away: no control to click
         first, and the bar advertises the move cursor from the start. The move
         goes up and left, so the corner drag below still has room to grow. */
      const rpBar = q('#props-drag');
      const rpMove = w().getComputedStyle(rpBar).cursor === 'move';
      const rp0 = rzProps.getBoundingClientRect();
      pointerAt(rpBar, 'pointerdown', rp0.left + 40, rp0.top + 12);
      pointerAt(d().body, 'pointermove', rp0.left - 20, rp0.top - 18);
      pointerAt(d().body, 'pointerup', rp0.left - 20, rp0.top - 18);
      await sleep(120);
      const rp1 = rzProps.getBoundingClientRect();
      const rzDragDirect = rpMove && rzProps.classList.contains('is-moved') &&
                           rp1.left <= rp0.left - 20 && rp1.top <= rp0.top - 10;
      /* Then a corner drag grows it straight away, again with no unlock. */
      const rp2 = rzProps.getBoundingClientRect();
      dragSe(rzProps, 80, 50);
      await sleep(90);
      const rp3 = rzProps.getBoundingClientRect();
      const rzDirect = rzProps.classList.contains('is-sized') &&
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
      const rzOk = rzHandles && rzGrips && rzDragDirect && rzDirect && rzFloor && rzClamped &&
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
                            !q('#proj-detail-min') && hidden(q('.win [data-window="min"]'));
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
      /* AT-TRASH-2, rebuilt by AT-TRASH-3: the Recycle Bin window. A click on
         the desktop bin opens an Explorer window that borrows the shared window
         decorator (AT-WINCHROME-1) instead of restating it, so it is declined
         by the theme that draws the page: the title bar, the caption button and
         the frame of this window are compared with the ones of the Projets
         folder in XP Luna, XP dark, Mandriva KDE 3.5 and the neutral token set,
         and the same tokens have to paint both. AT-TRASH-3 then checks the
         layout it replaced the alert box with: two panes side by side, a 180px
         task pane carrying the two tasks, a details list with the three column
         headers and four selectable rows, one status bar at the bottom that
         counts the objects and holds no action button, a window the existing
         resize mechanism can grab, the empty state and the restore, both
         languages, the drag, Escape, the close and the stack of the two panes
         at 390px. The block drives the desktop width, because the bin is hidden
         under 600px (the one column layout), and gives the width and the theme
         back before the rest of the suite reads them. */
      frame.style.width = '1370px';
      await sleep(250);
      await setLang('en');
      const badPunctT = /[\u2013\u2014\u2026\u2018\u2019\u201C\u201D\u00AB\u00BB]/;
      const trashClosed0 = !!q('#trash-win') && !!q('#desk-trash') &&
                           q('#trash-win').hidden && hidden(q('#trash-win')) &&
                           q('#desk-trash').getAttribute('aria-expanded') === 'false' &&
                           q('#desk-trash').getAttribute('aria-haspopup') === 'dialog';
      click('#desk-trash');
      await sleep(160);
      const tWin = q('#trash-win');
      const tOpened = !tWin.hidden && visible(tWin) &&
                      q('#desk-trash').getAttribute('aria-expanded') === 'true' &&
                      tWin.getAttribute('role') === 'dialog' &&
                      tWin.getAttribute('aria-labelledby') === 'trash-title' &&
                      d().activeElement === q('#trash-close');
      /* The Explorer layout: the body is a row of two panes, the task pane a
         170-190px track on the left, the details list taking the rest, and the
         window itself 580-640px wide. */
      const tTask = q('#trash-win .trash-task');
      const tDetails = q('#trash-win .trash-details');
      const tBodyCs = w().getComputedStyle(q('#trash-win .trash-body'));
      const tWinBox = tWin.getBoundingClientRect();
      const tTaskBox = tTask.getBoundingClientRect();
      const tDetBox = tDetails.getBoundingClientRect();
      const tPanes = visible(tTask) && visible(tDetails) &&
                     tBodyCs.display === 'flex' && tBodyCs.flexDirection === 'row' &&
                     tTaskBox.width >= 170 && tTaskBox.width <= 190 &&
                     tTaskBox.right <= tDetBox.left + 1 &&
                     tDetBox.width > tTaskBox.width * 1.5 &&
                     tWinBox.width >= 580 && tWinBox.width <= 640 &&
                     tTaskBox.top >= tWinBox.top && tDetBox.right <= tWinBox.right + 1;
      /* The two tasks of the bin live in the left pane, and only there. */
      const tTaskTitleEn = (q('#trash-task-title').textContent || '').trim() === 'Recycle Bin Tasks';
      const tTaskIds = qa('#trash-win .trash-task .trash-act').map(b => b.id).join(',');
      const tTasks = tTaskIds === 'trash-empty-btn,trash-restore-btn' &&
                     (q('#trash-empty-btn').textContent || '').trim() === 'Empty the Recycle Bin' &&
                     (q('#trash-restore-btn').textContent || '').trim() === 'Restore all items' &&
                     !q('#trash-empty-btn').disabled && q('#trash-restore-btn').disabled;
      /* The details list: three column headers and four rows of metadata. */
      const tHeads = qa('#trash-win thead th').map(th => th.textContent.trim()).join('|');
      const tHeadsOk = tHeads === 'Name|Type|Size';
      const tNamesEn = qa('#trash-win .trash-name').map(n => n.textContent.trim()).join('|');
      const tNamesEnOk = tNamesEn === 'lift-and-shift-without-governance.pptx|forgotten-nat-gateway.csv|' +
                                    'powerpoint-architecture-slides.ppt|post-mortem-without-action-items.pdf';
      const tRowsOk = qa('#trash-win .trash-item').length === 4 &&
                      qa('#trash-win .trash-item').every(visible) &&
                      visible(q('#trash-table')) &&
                      qa('#trash-win .trash-type').every(c => c.textContent.trim().length > 6) &&
                      qa('#trash-win .trash-size').every(c => /^\d+ (MB|KB)$/.test(c.textContent.trim())) &&
                      (q('#trash-count').textContent || '').trim() === '4 objects';
      /* The one footer is the Explorer status bar: the count, and no action
         button, the two tasks having moved to the left pane. */
      const tStatus = q('#trash-win .trash-status');
      const tStatusOk = visible(tStatus) && !!q('#trash-win .trash-status #trash-count') &&
                        qa('#trash-win .trash-status button').length === 0 &&
                        qa('#trash-win .trash-status input').length === 0 &&
                        !q('#trash-win .trash-foot') && !q('#trash-win .trash-btn') &&
                        tStatus.getBoundingClientRect().bottom <= tWinBox.bottom + 1;
      /* A window of the shell: the eight hit zones of AT-RESIZE-1 are there. */
      const tRz = [...tWin.querySelectorAll('.rz')].map(h => h.dataset.rz).sort().join(',') ===
                  'e,n,ne,nw,s,se,sw,w';
      /* Selectable rows: a click selects one row and only one, the arrow keys
         walk the list from the keyboard. */
      const tRows = qa('#trash-win .trash-item');
      tRows[1].click();
      await sleep(60);
      const tSelClick = tRows[1].getAttribute('aria-selected') === 'true' &&
                        tRows.filter(r => r.getAttribute('aria-selected') === 'true').length === 1 &&
                        tRows[0].getAttribute('aria-selected') === 'false';
      tRows[1].dispatchEvent(new (w().KeyboardEvent)('keydown', { key: 'ArrowDown', bubbles: true }));
      await sleep(60);
      const tSelKeys = tRows[2].getAttribute('aria-selected') === 'true' &&
                       tRows[1].getAttribute('aria-selected') === 'false' &&
                       d().activeElement === tRows[2];
      const tSel = tSelClick && tSelKeys;
      const tClean = !badPunctT.test(tWin.textContent);
      /* One decorator, four windows: every surface of the frame and of the
         title bar has to be computed from the same token as the Projets folder
         in the same theme, so a theme cannot paint one and forget the other. */
      const decoProbe = () => {
        const barT = w().getComputedStyle(q('#trash-drag'));
        const barP = w().getComputedStyle(q('#proj-bar'));
        const winT = w().getComputedStyle(q('#trash-win'));
        const winP = w().getComputedStyle(q('#proj-win'));
        const capT = w().getComputedStyle(q('#trash-close'));
        const capP = w().getComputedStyle(q('#proj-close'));
        return barT.minHeight === barP.minHeight &&
               barT.backgroundImage === barP.backgroundImage &&
               barT.backgroundColor === barP.backgroundColor &&
               barT.color === barP.color &&
               barT.textShadow === barP.textShadow &&
               winT.borderTopColor === winP.borderTopColor &&
               winT.borderTopWidth === winP.borderTopWidth &&
               winT.borderTopLeftRadius === winP.borderTopLeftRadius &&
               capT.width === capP.width && capT.height === capP.height &&
               capT.borderRadius === capP.borderRadius &&
               capT.backgroundImage === capP.backgroundImage;
      };
      const decoThemes = [];
      for (const theme of ['xp', 'xp-dark', 'kde3']) {
        await setTheme(theme);
        click('#desk-trash');
        click('#desk-projets');
        await sleep(200);
        const bothOpen = visible(q('#trash-win')) && visible(q('#proj-win'));
        decoThemes.push(theme + ':' + (bothOpen && decoProbe()));
        click('#trash-close');
        click('#proj-close');
        await sleep(120);
      }
      /* The fourth theme of the promise is the neutral decorator, the token set
         every window inherits when the page names no theme of its own: set the
         attribute by hand for one probe and put the XP theme back below. */
      d().documentElement.setAttribute('data-theme', 'modern');
      click('#desk-trash');
      click('#desk-projets');
      await sleep(200);
      const decoNeutral = visible(q('#trash-win')) && decoProbe();
      click('#trash-close');
      click('#proj-close');
      await sleep(120);
      await setTheme('xp');
      await setLang('en');
      /* The two tasks of the pane: emptying hides the list, shows the clean
         empty state and hands the focus to the one task that still does
         something; restoring brings the four rows back and disables itself. */
      click('#desk-trash');
      await sleep(150);
      click('#trash-empty-btn');
      await sleep(150);
      const tEmptied = q('#trash-list').hidden && hidden(q('#trash-list')) &&
                       q('#trash-table').hidden && hidden(q('#trash-table')) &&
                       visible(q('#trash-empty')) &&
                       qa('#trash-win .trash-item').every(hidden) &&
                       (q('#trash-count').textContent || '').trim() === '0 objects' &&
                       q('#trash-empty-btn').disabled && !q('#trash-restore-btn').disabled &&
                       qa('#trash-win .trash-item').every(r => r.getAttribute('aria-selected') === 'false') &&
                       d().activeElement === q('#trash-restore-btn') &&
                       !badPunctT.test(q('#trash-empty').textContent);
      click('#trash-restore-btn');
      await sleep(150);
      const tRestored = !q('#trash-list').hidden && visible(q('#trash-table')) &&
                        hidden(q('#trash-empty')) &&
                        qa('#trash-win .trash-item').every(visible) &&
                        (q('#trash-count').textContent || '').trim() === '4 objects' &&
                        !q('#trash-empty-btn').disabled && q('#trash-restore-btn').disabled;
      /* Both languages, from the one language toggle: the title, the task box,
         the two tasks, the column headers, the four names and the count follow
         the page, nothing is left in English in French. */
      await setLang('fr');
      await sleep(150);
      const tFr = qa('#trash-win .trash-name').map(n => n.textContent.trim()).join('|') ===
                    'lift-and-shift-sans-gouvernance.pptx|nat-gateway-oubliee.csv|' +
                    'slides-architecture-powerpoint.ppt|post-mortem-sans-action-corrective.pdf' &&
                  (q('#trash-title').textContent || '').trim() === 'Corbeille' &&
                  (q('#trash-task-title').textContent || '').trim() === 'Gestion de la Corbeille' &&
                  (q('#trash-empty-btn').textContent || '').trim() === 'Vider la Corbeille' &&
                  (q('#trash-restore-btn').textContent || '').trim() === 'Restaurer tous les éléments' &&
                  qa('#trash-win thead th').map(th => th.textContent.trim()).join('|') === 'Nom|Type|Taille' &&
                  (q('#trash-count').textContent || '').trim() === '4 objets' &&
                  !badPunctT.test(q('#trash-win').textContent);
      /* The empty state and its count, in French too. */
      click('#trash-empty-btn');
      await sleep(150);
      const tFrEmpty = (q('#trash-count').textContent || '').trim() === '0 objet' &&
                       visible(q('#trash-empty')) && q('#trash-empty-btn').disabled &&
                       !badPunctT.test(q('#trash-win').textContent);
      click('#trash-restore-btn');
      await sleep(150);
      await setLang('en');
      await sleep(120);
      /* Drag by the title bar, through the same helper as the other windows. */
      const tBefore = q('#trash-win').getBoundingClientRect();
      pointerAt(q('#trash-drag'), 'pointerdown', tBefore.left + 40, tBefore.top + 12);
      pointerAt(d().body, 'pointermove', tBefore.left + 120, tBefore.top + 72);
      pointerAt(d().body, 'pointerup', tBefore.left + 120, tBefore.top + 72);
      await sleep(120);
      const tAfter = q('#trash-win').getBoundingClientRect();
      const tDragOk = q('#trash-win').classList.contains('is-moved') &&
                      Math.abs(tAfter.left - (tBefore.left + 80)) <= 3 &&
                      Math.abs(tAfter.top - (tBefore.top + 60)) <= 3;
      /* Escape closes one window, and only when no other in page window is
         open, then the focus comes back to the bin. */
      d().dispatchEvent(new (w().KeyboardEvent)('keydown', { key: 'Escape', bubbles: true }));
      await sleep(120);
      const tEscOk = q('#trash-win').hidden && hidden(q('#trash-win')) &&
                     q('#desk-trash').getAttribute('aria-expanded') === 'false' &&
                     d().activeElement === q('#desk-trash');
      /* The caption button closes it too. */
      click('#desk-trash');
      await sleep(140);
      click('#trash-close');
      await sleep(120);
      const tCloseOk = q('#trash-win').hidden && hidden(q('#trash-win')) &&
                       q('#desk-trash').getAttribute('aria-expanded') === 'false' &&
                       d().activeElement === q('#desk-trash');
      /* AT-ZINDEX-1: a window, so it paints over the desktop furniture and
         stays under the two windows that have to cover it. */
      click('#desk-trash');
      await sleep(140);
      const tZ = (() => {
        const zOf = sel => {
          const el = q(sel);
          const z = el ? w().getComputedStyle(el).zIndex : 'auto';
          return z === 'auto' || z === '' ? null : parseInt(z, 10);
        };
        const box = q('#trash-win').getBoundingClientRect();
        const hit = d().elementFromPoint(Math.round(box.left + box.width / 2),
                                         Math.round(box.top + box.height / 2));
        return zOf('#trash-win') > zOf('#desk-trash') && zOf('#trash-win') > zOf('#desk .desk-item') &&
               zOf('#trash-win') < zOf('#props-panel') && !!hit && q('#trash-win').contains(hit);
      })();
      /* 390px: the two panes stack, the task pane over the list, so the window
         keeps reading top to bottom with no sideways overflow in the window or
         in the page behind it. The reference is the viewport width, not the
         client width: a fixed window is centred on the viewport, so with the
         classic desktop scrollbar of this frame its right edge can sit a couple
         of pixels over the client box without overflowing the document, which
         is what the scrollWidth check below covers. */
      frame.style.width = '390px';
      await sleep(280);
      const tRoot = d().documentElement;
      const tView390 = w().innerWidth;
      const tBox390 = q('#trash-win').getBoundingClientRect();
      const tBody390 = w().getComputedStyle(q('#trash-win .trash-body')).flexDirection;
      const tTask390 = q('#trash-win .trash-task').getBoundingClientRect();
      const tDet390 = q('#trash-win .trash-details').getBoundingClientRect();
      const tStack390 = tBody390 === 'column' &&
                        tTask390.bottom <= tDet390.top + 1 &&
                        Math.abs(tTask390.width - tDet390.width) <= 2 &&
                        tTask390.width <= tBox390.width + 1;
      const tOverflow390 = q('#trash-win .trash-body').scrollWidth <=
                           q('#trash-win .trash-body').clientWidth + 1;
      const tMobileOk = tBox390.left >= 0 && tBox390.right <= tView390 + 1 &&
                        tBox390.width <= tView390 - 20 && tStack390 && tOverflow390 &&
                        tRoot.scrollWidth === tRoot.clientWidth;
      click('#trash-close');
      await sleep(120);
      frame.style.width = '';
      await sleep(200);
      const trashOk = trashClosed0 && tOpened && tPanes && tTasks && tTaskTitleEn &&
                      tHeadsOk && tNamesEnOk && tRowsOk && tStatusOk && tRz && tSel &&
                      tClean && decoThemes.every(x => x.endsWith(':true')) && decoNeutral &&
                      tEmptied && tRestored && tFr && tFrEmpty && tDragOk && tEscOk &&
                      tCloseOk && tZ && tMobileOk;
      const ok = sidebar.every(x => x.endsWith(':true')) && center.every(x => x.endsWith(':0')) &&
                 minosSizes.every(x => x.endsWith(':true')) && maxed && restored &&
                 sbXpOk && sbKdeHidden && sbXpDarkOk && sbBack && rzOk &&
                 scrollXpOk && kdeScrollOk && xdScrollOk && minOk && zOk && trashOk;
      const shell = { ok, detail: 'sidebarGone=' + sidebar.join(',') + ', centerDelta=' + center.join(',') +
                          ', minos=' + minosSizes.join(',') +
                          ', max=' + maxed + ', restore=' + restored +
                          ', statusbar=' + sbXpOk + ' (info=' + sbInfo + ', h=' + sbHeight +
                          ', grip=' + sbGripOk + ', scroll=' + midTxt + '/' + endPct + '/' + topTxt + ')' +
                          ', resize=' + rzOk + ' (handles=' + rzHandles + ', grips=' + rzGrips +
                          ', direct=' + rzDragDirect + '/' + rzDirect + ', floor=' + rzFloor +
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
                          ', paintsOverTrash=' + zOver + ')' +
                          ', trash=' + trashOk + ' (closed=' + trashClosed0 + ', open=' + tOpened +
                          ', panes=' + tPanes + ' (' + Math.round(tTaskBox.width) + 'px/' +
                          Math.round(tWinBox.width) + 'px)' +
                          ', tasks=' + tTasks + '/' + tTaskTitleEn + ', heads=' + tHeads +
                          ', names=' + tNamesEnOk + ', rows=' + tRowsOk + ', status=' + tStatusOk +
                          ', resize=' + tRz + ', select=' + tSel + ', punct=' + tClean +
                          ', decorator=' + decoThemes.join(',') + '/neutral=' + decoNeutral +
                          ', empty=' + tEmptied + ', restore=' + tRestored + ', fr=' + tFr +
                          '/empty-fr=' + tFrEmpty +
                          ', drag=' + tDragOk + ' (' + Math.round(tAfter.left - tBefore.left) + 'x' +
                          Math.round(tAfter.top - tBefore.top) + ')' +
                          ', esc=' + tEscOk + ', close=' + tCloseOk + ', z=' + tZ +
                          ', 390=' + tMobileOk + '/' + tStack390 + ')' };
      const projects = await window.__PROJECTS_CHECKS();
      return { ok: shell.ok && projects.ok,
               detail: shell.detail + ', projects=' + projects.detail };
    }],
);
