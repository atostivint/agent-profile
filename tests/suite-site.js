/* Site wide suite: language persistence, the forbidden punctuation sweep
   over the published files, horizontal overflow at three widths, and the
   console being clean, which also covers the Crisp chat. */
window.__TESTS.push(
    ['language_switch', async () => {
      /* AT-LANG-1 fix: one flag on the desktop strip replaces the two rail
         buttons, and the flag is now a real .ico bitmap with no white frame.
         There is no pressed state left to read, since the control advertises
         the language one click away, so the test checks that destination, the
         label in the current language, the URL the click produces, and a
         reload of the bare URL to prove localStorage still drives the first
         paint. */
      await load('index.html?lang=fr');
      const stored = () => { try { return w().localStorage.getItem('profile-lang'); } catch (e) { return null; } };
      const snap = () => {
        const t = q('#desk-lang');
        const img = t && t.querySelector('img');
        const lbl = t && t.querySelector('.desk-lbl');
        const r = img ? img.getBoundingClientRect() : { width: 0, height: 0 };
        let path = '';
        try { path = img ? new URL(img.src).pathname : ''; } catch (e) {}
        const cs = img ? w().getComputedStyle(img) : null;
        return {
          target: t ? t.dataset.lang : '', label: lbl ? lbl.textContent.trim() : '',
          aria: t ? t.getAttribute('aria-label') : '', title: t ? t.getAttribute('title') : '',
          file: path.split('/').pop(), box: Math.round(r.width) + 'x' + Math.round(r.height),
          fit: cs ? cs.objectFit : '', loaded: !!img && img.naturalWidth > 0,
          ico: /\.ico$/.test(path),
          frame: cs ? cs.borderTopWidth + '/' + cs.borderTopStyle + '/' + cs.backgroundColor : ''
        };
      };
      /* AT-RAIL-REMOVE-1: the sidebar is gone, so its two language buttons and
         its section links cannot come back. The language the page is showing
         is read from the layer it actually displays: the h1 of the French
         block in French, the English one in English (AT-PAGE-REORG-2 merged
         the old About me section into the intro, so the h1 is the heading
         that identifies the visible layer). */
      const sidebarGone = !q('#site-rail') && !q('.rail') && !q('#rail-toggle') &&
                          qa('.rail button[data-lang], .rail .lang-switch').length === 0;
      const heading = () => {
        const fr = q('#lang-fr h1');
        const en = q('#lang-en h1');
        if (fr && visible(fr)) return fr.textContent.trim();
        if (en && visible(en)) return en.textContent.trim();
        return '';
      };
      const headingFr = heading();
      const urlFr = new URL(w().location.href).searchParams.get('lang');
      for (let i = 0; i < 10 && !snap().loaded; i++) await sleep(80);
      const fr = snap();
      /* A French page points at English, and says so in French. The flag is
         the US .ico, with no border and no background behind it. */
      const frOk = fr.file === 'flag-us.ico' && fr.ico && fr.frame === '0px/none/rgba(0, 0, 0, 0)' &&
                   fr.target === 'en' && fr.label === 'English' &&
                   fr.aria === "Passer à l'anglais" && fr.title === fr.aria;
      const frSized = fr.loaded && fr.box === '32x32' && fr.fit === 'contain';
      /* AT-NOTICE-1: the information bar carries the same language as the
         page, so the machine-readable link reads correctly in both. */
      const barLabel = () => { const el = q('#ie-infobar-msg'); return el ? el.textContent.trim() : ''; };
      const frBarText = barLabel();
      click('#desk-lang');
      await sleep(120);
      const headingEn = heading();
      const urlEn = new URL(w().location.href).searchParams.get('lang');
      const storedEn = stored();
      const en = snap();
      /* Now an English page points at French, and says so in English. */
      const enOk = en.file === 'flag-fr.ico' && en.ico && en.frame === '0px/none/rgba(0, 0, 0, 0)' &&
                   en.target === 'fr' && en.label === 'Français' &&
                   en.aria === 'Switch to French' && en.title === en.aria;
      const enBarText = barLabel();
      click('#desk-lang');
      await sleep(120);
      const headingBackFr = heading();
      const urlBackFr = new URL(w().location.href).searchParams.get('lang');
      const backFr = snap();
      const roundTrip = headingBackFr === 'Alexandre Tostivint' && urlBackFr === 'fr' && backFr.file === 'flag-us.ico' &&
                        stored() === 'fr';
      /* Persistence: no ?lang in the URL, so localStorage alone has to decide. */
      await load('index.html');
      const keptLang = w().document.documentElement.lang;
      const keptHeading = heading();
      const kept = snap();
      const persisted = keptLang === 'fr' && keptHeading === 'Alexandre Tostivint' && kept.file === 'flag-us.ico' &&
                        kept.label === 'English';
      const barLangOk = frBarText === 'Vous êtes un agent ? Le profil lisible par machine est' &&
                        enBarText === 'Are you an agent? The machine-readable profile is';
      const ok = sidebarGone && headingFr === 'Alexandre Tostivint' && urlFr === 'fr' && frOk && frSized &&
                 headingEn === 'Alexandre Tostivint' && urlEn === 'en' && storedEn === 'en' && enOk &&
                 roundTrip && persisted && barLangOk;
      return { ok, detail: 'sidebarGone=' + sidebarGone + ', headingFr=' + headingFr + '/' + urlFr +
                          ', barFr=' + frBarText + ', barEn=' + enBarText +
                          ', frFlag=' + fr.file + '/' + fr.label + '/' + fr.aria + '/' + fr.target + '/' + fr.frame +
                          ', frBox=' + fr.box + '/' + fr.fit + '/' + fr.loaded +
                          ', headingEn=' + headingEn + '/' + urlEn + '/stored:' + storedEn +
                          ', enFlag=' + en.file + '/' + en.label + '/' + en.aria + '/' + en.target + '/' + en.frame +
                          ', roundTrip=' + headingBackFr + '/' + urlBackFr + '/' + backFr.file +
                          ', persisted=' + keptLang + '/' + keptHeading + '/' + kept.file };
    }],
    ['punctuation', async () => {
      await setTheme('xp');
      const bad = /[\u2013\u2014\u2026\u2018\u2019\u201C\u201D\u00AB\u00BB]/;
      await setLang('fr');
      const matchFr = d().body.innerText.match(bad);
      const assistantFr = q('#minos-assistant').textContent.match(bad);
      await setLang('en');
      const matchEn = d().body.innerText.match(bad);
      const assistantEn = q('#minos-assistant').textContent.match(bad);
      const found = matchFr || matchEn || assistantFr || assistantEn;
      /* the same nine characters are also forbidden in the published files
         themselves, not only in the rendered text */
      /* css/portfolio.css is the human layer of the profile, so it is held to
         the same punctuation rule as the files it styles. AT-SKILLS-2 adds the
         finder script, whose tips and answers are read from the page. */
      const files = ['index.html', 'stats.html', 'projects.html', 'tests.html', 'index.md', 'AGENTS.md', 'css/portfolio.css', 'js/skills-filter.js'];
      const badFiles = [];
      for (const f of files) {
        try {
          const txt = await (await fetch(f, { cache: 'no-store' })).text();
          const m = txt.match(bad);
          if (m) badFiles.push(f + ':U+' + m[0].charCodeAt(0).toString(16));
        } catch (e) { badFiles.push(f + ':fetch-failed'); }
      }
      return { ok: !found && badFiles.length === 0, detail: (found ? 'found U+' + found[0].charCodeAt(0).toString(16) :
               'page=none (fr, en, assistant)') + ', files=' + (badFiles.length ? badFiles.join(',') : '8 clean') };
    }],
    ['no_horizontal_overflow', async () => {
      /* Independent of the order: forget the once-per-session prompt flag and
         the cross-session dismissal, then reload so the page reads the tip as
         unseen, and put mode baguette back to off. xp_context_menu leaves it
         on, and clicking it while it is already on would turn the pet off
         instead of opening the assistant. */
      try { sessionStorage.removeItem('profile-minos-assistant'); } catch (e) {}
      try { w().localStorage.removeItem('profile-minos-assistant-dismissed'); } catch (e) {}
      await setTheme('xp');
      const baguetteOff = await (async () => {
        const b = q('#xp-baguette');
        if (b && b.getAttribute('aria-checked') === 'true') {
          click('#xp-baguette');
          await waitFor(() => b.getAttribute('aria-checked') === 'false' && hidden(q('#minos')), 800);
        }
        return !!b && b.getAttribute('aria-checked') === 'false' && hidden(q('#minos')) &&
               hidden(q('#minos-assistant'));
      })();
      q('#minos-assistant').dataset.delay = '60';
      d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 150, clientY: 150, bubbles: true, cancelable: true }));
      await waitFor(() => visible(q('#xp-menu')));
      click('#xp-baguette');
      const assistantOpen = baguetteOff && await waitFor(() => visible(q('#minos-assistant')), 1200);
      const results = [];
      const bubbles = [];
      const widths = [];
      const opens = [];
      const trashStates = [];
      for (const width of [360, 390, 756, 1370]) {
        frame.style.width = width + 'px';
        await sleep(180);
        const root = d().documentElement;
        const rect = q('#minos-assistant').getBoundingClientRect();
        const bubbleInside = rect.left >= -1 && rect.right <= root.clientWidth + 1;
        results.push(width + ':' + (root.scrollWidth === root.clientWidth));
        bubbles.push(width + ':' + bubbleInside);
        widths.push(width + ':' + Math.round(rect.width));
        opens.push(width + ':' + visible(q('#minos-assistant')));
        /* AT-TRASH-1: under 600px the fixed Recycle Bin is hidden cleanly,
           above it stays visible; either way no horizontal overflow. */
        const trashEl = q('#desk-trash');
        trashStates.push(width + ':' + (width <= 600 ? hidden(trashEl) : visible(trashEl)));
      }
      /* AT-RESIZE-1: a size dragged on the desktop is dropped under 601px, so
         the mobile layout keeps its full width window, hidden resize handles
         and no horizontal overflow. */
      frame.style.width = '1000px';
      await sleep(220);
      const rzEl = q('.win');
      const rzBefore = rzEl.getBoundingClientRect();
      const rzSend = (el, type, x, y) => el.dispatchEvent(new (w().PointerEvent)(type, {
        bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 9,
        pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1, isPrimary: true
      }));
      rzSend(rzEl.querySelector('.rz-se'), 'pointerdown', rzBefore.right - 4, rzBefore.bottom - 4);
      rzSend(d().body, 'pointermove', rzBefore.right - 240, rzBefore.bottom - 240);
      rzSend(d().body, 'pointerup', rzBefore.right - 240, rzBefore.bottom - 240);
      await sleep(120);
      const rzSized = rzEl.classList.contains('is-sized') &&
                      rzEl.getBoundingClientRect().width < rzBefore.width - 20;
      frame.style.width = '390px';
      await sleep(250);
      const rzMobile = rzSized && !rzEl.classList.contains('is-sized') && !rzEl.style.width &&
                       q('.win').getBoundingClientRect().width >= 350 &&
                       d().documentElement.scrollWidth === d().documentElement.clientWidth &&
                       qa('.win .rz').every(h => hidden(h));
      /* Mobile mode (<= 600 px): full-width window, 1-row XP toolbar, and no
         sidebar. AT-RAIL-REMOVE-1 took the sticky bar, its off-canvas drawer,
         its hamburger and its backdrop, so nothing is pinned over the top of
         the one column layout any more and the window keeps the full width.
         The shell is a single track here, not two. */
      frame.style.width = '390px';
      await sleep(180);
      const root = d().documentElement;
      const winFull = q('.win').getBoundingClientRect().width >= 350;
      const xpToolbarSingleRow = q('.xp-toolbar').getBoundingClientRect().height <= 76;
      const shellMobile = w().getComputedStyle(q('.shell')).gridTemplateColumns;
      const railGoneMobile = !q('#site-rail') && !q('.rail') && !q('#rail-toggle') &&
                             !q('#rail-drawer') && !q('#rail-backdrop') && !q('#rail-close') &&
                             shellMobile.split(' ').filter(Boolean).length === 1 &&
                             hidden(q('#xp-menu')) && root.scrollWidth === root.clientWidth;
      /* AT-SCROLL-1: under 600px the window keeps its natural height and the
         page scrolls again, so the internal gutter is gone and the page is
         taller than the viewport. */
      const mobilePanel = mainPanel();
      const mobileRoot = d().documentElement;
      const mobileScrolls = !!mobilePanel &&
                            w().getComputedStyle(mobilePanel).overflowY === 'visible' &&
                            mobileRoot.scrollHeight > w().innerHeight + 20 &&
                            mobileRoot.scrollWidth === mobileRoot.clientWidth;
      const mobileModeOk = winFull && xpToolbarSingleRow && railGoneMobile && mobileScrolls;
      const coarse = w().matchMedia('(pointer: coarse)').matches;
      /* AT-RAIL-REMOVE-1: the Menu fallback button sat in the sidebar and
         left with it, so the coarse pointer path is the 500 ms press and
         the click and keyboard paths below. Nothing advertises an
         aria-controls to a menu trigger any more, which is asserted with
         the removed sidebar fixtures further down. */
      const touchAt = (x, y) => new (w().Touch)({ identifier: 21, target: d().body, clientX: x, clientY: y, pageX: x, pageY: y });
      const fireTouch = (type, t, live) => d().body.dispatchEvent(new (w().TouchEvent)(type, {
        bubbles: true, cancelable: true,
        touches: live ? [t] : [], changedTouches: [t], targetTouches: live ? [t] : []
      }));
      /* A tap shorter than 500 ms stays a tap. */
      const quick = touchAt(150, 480);
      fireTouch('touchstart', quick, true);
      const pressClass = root.classList.contains('is-long-pressing');
      const pressNoSelect = w().getComputedStyle(root).getPropertyValue('user-select') === 'none' &&
                            w().getComputedStyle(d().body).getPropertyValue('user-select') === 'none';
      await sleep(120);
      fireTouch('touchend', quick, false);
      await sleep(520);
      const shortTapNoMenu = hidden(q('#xp-menu'));
      /* More than 10 px of travel cancels the candidate press. */
      const moving = touchAt(150, 480);
      fireTouch('touchstart', moving, true);
      await sleep(120);
      fireTouch('touchmove', touchAt(190, 480), true);
      await sleep(520);
      const movedNoMenu = hidden(q('#xp-menu')) && !root.classList.contains('is-long-pressing');
      fireTouch('touchend', moving, false);
      /* 500 ms without moving opens the existing menu, clamped on screen. */
      let menuFocusCount = 0;
      q('#xp-menu').addEventListener('focusin', () => { menuFocusCount += 1; });
      const held = touchAt(240, 520);
      fireTouch('touchstart', held, true);
      const longPressOpen = await waitFor(() => visible(q('#xp-menu')), 1400);
      const pressClassCleared = !root.classList.contains('is-long-pressing');
      const ariaOpen = q('#xp-menu').getAttribute('aria-hidden') === 'false';
      const focusAfterOpen = menuFocusCount;
      /* Android also fires contextmenu around 500 ms: it must not reopen the
         menu, move focus again or overwrite the ARIA state. */
      d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 240, clientY: 520, bubbles: true, cancelable: true }));
      await sleep(80);
      const contextSuppressed = visible(q('#xp-menu')) && menuFocusCount === focusAfterOpen &&
                                q('#xp-menu').getAttribute('aria-hidden') === 'false';
      fireTouch('touchend', held, false);
      const menuRect = q('#xp-menu').getBoundingClientRect();
      /* place() clamps against innerWidth/innerHeight, the layout viewport;
         the scrollbar gutter is outside that box, so clientWidth is not the
         right bound here. Horizontal overflow is asserted separately. */
      const menuInView = menuRect.left >= 0 && menuRect.top >= 0 &&
                         menuRect.right <= w().innerWidth + 1 &&
                         menuRect.bottom <= w().innerHeight + 1;
      /* Submenus open on a tap, not only on hover. */
      const tap = sel => {
        const el = q(sel);
        if (!el) return false;
        const t = new (w().Touch)({ identifier: 22, target: el, clientX: 0, clientY: 0 });
        el.dispatchEvent(new (w().TouchEvent)('touchstart', { bubbles: true, cancelable: true, touches: [t], changedTouches: [t] }));
        el.dispatchEvent(new (w().TouchEvent)('touchend', { bubbles: true, cancelable: true, touches: [], changedTouches: [t] }));
        el.click();
        return true;
      };
      /* place() clamps the menu under the finger, so the release click lands on
         an item: it is swallowed once, whatever its target. This click belongs
         to the release itself, so no new touchstart precedes it. */
      q('#xp-theme-parent').dispatchEvent(new (w().MouseEvent)('click', { bubbles: true, cancelable: true }));
      const releaseSwallowed = visible(q('#xp-menu')) && hidden(q('#xp-submenu'));
      /* The very next tap behaves normally. */
      tap('#xp-theme-parent');
      const secondTapWorks = await waitFor(() => visible(q('#xp-submenu')));
      const menuNoOverflow = root.scrollWidth === root.clientWidth;
      tap('#xp-openwith-parent');
      const openwithTap = await waitFor(() => visible(q('#xp-openwith-submenu')));
      d().body.dispatchEvent(new (w().MouseEvent)('click', { bubbles: true, cancelable: true }));
      const touchClosed = await waitFor(() => hidden(q('#xp-menu')) && hidden(q('#xp-submenu')) &&
                                             hidden(q('#xp-openwith-submenu')));
      /* A press held beyond the old 1.2 s window must still swallow its release:
         no item may fire after 1250 ms of contact. */
      const longHold = touchAt(200, 420);
      fireTouch('touchstart', longHold, true);
      const longHoldOpen = await waitFor(() => visible(q('#xp-menu')), 1400);
      await sleep(800);
      fireTouch('touchend', longHold, false);
      q('#xp-menu [data-action="properties"]').dispatchEvent(new (w().MouseEvent)('click', { bubbles: true, cancelable: true }));
      const heldSafe = longHoldOpen && visible(q('#xp-menu')) && hidden(q('#props-panel'));
      d().body.dispatchEvent(new (w().MouseEvent)('click', { bubbles: true, cancelable: true }));
      await waitFor(() => hidden(q('#xp-menu')), 600);
      /* Two mouse contextmenus 300 ms apart at different points: the Android
         guard must not block the second, so the menu is replaced and focused. */
      d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 20, clientY: 120, bubbles: true, cancelable: true }));
      const firstCtx = await waitFor(() => visible(q('#xp-menu')));
      const ctxRect1 = q('#xp-menu').getBoundingClientRect();
      await sleep(300);
      d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 300, clientY: 600, bubbles: true, cancelable: true }));
      await sleep(60);
      const ctxRect2 = q('#xp-menu').getBoundingClientRect();
      const mouseReposition = firstCtx && visible(q('#xp-menu')) &&
        (Math.round(ctxRect1.left) !== Math.round(ctxRect2.left) ||
         Math.round(ctxRect1.top) !== Math.round(ctxRect2.top)) &&
        q('#xp-menu').contains(d().activeElement);
      d().body.dispatchEvent(new (w().MouseEvent)('click', { bubbles: true, cancelable: true }));
      const ctxClosed = await waitFor(() => hidden(q('#xp-menu')), 600);
      const touchOk = pressClass && pressNoSelect && shortTapNoMenu && movedNoMenu &&
                      longPressOpen && ariaOpen && pressClassCleared && contextSuppressed &&
                      menuInView && releaseSwallowed && secondTapWorks && openwithTap &&
                      menuNoOverflow && touchClosed && heldSafe && mouseReposition && ctxClosed;
      frame.style.width = '';
      /* AT-MINOS-4: the pinned launcher is gone from the markup and mode
         baguette is the only trigger left, so nothing may advertise an
         aria-controls pointing at the bubble either. */
      const launcherAbsent = q('#minos-launcher') === null &&
                             !q('[aria-controls="minos-assistant"]');
      /* Escape closes the bubble and hands focus back to the pet. */
      q('#minos-assistant-close').focus();
      d().body.dispatchEvent(new (w().KeyboardEvent)('keydown', { key: 'Escape', bubbles: true }));
      const escapeClosed = await waitFor(() => hidden(q('#minos-assistant')), 600);
      const escapeFocus = d().activeElement === q('#minos');
      /* The dismiss box is remembered across sessions: checked once, the tip
         never comes back on its own, even with a fresh session flag. Without a
         launcher the bubble only comes back through mode baguette, so the test
         forgets the session flag, reloads, and turns the pet on again. */
      try { w().sessionStorage.removeItem('profile-minos-assistant'); } catch (e) {}
      await reloadFrame();
      q('#minos-assistant').dataset.delay = '60';
      const dismissReopen = await (async () => {
        d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 150, clientY: 150, bubbles: true, cancelable: true }));
        await waitFor(() => visible(q('#xp-menu')));
        click('#xp-baguette');
        return await waitFor(() => visible(q('#minos-assistant')), 1200);
      })();
      const dismissOpen = launcherAbsent && dismissReopen;
      const dismiss = q('#minos-assistant input[type="checkbox"]');
      dismiss.checked = true;
      dismiss.dispatchEvent(new (w().Event)('change', { bubbles: true }));
      await sleep(60);
      const dismissStored = w().localStorage.getItem('profile-minos-assistant-dismissed') === '1';
      try { w().sessionStorage.removeItem('profile-minos-assistant'); } catch (e) {}
      await reloadFrame();
      const dismissFlagRead = q('#minos-assistant input[type="checkbox"]').checked && hidden(q('#minos-assistant'));
      q('#minos-assistant').dataset.delay = '60';
      d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 150, clientY: 150, bubbles: true, cancelable: true }));
      await waitFor(() => visible(q('#xp-menu')));
      click('#xp-baguette');
      const petBack = await waitFor(() => visible(q('#minos')), 800);
      await sleep(700);
      const dismissHolds = petBack && hidden(q('#minos-assistant'));
      /* Leave no preference behind: the harness has to pass twice in a row. */
      w().localStorage.removeItem('profile-minos-assistant-dismissed');
      try { w().sessionStorage.removeItem('profile-minos-assistant'); } catch (e) {}
      await reloadFrame();
      const dismissCleared = !q('#minos-assistant input[type="checkbox"]').checked;
      const dismissOk = dismissStored && dismissFlagRead && dismissHolds && dismissCleared;
      /* AT-A11Y-READ-1: the reading view, the checkbox row the context menu
         carries next to the theme cascade. Turning it on must flatten the
         desktop (shortcut strip, Recycle Bin, build watermark, caption bar,
         toolbar, status bar, wallpaper, window frame) without touching a
         token, and the choice must be kept in localStorage and survive a
         reload. It ends off and with no preference left, because the harness
         has to pass twice in a row. */
      await setTheme('xp');
      frame.style.width = '1370px';
      await sleep(220);
      try { w().localStorage.removeItem('profile-reading'); } catch (e) {}
      await reloadFrame();
      const read = () => d().documentElement.getAttribute('data-reading');
      const readingOff = read() === null && visible(q('.desk')) && visible(q('.win > .bar')) &&
                         visible(q('#desk-version')) &&
                         q('#xp-reading-toggle').getAttribute('aria-checked') === 'false' &&
                         !w().localStorage.getItem('profile-reading');
      /* The label follows the language of the page, like every other row. */
      await setLang('en');
      const readLabelEn = q('#xp-reading-toggle').textContent.trim();
      await setLang('fr');
      const readLabelFr = q('#xp-reading-toggle').textContent.trim();
      await setLang('en');
      const openCtx = () => d().body.dispatchEvent(new (w().MouseEvent)('contextmenu',
        { clientX: 120, clientY: 140, bubbles: true, cancelable: true }));
      openCtx();
      await waitFor(() => visible(q('#xp-menu')));
      click('#xp-reading-toggle');
      await sleep(160);
      /* The row is a checkbox: the menu stays open and announces the state,
         so a screen reader user is not dropped on the body with no feedback. */
      const menuStaysOpen = visible(q('#xp-menu')) &&
                            q('#xp-reading-toggle').getAttribute('aria-checked') === 'true';
      const prosePanel = mainPanel();
      const proseP = prosePanel ? prosePanel.querySelector('.body p') : null;
      const proseMax = proseP ? parseFloat(w().getComputedStyle(proseP).maxWidth) : 0;
      const proseW = proseP ? proseP.getBoundingClientRect().width : 0;
      const css = await stylesText();
      const readingOn = read() === 'pure' && menuStaysOpen &&
        hidden(q('.desk')) && hidden(q('#desk-trash')) && hidden(q('#desk-version')) &&
        hidden(q('.win > .bar')) && hidden(q('.xp-toolbar')) && hidden(q('.xp-statusbar')) &&
        w().getComputedStyle(d().body).backgroundImage === 'none' &&
        w().getComputedStyle(q('.win')).borderTopWidth === '0px' &&
        w().getComputedStyle(q('.win')).boxShadow === 'none' &&
        /max-width:\s*68ch/.test(css) && proseMax >= 500 && proseMax <= 780 &&
        proseW <= proseMax + 1 &&
        w().localStorage.getItem('profile-reading') === 'pure';
      d().body.dispatchEvent(new (w().MouseEvent)('click', { bubbles: true, cancelable: true }));
      await waitFor(() => hidden(q('#xp-menu')), 600);
      const readingNoOverflow = d().documentElement.scrollWidth === d().documentElement.clientWidth &&
                                q('.win').getBoundingClientRect().width >= 600;
      await reloadFrame();
      const readingKept = read() === 'pure' && hidden(q('.win > .bar')) && hidden(q('.desk')) &&
                          q('#xp-reading-toggle').getAttribute('aria-checked') === 'true';
      /* 390 px: the one column sheet keeps its window and never overflows. */
      frame.style.width = '390px';
      await sleep(240);
      const readingMobile = read() === 'pure' &&
                            d().documentElement.scrollWidth === d().documentElement.clientWidth &&
                            q('.win').getBoundingClientRect().width >= 350;
      openCtx();
      await waitFor(() => visible(q('#xp-menu')));
      click('#xp-reading-toggle');
      await sleep(120);
      d().body.dispatchEvent(new (w().MouseEvent)('click', { bubbles: true, cancelable: true }));
      await waitFor(() => hidden(q('#xp-menu')), 600);
      frame.style.width = '';
      await sleep(180);
      const readingRestored = read() === null && visible(q('.desk')) && visible(q('.win > .bar')) &&
                              q('#xp-reading-toggle').getAttribute('aria-checked') === 'false' &&
                              !w().localStorage.getItem('profile-reading') &&
                              d().documentElement.scrollWidth === d().documentElement.clientWidth;
      const readingOk = readingOff && readLabelEn === 'Reading view' &&
                        readLabelFr === 'Affichage épuré' && readingOn && readingNoOverflow &&
                        readingKept && readingMobile && readingRestored;
      /* AT-SKILLS-2: the finder above the skills filters the tags as it is
         typed, answers the term with the tags it found, and gives every tag a
         context on keyboard focus that Escape puts away. It stays a filter:
         a cleared field leaves no mark and no sentence behind, and the count
         of tags is the same in both languages. */
      const skillsFind = async language => {
        await setLang(language);
        const finder = q('#lang-' + language + ' .skills-finder');
        const list = q('#lang-' + language + ' .skills-list');
        const input = finder ? finder.querySelector('.skills-q') : null;
        const out = finder ? finder.querySelector('.skills-out') : null;
        if (!input || !out || !list) return { ok: false, detail: language + ':missing' };
        const tags = list.querySelectorAll('.stag').length;
        const type = value => {
          input.value = value;
          input.dispatchEvent(new (w().Event)('input', { bubbles: true }));
        };
        type('terraform');
        await sleep(90);
        const hits = [...list.querySelectorAll('.stag.is-hit')].map(tag => tag.textContent.trim());
        const misses = list.querySelectorAll('.stag.is-miss').length;
        const answer = out.textContent.trim();
        const filtered = list.classList.contains('is-filtering') &&
                         hits.indexOf('Terraform') >= 0 && misses > 0 &&
                         answer.length > 0 && answer.indexOf('Terraform') >= 0 &&
                         answer.indexOf('IaC') >= 0 && tags === 99;
        /* A term no tag carries answers without lighting anything up. */
        type('zzzz');
        await sleep(70);
        const none = out.textContent.trim().length > 0 &&
                     list.querySelectorAll('.stag.is-hit').length === 0;
        /* Clearing the field puts the section back exactly as it was. */
        type('');
        await sleep(70);
        const cleared = !list.classList.contains('is-filtering') &&
                        list.querySelectorAll('.stag.is-hit, .stag.is-miss, li.is-hit, li.is-miss').length === 0 &&
                        out.textContent.trim() === '';
        /* Every tag answers on hover, and on keyboard focus (focusin is
           dispatched explicitly: a programmatic focus() does not fire it in
           headless), with the context inside the viewport. Escape puts it
           away, and so does leaving the tag. */
        const tag = list.querySelector('.stag');
        const focusable = !!tag && tag.getAttribute('tabindex') === '0';
        const pev = type => tag.dispatchEvent(new (w().PointerEvent)(type, { bubbles: true }));
        pev('pointerenter');
        const hoverShown = await waitFor(() => !!q('#skills-tip'), 900);
        pev('pointerleave');
        const hoverGone = await waitFor(() => !q('#skills-tip'), 900);
        tag.focus();
        tag.dispatchEvent(new (w().FocusEvent)('focusin', { bubbles: true }));
        const focusShown = await waitFor(() => !!q('#skills-tip'), 900);
        const tip = q('#skills-tip');
        const rect = tip ? tip.getBoundingClientRect() : null;
        const shown = focusable && focusShown && !!tip && visible(tip) && d().activeElement === tag &&
                      tag.getAttribute('aria-describedby') === 'skills-tip' &&
                      tip.getAttribute('role') === 'tooltip' && tip.textContent.trim().length > 20 &&
                      !!rect && rect.left >= -1 && rect.right <= w().innerWidth + 1;
        d().dispatchEvent(new (w().KeyboardEvent)('keydown', { key: 'Escape', bubbles: true }));
        await sleep(90);
        const escaped = !q('#skills-tip') && !tag.hasAttribute('aria-describedby');
        tag.dispatchEvent(new (w().FocusEvent)('focusout', { bubbles: true }));
        tag.blur();
        await sleep(40);
        return {
          ok: filtered && none && cleared && hoverShown && hoverGone && shown && escaped,
          detail: language + ':tags=' + tags + ',hits=' + hits.join('+') + ',miss=' + misses +
                  ',answer=' + answer + ',none=' + none + ',cleared=' + cleared +
                  ',hover=' + hoverShown + '/' + hoverGone + ',focus=' + shown +
                  ',esc=' + escaped
        };
      };
      const skillsEn = await skillsFind('en');
      const skillsFr = await skillsFind('fr');
      await setLang('en');
      const skillsOk = skillsEn.ok && skillsFr.ok;
      return { ok: baguetteOff && assistantOpen && opens.every(x => x.endsWith(':true')) &&
                   results.every(x => x.endsWith('true')) && bubbles.every(x => x.endsWith('true')) &&
                   trashStates.every(x => x.endsWith(':true')) &&
                   widths.every(x => x.endsWith(':220')) &&
                   escapeClosed && escapeFocus && dismissOk && mobileModeOk && rzMobile && touchOk &&
                   readingOk && skillsOk,
               detail: 'baguetteOff=' + baguetteOff + ', assistantOpen=' + assistantOpen +
                       ', launcherAbsent=' + launcherAbsent +
                       ', skills=' + [skillsEn.ok, skillsFr.ok].join('/') + ' [' +
                         skillsEn.detail + '] [' + skillsFr.detail + ']' +
                       ', reading=' + [readingOff, readLabelEn, readLabelFr, readingOn,
                         readingNoOverflow, readingKept, readingMobile, readingRestored].join('/') +
                       ', openAt=' + opens.join(', ') + ', noOverflow=' + results.join(', ') +
                       ', bubble=' + bubbles.join(', ') + ', bubbleWidth=' + widths.join(', ') +
                       ', trash=' + trashStates.join(', ') +
                       ', escape=' + escapeClosed + '/' + escapeFocus +
                       ', dismiss=' + [dismissOpen, dismissStored, dismissFlagRead, petBack, dismissHolds, dismissCleared].join('/') +
                       ', mobile=' + [winFull, xpToolbarSingleRow, railGoneMobile, shellMobile,
                         mobileScrolls].join('/') +
                       ', resizeMobile=' + rzMobile +
                       ', coarse=' + coarse +
                       ', touch=' + [pressClass, pressNoSelect, shortTapNoMenu, movedNoMenu,
                         longPressOpen, ariaOpen, pressClassCleared, contextSuppressed, menuInView,
                         releaseSwallowed, secondTapWorks, openwithTap, menuNoOverflow, touchClosed,
                         heldSafe, mouseReposition, ctxClosed].join('/') };
    }],
    ['console_clean', async () => {
      const crisp = await crispChecks();
      await sleep(50);
      const clean = errors.length === 0;
      return {
        ok: clean && crisp.ok,
        detail: (errors.length ? errors.slice(0, 3).join(' | ') : 'none') + ' ; ' + crisp.detail
      };
    }]
);
