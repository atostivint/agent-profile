/* Chrome suite: the toolbar, the search box and the XP context menu, which
   all drive the same window shell. */
window.__TESTS.push(
    ['toolbar_navigation', async () => {
      await setTheme('xp');
      const langReset = await ensureEnglish();
      const order = qa('.xp-toolbar button').map(b => b.getAttribute('data-tool'));
      const expected = ['home', 'missions', 'projects', 'skills', 'contact', 'search'];
      const ordered = order.join(',') === expected.join(',');
      const hasField = !!q('#xp-search');
      /* AT-CRISP-POLISH-1: a support chat call to action added after js/crisp.js
         ran, the way the hero and mission CTAs of index.html arrive, is wired by
         the delegated listener alone: one lazy script, the open flag set, the
         trigger read as expanded, and the themed icon of its theme. The injected
         script is pulled back out by a MutationObserver before it executes, so
         the harness never talks to the third party, and the Contact click of the
         navigation loop below stays offline too: this reads the wiring and not
         the network. */
      const net = swallowCrisp();
      const injected = net.paths;
      const crisp = w().profileCrisp;
      const chatRoot = d().documentElement;
      const chatCta = d().createElement('button');
      chatCta.type = 'button';
      chatCta.setAttribute('data-crisp-open', '');
      const chatLabel = d().createElement('span');
      chatLabel.textContent = 'Discuter d une mission';
      chatCta.appendChild(chatLabel);
      d().querySelector('main').appendChild(chatCta);
      const iconPainted = await waitFor(() => !!chatCta.querySelector('.crisp-ic'), 600);
      const chatIcon = chatCta.querySelector('.crisp-ic');
      const iconXp = chatIcon ? w().getComputedStyle(chatIcon).backgroundImage : '';
      chatRoot.dataset.theme = 'kde3';
      await sleep(40);
      const iconKde3 = chatIcon ? w().getComputedStyle(chatIcon).backgroundImage : '';
      chatRoot.dataset.theme = 'xp';
      await sleep(40);
      const chatThemeIcons = /xp-tool-contact\.png/.test(iconXp) &&
                             /cr32-action-mail_generic\.png/.test(iconKde3);
      const chatIconUrls = [iconXp, iconKde3]
        .map(v => v.replace(/^url\(["']?/, '').replace(/["']?\)$/, ''));
      let chatIconServed = 0;
      for (const u of chatIconUrls) {
        try {
          const res = await fetch(new URL(u, w().location.href).href, { cache: 'no-store' });
          if (res.status === 200) chatIconServed += 1;
        } catch (e) {}
      }
      const chatIcons = chatThemeIcons && chatIconServed === 2;
      chatCta.click();
      await waitFor(() => injected.length > 0, 800);
      await sleep(60);
      const chatWired = injected.length === 1 && injected[0] === 'https://client.crisp.chat/l.js';
      const chatOpened = chatRoot.getAttribute('data-crisp-open') === 'true';
      const chatExpanded = chatCta.getAttribute('aria-expanded') === 'true';
      const chatSelector = crisp.cta.indexOf('[data-crisp-open]') >= 0 &&
                           crisp.launcher === '[data-crisp-open]:not(html):not(body)';
      chatCta.remove();
      const navs = { home: 'alexandre-tostivint', missions: 'missions', projects: 'open-source-projects', skills: 'skills', contact: 'contact' };
      const details = [];
      let navOk = true;
      for (const key of Object.keys(navs)) {
        click('.xp-toolbar button[data-tool="' + key + '"]');
        await sleep(70);
        const h = w().location.hash;
        const good = h.indexOf(navs[key]) >= 0;
        navOk = navOk && good;
        details.push(key + '=' + h);
      }
      await setLang('fr');
      click('.xp-toolbar button[data-tool="skills"]');
      await sleep(70);
      const frHash = w().location.hash;
      await setLang('en');
      const frOk = frHash.indexOf('skills-fr') >= 0;
      /* Real XP bitmaps: one class per button, six distinct files under img/xp/,
         no border or drawn pseudo-element left from the placeholders, all served. */
      const icoSpans = qa('.xp-toolbar button .xp-ic');
      const icoCss = icoSpans.map(sp => w().getComputedStyle(sp));
      const icoUrls = icoCss.map(cs => cs.backgroundImage);
      const icoAllPng = icoUrls.length === 6 && icoUrls.every(v => /\/img\/xp\/xp-tool-[a-z]+\.png/.test(v));
      const icoDistinct = new Set(icoUrls).size === icoUrls.length;
      const icoClean = icoSpans.every(sp => {
        const cs = w().getComputedStyle(sp);
        const before = w().getComputedStyle(sp, '::before').content;
        const after = w().getComputedStyle(sp, '::after').content;
        return cs.borderTopWidth === '0px' && cs.width === '32px' && cs.height === '32px' &&
               (before === 'none' || before === 'normal') && (after === 'none' || after === 'normal');
      });
      let icoServedCount = 0;
      for (const v of icoUrls) {
        const url = v.replace(/^url\(["']?/, '').replace(/["']?\)$/, '');
        try {
          const res = await fetch(new URL(url, w().location.href).href, { cache: 'no-store' });
          if (res.status === 200) icoServedCount += 1;
        } catch (e) {}
      }
      const icoOk = icoAllPng && icoDistinct && icoClean && icoServedCount === icoUrls.length;
      /* The page root carries data-crisp-open as the open flag the guard reads,
         so it must never act as a trigger itself: a click on anything else adds
         no chat command, and the single lazy script stays single even after the
         six navigation clicks above. */
      const chatOpens = () => (Array.isArray(w().$crisp) ? w().$crisp : [])
        .filter(cmd => cmd[0] === 'do' && cmd[1] === 'chat:open').length;
      const opensBefore = chatOpens();
      d().querySelector('h1').click();
      await sleep(60);
      net.stop();
      const chatRootIgnored = !chatRoot.matches(crisp.cta) && chatOpens() === opensBefore &&
                              injected.length === 1;
      const crispOk = iconPainted && chatIcons && chatWired && chatOpened &&
                      chatExpanded && chatSelector && chatRootIgnored;
      const ok = langReset && ordered && hasField && navOk && frOk && icoOk && crispOk;
      return { ok, detail: 'langReset=' + langReset + ', order=' + order.join(',') + ', field=' + hasField +
                          ', nav=' + navOk + ', fr=' + frHash + '/' + frOk +
                          ', ico=' + icoAllPng + '/' + icoDistinct + '/' + icoClean + '/' +
                          icoServedCount + 'of' + icoUrls.length +
                          ', crisp=' + [iconPainted, chatIcons, chatWired, chatOpened,
                            chatExpanded, chatSelector, chatRootIgnored].join('/') +
                          ' [' + chatIconServed + 'of2 ' + injected.length + ' injected' +
                          ', opens=' + opensBefore + '>' + chatOpens() + ']' +
                          ', icons=' + [iconXp, iconKde3]
                            .map(v => v.replace(/^url\(["']?/, '').replace(/["']?\)$/, '').split('/').pop())
                            .join(',') +
                          ' | ' + details.join(' ') };
    }],
    ['functional_search', async () => {
      await setTheme('xp');
      const input = q('#xp-search');
      const status = q('#xp-search-status');
      if (!input || !status) return { ok: false, detail: 'missing search control' };
      const lang = w().document.documentElement.lang;
      const query = lang === 'fr' ? 'Kubernetes' : 'Kubernetes';
      input.value = query;
      input.dispatchEvent(new (w().KeyboardEvent)('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      await sleep(90);
      const marks = qa('mark[data-search-hit]').length;
      const statusText = status.textContent;
      const statusShown = visible(status);
      input.value = '';
      input.dispatchEvent(new (w().Event)('input', { bubbles: true }));
      await sleep(60);
      const cleared = qa('mark[data-search-hit]').length === 0 && hidden(status);
      const ok = marks > 0 && statusShown && /[0-9]/.test(statusText) && cleared;
      return { ok, detail: 'lang=' + lang + ', query=' + query + ', marks=' + marks + ', status=' +
                          statusText + ', shown=' + statusShown + ', cleared=' + cleared };
    }],
    ['xp_context_menu', async () => {
      /* Replayable: forget the once-per-session prompt flag shared with the iframe
         and the cross-session dismissal, then reload so a second consecutive pass
         in the same tab still sees the tip. */
      try { sessionStorage.removeItem('profile-minos-assistant'); } catch (e) {}
      try { w().localStorage.removeItem('profile-minos-assistant-dismissed'); } catch (e) {}
      await setTheme('xp');
      const langReset = await ensureEnglish();
      const assistantStartsHidden = !!q('#minos-assistant') && hidden(q('#minos-assistant'));
      /* The prompt never appears outside the XP theme, even with mode baguette on. */
      await setTheme('kde3');
      q('#minos-assistant').dataset.delay = '60';
      click('#xp-baguette');
      await sleep(350);
      const assistantOutsideXp = hidden(q('#minos-assistant'));
      click('#xp-baguette');
      await setTheme('xp');
      q('#minos-assistant').dataset.delay = '60';
      const sprite = await spriteLoaded();
      const m = q('#minos');
      const mcs = w().getComputedStyle(m);
      const mw = parseFloat(mcs.width);
      const mh = parseFloat(mcs.height);
      const bs = mcs.backgroundSize.split(' ').map(parseFloat);
      const frameW = Math.round((bs[0] / 6) * 1000) / 1000;
      const framesExact = Math.abs(mw - frameW) < 0.1 &&
                          Math.abs(bs[1] - mh * 9) < 1 &&
                          Math.abs(mh - mw * 208 / 192) < 1;
      const baguette = q('#xp-baguette');
      const minos = q('#minos');
      const sameLabel = baguette && baguette.textContent.trim() === 'mode baguette';
      const startsHidden = !baguette || baguette.getAttribute('aria-checked') === 'false' && hidden(minos);
      d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 150, clientY: 150, bubbles: true, cancelable: true }));
      const menuOpen = await waitFor(() => visible(q('#xp-menu')));
      const inMenu = menuOpen && visible(baguette);
      let keyboardReached = false;
      for (let i = 0; i < qa('#xp-menu .xp-item').length + 2 && !keyboardReached; i++) {
        d().activeElement.dispatchEvent(new (w().KeyboardEvent)('keydown', { key: 'ArrowDown', bubbles: true }));
        keyboardReached = d().activeElement.id === 'xp-baguette';
      }
      click('#xp-baguette');
      /* The visitor is typing in the toolbar field when the bubble appears:
         it has to speak without taking that focus away. */
      q('#xp-search').focus();
      const shown = await waitFor(() => baguette.getAttribute('aria-checked') === 'true' && visible(minos));
      const clickable = shown && w().getComputedStyle(minos).pointerEvents !== 'none' &&
                        minos.getAttribute('role') === 'button' && minos.getAttribute('tabindex') === '0' &&
                        !minos.hasAttribute('aria-hidden') && !!minos.getAttribute('aria-label');
      /* Minos assistant: a Clippy-style speech bubble, automatic, XP-only and
         shown once per session, with a radio list of destinations and a
         cross-session "do not show me this tip again" checkbox. */
      const assistantEl = q('#minos-assistant');
      const assistantShown = await waitFor(() => visible(assistantEl), 1200);
      const acs = w().getComputedStyle(assistantEl);
      const closeBtn = q('#minos-assistant-close');
      const closeRect = closeBtn.getBoundingClientRect();
      const tail = assistantEl.querySelector('.ma-tail');
      const tailBlack = tail ? w().getComputedStyle(tail, '::before').borderTopColor : '';
      const tailFill = tail ? w().getComputedStyle(tail, '::after').borderTopColor : '';
      const xGlyph = closeBtn.querySelector('.ma-x');
      const xCs = xGlyph ? w().getComputedStyle(xGlyph) : null;
      const radioGroup = q('#minos-assistant [role="radiogroup"]');
      const radios = qa('#minos-assistant [role="radio"]');
      const checkedRadios = () => radios.filter(r => r.getAttribute('aria-checked') === 'true');
      const rovingOk = checkedRadios().length === 1 && radios.filter(r => r.tabIndex === 0).length === 1 &&
                       checkedRadios()[0].tabIndex === 0;
      const optionCs = radios.length ? w().getComputedStyle(radios[0]) : null;
      const ringCs = radios.length ? w().getComputedStyle(radios[0], '::before') : null;
      const dismissBox = q('#minos-assistant input[type="checkbox"]');
      const dismissLabel = dismissBox ? dismissBox.closest('label') : null;
      const dismissText = dismissLabel ? dismissLabel.textContent.trim() : '';
      const dismissRect = dismissBox ? dismissBox.getBoundingClientRect() : { width: 0, height: 0 };
      /* AT-MINOS-4: the pinned launcher left the markup, so mode baguette is
         the only trigger left for the pet and for this bubble. */
      const launcherAbsent = q('#minos-launcher') === null;
      const bubbleRect = assistantEl.getBoundingClientRect();
      const assistantLook = assistantShown &&
                            assistantEl.getAttribute('role') === 'dialog' &&
                            ['Minos assistant', 'Assistant Minos'].indexOf(assistantEl.getAttribute('aria-label')) >= 0 &&
                            acs.backgroundColor === 'rgb(255, 255, 225)' &&
                            acs.borderTopWidth === '1px' && acs.borderTopColor === 'rgb(0, 0, 0)' &&
                            acs.borderTopLeftRadius === '8px' && acs.borderBottomRightRadius === '8px' &&
                            acs.boxShadow === 'none' && /Tahoma/.test(acs.fontFamily) &&
                            Math.round(bubbleRect.width) === 220 &&
                            bubbleRect.height >= 150 &&
                            bubbleRect.height > 144 &&
                            !!tail && tailBlack === 'rgb(0, 0, 0)' && tailFill === 'rgb(255, 255, 225)' &&
                            !!radioGroup && radioGroup.getAttribute('role') === 'radiogroup' &&
                            radios.length === 3 && rovingOk &&
                            radios.map(r => r.textContent.trim()).join('|') === 'Missions|Projects|Contact' &&
                            !!optionCs && optionCs.backgroundColor === 'rgba(0, 0, 0, 0)' &&
                            parseFloat(optionCs.borderTopWidth) === 0 &&
                            !!ringCs && ringCs.borderTopLeftRadius === '50%' &&
                            ringCs.borderTopColor === 'rgb(0, 0, 0)' && parseFloat(ringCs.borderTopWidth) === 1 &&
                            !!dismissBox && dismissBox.type === 'checkbox' && !dismissBox.checked &&
                            /tip again/.test(dismissText) && dismissRect.width >= 13 && dismissRect.height >= 13 &&
                            !!xCs && xCs.backgroundColor === 'rgba(0, 0, 0, 0)' &&
                            parseFloat(xCs.borderTopWidth) === 0 && xCs.color === 'rgb(0, 0, 0)' &&
                            closeRect.width >= 44 && closeRect.height >= 44 &&
                            !!closeBtn.getAttribute('aria-label') &&
                            launcherAbsent &&
                            !q('[aria-controls="minos-assistant"]') &&
                            !q('#minos-assistant form, #minos-assistant textarea') &&
                            qa('#minos-assistant input').length === 1;
      /* Focus stayed in the field the visitor was typing in: no theft. */
      const focusKept = d().activeElement === q('#xp-search');
      /* The options start on the first one, before any click moves them. */
      const radiosStartOnFirst = checkedRadios().length === 1 && checkedRadios()[0] === radios[0];
      click('#minos-assistant [data-ma-nav="missions"]');
      const suggestMissions = await waitFor(() => w().location.hash.indexOf('missions') >= 0, 800);
      click('#minos-assistant [data-ma-nav="projects"]');
      const suggestProjects = await waitFor(() => w().location.hash.indexOf('open-source-projects') >= 0, 800);
      click('#minos-assistant [data-ma-nav="contact"]');
      const suggestContact = await waitFor(() => w().location.hash.indexOf('contact') >= 0, 800);
      /* Arrows move the selection inside the group without navigating, Enter
         activates the checked option, and only one option stays checked. */
      radios[0].focus();
      const arrowDown = new (w().KeyboardEvent)('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true });
      radios[0].dispatchEvent(arrowDown);
      const arrowSelects = checkedRadios().length === 1 && checkedRadios()[0] === radios[1] &&
                           d().activeElement === radios[1] && radios[1].tabIndex === 0 && radios[0].tabIndex === -1;
      const arrowNoNav = w().location.hash.indexOf('contact') >= 0;
      const arrowUp = new (w().KeyboardEvent)('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true });
      radios[1].dispatchEvent(arrowUp);
      const arrowWraps = checkedRadios()[0] === radios[0];
      radios[0].dispatchEvent(new (w().KeyboardEvent)('keydown', { key: 'End', bubbles: true, cancelable: true }));
      const endSelects = checkedRadios()[0] === radios[2];
      radios[2].dispatchEvent(new (w().KeyboardEvent)('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
      const arrowWrapsForward = checkedRadios()[0] === radios[0];
      radios[0].dispatchEvent(arrowDown);
      radios[1].dispatchEvent(new (w().KeyboardEvent)('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      const enterNavigates = await waitFor(() => w().location.hash.indexOf('open-source-projects') >= 0, 800);
      const enterKeptOneChecked = checkedRadios().length === 1 && checkedRadios()[0] === radios[1];
      const radioKeyboard = radiosStartOnFirst && arrowSelects && arrowNoNav && arrowWraps && endSelects &&
                            arrowWrapsForward && enterNavigates && enterKeptOneChecked;
      /* AT-MINOS-4: the pinned launcher is gone, so the pet is the only anchor
         left for the bubble, which hangs just above it instead of a corner.
         When the pet walks off-screen the bubble clamps at the viewport edge
         and still counts as anchored, as long as it sits at the clamped
         anchor position above the pet. */
      await sleep(80);
      const petRect = minos.getBoundingClientRect();
      const anchoredBubble = assistantEl.getBoundingClientRect();
      const anchoredLeft = Math.max(8, Math.min(petRect.left + petRect.width / 2 - anchoredBubble.width / 2,
                                                 w().innerWidth - anchoredBubble.width - 8));
      const petAnchored = launcherAbsent &&
                          anchoredBubble.bottom <= petRect.top + 1 &&
                          Math.abs(anchoredBubble.left - anchoredLeft) <= 2;
      /* Closing from inside the bubble hands focus back to the visible pet. */
      closeBtn.focus();
      click('#minos-assistant-close');
      const assistantClosed = await waitFor(() => hidden(q('#minos-assistant')), 600);
      const returnedTo = d().activeElement;
      const focusReturned = !!returnedTo && returnedTo === q('#minos') && visible(returnedTo);
      click('#minos');
      const petted = await waitFor(() => minos.classList.contains('is-petted') &&
                     cssPseudo('#minos', '::after', 'content').indexOf('\u2665') >= 0 &&
                     w().getComputedStyle(minos).animationPlayState.indexOf('paused') === 0);
      /* The pet stays petted for 2000 ms; a tab in the background throttles
         timers past 2500 ms, so the wait gets the same 4000 ms headroom as the
         other recovery budgets. */
      const unpetted = await waitFor(() => !minos.classList.contains('is-petted'), 4000);
      minos.dispatchEvent(new (w().KeyboardEvent)('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      const keyPetted = await waitFor(() => minos.classList.contains('is-petted') &&
                        cssPseudo('#minos', '::after', 'content').indexOf('\u2665') >= 0);
      d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 160, clientY: 160, bubbles: true, cancelable: true }));
      await waitFor(() => visible(q('#xp-menu')));
      click('#xp-baguette');
      const hiddenAgain = await waitFor(() => baguette.getAttribute('aria-checked') === 'false' && hidden(minos));
      /* Turning mode baguette off closes the menu, so it is opened again here:
         the submenu checks below measure a menu a visitor can actually see. */
      d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 160, clientY: 160, bubbles: true, cancelable: true }));
      const menuReopened = await waitFor(() => visible(q('#xp-menu')));
      click('#xp-openwith-parent');
      const openwithOpen = await waitFor(() => visible(q('#xp-openwith-submenu')));
      const openwithLabels = qa('#xp-openwith-submenu [data-open-target]').map(b => b.textContent.trim());
      /* Both submenus cascade to the right of their parent item and leave the
         parent menu readable, the Windows behaviour this menu imitates. */
      const menuBoxOpenwith = q('#xp-menu').getBoundingClientRect();
      const openwithItem = q('#xp-openwith-parent').getBoundingClientRect();
      const openwithBox = q('#xp-openwith-submenu').getBoundingClientRect();
      const openwithCascade = openwithBox.left >= menuBoxOpenwith.right - 3 &&
                              openwithBox.left >= openwithItem.right - 3 &&
                              Math.abs(openwithBox.top - openwithItem.top) <= 4;
      q('#xp-openwith-parent').dispatchEvent(new (w().MouseEvent)('mouseleave', { bubbles: false }));
      q('#xp-openwith-submenu').dispatchEvent(new (w().KeyboardEvent)('keydown', { key: 'ArrowLeft', bubbles: true }));
      const openwithClosed = await waitFor(() => hidden(q('#xp-openwith-submenu')));
      click('#xp-theme-parent');
      const subOpen = await waitFor(() => visible(q('#xp-submenu')));
      const options = qa('#xp-submenu [data-theme-value]').map(b => b.getAttribute('data-theme-value'));
      const menuBox = q('#xp-menu').getBoundingClientRect();
      const themeItem = q('#xp-theme-parent').getBoundingClientRect();
      const subBox = q('#xp-submenu').getBoundingClientRect();
      const cascadeRight = subBox.left >= menuBox.right - 3 && subBox.left >= themeItem.right - 3;
      const cascadeAligned = Math.abs(subBox.top - themeItem.top) <= 4;
      const parentKept = visible(q('#xp-menu')) && menuBox.left >= 0 &&
                         menuBox.right <= w().innerWidth + 1 && subBox.right <= w().innerWidth + 1;
      /* One bitmap per item, from img/xp/, every file served by the site, and no
         border left over from the placeholder squares. */
      const icoOf = sel => {
        const el = q(sel);
        const span = el ? el.querySelector('.xp-ico') : null;
        return span ? w().getComputedStyle(span).backgroundImage : '';
      };
      /* XP-ICONS-1B: GitHub Copilot and Visual Studio Code share the repository
         URL, so the two rows are told apart by their position in the cascade,
         which the label assertion below pins in the same order. Mail has a URL
         of its own, so it is selected on that. */
      const icoMap = {
        open: '#xp-menu [data-action="open"]',
        openwith: '#xp-openwith-parent',
        quick: '#xp-menu [data-action="quick"]',
        copy: '#xp-menu [data-action="copy"]',
        refresh: '#xp-menu [data-action="refresh"]',
        baguette: '#xp-baguette',
        theme: '#xp-theme-parent',
        reading: '#xp-reading-toggle',
        properties: '#xp-menu [data-action="properties"]',
        help: '#xp-help-parent',
        about: '#xp-about',
        copilot: '#xp-openwith-submenu [data-open-target$="atostivint/agent-profile"]:nth-of-type(1)',
        vscode: '#xp-openwith-submenu [data-open-target$="atostivint/agent-profile"]:nth-of-type(2)',
        adobe: '#xp-openwith-submenu [data-open-target$="resume.pdf"]',
        mail: '#xp-openwith-submenu [data-open-target^="mailto:"]'
      };
      const icoFiles = Object.keys(icoMap).map(k => icoOf(icoMap[k]));
      const icoAll = icoFiles.every(v => /\/img\/xp\/xp-[a-z-]+\.png/.test(v));
      const icoDistinct = new Set(icoFiles).size === icoFiles.length;
      let icoServedCount = 0;
      for (const v of icoFiles) {
        const url = v.replace(/^url\(["']?/, '').replace(/["']?\)$/, '');
        try {
          const res = await fetch(new URL(url, w().location.href).href, { cache: 'no-store' });
          if (res.status === 200) icoServedCount += 1;
        } catch (e) {}
      }
      const icoServed = icoServedCount === icoFiles.length;
      const icoNoBorder = qa('#xp-menu .xp-ico, #xp-submenu .xp-ico, #xp-openwith-submenu .xp-ico')
        .every(x => {
          const cs = w().getComputedStyle(x);
          return cs.borderTopWidth === '0px' && cs.width === '20px' && cs.height === '20px';
        });
      /* XP-ICONS-1: no row of these three menus keeps an empty icon box any
         more, so every .xp-ico in them paints a bitmap of img/xp/, and the
         rows added to the Open with cascade are covered like the older
         ones instead of being listed one by one. */
      const icoPainted = qa('#xp-menu .xp-ico, #xp-submenu .xp-ico, #xp-openwith-submenu .xp-ico')
        .every(x => /\/img\/xp\/xp-[a-z-]+\.png/.test(w().getComputedStyle(x).backgroundImage));
      q('#xp-theme-parent').dispatchEvent(new (w().MouseEvent)('mouseleave', { bubbles: false }));
      q('#xp-submenu').dispatchEvent(new (w().KeyboardEvent)('keydown', { key: 'ArrowLeft', bubbles: true }));
      const subClosed = await waitFor(() => hidden(q('#xp-submenu')));
      d().body.dispatchEvent(new (w().KeyboardEvent)('keydown', { key: 'Escape', bubbles: true }));
      const menuClosed = await waitFor(() => hidden(q('#xp-menu')));
      /* Properties inline panel: open without window.open, load local stats.html, drag/close */
      let popupCalled = false;
      const origOpen = w().open;
      w().open = () => { popupCalled = true; return null; };
      d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 170, clientY: 170, bubbles: true, cancelable: true }));
      await waitFor(() => visible(q('#xp-menu')));
      click('#xp-menu [data-action="properties"]');
      w().open = origOpen;
      const propsPanel = q('#props-panel');
      const propsFrame = q('#props-frame');
      const propsDrag = q('#props-drag');
      const propsClose = q('#props-close');
      const propsOpen = !popupCalled && await waitFor(() => visible(propsPanel));
      const frameLoaded = await waitFor(() => {
        if (!propsFrame || !propsFrame.getAttribute('src')) return false;
        const u = new URL(propsFrame.src, w().location.href);
        return u.origin === w().location.origin && u.pathname.endsWith('stats.html') &&
               propsFrame.contentDocument && propsFrame.contentDocument.readyState === 'complete' &&
               propsFrame.contentDocument.querySelector('h1');
      }, 2500);
      /* AT-PROPS-DISK-1: the embedded sheet is the XP Local Disk (C:)
         Properties layout: one drive glyph with two identity lines, the token
         figure whose five published slices use the XP blue and magenta pair,
         two XP checkboxes that drive the optional legend columns, key and
         value rows on one hairline, and the three buttons of the dialog. No
         figure is read here: the snapshot is asserted elsewhere, this reads
         the shape of the sheet. */
      const diskDoc = propsFrame && propsFrame.contentDocument;
      const diskWin = propsFrame && propsFrame.contentWindow;
      const diskEl = diskDoc && diskDoc.querySelector('#panel-overview .disk');
      const diskIco = diskEl && diskEl.querySelector('img.disk-ico');
      const diskLines = diskEl ? diskEl.querySelectorAll('.disk-line') : [];
      /* AT-STATS-2B: the token figure is a ring, not a filled disc. Five
         annular slices, the same blue and magenta pair, a hole that prints a
         share, and two rims that close the outline. A slice that stops being
         an annulus, or a share that loses its percent sign, fails here. */
      const donut = diskDoc && diskDoc.querySelector('svg.donut-svg');
      const donutSlices = donut ? donut.querySelectorAll('path.donut-slice') : [];
      const donutFills = [...donutSlices].map(p => (p.getAttribute('fill') || '').toLowerCase());
      const donutRims = donut ? donut.querySelectorAll('circle.donut-rim') : [];
      const donutShare = donut && donut.querySelector('.donut-share');
      const donutShareText = donutShare ? (donutShare.textContent || '').trim() : '';
      const donutOk = !!donut && donutSlices.length === 5 &&
                      donutFills[0] === '#0a3fd0' && donutFills[1] === '#c400c4' &&
                      donutFills[4] === '#6a3fa0' &&
                      donutRims.length === 2 &&
                      /^\d+,\d+ %$/.test(donutShareText) &&
                      [...donutSlices].every(p => {
                        const d = p.getAttribute('d') || '';
                        return (d.match(/A/g) || []).length === 2 && d.slice(-1) === 'Z';
                      });
      const diskChecks = diskDoc ? diskDoc.querySelectorAll('.props-checks input[type="checkbox"]') : [];
      const diskRows = diskDoc ? diskDoc.querySelectorAll('#panel-overview .card .row') : [];
      const rowHair = diskRows.length && diskWin
        ? diskWin.getComputedStyle(diskRows[0]).borderTopWidth : '';
      const diskActions = diskDoc ? diskDoc.querySelectorAll('#actions button') : [];
      let checkToggles = false;
      if (diskChecks.length === 2 && diskDoc) {
        const legend = diskDoc.querySelector('.pie-legend');
        diskChecks[0].click();
        checkToggles = !!legend && legend.classList.contains('hide-shares');
        diskChecks[0].click();
        checkToggles = checkToggles && !!legend && !legend.classList.contains('hide-shares');
      }
      const diskOk = !!diskEl && !!diskIco && diskIco.getAttribute('width') === '32' &&
                     diskLines.length === 2 && donutOk &&
                     diskChecks.length === 2 && diskChecks[0].checked && diskChecks[1].checked &&
                     checkToggles && diskRows.length >= 4 && rowHair === '1px' &&
                     diskActions.length === 3 &&
                     [...diskActions].map(b => b.id).join(',') === 'btn-ok,btn-cancel,btn-apply';
      const iframeWin = propsFrame && propsFrame.contentWindow;
      const seen = [];
      if (iframeWin) iframeWin.addEventListener('message', e => {
        if (e.origin !== w().location.origin) return;
        if (!e.data || typeof e.data !== 'object') return;
        if (e.data.type === 'profile-context' || e.data.type === 'profile-tab') {
          seen.push({ type: e.data.type, theme: e.data.theme, lang: e.data.lang, tab: e.data.tab, embedded: e.data.embedded });
        }
      });
      const parentTitle = () => (q('#props-title') || {}).textContent.trim();
      const iframeLangIs = value => !!(propsFrame.contentDocument &&
        propsFrame.contentDocument.documentElement.lang === value);
      const aboutIsSelected = () => {
        const fdoc = propsFrame.contentDocument;
        if (!fdoc) return false;
        const tab = fdoc.getElementById('tab-about');
        const panel = fdoc.getElementById('panel-about');
        return !!tab && tab.getAttribute('aria-selected') === 'true' && !!panel && !panel.hidden;
      };
      const tabOrientation = () => {
        const strip = propsFrame.contentDocument && propsFrame.contentDocument.querySelector('.tabs');
        return strip ? strip.getAttribute('aria-orientation') : null;
      };
      const closeGlyph = () => {
        const span = propsClose && propsClose.querySelector('[aria-hidden="true"]');
        return span ? span.textContent.trim() : '';
      };
      const titleEn = parentTitle();
      const glyphEn = closeGlyph();
      const labelEn = propsClose && propsClose.getAttribute('aria-label');
      await setLang('fr');
      const langFrUpdated = await waitFor(() => iframeLangIs('fr') &&
        (propsFrame.contentDocument.querySelector('#tab-system span') || {}).textContent === 'Général');
      const titleFr = parentTitle();
      const glyphFr = closeGlyph();
      const labelFr = propsClose && propsClose.getAttribute('aria-label');
      await setLang('en');
      const langEnUpdated = await waitFor(() => iframeLangIs('en') &&
        (propsFrame.contentDocument.querySelector('#tab-system span') || {}).textContent === 'General');
      const contextSeen = seen.some(c => c.type === 'profile-context' && c.theme === 'xp' &&
                                         c.lang === 'fr' && c.embedded === true) &&
                          seen.some(c => c.type === 'profile-context' && c.theme === 'xp' &&
                                         c.lang === 'en' && c.embedded === true);
      /* A language or theme change retransmits the context without tab: nothing to reset. */
      const retransmitNoTab = seen.filter(c => c.type === 'profile-context').every(c => c.tab === undefined);
      const titleLocalized = titleEn === 'System Properties' && titleFr === 'Propriétés du système';
      const glyphOk = glyphEn === '×' && glyphFr === '×' && labelEn === 'Close' && labelFr === 'Fermer' &&
                      propsClose.textContent.trim() === '×';
      /* AT-UNLOCK-1: the sheet carries no lock control any more. No element
         whose id ends in -lock, no data-locked attribute, no state class, and
         the title bar advertises the move cursor from the start, so the first
         drag moves the sheet with no click on a control before it. */
      const noLock = !q('#props-lock') && !q('[data-locked]') && !q('.is-locked') &&
                     !q('.props-lock-ico') &&
                     qa('[id$="-lock"], [aria-checked][id*="lock"]').length === 0 &&
                     !propsPanel.classList.contains('is-unlocked') &&
                     w().getComputedStyle(propsDrag).cursor === 'move';
      const beforeDrag = propsPanel.getBoundingClientRect();
      propsDrag.dispatchEvent(new (w().PointerEvent)('pointerdown', { clientX: beforeDrag.left + 40, clientY: beforeDrag.top + 12, pointerId: 2, bubbles: true }));
      w().dispatchEvent(new (w().PointerEvent)('pointermove', { clientX: beforeDrag.left + 80, clientY: beforeDrag.top + 32, pointerId: 2, bubbles: true }));
      w().dispatchEvent(new (w().PointerEvent)('pointerup', { clientX: beforeDrag.left + 80, clientY: beforeDrag.top + 32, pointerId: 2, bubbles: true }));
      const afterDrag = propsPanel.getBoundingClientRect();
      const dragged = propsPanel.classList.contains('is-moved') &&
                      Math.round(afterDrag.left) - Math.round(beforeDrag.left) === 40 &&
                      Math.round(afterDrag.top) - Math.round(beforeDrag.top) === 20;
      const viewW = w().document.documentElement.clientWidth;
      const viewH = w().document.documentElement.clientHeight;
      propsDrag.dispatchEvent(new (w().PointerEvent)('pointerdown', { clientX: afterDrag.left + 40, clientY: afterDrag.top + 12, pointerId: 3, bubbles: true }));
      w().dispatchEvent(new (w().PointerEvent)('pointermove', { clientX: viewW + 500, clientY: viewH + 500, pointerId: 3, bubbles: true }));
      w().dispatchEvent(new (w().PointerEvent)('pointerup', { clientX: viewW + 500, clientY: viewH + 500, pointerId: 3, bubbles: true }));
      const clamped = propsPanel.getBoundingClientRect().right <= viewW + 1 &&
                      propsPanel.getBoundingClientRect().bottom <= viewH + 1;
      /* Still movable, and still without any control to click first. */
      const beforeAgain = propsPanel.getBoundingClientRect();
      propsDrag.dispatchEvent(new (w().PointerEvent)('pointerdown', { clientX: beforeAgain.left + 40, clientY: beforeAgain.top + 12, pointerId: 4, bubbles: true }));
      w().dispatchEvent(new (w().PointerEvent)('pointermove', { clientX: beforeAgain.left + 10, clientY: beforeAgain.top + 12, pointerId: 4, bubbles: true }));
      w().dispatchEvent(new (w().PointerEvent)('pointerup', { clientX: beforeAgain.left + 10, clientY: beforeAgain.top + 12, pointerId: 4, bubbles: true }));
      const afterAgain = propsPanel.getBoundingClientRect();
      const dragAgain = Math.round(afterAgain.left) - Math.round(beforeAgain.left) === -30 &&
                        Math.round(afterAgain.top) - Math.round(beforeAgain.top) === 0;
      const iframeDoc = propsFrame.contentDocument;
      const innerFocus = iframeDoc && iframeDoc.querySelector('button, a');
      if (innerFocus) innerFocus.focus();
      if (iframeDoc) iframeDoc.dispatchEvent(new (w().KeyboardEvent)('keydown', { key: 'Escape', bubbles: true }));
      const escapeClosed = await waitFor(() => hidden(propsPanel));
      const focusRestored = !!(d().activeElement && !d().activeElement.closest('[hidden]') &&
                               d().activeElement.getClientRects().length > 0);
      d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 170, clientY: 170, bubbles: true, cancelable: true }));
      await waitFor(() => visible(q('#xp-menu')));
      click('#xp-menu [data-action="properties"]');
      await waitFor(() => visible(propsPanel));
      /* One title bar only: the parent panel owns it, the embedded frame hides its own. */
      const iframeTitleHidden = await waitFor(() => {
        const fdoc = propsFrame.contentDocument;
        const bar = fdoc && fdoc.querySelector('.titlebar');
        return !!bar && iframeWin.getComputedStyle(bar).display === 'none';
      });
      const singleTitle = qa('.props-title').filter(visible).length === 1 && iframeTitleHidden;
      const noInnerLang = !!propsFrame.contentDocument &&
        !propsFrame.contentDocument.querySelector('.lang-switch, [data-lang], #lang-en, #lang-fr');
      /* AT-STARTMENU-3-STATS: the bar of the sheet carries the wallpaper flag
         alone, img/xp/windows-xp-flag.svg, the asset the Start button already
         uses. The wordmark of img/xp/windows-xp-logo.svg used to land in this
         16px box, where its lettering was unreadable. The frame is embedded
         here and the embedded sheet hides its own bar, so the probe lifts that
         flag for the length of one read, measures, then puts it back. A src
         that still lands on windows-xp-logo.svg fails on the src alone, and the
         box keeps the ratio of the asset so the four panes stay square. */
      const statBarImg = propsFrame.contentDocument &&
        propsFrame.contentDocument.querySelector('.tb-ico img');
      const statBarSrc = statBarImg
        ? new URL(statBarImg.getAttribute('src'), propsFrame.src || w().location.href).pathname : '';
      let statFlagW = 0;
      let statFlagH = 0;
      let statFlagRatio = null;
      if (statBarImg && propsFrame.contentDocument.documentElement) {
        const root = propsFrame.contentDocument.documentElement;
        const heldEmbed = root.getAttribute('data-embedded');
        root.removeAttribute('data-embedded');
        const box = statBarImg.getBoundingClientRect();
        statFlagW = box.width;
        statFlagH = box.height;
        statFlagRatio = statBarImg.naturalWidth > 0 && statBarImg.naturalHeight > 0
          ? statBarImg.naturalWidth / statBarImg.naturalHeight : null;
        if (heldEmbed) root.setAttribute('data-embedded', heldEmbed);
      }
      const statFlagOk = /\/img\/xp\/windows-xp-flag\.svg$/.test(statBarSrc) &&
                         statFlagH >= 15.5 && statFlagH <= 16.5 &&
                         statFlagW >= 17 && statFlagW <= 19.5 &&
                         (statFlagRatio === null ||
                          Math.abs(statFlagW / statFlagH - statFlagRatio) < 0.06);
      const statFlagLog = Math.round(statFlagW * 10) / 10 + 'x' +
                          Math.round(statFlagH * 10) / 10 +
                          '/' + (statFlagRatio === null
                            ? 'no-ratio' : Math.round(statFlagRatio * 100) / 100) +
                          '/' + (statBarSrc.split('/').pop() || 'none');
      click('#props-about');
      const aboutSelected = await waitFor(() => aboutIsSelected() &&
               seen.some(c => c.type === 'profile-tab' && c.tab === 'about'));
      /* The context retransmitted on a language or theme change carries no tab:
         the About tab opened with ? must stay selected. */
      await setLang('fr');
      const aboutAfterLangFr = await waitFor(() => aboutIsSelected() && iframeLangIs('fr'));
      await setLang('en');
      const aboutAfterLangEn = await waitFor(() => aboutIsSelected() && iframeLangIs('en'));
      /* Properties window and content follow the theme */
      const panelLook = () => {
        const bar = q('.props-bar');
        const cs = w().getComputedStyle(bar);
        const fdoc = propsFrame && propsFrame.contentDocument;
        const fwin = fdoc && fdoc.defaultView;
        return {
          bg: cs.backgroundColor,
          skin: cs.backgroundImage,
          font: cs.fontFamily,
          theme: fdoc && fdoc.documentElement ? fdoc.documentElement.getAttribute('data-theme') : null,
          frameBg: fdoc && fdoc.body && fwin ? fwin.getComputedStyle(fdoc.body).backgroundColor : null
        };
      };
      const pickTheme = async (value, frameTheme) => {
        const expected = frameTheme || value;
        d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 170, clientY: 170, bubbles: true, cancelable: true }));
        await waitFor(() => visible(q('#xp-menu')));
        click('#xp-theme-parent');
        await waitFor(() => visible(q('#xp-submenu')));
        click('#xp-submenu [data-theme-value="' + value + '"]');
        await waitFor(() => w().document.documentElement.getAttribute('data-theme') === value);
        /* stats.html knows the same three themes as the parent, so every one of
           them reaches the frame as itself and paints its own palette. AT-PROPS-2:
           the tab strip is one horizontal row in every theme. */
        const frameSettled = await waitFor(() => {
          const fdoc = propsFrame && propsFrame.contentDocument;
          const t = fdoc && fdoc.documentElement ? fdoc.documentElement.getAttribute('data-theme') : null;
          return t === expected;
        }, 1500);
        return { look: panelLook(), frameSettled };
      };
      /* AT-WINCHROME-1: one decorator, three windows. Computed style is read on
         the document window, the properties sheet and the Projects folder, so
         the closed windows count too: in every theme the three title bars,
         frames and caption buttons come from the same tokens. AT-PROJ-4: the
         preview pane #proj-detail is no longer a window, so it has no bar,
         frame or caption button to compare. */
      const chromeParity = () => {
        const cs = list => list.map(e => e ? w().getComputedStyle(e) : null);
        const same = (list, prop) => list.length > 0 &&
          list.every(c => c && list[0] && c[prop] === list[0][prop]);
        const bars = cs([q('.win .bar'), q('.props-bar'), q('.proj-bar')]);
        const frames = cs([q('.win'), q('#props-panel'), q('#proj-win')]);
        const caps = cs([q('.win .xp-controls button'), q('#props-close'),
                         q('#proj-close')]);
        return {
          bars: ['backgroundImage', 'backgroundColor', 'color', 'paddingTop',
                 'paddingBottom', 'paddingLeft', 'fontFamily', 'fontSize',
                 'fontWeight', 'borderBottomWidth', 'borderBottomColor']
            .every(p => same(bars, p)),
          frames: ['borderTopWidth', 'borderRightWidth', 'borderBottomWidth',
                   'borderLeftWidth', 'borderTopColor', 'borderLeftColor',
                   'borderTopLeftRadius', 'borderTopRightRadius', 'boxShadow']
            .every(p => same(frames, p)),
          caps: ['width', 'height', 'borderTopWidth', 'borderTopLeftRadius',
                 'fontSize', 'lineHeight']
            .every(p => same(caps, p))
        };
      };
      const xpChrome = chromeParity();
      const xpLook = panelLook();
      const kdePick = await pickTheme('kde3');
      const kdeChrome = chromeParity();
      const kdeLook = kdePick.look;
      const aboutAfterThemeKde = aboutIsSelected() && tabOrientation() === 'horizontal';
      const xpDarkPick = await pickTheme('xp-dark');
      const xpDarkLook = xpDarkPick.look;
      const xpPick = await pickTheme('xp');
      const aboutAfterThemeXp = xpPick.frameSettled && aboutIsSelected() && tabOrientation() === 'horizontal';
      const styleDiffers = xpLook.skin !== kdeLook.skin && xpLook.font !== kdeLook.font;
      const themeFollows = xpLook.theme === 'xp' && kdeLook.theme === 'kde3' &&
                           xpDarkLook.theme === 'xp-dark' && styleDiffers;
      /* The frame paints its own palette and no longer falls back to a neutral
         look it alone knew: #ece9d8 under XP, #d6d3ce under KDE 3, #181820
         under XP dark. */
      const framePalettes = xpLook.frameBg === 'rgb(236, 233, 216)' &&
                            kdeLook.frameBg === 'rgb(214, 211, 206)' &&
                            xpDarkLook.frameBg === 'rgb(24, 24, 32)';
      click('#props-close');
      const propsClosed = await waitFor(() => hidden(propsPanel));
      /* Opening the panel again starts on the first tab and says so in the context. */
      d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 170, clientY: 170, bubbles: true, cancelable: true }));
      await waitFor(() => visible(q('#xp-menu')));
      click('#xp-menu [data-action="properties"]');
      const propsReopened = await waitFor(() => visible(propsPanel));
      const openOnSystem = await waitFor(() => {
        const fdoc = propsFrame.contentDocument;
        const tab = fdoc && fdoc.getElementById('tab-system');
        const panel = fdoc && fdoc.getElementById('panel-system');
        return !!tab && tab.getAttribute('aria-selected') === 'true' && !!panel && !panel.hidden &&
               seen.some(c => c.type === 'profile-context' && c.tab === 'system' && c.embedded === true);
      });
      /* AT-PROPS-2: four tabs only, all on one row (same top edge) at 1370px. */
      const stripTabs = propsFrame.contentDocument ?
        [...propsFrame.contentDocument.querySelectorAll('[role="tab"]')] : [];
      const tabsOneRow = stripTabs.length === 4 &&
                         new Set(stripTabs.map(t => Math.round(t.getBoundingClientRect().top))).size === 1 &&
                         stripTabs.every(t => t.getBoundingClientRect().width > 0);
      click('#props-close');
      const propsClosedAgain = await waitFor(() => hidden(propsPanel));
      /* Theme change resets Minos / mode baguette */
      d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 160, clientY: 160, bubbles: true, cancelable: true }));
      await waitFor(() => visible(q('#xp-menu')));
      click('#xp-baguette');
      await waitFor(() => visible(minos) && baguette.getAttribute('aria-checked') === 'true');
      d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 160, clientY: 160, bubbles: true, cancelable: true }));
      await waitFor(() => visible(q('#xp-menu')));
      click('#xp-theme-parent');
      await waitFor(() => visible(q('#xp-submenu')));
      click('#xp-submenu [data-theme-value="kde3"]');
      const themeHidMinos = await waitFor(() => hidden(minos) && baguette.getAttribute('aria-checked') === 'false' &&
                                                !minos.classList.contains('is-petted') && !minos.classList.contains('is-sitting'));
      d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 160, clientY: 160, bubbles: true, cancelable: true }));
      await waitFor(() => visible(q('#xp-menu')));
      click('#xp-theme-parent');
      await waitFor(() => visible(q('#xp-submenu')));
      click('#xp-submenu [data-theme-value="xp"]');
      /* Once per session: reopening mode baguette does not bring the prompt back. */
      click('#xp-baguette');
      await sleep(400);
      const assistantOnce = hidden(q('#minos-assistant')) &&
                            q('#xp-baguette').getAttribute('aria-checked') === 'true';
      /* AT-ABOUT-2: the Help cascade and the About box it opens. One cascade,
         one row, one window: the row is the third submenu of the menu and
         cascades to the right of its parent item, the box that follows is a
         dialog of the shared decorator with the build of data/build-info.json,
         the static stack, the credits and the three public links, one header
         per theme, and it closes on Escape and on its own X while giving the
         focus back to the page. */
      const aboutPunct = /[\u2014\u2013\u2026\u201C\u201D\u2018\u2019\u00AB\u00BB]/;
      const aboutLang = d().documentElement.lang === 'fr' ? 'fr' : 'en';
      d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 200, clientY: 200, bubbles: true, cancelable: true }));
      await waitFor(() => visible(q('#xp-menu')));
      const helpRow = q('#xp-help-parent');
      const helpReached = !!helpRow && visible(helpRow) &&
                          helpRow.getAttribute('aria-haspopup') === 'menu' &&
                          helpRow.getAttribute('aria-expanded') === 'false';
      click('#xp-help-parent');
      const helpOpen = await waitFor(() => visible(q('#xp-help-submenu')));
      const helpAnchor = helpRow.getBoundingClientRect();
      const helpBox = q('#xp-help-submenu').getBoundingClientRect();
      const helpCascade = helpOpen && helpBox.left >= helpAnchor.right - 3 &&
                          Math.abs(helpBox.top - helpAnchor.top) <= 4;
      const aboutWin = q('#about-win');
      click('#xp-about');
      const aboutShown = await waitFor(() => visible(aboutWin), 900);
      const aboutMenuGone = hidden(q('#xp-menu')) && hidden(q('#xp-help-submenu'));
      const aboutBuildInfo = await (await w().fetch('/data/build-info.json', { cache: 'no-store' })).json();
      const aboutText = aboutWin.textContent.replace(/\s+/g, ' ');
      const aboutRows = qa('#about-win .about-row');
      const aboutRowOf = key => {
        const row = aboutRows.find(r => {
          const dt = r.querySelector('dt');
          return !!dt && (dt.dataset[aboutLang] || '').toLowerCase().indexOf(key) >= 0;
        });
        return row ? row.querySelector('dd').textContent.replace(/\s+/g, ' ').trim() : '';
      };
      const aboutStack = aboutRowOf('stack');
      const aboutCredits = aboutRowOf(aboutLang === 'fr' ? 'crédits' : 'credits');
      const aboutAria = aboutWin.getAttribute('role') === 'dialog' &&
                        aboutWin.getAttribute('aria-labelledby') === 'about-title' &&
                        /^(À propos|About)$/.test(q('#about-title').textContent.trim()) &&
                        (q('#about-win .about-v-name') || {}).textContent.trim() === 'Alexandre Tostivint';
      const aboutBuildOk = q('#about-build').textContent.trim() === String(aboutBuildInfo.build).trim() &&
                           q('#about-date').textContent.trim() === String(aboutBuildInfo.date).trim();
      const aboutStackOk = /GitHub Pages/.test(aboutStack) && /build/.test(aboutStack) &&
                           /HTML, CSS/.test(aboutStack);
      const aboutCreditsOk = /Alexandre Tostivint/.test(aboutCredits);
      const aboutLinks = qa('#about-win .about-links a').map(a => {
        const u = new URL(a.href, w().location.href);
        return u.origin + u.pathname;
      });
      const aboutLinksOk = aboutLinks.join(',') === 'https://alexandre.tostivint.bzh/,' +
        'https://github.com/atostivint/agent-profile,https://cv.alexandre.tostivint.bzh/resume.pdf';
      const aboutPunctOk = !aboutPunct.test(aboutText) &&
                           !aboutPunct.test(q('#xp-help-submenu').textContent) &&
                           !aboutPunct.test(q('#xp-help-parent').textContent);
      /* One header per theme: css shows the one the theme draws, so the box is
         a winver banner in the two XP themes, the About Konqueror block in
         KDE 3.5 and the festive heading under the Christmas theme. */
      const aboutVariants = () => qa('#about-win .about-v')
        .filter(el => visible(el))
        .map(el => el.className.replace('about-v ', ''));
      const aboutSeen = {};
      for (const t of ['xp', 'xp-dark', 'kde3', 'xmas']) {
        w().Profile.theme.apply(t);
        await sleep(80);
        aboutSeen[t] = aboutVariants().join(',');
      }
      w().Profile.theme.apply('xp');
      await sleep(80);
      const aboutThemes = aboutSeen.xp === 'about-v-xp' && aboutSeen['xp-dark'] === 'about-v-xp' &&
                          aboutSeen.kde3 === 'about-v-kde3' && aboutSeen.xmas === 'about-v-xmas' &&
                          aboutVariants().join(',') === 'about-v-xp';
      /* Same decorator as the other windows: same bar, same caption colours,
         same frame, read on the closed System Properties panel. */
      const aboutBarCs = w().getComputedStyle(q('#about-drag'));
      const aboutPropsCs = w().getComputedStyle(q('#props-panel .props-bar'));
      const aboutFrameCs = w().getComputedStyle(aboutWin);
      const aboutPropsFrameCs = w().getComputedStyle(q('#props-panel'));
      const aboutDecor = aboutBarCs.backgroundImage === aboutPropsCs.backgroundImage &&
                         aboutBarCs.color === aboutPropsCs.color &&
                         aboutFrameCs.borderTopColor === aboutPropsFrameCs.borderTopColor;
      const zAbout = parseInt(w().getComputedStyle(aboutWin).zIndex, 10);
      const zMenuBox = parseInt(w().getComputedStyle(q('#xp-menu')).zIndex, 10);
      const zProjects = parseInt(w().getComputedStyle(q('#proj-win')).zIndex, 10);
      const zPropsBox = parseInt(w().getComputedStyle(q('#props-panel')).zIndex, 10);
      const aboutStackOrder = zAbout > zMenuBox && zAbout < zProjects && zAbout < zPropsBox;
      const aboutBefore = aboutWin.getBoundingClientRect();
      const aboutDragBar = q('#about-drag');
      const aboutPointer = (type, x, y) => aboutDragBar.dispatchEvent(new (w().PointerEvent)(type, {
        bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', isPrimary: true,
        clientX: x, clientY: y
      }));
      aboutPointer('pointerdown', aboutBefore.left + 60, aboutBefore.top + 12);
      aboutPointer('pointermove', aboutBefore.left + 100, aboutBefore.top + 42);
      aboutPointer('pointerup', aboutBefore.left + 100, aboutBefore.top + 42);
      const aboutAfter = aboutWin.getBoundingClientRect();
      const aboutDragged = Math.round(aboutAfter.left - aboutBefore.left) === 40 &&
                           Math.round(aboutAfter.top - aboutBefore.top) === 30;
      const aboutFocusIn = aboutWin.contains(d().activeElement);
      d().dispatchEvent(new (w().KeyboardEvent)('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      const aboutEscClosed = await waitFor(() => hidden(aboutWin), 900);
      const aboutReturned = d().activeElement;
      const aboutFocusBack = !!aboutReturned && !aboutWin.contains(aboutReturned) && visible(aboutReturned);
      d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 210, clientY: 210, bubbles: true, cancelable: true }));
      await waitFor(() => visible(q('#xp-menu')));
      click('#xp-help-parent');
      await waitFor(() => visible(q('#xp-help-submenu')));
      click('#xp-about');
      const aboutReopened = await waitFor(() => visible(aboutWin), 900);
      click('#about-close');
      const aboutXClosed = await waitFor(() => hidden(aboutWin), 900);
      const aboutBoxOk = helpReached && helpOpen && helpCascade && aboutShown && aboutMenuGone &&
                         aboutAria && aboutBuildOk && aboutStackOk && aboutCreditsOk &&
                         aboutLinksOk && aboutPunctOk && aboutThemes && aboutDecor &&
                         aboutStackOrder && aboutDragged && aboutFocusIn && aboutEscClosed &&
                         aboutFocusBack && aboutReopened && aboutXClosed;
      const ok = langReset && menuOpen && inMenu && shown && hiddenAgain && subOpen && subClosed && menuClosed &&
                 sameLabel && startsHidden && sprite && framesExact && keyboardReached &&
                 clickable && petted && unpetted && keyPetted &&
                 menuReopened && openwithOpen && openwithClosed && openwithCascade &&
                 openwithLabels.join('|') === 'GitHub Copilot|Visual Studio Code|Adobe Acrobat Reader|Mail' &&
                 options.length === 4 && options.join(',') === 'xp,xp-dark,kde3,xmas' &&
                 cascadeRight && cascadeAligned && parentKept &&
                 icoAll && icoDistinct && icoServed && icoNoBorder && icoPainted &&
                 propsOpen && frameLoaded && glyphOk && noLock && dragged &&
                 clamped && dragAgain && escapeClosed && focusRestored && propsClosed &&
                 singleTitle && statFlagOk && titleLocalized && langFrUpdated && langEnUpdated && contextSeen &&
                 retransmitNoTab && aboutSelected && noInnerLang &&
                 aboutAfterLangFr && aboutAfterLangEn &&
                 aboutAfterThemeKde && kdePick.frameSettled && aboutAfterThemeXp &&
                 propsReopened && openOnSystem && tabsOneRow && propsClosedAgain &&
                 themeFollows && framePalettes && themeHidMinos &&
                 assistantStartsHidden && assistantOutsideXp && assistantShown && assistantLook &&
                 radioKeyboard && petAnchored &&
                 suggestMissions && suggestProjects && suggestContact && assistantClosed && assistantOnce &&
                 focusKept && focusReturned && aboutBoxOk;
      return { ok, detail: 'langReset=' + langReset + ', open=' + menuOpen + '/' + subOpen + ', closed=' + subClosed + '/' +
                          menuClosed + ', baguette=' + inMenu + '/' + shown + '/' + hiddenAgain +
                          ', pet=' + clickable + '/' + petted + '/' + unpetted + '/' + keyPetted +
                          ', sprite=' + sprite + ', frames=' + framesExact + ' (' + Math.round(mw) + 'px)' +
                          ', keyboard=' + keyboardReached + ', openwith=' + openwithOpen + '/' + openwithClosed +
                          ', cascade=' + [openwithCascade, cascadeRight, cascadeAligned, parentKept].join('/') +
                          ', box=' + [menuBoxOpenwith.left, menuBoxOpenwith.right, openwithItem.top, openwithBox.left,
                            openwithBox.top, openwithBox.right, menuBox.left, menuBox.right, themeItem.top,
                            subBox.left, subBox.top, subBox.right, w().innerWidth, w().innerHeight].map(Math.round).join(',') +
                          ', ico=' + [icoAll, icoDistinct, icoServedCount, icoNoBorder, icoPainted].join('/') +
                          ', props=' + propsOpen + '/' + frameLoaded + '/' + glyphOk + '/' + noLock + '/' + dragged +
                          '/' + clamped + '/' + dragAgain + '/' + escapeClosed + '/' + focusRestored + '/' + propsClosed +
                          ', chrome=' + singleTitle + '/' + titleEn + '>' + titleFr +
                          ', statFlag=' + statFlagOk + ' [' + statFlagLog + ']' +
                          ', langctx=' + langFrUpdated + '/' + langEnUpdated + '/' + contextSeen +
                          ', about=' + aboutSelected + '/' + aboutAfterLangFr + '/' + aboutAfterLangEn +
                          '/' + aboutAfterThemeKde + '/' + aboutAfterThemeXp +
                          ', reopen=' + propsReopened + '/' + openOnSystem + '/' + tabsOneRow + '(' + stripTabs.length + ')' + '/' + propsClosedAgain +
                          ', noTab=' + retransmitNoTab + ', innerLang=' + noInnerLang +
                          ', theme=' + themeFollows + ' [' + xpLook.theme + '/' + kdeLook.theme + '/' + xpDarkLook.theme + ' ' + styleDiffers + ']' +
                          ', framePalettes=' + framePalettes + ' [' + [xpLook.frameBg, kdeLook.frameBg, xpDarkLook.frameBg].join('/') + ']' +
                          ', themeReset=' + themeHidMinos +
                          ', assistant=' + assistantStartsHidden + '/' + assistantOutsideXp + '/' + assistantShown +
                          '/' + assistantLook + '/' + suggestMissions + '/' + suggestProjects + '/' + suggestContact +
                          '/' + assistantClosed + '/' + assistantOnce +
                          ', bubble=' + Math.round(bubbleRect.width) + 'x' + Math.round(bubbleRect.height) +
                          ', radios=' + radioKeyboard + ' [' + radios.map(r => r.textContent.trim() + ':' +
                            r.getAttribute('aria-checked')).join(',') + ']' +
                          ', anchor=' + petAnchored + ' (' +
                            Math.round(anchoredBubble.left) + ',' + Math.round(anchoredBubble.top) + ' ' +
                            Math.round(anchoredBubble.width) + 'x' + Math.round(anchoredBubble.height) +
                            ' over pet ' + Math.round(petRect.left) + ',' + Math.round(petRect.top) + ')' +
                          ', aboutBox=' + aboutBoxOk + ' [' + aboutShown + '/' + aboutThemes + '/' +
                            aboutDecor + '/' + aboutStackOrder + '/' + aboutDragged + '/' +
                            aboutEscClosed + '/' + aboutXClosed + '/' + aboutBuildOk + '/' +
                            aboutStackOk + '/' + aboutCreditsOk + '/' + aboutLinksOk + '/' +
                            aboutPunctOk + '/' + aboutMenuGone + '/' + aboutFocusBack + ' ' +
                            aboutSeen.xp + '|' + aboutSeen['xp-dark'] + '|' + aboutSeen.kde3 + '|' +
                            aboutSeen.xmas + ' z=' + zAbout + ']' +
                          ', focus=' + focusKept + '/' + focusReturned +
                          '(' + (returnedTo && (returnedTo.id || returnedTo.tagName)) + ')' +
                          ', options=' + options.join(',') };
    }],
);
