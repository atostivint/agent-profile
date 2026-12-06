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
      /* The language switch is proven on the content itself, not on the rail:
         the visible layer, its heading, the URL the click writes and the
         stored preference. A lane can therefore retire the rail without this
         test losing its subject. */
      const layerTitle = () => {
        const layer = d().querySelector('.lang:not([hidden])');
        const heading = layer && layer.querySelector('h2');
        return heading ? heading.textContent.trim() : '';
      };
      const railSelectorGone = !q('.rail .lang-switch') && qa('.rail button[data-lang]').length === 0;
      const aboutFr = layerTitle();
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
      const aboutEn = layerTitle();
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
      const aboutBackFr = layerTitle();
      const urlBackFr = new URL(w().location.href).searchParams.get('lang');
      const backFr = snap();
      const roundTrip = aboutBackFr === 'À propos' && urlBackFr === 'fr' && backFr.file === 'flag-us.ico' &&
                        stored() === 'fr';
      /* Persistence: no ?lang in the URL, so localStorage alone has to decide. */
      await load('index.html');
      const keptLang = w().document.documentElement.lang;
      const keptAbout = layerTitle();
      const kept = snap();
      const persisted = keptLang === 'fr' && keptAbout === 'À propos' && kept.file === 'flag-us.ico' &&
                        kept.label === 'English';
      const barLangOk = frBarText === 'Vous êtes un agent ? Le profil lisible par machine est' &&
                        enBarText === 'Are you an agent? The machine-readable profile is';
      const ok = railSelectorGone && aboutFr === 'À propos' && urlFr === 'fr' && frOk && frSized &&
                 aboutEn === 'About me' && urlEn === 'en' && storedEn === 'en' && enOk &&
                 roundTrip && persisted && barLangOk;
      return { ok, detail: 'railGone=' + railSelectorGone + ', fr=' + aboutFr + '/' + urlFr +
                          ', barFr=' + frBarText + ', barEn=' + enBarText +
                          ', frFlag=' + fr.file + '/' + fr.label + '/' + fr.aria + '/' + fr.target + '/' + fr.frame +
                          ', frBox=' + fr.box + '/' + fr.fit + '/' + fr.loaded +
                          ', en=' + aboutEn + '/' + urlEn + '/stored:' + storedEn +
                          ', enFlag=' + en.file + '/' + en.label + '/' + en.aria + '/' + en.target + '/' + en.frame +
                          ', roundTrip=' + aboutBackFr + '/' + urlBackFr + '/' + backFr.file +
                          ', persisted=' + keptLang + '/' + keptAbout + '/' + kept.file };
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
         the same punctuation rule as the files it styles. */
      const files = ['index.html', 'stats.html', 'projects.html', 'tests.html', 'index.md', 'AGENTS.md', 'css/portfolio.css'];
      const badFiles = [];
      for (const f of files) {
        try {
          const txt = await (await fetch(f, { cache: 'no-store' })).text();
          const m = txt.match(bad);
          if (m) badFiles.push(f + ':U+' + m[0].charCodeAt(0).toString(16));
        } catch (e) { badFiles.push(f + ':fetch-failed'); }
      }
      return { ok: !found && badFiles.length === 0, detail: (found ? 'found U+' + found[0].charCodeAt(0).toString(16) :
               'page=none (fr, en, assistant)') + ', files=' + (badFiles.length ? badFiles.join(',') : '7 clean') };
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
      /* Mobile mode (<= 600 px): full-width window, 1-row XP toolbar, and
         off-canvas rail drawer with /index.md, util links, and Escape focus restore. */
      frame.style.width = '390px';
      await sleep(180);
      const root = d().documentElement;
      const winFull = q('.win').getBoundingClientRect().width >= 350;
      const xpToolbarSingleRow = q('.xp-toolbar').getBoundingClientRect().height <= 76;
      const railToggle = q('#rail-toggle');
      const railDrawer = q('#rail-drawer');
      const railBackdrop = q('#rail-backdrop');
      const railClose = q('#rail-close');
      const toggleRect = railToggle ? railToggle.getBoundingClientRect() : { width: 0, height: 0 };
      const drawerStartsClosed = !!railToggle && !!railDrawer && !!railBackdrop &&
                                 visible(railToggle) && toggleRect.width >= 44 && toggleRect.height >= 44 &&
                                 hidden(railDrawer) && hidden(railBackdrop) &&
                                 railToggle.getAttribute('aria-expanded') === 'false';
      click('#rail-toggle');
      const drawerOpened = await waitFor(() => visible(railDrawer) && visible(railBackdrop) &&
                                  railToggle.getAttribute('aria-expanded') === 'true' &&
                                  visible(q('.rail-drawer .mdlink')) &&
                                  !q('.rail-drawer .util') &&
                                  qa('.rail-drawer .mdlink a[href="/index.md"]').filter(visible).length === 1 &&
                                  root.scrollWidth === root.clientWidth && d().activeElement === railClose, 600);
      const closeRect = railClose.getBoundingClientRect();
      const navLink = q('.rail-drawer nav a[href="#missions"]');
      const navRect = navLink ? navLink.getBoundingClientRect() : { left: 0, top: 0, width: 0, height: 0 };
      const drawerOnTop = drawerOpened &&
                          railDrawer.contains(d().elementFromPoint(closeRect.left + closeRect.width / 2, closeRect.top + closeRect.height / 2)) &&
                          railDrawer.contains(d().elementFromPoint(navRect.left + navRect.width / 2, navRect.top + navRect.height / 2));
      if (navLink) navLink.click();
      const drawerLinkClosed = await waitFor(() => hidden(railDrawer) && hidden(railBackdrop) &&
                                    w().location.hash.indexOf('missions') >= 0, 600);
      click('#rail-toggle');
      await waitFor(() => visible(railDrawer), 600);
      d().body.dispatchEvent(new (w().KeyboardEvent)('keydown', { key: 'Escape', bubbles: true }));
      const drawerClosed = await waitFor(() => hidden(railDrawer) && hidden(railBackdrop) &&
                                  railToggle.getAttribute('aria-expanded') === 'false' &&
                                  d().activeElement === railToggle, 600);
      /* AT-SCROLL-1: under 600px the window keeps its natural height and the
         page scrolls again, so the internal gutter is gone and the page is
         taller than the viewport. */
      const mobilePanel = mainPanel();
      const mobileRoot = d().documentElement;
      const mobileScrolls = !!mobilePanel &&
                            w().getComputedStyle(mobilePanel).overflowY === 'visible' &&
                            mobileRoot.scrollHeight > w().innerHeight + 20 &&
                            mobileRoot.scrollWidth === mobileRoot.clientWidth;
      const mobileModeOk = winFull && xpToolbarSingleRow && drawerStartsClosed && drawerOpened &&
                           drawerOnTop && drawerLinkClosed && drawerClosed && mobileScrolls;
      const coarse = w().matchMedia('(pointer: coarse)').matches;
      const touchMenu = q('#touch-menu');
      const fallbackPresent = !!touchMenu && touchMenu.tagName === 'BUTTON' &&
                              touchMenu.getAttribute('data-en') === 'Menu' &&
                              touchMenu.getAttribute('data-fr') === 'Menu' &&
                              touchMenu.getAttribute('aria-haspopup') === 'menu' &&
                              touchMenu.getAttribute('aria-controls') === 'xp-menu';
      const fallbackVisibility = coarse ? visible(touchMenu) : hidden(touchMenu);
      const fallbackSize = !coarse || (() => {
        const r = touchMenu.getBoundingClientRect();
        return r.width >= 44 && r.height >= 44;
      })();
      /* AT-SPLIT-1: the coarse pointer rule lives in css/mobile.css. */
      const cssText = await stylesText();
      const coarseRule = /@media\s*\(pointer:\s*coarse\)[\s\S]{0,600}\.touch-menu[\s\S]{0,400}min-width:\s*44px[\s\S]{0,120}min-height:\s*44px/.test(cssText);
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
      const ariaOpen = touchMenu.getAttribute('aria-expanded') === 'true';
      const focusAfterOpen = menuFocusCount;
      /* Android also fires contextmenu around 500 ms: it must not reopen the
         menu, move focus again or overwrite the ARIA state. */
      d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 240, clientY: 520, bubbles: true, cancelable: true }));
      await sleep(80);
      const contextSuppressed = visible(q('#xp-menu')) && menuFocusCount === focusAfterOpen &&
                                touchMenu.getAttribute('aria-expanded') === 'true';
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
      /* The fallback button opens the same menu, keeps ARIA in sync, and takes
         its focus back when the menu closes. */
      touchMenu.click();
      const buttonOpens = visible(q('#xp-menu')) &&
                          touchMenu.getAttribute('aria-expanded') === 'true';
      d().body.dispatchEvent(new (w().MouseEvent)('click', { bubbles: true, cancelable: true }));
      const buttonClosed = await waitFor(() => hidden(q('#xp-menu')) &&
                          touchMenu.getAttribute('aria-expanded') === 'false');
      const buttonFocus = !coarse || d().activeElement === touchMenu;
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
      const touchOk = fallbackPresent && fallbackVisibility && coarseRule && fallbackSize &&
                      pressClass && pressNoSelect && shortTapNoMenu && movedNoMenu &&
                      longPressOpen && ariaOpen && pressClassCleared && contextSuppressed &&
                      menuInView && releaseSwallowed && secondTapWorks && openwithTap &&
                      menuNoOverflow && touchClosed && buttonOpens && buttonClosed && buttonFocus &&
                      heldSafe && mouseReposition && ctxClosed;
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
      return { ok: baguetteOff && assistantOpen && opens.every(x => x.endsWith(':true')) &&
                   results.every(x => x.endsWith('true')) && bubbles.every(x => x.endsWith('true')) &&
                   trashStates.every(x => x.endsWith(':true')) &&
                   widths.every(x => x.endsWith(':220')) &&
                   escapeClosed && escapeFocus && dismissOk && mobileModeOk && rzMobile && touchOk,
               detail: 'baguetteOff=' + baguetteOff + ', assistantOpen=' + assistantOpen +
                       ', launcherAbsent=' + launcherAbsent +
                       ', openAt=' + opens.join(', ') + ', noOverflow=' + results.join(', ') +
                       ', bubble=' + bubbles.join(', ') + ', bubbleWidth=' + widths.join(', ') +
                       ', trash=' + trashStates.join(', ') +
                       ', escape=' + escapeClosed + '/' + escapeFocus +
                       ', dismiss=' + [dismissOpen, dismissStored, dismissFlagRead, petBack, dismissHolds, dismissCleared].join('/') +
                       ', mobile=' + [winFull, xpToolbarSingleRow, drawerStartsClosed, drawerOpened, drawerClosed,
                         mobileScrolls].join('/') +
                       ', resizeMobile=' + rzMobile +
                       ', coarse=' + coarse +
                       ', touch=' + [fallbackPresent, fallbackVisibility, coarseRule, fallbackSize, pressClass,
                         pressNoSelect, shortTapNoMenu, movedNoMenu, longPressOpen, ariaOpen, pressClassCleared,
                         contextSuppressed, menuInView, releaseSwallowed, secondTapWorks, openwithTap,
                         menuNoOverflow, touchClosed, buttonOpens, buttonClosed, buttonFocus,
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
