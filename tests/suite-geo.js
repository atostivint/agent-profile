/* Geometry suite: the widths and the layering the shell has to keep, measured
   on the page itself rather than on the rule that is supposed to produce
   them. The IE toolbar stays one row of chrome with the find field on it, the
   Recycle Bin never sits under a window, the desktop furniture always paints
   below the windows, the taskbar of AT-STARTMENU-1 keeps its line between the
   desktop and the windows with its Start menu on demand, and none of the
   widths under test carries a horizontal overflow. The five checks share one
   entry because the harness runs exactly ten named tests; each case reports
   itself in the detail string. */
window.__TESTS.push(
    ['geometry_guards', async () => {
      await setTheme('xp');
      const theme0 = w().document.documentElement.dataset.theme;
      const lang0 = w().document.documentElement.lang;
      /* The frame draws a 1 px border around the page, so the page is that
         much narrower than the box: the width under test is handed to the
         page, the way the watermark test does it, not to the frame. */
      const frameChrome = frame.offsetWidth - w().innerWidth;
      const viewAt = async width => {
        frame.style.width = (width + frameChrome) + 'px';
        await sleep(240);
        return w().innerWidth;
      };
      const box = el => {
        const r = el.getBoundingClientRect();
        return { left: r.left, top: r.top, right: r.right, bottom: r.bottom,
                 width: r.width, height: r.height };
      };
      const overlap = (a, b) => !!a && !!b &&
        a.left < b.right - 1 && b.left < a.right - 1 &&
        a.top < b.bottom - 1 && b.top < a.bottom - 1;

      /* 1 and 4: the toolbar row and the page width, at 1370 px and at 390 px,
         in French and in English. The six buttons and the find field sit on
         one row: their boxes share a single band one button tall, the field
         starts after the last button, and the toolbar itself is one button
         tall, so the field can never open a second row under the navigation.
         Under 600 px the row scrolls sideways instead of wrapping, so the
         same band holds and only the frame scrolls. The width check reads the
         box the page actually scrolls, document.scrollingElement: nothing may
         stick out sideways at either width. */
      const rowOk = [];
      const fieldOk = [];
      const widthOk = [];
      const log = [];
      for (const lang of [lang0, lang0 === 'fr' ? 'en' : 'fr']) {
        await setLang(lang);
        for (const width of [1370, 390]) {
          const inner = await viewAt(width);
          const bar = q('.xp-toolbar');
          const barBox = box(bar);
          const buttons = qa('.xp-toolbar button');
          const field = q('#xp-search');
          const boxes = [...buttons, field].filter(Boolean).map(box);
          const top = Math.min(...boxes.map(b => b.top));
          const bottom = Math.max(...boxes.map(b => b.bottom));
          const tallest = Math.max(...boxes.map(b => b.height));
          const band = Math.round(bottom - top);
          const lastBtn = buttons.length ? box(buttons[buttons.length - 1]) : null;
          const fieldBox = field ? box(field) : null;
          const fieldInRow = !!lastBtn && !!fieldBox && fieldBox.left >= lastBtn.right - 1 &&
                             fieldBox.top >= barBox.top - 1 && fieldBox.bottom <= barBox.bottom + 1;
          const oneRow = boxes.length === 7 && band <= tallest + 8 &&
                         w().getComputedStyle(bar).flexWrap === 'nowrap' &&
                         bar.clientHeight <= tallest + 8 &&
                         boxes.every(b => b.top >= barBox.top - 1 && b.bottom <= barBox.bottom + 1);
          rowOk.push(oneRow);
          fieldOk.push(fieldInRow);
          const scroll = d().scrollingElement || d().documentElement;
          widthOk.push(scroll.scrollWidth <= w().innerWidth + 1);
          log.push(lang + '@' + inner + ':' + oneRow + '/' + fieldInRow + '/' +
                   Math.round(bar.clientHeight) + '/' + band + '/' + scroll.scrollWidth);
        }
      }
      await setLang(lang0);
      await viewAt(1370);

      /* 2: the Recycle Bin keeps the desktop to itself. None of the three
         windows of the shell covers it, and it stays whole inside the
         viewport at 1370 px. */
      const trash = q('#desk-trash');
      const trashBox = visible(trash) ? box(trash) : null;
      const mainBox = box(q('.win'));
      click('#desk-projets');
      const projShown = await waitFor(() => visible(q('#proj-win')), 1200);
      const projBox = projShown ? box(q('#proj-win')) : null;
      click('#desk-props');
      const propsShown = await waitFor(() => visible(q('#props-panel')), 2000);
      const propsBox = propsShown ? box(q('#props-panel')) : null;
      const trashInside = !!trashBox && trashBox.left >= 0 &&
                          trashBox.right <= w().innerWidth + 1 &&
                          trashBox.top >= 0 && trashBox.bottom <= w().innerHeight + 1;
      const trashFree = !!trashBox && !overlap(trashBox, mainBox) &&
                        !overlap(trashBox, projBox) && !overlap(trashBox, propsBox);

      /* 3: the desktop furniture stays below the windows. The shortcuts strip
         and the Recycle Bin read 1, a dragged icon 2, the main window 10, and
         the two floating windows of the XP shell paint above it. The numbers
         are read from the computed style of the live boxes, so a shortcut
         that climbed over a caption bar fails here even if it looks right. */
      const zIndexOf = sel => {
        const el = q(sel);
        const value = el ? w().getComputedStyle(el).zIndex : 'auto';
        return value === 'auto' || value === '' ? null : parseInt(value, 10);
      };
      const icon = q('#desk .desk-item');
      const floated = !!icon && !icon.classList.contains('is-floating');
      if (floated) icon.classList.add('is-floating');
      await sleep(60);
      const zDesk = zIndexOf('#desk');
      const zIcon = zIndexOf('#desk .desk-item');
      const zTrash = zIndexOf('#desk-trash');
      const zWin = zIndexOf('.win');
      const zProj = zIndexOf('#proj-win');
      const zProps = zIndexOf('#props-panel');
      if (floated) icon.classList.remove('is-floating');
      await sleep(60);
      const zOk = zDesk === 1 && zTrash === 1 && zIcon === 2 && zWin === 10 &&
                  zDesk < zWin && zTrash < zWin && zIcon < zWin &&
                  !!zProj && zProj > zWin && !!zProps && zProps > zWin;

      click('#proj-close');
      click('#props-close');
      const closed = await waitFor(() => hidden(q('#proj-win')) && hidden(q('#props-panel')), 900);

      /* 4: the taskbar (AT-STARTMENU-1). One line of chrome at the bottom of
         the screen above 600 px: it holds the minimized windows dock that
         AT-MINIMIZE-1 used to pin to the corner, it paints above the desktop
         furniture and below the windows, and the Start menu opens from it and
         closes on Escape. Under 600 px the bar is gone, so the phone layout
         keeps the whole viewport, and the bar comes back at 1370 px. The
         eight rows of the menu are counted too: seven real actions and the
         theme disclosure, no Run box and no empty row. */
      const zBar = zIndexOf('#tb');
      const barDesktop = visible(q('#tb'));
      const barAboveDesk = !!zBar && zBar < zWin;
      const barBox = q('#tb').getBoundingClientRect();
      /* AT-STARTMENU-3: the Start button carries the wallpaper flag alone. The
         img points at img/xp/windows-xp-flag.svg, draws 16 to 18 px high, and
         its box keeps the ratio of the asset, so neither the wordmark nor a
         squashed pane can come back into the button. A src that still lands on
         windows-xp-logo.svg fails here even if the button looks small. */
      const flag = q('#tb-start .tb-start-flag');
      const flagBox = flag ? flag.getBoundingClientRect() : null;
      const flagSrc = flag ? new URL(flag.getAttribute('src'), w().location.href).pathname : '';
      const flagH = flagBox ? flagBox.height : 0;
      const flagW = flagBox ? flagBox.width : 0;
      const flagRatio = flag && flag.naturalWidth > 0 && flag.naturalHeight > 0
        ? flag.naturalWidth / flag.naturalHeight : null;
      const flagOk = visible(flag) && flagH >= 16 && flagH <= 18 &&
                     flagW >= 17 && flagW <= 21 &&
                     /\/img\/xp\/windows-xp-flag\.svg$/.test(flagSrc) &&
                     (flagRatio === null || Math.abs(flagW / flagH - flagRatio) < 0.05);
      const flagLog = Math.round(flagW * 10) / 10 + 'x' + Math.round(flagH * 10) / 10 +
                      '/' + (flagRatio === null ? 'no-ratio' : Math.round(flagRatio * 100) / 100) +
                      '/' + flagSrc.split('/').pop();
      /* The minimized window of AT-MINIMIZE-3 keeps its own place, right
         aligned above the desktop corner, and it clears this bar instead of
         hiding under it: one mini-bar, its bottom edge above the top edge of
         the bar, and the same window back on the desktop once it is clicked. */
      click('.win [data-window="min"]');
      const minShown = await waitFor(() => !!q('#min-dock .min-bar'), 900);
      const minBarBox = minShown ? q('#min-dock .min-bar').getBoundingClientRect() : null;
      const dockClearsBar = !!minBarBox && minBarBox.bottom <= barBox.top + 1 &&
                            minBarBox.bottom <= w().innerHeight - 40 &&
                            minBarBox.right <= w().innerWidth + 1;
      click('#min-dock .min-bar');
      const minRestored = await waitFor(() => hidden(q('#min-dock')) && visible(q('.win')), 900);
      click('#tb-start');
      const menuShown = await waitFor(() => visible(q('#tb-menu')) &&
                                      q('#tb-start').getAttribute('aria-expanded') === 'true', 900);
      const menuRows = qa('#tb-menu [role="menuitem"]').length;
      q('#tb-menu').dispatchEvent(new (w().KeyboardEvent)('keydown',
        { key: 'Escape', bubbles: true, cancelable: true }));
      const menuHidden = await waitFor(() => hidden(q('#tb-menu')) &&
                                       q('#tb-start').getAttribute('aria-expanded') === 'false', 900);
      await viewAt(390);
      const barMobile = hidden(q('#tb'));
      await viewAt(1370);
      const barBack = visible(q('#tb'));
      const taskbarOk = barDesktop && barMobile && barBack && barAboveDesk &&
                        dockClearsBar && minRestored && flagOk &&
                        menuShown && menuHidden && menuRows === 8;

      frame.style.width = '';
      await sleep(160);
      await setTheme(theme0);
      await setLang(lang0);
      const ok = rowOk.every(Boolean) && fieldOk.every(Boolean) && widthOk.every(Boolean) &&
                 projShown && propsShown && trashInside && trashFree && zOk && closed &&
                 taskbarOk;
      return { ok, detail: 'toolbar=' + log.join(',') +
                          ', trash=' + trashInside + '/' + trashFree +
                          '/' + (trashBox ? Math.round(trashBox.left) + ',' + Math.round(trashBox.top) : 'none') +
                          ', windows=' + projShown + '/' + propsShown + '/' + closed +
                          ', z=' + zOk + ' [desk=' + zDesk + ', icon=' + zIcon +
                          ', trash=' + zTrash + ', win=' + zWin +
                          ', proj=' + zProj + ', props=' + zProps + ']' +
                          ', bar=' + taskbarOk + ' [at1370=' + barDesktop +
                          ', at390=' + barMobile + ', back=' + barBack +
                          ', z=' + zBar + '<' + zWin +
                          ', min=' + minShown + '/' + minRestored +
                          ', dock=' + dockClearsBar +
                          ', flag=' + flagOk + ' (' + flagLog + ')' +
                          ', open=' + menuShown + '/' + menuRows +
                          ', closed=' + menuHidden + ']' };
    }],
);
