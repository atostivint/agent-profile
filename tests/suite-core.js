/* Core suite: the homepage chrome, the removals, the machine readable
   metadata, the quicklinks, the WebMCP handshake and the watermark. The
   entries keep the order of the single array this file replaces, so the
   runner reports the same sequence as before. */
window.__TESTS.push(
    ['chrome_and_removals', async () => {
      /* No stored preference: Christmas is the opening theme since
         AT-XMAS-DEFAULT-1, the four menu options are still offered, the
         Christmas row is the checked one, and the wallpaper of that theme is
         the pure CSS night sky, so a first visit requests no image for the
         desktop at all. */
      await reloadWithoutTheme();
      const noPrefTheme = w().document.documentElement.dataset.theme;
      const noPrefScheme = (q('meta[name="color-scheme"]') || {}).content;
      const noPrefOptions = qa('#xp-submenu [data-theme-value]').map(b => b.dataset.themeValue);
      const noPrefChecked = qa('#xp-submenu [data-theme-value="xmas"]')[0];
      const noPrefCheckedOk = !!noPrefChecked && noPrefChecked.getAttribute('aria-checked') === 'true' &&
                              qa('#xp-submenu [data-theme-value]')
                                .filter(b => b.dataset.themeValue !== 'xmas')
                                .every(b => b.getAttribute('aria-checked') === 'false');
      /* The opening wallpaper: four star tiles of 240 px and three glows over
         one linear gradient, all of them gradients, fixed like the picture of
         the other themes, and no url() anywhere in the stack. */
      const bodyCs = w().getComputedStyle(d().body);
      const sky = bodyCs.backgroundImage;
      const skyTiles = bodyCs.backgroundSize.split(',').map(s => s.trim());
      const wallpaperOk = sky.indexOf('radial-gradient') >= 0 &&
                           sky.indexOf('rgb(10, 27, 49)') >= 0 &&
                           sky.indexOf('rgb(18, 40, 64)') >= 0 &&
                           sky.indexOf('url(') < 0 &&
                           bodyCs.backgroundColor === 'rgb(5, 13, 26)' &&
                           skyTiles.length === 8 &&
                           skyTiles.slice(0, 4).every(s => s === '240px 240px') &&
                           skyTiles.slice(4).every(s => s === 'cover') &&
                           bodyCs.backgroundAttachment.indexOf('fixed') === 0 &&
                           bodyCs.backgroundPosition.indexOf('50% 50%') === 0;
      /* A stored choice is honoured, so the fallback never overwrites it; the
         XP dark theme also asks the browser chrome for a dark scheme. */
      await setTheme('xp-dark');
      const xpDarkKept = w().document.documentElement.dataset.theme === 'xp-dark' &&
                     (q('meta[name="color-scheme"]') || {}).content === 'dark';
      /* A stored value the menu never offers is not a choice: it falls back to
         the opening theme, Christmas, light colour scheme, night sky present. */
      await setTheme('bogus');
      const bogusTheme = w().document.documentElement.getAttribute('data-theme');
      const bogusScheme = (q('meta[name="color-scheme"]') || {}).content;
      const bogusBg = w().getComputedStyle(d().body).backgroundImage;
      const bogusOk = bogusTheme === 'xmas' && bogusScheme === 'light' &&
                      bogusBg.indexOf('radial-gradient') >= 0;
      /* "default" was a menu entry before the theme menu was cut down to three:
         a browser that still stores it now falls back to Christmas like any
         other value the menu does not offer. */
      await setTheme('default');
      const defAttr = w().document.documentElement.getAttribute('data-theme');
      const defScheme = (q('meta[name="color-scheme"]') || {}).content;
      const defaultStoredOk = defAttr === 'xmas' && defScheme === 'light';
      /* Mandriva KDE 3.5 (data-theme="kde3"): the Plastik title bar is CSS
         only, and a live probe reads it back so an empty rule is caught. The
         three colours are the stops measured on the KDE 3.5 reference capture
         of this theme (AT-KDE3-2 rework): the light #66a4e2 highlight of the
         top edge, the #4892dd of the 6% stop and the #408ddb of the foot. */
      await setTheme('kde3');
      const kdeBar = w().getComputedStyle(q('.bar')).backgroundImage;
      const kdeStyled = kdeBar.indexOf('linear-gradient') >= 0 &&
                        kdeBar.indexOf('rgb(102, 164, 226)') >= 0 &&
                        kdeBar.indexOf('rgb(72, 146, 221)') >= 0 &&
                        kdeBar.indexOf('rgb(64, 141, 219)') >= 0;
      /* The third menu entry is the Mandriva one in both languages, the
         desktop background is the sourced Mandriva wallpaper served from
         this repo, and all three pages expose data-theme="kde3" when the
         stored theme is kde3. */
      const kdeOpt = q('#xp-submenu [data-theme-value="kde3"]');
      const kdeLbl = kdeOpt ? kdeOpt.querySelector('span[data-en]') : null;
      const mandrivaLabel = !!kdeLbl &&
                            kdeLbl.getAttribute('data-en') === 'Mandriva KDE 3.5' &&
                            kdeLbl.getAttribute('data-fr') === 'Mandriva KDE 3.5';
      const kdeBodyBg = w().getComputedStyle(d().body).backgroundImage;
      const mandrivaBg = kdeBodyBg.indexOf('img/mandriva-wallpaper.png') >= 0;
      let mandrivaServed = 0;
      let mandrivaSize = '';
      try {
        const murl = new URL('/img/mandriva-wallpaper.png', w().location.href);
        mandrivaServed = (await fetch(murl, { cache: 'no-store' })).status;
        const mimg = new (w().Image)();
        mimg.src = murl.href;
        for (let i = 0; i < 20 && !mimg.naturalWidth; i++) await sleep(50);
        mandrivaSize = mimg.naturalWidth + 'x' + mimg.naturalHeight;
      } catch (e) { mandrivaServed = 0; }
      const mandrivaOk = mandrivaBg && mandrivaServed === 200 && mandrivaSize === '1920x1200';
      /* AT-KDE3-3: in kde3 the Internet Explorer chrome gives way to the
         Konqueror one, and the Projets folder to the Konqueror file manager.
         Three rows replace the menu, the toolbar and the address bar, the title
         bar and the window icon name Konqueror, the location bar follows the
         section the page is on, its history menu opens and closes, Enter and
         the Go action both send what the field holds, EraseLocation empties it,
         and the file manager shows the kfm title icon of kdebase 3.5.9 and the
         Crystal folder of its status bar. Every bitmap below is a file of
         img/kde3/, fetched from this repo, so nothing here is drawn. */
      const konqRows = ['.konq-menubar', '.konq-toolbar', '.konq-locbar'];
      const konqShown = konqRows.every(s => visible(q(s)));
      const konqTitle = (q('.title-kde3') || {}).textContent || '';
      const konqWinIco = q('.konq-win-icon img');
      const konqIcoOk = !!konqWinIco &&
        new URL(konqWinIco.getAttribute('src'), w().location.href).pathname.endsWith('/img/kde3/hi16-app-konqueror.png') &&
        Math.round(konqWinIco.getBoundingClientRect().width) === 16 &&
        konqWinIco.naturalWidth === 16;
      const konqFiles = ['cr16-action-editclear.png', 'cr16-filesys-folder.png',
        'cr22-action-back.png', 'cr22-action-bookmark.png', 'cr22-action-fileprint.png',
        'cr22-action-find.png', 'cr22-action-forward.png', 'cr22-action-gohome.png',
        'cr22-action-goto.png', 'cr22-action-history.png', 'cr22-action-reload.png',
        'cr22-action-stop.png', 'cr22-action-up.png', 'cr22-action-view_detailed.png',
        'cr22-filesys-folder.png', 'cr32-filesys-folder.png',
        'hi16-app-kfm.png', 'hi16-app-konqueror.png', 'hi32-app-konqueror.png'];
      const konqServed = [];
      for (const file of konqFiles) {
        try { konqServed.push((await fetch(new URL('/img/kde3/' + file, w().location.href), { cache: 'no-store' })).status); }
        catch (e) { konqServed.push(0); }
      }
      const konqAssetsOk = konqServed.length === konqFiles.length && konqServed.every(s => s === 200);
      const konqFr = w().document.documentElement.lang === 'fr';
      const konqHash = konqFr ? '#about-me-fr' : '#about-me';
      const konqInput = q('#konq-url-input');
      const konqHist = q('#konq-hist');
      const konqHistBtn = q('#konq-hist-btn');
      /* one writer feeds both bars, so the location field and the address field
         must agree whatever section the page sits on */
      const konqTrackOk = !!konqInput && !!q('#xp-address-input') &&
                          konqInput.value === q('#xp-address-input').value;
      let konqHistOk = false;
      if (konqHistBtn && konqHist && konqInput) {
        konqHistBtn.click();
        const opened = !konqHist.hidden && konqHistBtn.getAttribute('aria-expanded') === 'true' &&
                       visible(konqHist);
        konqHistBtn.click();
        const closed = konqHist.hidden && konqHistBtn.getAttribute('aria-expanded') === 'false';
        const about = q('#konq-hist [data-nav="about"]');
        if (about) about.click();
        konqHistOk = opened && closed && !!about && w().location.hash === konqHash &&
                     konqHist.hidden && konqInput.value === 'https://alexandre.tostivint.bzh/' + konqHash;
      }
      let konqField = [false, false, false];
      if (konqInput) {
        const sentHash = konqFr ? '#contact-fr' : '#contact';
        konqInput.value = 'https://alexandre.tostivint.bzh/' + sentHash;
        const clearBtn = q('#konq-clear');
        if (clearBtn) clearBtn.click();
        const cleared = konqInput.value === '' && d().activeElement === konqInput;
        konqInput.value = 'https://alexandre.tostivint.bzh/' + sentHash;
        konqInput.dispatchEvent(new (w().KeyboardEvent)('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
        const sent = w().location.hash === sentHash &&
                     konqInput.value === 'https://alexandre.tostivint.bzh/' + sentHash;
        konqInput.value = 'https://alexandre.tostivint.bzh/';
        const goBtn = q('#konq-go');
        if (goBtn) goBtn.click();
        const home = konqInput.value === 'https://alexandre.tostivint.bzh/';
        konqField = [cleared, sent, home];
      }
      const konqFieldOk = konqField.every(Boolean);
      /* the Projets window is the Konqueror file manager in kde3 */
      click('#desk-projets');
      const projKdeOpen = await waitFor(() => visible(q('#proj-win')), 1500);
      const kfmIco = q('#proj-bar .konq-fm-ico');
      const kfmXpIco = q('#proj-bar .proj-bar-ico:not(.konq-fm-ico)');
      const konqObj = q('#proj-status .konq-obj-ico img');
      const konqFmOk = projKdeOpen && !!kfmIco && visible(kfmIco) && hidden(kfmXpIco) &&
        Math.round(kfmIco.getBoundingClientRect().width) === 16 && kfmIco.naturalWidth === 16 &&
        !!konqObj && visible(konqObj) && konqObj.naturalWidth === 16 &&
        new URL(konqObj.getAttribute('src'), w().location.href).pathname.endsWith('/img/kde3/cr16-filesys-folder.png');
      click('#proj-close');
      const projKdeClosed = await waitFor(() => hidden(q('#proj-win')), 1000);
      const konqOk = konqShown && konqTitle.indexOf('Konqueror') >= 0 && konqIcoOk &&
                     konqAssetsOk && konqTrackOk && konqHistOk && konqFieldOk &&
                     konqFmOk && projKdeClosed;
      const kdePages = [];
      const kdePagesApp = [];
      for (const page of ['legacy/index.html', 'legacy/stats.html', 'legacy/projects.html']) {
        await load(page);
        kdePages.push(page + ':' + w().document.documentElement.getAttribute('data-theme'));
        /* AT-KDE3-3: all three pages name Konqueror in kde3, so the Mandriva
           mode never falls back to the Internet Explorer wording. index.html
           carries the name in the title bar, the two documents carry it in the
           decoration of a bar that is out of the accessibility tree.
           projects.html hosts the file manager, so its bar icon is the kfm one
           of kdebase 3.5.9; stats.html hosts the dialog, so its icon is the
           Konqueror one. */
        let namesKonq = false;
        let appIco = '';
        if (page === 'legacy/index.html') {
          namesKonq = ((q('.title-kde3') || {}).textContent || '').indexOf('Konqueror') >= 0;
          appIco = (q('.konq-win-icon img') || {}).getAttribute
            ? q('.konq-win-icon img').getAttribute('src') : '';
        } else if (page === 'legacy/stats.html') {
          namesKonq = (w().getComputedStyle(q('.tb-title'), '::after').content || '').indexOf('Konqueror') >= 0;
          appIco = w().getComputedStyle(q('.tb-ico img')).content || '';
        } else {
          namesKonq = (w().getComputedStyle(q('.bar-title'), '::after').content || '').indexOf('Konqueror') >= 0;
          appIco = w().getComputedStyle(q('.bar-ico')).content || '';
        }
        kdePagesApp.push(page + ':' + namesKonq + '/' + appIco);
        if (page === 'legacy/stats.html') {
          /* the harness iframe makes the page embedded, so the parent panel
             owns the chrome there: the probe lifts that flag for the length of
             one read, then puts it back. */
          const root = d().documentElement;
          const held = root.getAttribute('data-embedded');
          root.removeAttribute('data-embedded');
          const bar = q('.titlebar');
          const grad = bar ? w().getComputedStyle(bar).backgroundImage : '';
          /* AT-KDE3-2: the stats title bar takes the same reworked Plastik
             gradient as the window of this theme, so the two stops the probe
             reads back are the #66a4e2 top edge and the #408ddb foot measured
             on the KDE 3.5 reference capture. */
          kdePagesApp.push('stats-bar:' + (visible(bar) &&
            grad.indexOf('rgb(102, 164, 226)') >= 0 && grad.indexOf('rgb(64, 141, 219)') >= 0));
          if (held) root.setAttribute('data-embedded', held);
        }
      }
      await load('legacy/index.html');
      const kdePagesOk = kdePages.every(x => x.endsWith(':kde3')) &&
                         kdePagesApp.every(x => x.indexOf(':true') > 0) &&
                         kdePagesApp.filter(x => x.indexOf('legacy/projects.html:') === 0)
                           .every(x => x.indexOf('hi16-app-kfm.png') > 0) &&
                         kdePagesApp.filter(x => x.indexOf('legacy/stats.html:') === 0)
                           .every(x => x.indexOf('hi16-app-konqueror.png') > 0) &&
                         kdePagesApp.filter(x => x.indexOf('legacy/index.html:') === 0)
                           .every(x => x.indexOf('hi16-app-konqueror.png') > 0);
      const metadata = await metadataChecks();
      const webmcp = await webmcpChecks();
      /* AT-MINIMIZE-1 brings [data-window="min"] back on purpose, so it left
         this removal list; [data-window="close"] stays removed. AT-RAIL-REMOVE-1
         adds the sidebar itself: the aside, its sticky drawer, the hamburger
         that opened it and the backdrop behind it are all gone, together with
         the two rail language buttons AT-LANG-1 had already replaced. */
      const removed = ['.xp-taskbar', '.xp-start-menu', '.xp-menubar', '[data-window="close"]',
                       '.rail .lang-switch', '#site-rail', '.rail', '.rail-drawer',
                       '#rail-toggle', '#rail-backdrop'];
      const remaining = removed.filter(s => q(s));
      if (remaining.length) return { ok: false, detail: 'still present: ' + remaining.join(', ') };
      /* AT-MINIMIZE-1: exactly one minimize button per XP window (.win,
         #proj-win, #props-panel; the preview pane #proj-detail is not a window
         since AT-PROJ-4), and no taskbar to restore from. */
      const minBtns = qa('[data-window="min"]');
      const minBtnsOk = minBtns.length === 3 && !!q('.win [data-window="min"]') &&
                        !!q('#proj-min') && !!q('#props-min') && !q('#proj-detail-min');
      if (!minBtnsOk) return { ok: false, detail: 'min buttons wrong: n=' + minBtns.length };
      const xpBits = ['.xp-toolbar', '.xp-address', '.xp-controls', '.bar .xp-ie-icon'];
      const shownKde = xpBits.filter(s => visible(q(s)));
      const dotsKde = qa('.bar .dot').filter(visible).length;
      /* AT-V2-PORTAL-POLISH-1: the KDE 3.5 page icon the theme paints through
         `html[data-theme="kde3"] h1::before` was the empty square a reader saw
         in front of "Alexandre Tostivint" on the retro sheet, so the sheet
         kills the ornament on its own headings. Both halves are asserted: the
         decoration is still declared for the theme in css/theme-kde3.css, and
         the heading of the sheet renders no pseudo content at all. */
      const kdeIconCss = /html\[data-theme="kde3"\] h1::before/.test(await stylesText());
      const before = cssPseudo('.win .body .retro-page h1', '::before', 'content');
      const h1OrnamentGone = kdeIconCss && before === 'none';
      /* AT-RAIL-REMOVE-1: the hero quicklinks bar (CV, LinkedIn, E-mail, Blog
         and the Projects (9) accordion) is gone in both language layers, and
         the sidebar that carried the rail-foot copy of those links is gone
         too. The /index.md link for agents no longer sits in the rail foot: it
         lives in the information bar, which the notice checks below cover. The
         three quicklinks checks of this suite keep their own definition here,
         so the removal is asserted against the page and not against a helper
         that still describes the sidebar. */
      const quickGone = () => {
        const hero = qa('#lang-en .quicklinks, #lang-fr .quicklinks').length === 0 &&
                     qa('#lang-en .projects-details, #lang-fr .projects-details').length === 0;
        const sidebar = !q('#site-rail') && !q('.rail') &&
                        qa('.rail a, .rail-drawer a, #rail-toggle, #rail-drawer,' +
                           ' #rail-backdrop, .rail-backdrop').length === 0;
        const mdlink = qa('#ie-infobar a[href="/index.md"]').length === 1;
        return { ok: hero && sidebar && mdlink, hero, sidebar, mdlink };
      };
      const quickGone0 = quickGone();
      const menuIconSelectors = ['#xp-menu', '#xp-submenu', '#xp-openwith-submenu'];
      const macMenuIconsHidden = menuIconSelectors.every(s => qa(s + ' .xp-ico').every(x => w().getComputedStyle(x).display === 'none'));
      const openwithReady = !!q('#xp-openwith-parent') && !!q('#xp-openwith-submenu') &&
                            qa('#xp-openwith-submenu [data-open-target]').map(b => b.dataset.openTarget).join(',') ===
                            'https://github.com/atostivint/agent-profile,https://github.com/atostivint/agent-profile,' +
                            'https://cv.alexandre.tostivint.bzh/resume.pdf,mailto:alexandre@tostivint.bzh';
      const propertiesMac = !!q('#xp-menu [data-action="properties"]') && !q('#xp-menu [data-action="properties"]').classList.contains('xp-only');
      /* AT-LANG-1 fix: the two rail flags are gone, replaced by one desktop
         shortcut whose icon is a real multi-frame .ico (not an SVG on a white
         card). The shortcut always advertises the other language, so the
         expected file is derived from the language the page is on rather than
         assumed: this test runs before the ones that force English. */
      const flag = q('#desk-lang img.desk-flag');
      const flagLang = w().document.documentElement.lang === 'fr' ? 'fr' : 'en';
      const flagBox = flag ? flag.getBoundingClientRect() : { width: 0, height: 0 };
      const flagCs = flag ? w().getComputedStyle(flag) : null;
      const langBtnCs = q('#desk-lang') ? w().getComputedStyle(q('#desk-lang')) : null;
      /* the reported glitch was a white frame around the flag button: the img
         must carry no border and no background, and neither must the button */
      const flagClean = !!flagCs && !!langBtnCs &&
                      flagCs.borderTopStyle === 'none' && flagCs.borderTopWidth === '0px' &&
                      (flagCs.backgroundColor === 'rgba(0, 0, 0, 0)' ||
                       flagCs.backgroundColor === 'transparent') &&
                      langBtnCs.borderTopStyle === 'none' && langBtnCs.borderTopWidth === '0px';
      const flagsOk = !!flag && !!q('#desk') && q('#desk').contains(q('#desk-lang')) &&
                      new URL(flag.src).pathname.endsWith('/img/icons/xp/' +
                        (flagLang === 'fr' ? 'flag-us.ico' : 'flag-fr.ico')) &&
                      flag.src.endsWith('.ico') &&
                      Math.round(flagBox.width) === 32 && Math.round(flagBox.height) === 32 &&
                      flag.naturalWidth > 0 && w().getComputedStyle(flag).objectFit === 'contain' &&
                      new URL(flag.src).origin === w().location.origin && flagClean;
      /* AT-RAIL-REMOVE-1: the sidebar took a 16.5rem track of the shell. With
         it gone the shell is the shortcut strip and the window, two tracks, so
         the window starts one strip to the left of where it used to start. The
         language toggle is the part of the sidebar that survives: the flag on
         the strip flips the language, the URL and storage in one click, and
         two clicks come back to where the page started. */
      const shellTrack = w().getComputedStyle(q('.shell')).gridTemplateColumns;
      const shellCols = shellTrack.split(' ').filter(Boolean).length;
      const sidebarGone = !q('#site-rail') && !q('.rail') && !q('#rail-toggle') &&
                          !q('#rail-drawer') && !q('.rail-backdrop') && shellCols === 2;
      const langBefore = w().document.documentElement.lang;
      click('#desk-lang');
      await sleep(140);
      const langAfter = w().document.documentElement.lang;
      const langUrl = new URL(w().location.href).searchParams.get('lang');
      const langFlipped = !!langBefore && !!langAfter && langBefore !== langAfter && langUrl === langAfter;
      click('#desk-lang');
      await sleep(140);
      const langBack = w().document.documentElement.lang === langBefore;
      const langOk = langFlipped && langBack;
      /* Noel (data-theme="xmas"), the fourth menu entry: a pure CSS theme, so
         the probe reads it back from the live document instead of trusting a
         rule that could be empty. It is the stored choice, it keeps the light
         colour scheme of its cream paper, the caption bar carries the pine
         gradient of the theme from #1c5c37 down to #0a2d1a, the document well
         is the cream #fffdf6, the shortcut strip paints nothing so the night
         sky of <body> runs on behind the labels, the first snowfall layer is
         a pseudo element of <body> with an animation (or none, when the
         reader asked for reduced motion), the row exists with its two labels,
         and the sheet of the theme is served from this repo. */
      await setTheme('xmas');
      const xmasAttr = w().document.documentElement.getAttribute('data-theme');
      const xmasScheme = (q('meta[name="color-scheme"]') || {}).content;
      const xmasBar = w().getComputedStyle(q('.bar')).backgroundImage;
      const xmasStyled = xmasBar.indexOf('linear-gradient') >= 0 &&
                         xmasBar.indexOf('rgb(28, 92, 55)') >= 0 &&
                         xmasBar.indexOf('rgb(10, 45, 26)') >= 0;
      const xmasInk = w().getComputedStyle(d().body).color;
      const xmasPaper = w().getComputedStyle(q('.win')).backgroundColor;
      const xmasDesk = w().getComputedStyle(q('#desk')).backgroundColor;
      const xmasSnow = w().getComputedStyle(d().body, '::before');
      const xmasReduced = w().matchMedia('(prefers-reduced-motion: reduce)').matches;
      const xmasSnowOk = xmasSnow.content !== 'none' &&
                         xmasSnow.backgroundImage.indexOf('radial-gradient') >= 0 &&
                         (xmasReduced ? xmasSnow.animationName === 'none' : xmasSnow.animationName !== 'none');
      const xmasOpt = q('#xp-submenu [data-theme-value="xmas"]');
      const xmasLbl = xmasOpt ? xmasOpt.querySelector('span[data-en]') : null;
      const xmasLabel = !!xmasLbl &&
                        xmasLbl.getAttribute('data-en') === 'Christmas' &&
                        xmasLbl.getAttribute('data-fr') === 'No\u00ebl' &&
                        xmasOpt.getAttribute('aria-checked') === 'true';
      let xmasServed = 0;
      try {
        const xurl = new URL('/css/theme-xmas.css', w().location.href);
        xmasServed = (await fetch(xurl, { cache: 'no-store' })).status;
      } catch (e) { xmasServed = 0; }
      /* AT-XMAS-DEFAULT-1: the opening theme hands the weather to the taskbar.
         The Start button carries a stepped snow cap and the bar a thin drift,
         both drawn by a pseudo element in hard stopped gradients: absolutely
         placed, out of the hit test so the button keeps every click, one white
         and one pale ice row, no image in the stack, and no animation at all
         when the reader asked for less motion. The box of the cap is read back
         so an empty rule cannot pass. */
      const snowOf = () => ({
        cap: w().getComputedStyle(q('#tb-start'), '::before'),
        drift: w().getComputedStyle(q('#tb'), '::after')
      });
      const snowHard = s => s.content !== 'none' && s.position === 'absolute' &&
                            s.pointerEvents === 'none' &&
                            s.backgroundImage.indexOf('linear-gradient') >= 0 &&
                            s.backgroundImage.indexOf('url(') < 0;
      const snow = snowOf();
      const snowXmasOk = snowHard(snow.cap) && snowHard(snow.drift) &&
                         snow.cap.top === '-2px' && snow.cap.height === '7px' &&
                         parseFloat(snow.cap.width) > 20 && Number(snow.cap.zIndex) > 0 &&
                         snow.cap.backgroundImage.indexOf('rgb(255, 255, 255)') >= 0 &&
                         snow.cap.backgroundImage.indexOf('rgb(223, 234, 246)') >= 0 &&
                         snow.drift.backgroundImage.indexOf('to right') >= 0 &&
                         (xmasReduced ? snow.cap.animationName === 'none' &&
                                        snow.drift.animationName === 'none' : true);
      /* Computed style objects are live, and the loop below leaves the page on
         XP, so the box of the cap is copied while Christmas is still on. */
      const snowCapBox = [snow.cap.top, snow.cap.height, snow.cap.width,
                          snow.cap.zIndex, snow.cap.pointerEvents, snow.cap.animationName];
      const xmasOk = xmasAttr === 'xmas' && xmasScheme === 'light' && xmasStyled &&
                     xmasInk === 'rgb(28, 42, 32)' && xmasPaper === 'rgb(255, 253, 246)' &&
                     xmasDesk === 'rgba(0, 0, 0, 0)' && xmasSnowOk && xmasLabel &&
                     xmasServed === 200 && snowXmasOk;
      /* The three other themes keep a bare taskbar: no cap, no drift. */
      const snowOther = [];
      for (const theme of ['xp', 'xp-dark', 'kde3']) {
        await setTheme(theme);
        const other = snowOf();
        snowOther.push(theme + ':' + (other.cap.content === 'none' && other.drift.content === 'none'));
      }
      await setTheme('xp');
      const missingXp = xpBits.filter(s => hidden(q(s)));
      const dotsXp = qa('.bar .dot').filter(visible).length;
      const title = (q('.title-xp') || {}).textContent || '';
      const controls = qa('.xp-controls button').length;
      /* AT-MINIMIZE-1: the main window caption group is min + max (2 buttons). */
      const controlsOk = controls === 2 && qa('.xp-controls [data-window="min"]').length === 1 &&
                         qa('.xp-controls [data-window="max"]').length === 1;
      /* AT-TOOLBAR-FIX-1: the IE toolbar is one row of chrome. The six nav
         buttons and the find field share the same line, the row is no taller
         than a button plus its padding, and no child of the toolbar sits under
         that line. Read twice, with the field closed and with the field the
         Search button reveals, because the second one is where a field that
         does not fit used to be appended under the buttons as an empty row. */
      const tbRow = () => {
        const boxes = qa('.xp-toolbar button').map(b => b.getBoundingClientRect());
        const tops = boxes.map(r => Math.round(r.top));
        /* Same row means vertical overlap with the button line, not a shared
           top edge: the find field is shorter than the 44 px buttons and
           centered on the row, so its top sits under the buttons' top while
           it still shares their row. A child only counts as wrapped onto a
           second row when it starts at (or past) the bottom of the first. */
        const first = boxes[0];
        const below = [...q('.xp-toolbar').children]
          .filter(el => {
            const r = el.getBoundingClientRect();
            return r.width > 1 && r.height > 1 && Math.round(r.top) >= Math.round(first.bottom) - 2;
          })
          .map(el => el.id || el.className.split(' ')[0]);
        return { bar: Math.round(q('.xp-toolbar').getBoundingClientRect().height),
                 sameRow: boxes.length === 6 && new Set(tops).size === 1, below };
      };
      const tbIdle = tbRow();
      q('#xp-search').value = '';
      click('.xp-toolbar button[data-tool="search"]');
      await sleep(160);
      const tbOpen = tbRow();
      const tbField = q('#xp-search').getBoundingClientRect();
      const tbFirst = qa('.xp-toolbar button')[0].getBoundingClientRect();
      const tbFieldInline = tbField.width >= 160 && tbField.height >= 28 &&
                            Math.abs((tbField.top + tbField.height / 2) -
                                     (tbFirst.top + tbFirst.height / 2)) <= 6;
      q('#xp-search').blur();
      await sleep(160);
      const tbClosed = tbRow();
      const toolbarOneRow = [tbIdle, tbOpen, tbClosed].every(t => t.sameRow && t.below.length === 0 && t.bar <= 54) &&
                            tbFieldInline;
      const toolbarDetail = [tbIdle, tbOpen, tbClosed].map((t, i) =>
        ['idle', 'open', 'closed'][i] + '=' + t.sameRow + '/' + t.bar + '/[' + t.below.join(',') + ']').join(' ') +
        ' field=' + Math.round(tbField.width) + 'x' + Math.round(tbField.height) + '/' + tbFieldInline;
      const quickGoneXp = quickGone();
      const xpMenuIconsShown = menuIconSelectors.every(s => qa(s + ' .xp-ico').some(x => w().getComputedStyle(x).display !== 'none'));
      /* Desktop shortcuts (AT-DESKTOP-2): seven content icons - the Projets
         folder, the properties sheet, agent-profile (GitHub) drawn as the XP
         VS Code icon, the CV PDF, LinkedIn, E-mail and Blog - plus the
         AT-LANG-1 flag, so eight .desk-item nodes. Every bitmap is a real
         file served from the repo in a 32 px box, in each of the three themes.
         Every icon except the Projets folder carries the real XP shortcut
         arrow exactly over its icon box. */
      const deskItems = qa('.desk .desk-item');
      const deskContent = qa('.desk .desk-item:not(.desk-lang)');
      /* read while the nodes are still the live ones: the theme loop below
         reloads the page three times and detaches them */
      const deskShown = deskItems.length === 8 && deskContent.length === 7 &&
                        deskItems.every(visible);
      const deskLabels = qa('.desk .desk-lbl').map(s => s.textContent.trim());
      const deskIcons = qa('.desk .desk-item img:not(.desk-flag):not(.desk-arrow)')
        .map(i => Math.round(i.getBoundingClientRect().width) + 'x' +
                  Math.round(i.getBoundingClientRect().height));
      const deskThemes = [];
      const trashThemes = [];
      for (const theme of ['xp', 'xp-dark', 'kde3', 'xmas']) {
        await setTheme(theme);
        const items = qa('.desk .desk-item');
        const content = qa('.desk .desk-item:not(.desk-lang)');
        const sized = qa('.desk .desk-item img')
          .every(i => Math.round(i.getBoundingClientRect().width) === 32 &&
                      Math.round(i.getBoundingClientRect().height) === 32);
        deskThemes.push(theme + ':' + (items.length === 8 && content.length === 7 &&
                                      items.every(visible) && sized));
        /* AT-TRASH-1: the Recycle Bin stays a visible fixed bottom-right
           icon in every theme, outside the #desk strip. */
        const trashT = q('#desk-trash');
        const tBox = trashT ? trashT.getBoundingClientRect() : { right: -1 };
        trashThemes.push(theme + ':' + (!!trashT && visible(trashT) &&
          w().getComputedStyle(trashT).position === 'fixed' &&
          tBox.right >= w().innerWidth - 40 && tBox.right <= w().innerWidth));
      }
      await setTheme('xp');
      const deskServed = [];
      for (const img of qa('.desk .desk-item img')) {
        try { deskServed.push((await fetch(new URL(img.getAttribute('src'), w().location.href), { cache: 'no-store' })).status); }
        catch (e) { deskServed.push(0); }
      }
      /* AT-TRASH-1: fixed bottom-right Recycle Bin, outside the #desk drag
         & drop strip, real shell32.dll bitmap (RT_GROUP_ICON 32, frame 32x32
         32bpp, see img/xp/MANIFEST-additions.md) served HTTP 200, 32 px box,
         descriptive title/aria-label, FR/EN label, not draggable. */
      const trash = q('#desk-trash');
      const trashImg = trash ? trash.querySelector('.desk-ico img') : null;
      const trashSrc = trashImg ? new URL(trashImg.getAttribute('src'), w().location.href).pathname : '';
      let trashServed = 0;
      try { trashServed = (await fetch(new URL(trashImg.getAttribute('src'), w().location.href), { cache: 'no-store' })).status; } catch (e) {}
      const trashBox = trash ? trash.getBoundingClientRect() : { right: -1, bottom: -1 };
      const trashLabel = trash ? ((trash.querySelector('.desk-lbl') || {}).textContent || '').trim() : '';
      const trashFixed = !!trash && w().getComputedStyle(trash).position === 'fixed' &&
                         trashBox.right >= w().innerWidth - 40 && trashBox.right <= w().innerWidth &&
                         trashBox.bottom >= w().innerHeight - 40 && trashBox.bottom <= w().innerHeight;
      const trashOk = !!trash && !!trashImg && trashSrc.endsWith('/img/xp/xp-trash.png') &&
                      trashServed === 200 && trashImg.naturalWidth === 32 && trashImg.naturalHeight === 32 &&
                      Math.round(trashImg.getBoundingClientRect().width) === 32 &&
                      Math.round(trashImg.getBoundingClientRect().height) === 32 &&
                      visible(trash) && trashFixed &&
                      !!q('#desk') && !q('#desk').contains(trash) && !trash.classList.contains('is-floating') &&
                      /^(Corbeille|Recycle Bin)$/.test(trashLabel) &&
                      /^(Corbeille|Recycle Bin)$/.test(trash.getAttribute('title') || '') &&
                      /^(Corbeille|Recycle Bin)$/.test(trash.getAttribute('aria-label') || '') &&
                      trashThemes.every(x => x.endsWith(':true'));
      /* Projets is a button now: it opens the folder window inside this page;
         the repository, the CV, LinkedIn, E-mail and the blog are anchors. */
      const deskLinks = qa('.desk a.desk-item').map(a => a.getAttribute('href')).join(',') ===
                        'https://github.com/atostivint/agent-profile,https://cv.alexandre.tostivint.bzh/resume.pdf,https://www.linkedin.com/in/alexandretostivint/,mailto:alexandre@tostivint.bzh,https://hashnode.com/@atostivint' &&
                        !!q('#desk-projets') && !!q('#desk-props');
      const deskLabelsOk = /^(Projects|Projets)$/.test(deskLabels[0] || '') &&
                           /^(Project properties|Propriétés du projet)$/.test(deskLabels[1] || '') &&
                           deskLabels[2] === 'agent-profile (GitHub)' &&
                           deskLabels[3] === 'Alexandre.Tostivint.pdf' &&
                           deskLabels[4] === 'LinkedIn' &&
                           /^(Email|E-mail)$/.test(deskLabels[5] || '') &&
                           deskLabels[6] === 'Blog' &&
                           /^(English|Français)$/.test(deskLabels[7] || '');
      /* the agent-profile icon is the VS Code bitmap (AT-DESK-ICONS-1), not a folder */
      const repoImg = q('#desk-repo .desk-ico img:not(.desk-arrow)');
      const repoIconOk = !!repoImg &&
                         new URL(repoImg.getAttribute('src'), w().location.href).pathname.endsWith('/img/xp/xp-vscode.png') &&
                         repoImg.naturalWidth === 32 && repoImg.naturalHeight === 32;
      /* shortcut arrows: exactly one per non-folder icon, none on Projets,
         each exactly over its 32 px icon box */
      const arrowItems = qa('.desk .desk-item:not(#desk-projets)');
      const arrowsOk = qa('#desk-projets .desk-arrow').length === 0 &&
                       arrowItems.length === 7 &&
                       arrowItems.every(el => {
                         const found = el.querySelectorAll('.desk-arrow');
                         if (found.length !== 1) return false;
                         const arrow = found[0];
                         const box = arrow.getBoundingClientRect();
                         const icon = el.querySelector('.desk-ico img:not(.desk-arrow)');
                         const ib = icon ? icon.getBoundingClientRect() : { left: 0, top: 0 };
                         return new URL(arrow.getAttribute('src'), w().location.href).pathname.endsWith('/img/xp/xp-shortcut-arrow.png') &&
                                arrow.naturalWidth === 32 &&
                                Math.round(box.width) === 32 && Math.round(box.height) === 32 &&
                                Math.abs(box.left - ib.left) <= 1 && Math.abs(box.top - ib.top) <= 1;
                       });
      const deskXpOk = deskShown && deskLinks && deskLabelsOk && repoIconOk && arrowsOk &&
                       deskIcons.length === 7 && deskIcons.every(s => s === '32x32') &&
                       deskServed.length === 15 && deskServed.every(s => s === 200);
      /* AT-TOOLTIPS-1: XP infotips on every desktop icon. At rest no tooltip
         element is in the DOM; every .desk-item (the strip icons, the language
         flag and the Recycle Bin) carries its label in data-en/data-fr; hover
         and keyboard focus show it after the ~500 ms Windows delay, styled as
         an XP infotip, anchored to its icon and clamped inside the viewport;
         leave, blur, click and scroll remove it from the DOM again; the native
         title is stashed while visible and restored after; at 390 px the tip
         stays inside the page and the page keeps no horizontal overflow. */
      const tipSel = '.xp-tooltip';
      const tipRest = qa(tipSel).length === 0;
      await ensureEnglish();
      const tipItems = qa('.desk-item');
      /* every shortcut carries data-en/data-fr, except the language flag:
         its label names the target language, so setLabels must not touch it
         and its tooltip falls back to the title the language script keeps in
         the current language */
      const tipCover = tipItems.length === 9 &&
                       tipItems.every(el => el.id === 'desk-lang' ||
                                           ((el.getAttribute('data-en') || '').length > 3 &&
                                            (el.getAttribute('data-fr') || '').length > 3));
      const repoTipLbl = q('#desk-repo').getAttribute('data-en') === 'Opens the GitHub repository' &&
                         q('#desk-repo').getAttribute('data-fr') === 'Ouvre le dépôt GitHub';
      const trashTipLbl = q('#desk-trash').getAttribute('data-en') === 'Recycle Bin' &&
                          q('#desk-trash').getAttribute('data-fr') === 'Corbeille';
      const langTipLbl = (q('#desk-lang').getAttribute('title') || '') === 'Switch to French';
      const tipPev = (el, type) => el.dispatchEvent(new (w().PointerEvent)(type, {
        bubbles: false, cancelable: true, pointerId: 3, pointerType: 'mouse', button: 0
      }));
      /* the flag tooltip reads that title, in the current language */
      const langEl = q('#desk-lang');
      tipPev(langEl, 'pointerenter');
      const tipLangShown = await waitFor(() => qa(tipSel).length === 1, 1500);
      const tipLangText = tipLangShown && q(tipSel) ? q(tipSel).textContent : '';
      tipPev(langEl, 'pointerleave');
      const tipLangGone = await waitFor(() => qa(tipSel).length === 0, 800);
      const repoEl = q('#desk-repo');
      tipPev(repoEl, 'pointerenter');
      await sleep(200);
      const tipDelayed = qa(tipSel).length === 0;
      const tipShown = await waitFor(() => qa(tipSel).length === 1, 1500);
      const tipEl = q(tipSel);
      const tipText = tipEl ? tipEl.textContent : '';
      const tcs = tipEl ? w().getComputedStyle(tipEl) : null;
      const ir = repoEl.getBoundingClientRect();
      const tr = tipEl ? tipEl.getBoundingClientRect() : { left: -1, top: -1, right: -1, bottom: -1 };
      const tipStyleOk = !!tcs && tcs.position === 'fixed' &&
                         tcs.backgroundColor === 'rgb(255, 255, 225)' &&
                         tcs.borderTopWidth === '1px' && tcs.borderTopStyle === 'solid' &&
                         /Tahoma/.test(tcs.fontFamily) &&
                         Math.round(parseFloat(tcs.fontSize)) === 11 &&
                         tcs.pointerEvents === 'none';
      const tipClamped = tr.left >= 0 && tr.right <= w().innerWidth &&
                         tr.top >= 0 && tr.bottom <= w().innerHeight;
      const tipAnchored = (tr.top >= ir.bottom - 1 && tr.top <= ir.bottom + 12) ||
                          (tr.bottom <= ir.top + 1 && tr.bottom >= ir.top - 12);
      const titleStashed = tipShown && repoEl.getAttribute('title') === null;
      tipPev(repoEl, 'pointerleave');
      const tipGoneLeave = await waitFor(() => qa(tipSel).length === 0, 800);
      const titleBack = repoEl.getAttribute('title') !== null;
      /* keyboard focus shows it too, with the FR label on a French page
         (focusin/focusout dispatched explicitly: a programmatic focus() does
         not fire them in headless) */
      await setLang('fr');
      const mailEl = q('#desk-mail');
      mailEl.focus();
      mailEl.dispatchEvent(new (w().FocusEvent)('focusin', { bubbles: true }));
      const tipFocus = await waitFor(() => qa(tipSel).length === 1, 1500);
      const tipFocusText = tipFocus && q(tipSel) ? q(tipSel).textContent : '';
      mailEl.dispatchEvent(new (w().FocusEvent)('focusout', { bubbles: true }));
      mailEl.blur();
      const tipGoneBlur = await waitFor(() => qa(tipSel).length === 0, 800);
      await ensureEnglish();
      /* click and scroll dismiss it */
      const trashEl2 = q('#desk-trash');
      tipPev(trashEl2, 'pointerenter');
      await waitFor(() => qa(tipSel).length === 1, 1500);
      trashEl2.dispatchEvent(new (w().MouseEvent)('click', { bubbles: true, cancelable: true }));
      const tipGoneClick = await waitFor(() => qa(tipSel).length === 0, 800);
      const repoEl2 = q('#desk-repo');
      tipPev(repoEl2, 'pointerenter');
      await waitFor(() => qa(tipSel).length === 1, 1500);
      w().dispatchEvent(new (w().Event)('scroll'));
      const tipGoneScroll = await waitFor(() => qa(tipSel).length === 0, 800);
      /* same behaviour at 390 px, clamped, no horizontal overflow */
      frame.style.width = '390px';
      await sleep(250);
      const repoEl3 = q('#desk-repo');
      tipPev(repoEl3, 'pointerenter');
      const tip390Shown = await waitFor(() => qa(tipSel).length === 1, 1500);
      const tr390 = tip390Shown && q(tipSel) ? q(tipSel).getBoundingClientRect() : { left: -1, right: -1 };
      const root390 = d().documentElement;
      const tip390Ok = tip390Shown && tr390.left >= 0 && tr390.right <= root390.clientWidth &&
                       root390.scrollWidth === root390.clientWidth;
      tipPev(repoEl3, 'pointerleave');
      await waitFor(() => qa(tipSel).length === 0, 800);
      frame.style.width = '';
      await sleep(200);
      const tipOk = tipRest && tipCover && repoTipLbl && trashTipLbl && langTipLbl &&
                    tipLangShown && tipLangText === 'Switch to French' && tipLangGone &&
                    tipDelayed && tipShown && tipText === 'Opens the GitHub repository' &&
                    tipStyleOk && tipClamped && tipAnchored && titleStashed &&
                    tipGoneLeave && titleBack &&
                    tipFocus && tipFocusText === 'Rédiger un e-mail' && tipGoneBlur &&
                    tipGoneClick && tipGoneScroll && tip390Ok &&
                    qa(tipSel).length === 0;
      click('#desk-props');
      const deskOpened = await waitFor(() => visible(q('#props-panel')), 1500);
      const deskFrameEl = q('#props-frame');
      const deskFrame = deskFrameEl ? (deskFrameEl.getAttribute('src') || '') : '';
      click('#props-close');
      const deskClosed = await waitFor(() => hidden(q('#props-panel')), 1000);
      /* AT-DESKTOP-2 drag & drop: a pointer drag moves the icon, stores its
         position under the dedicated localStorage key, and the position is
         restored after a reload; the key is then removed so the harness can
         run twice in a row. */
      const dragEl = q('#desk-cv');
      const d0 = dragEl.getBoundingClientRect();
      const pev = (type, x, y) => dragEl.dispatchEvent(new (w().PointerEvent)(type, {
        bubbles: true, cancelable: true, pointerId: 7, pointerType: 'mouse',
        button: 0, buttons: 1, clientX: x, clientY: y
      }));
      pev('pointerdown', d0.left + 16, d0.top + 16);
      pev('pointermove', d0.left + 16 + 40, d0.top + 16 + 30);
      pev('pointermove', d0.left + 16 + 90, d0.top + 16 + 80);
      pev('pointerup', d0.left + 16 + 90, d0.top + 16 + 80);
      const d1 = dragEl.getBoundingClientRect();
      const deskR = q('#desk').getBoundingClientRect();
      const movedOk = Math.sqrt((d1.left - d0.left) * (d1.left - d0.left) +
                                (d1.top - d0.top) * (d1.top - d0.top)) > 60 &&
                      dragEl.classList.contains('is-floating');
      let storedPos = null;
      try { storedPos = JSON.parse(w().localStorage.getItem('profile-desk-layout') || 'null'); } catch (e) {}
      const storedOk = !!storedPos && !!storedPos.cv &&
                       typeof storedPos.cv.x === 'number' && typeof storedPos.cv.y === 'number';
      const storedMatch = storedOk &&
                          Math.abs(storedPos.cv.x - Math.round(d1.left - deskR.left)) <= 1 &&
                          Math.abs(storedPos.cv.y - Math.round(d1.top - deskR.top)) <= 1;
      await load('legacy/index.html');
      const dragEl2 = q('#desk-cv');
      const d2 = dragEl2.getBoundingClientRect();
      const deskR2 = q('#desk').getBoundingClientRect();
      const restoredOk = storedOk && dragEl2.classList.contains('is-floating') &&
                         Math.abs((d2.left - deskR2.left) - storedPos.cv.x) <= 2 &&
                         Math.abs((d2.top - deskR2.top) - storedPos.cv.y) <= 2;
      w().localStorage.removeItem('profile-desk-layout');
      await load('legacy/index.html');
      const cleanOk = w().localStorage.getItem('profile-desk-layout') === null &&
                      !q('#desk-cv').classList.contains('is-floating');
      const dragOk = movedOk && storedOk && storedMatch && restoredOk && cleanOk;
      /* AT-NOTICE-1: the Internet Explorer information bar, folded into this
         test so the harness keeps its ten named tests. The strip lives right
         under the address bar, in the Luna colours, with the sourced 16x16
         shield served from this repo and the /index.md anchor still there;
         the other two themes keep the strip and only swap the chrome. */
      /* AT-KDE3-NOTICE-1: the strip carries two icons, the Windows shield and
         the Crystal information icon, and the CSS shows one of them per theme.
         Both nodes are described here, and the visible one is the icon the
         src/size fields report, so the src check names what the eye sees. */
      const barIcoSels = ['img.ie-infobar-ico-xp', 'img.ie-infobar-ico-kde3'];
      const barInfo = () => {
        const el = q('#ie-infobar');
        if (!el) return null;
        const cs = w().getComputedStyle(el);
        const icoNodes = barIcoSels.map(sel => el.querySelector(sel));
        const icoState = barIcoSels.map((sel, i) => {
          const node = icoNodes[i];
          if (!node) return { present: false, shown: false, path: '', natural: '', box: '' };
          let p = '';
          try { p = new URL(node.src).pathname; } catch (e) {}
          const b = node.getBoundingClientRect();
          return {
            present: true, shown: visible(node), path: p,
            natural: node.naturalWidth + 'x' + node.naturalHeight,
            box: Math.round(b.width) + 'x' + Math.round(b.height)
          };
        });
        const seen = icoState.findIndex(x => x.shown);
        const ico = icoNodes[seen >= 0 ? seen : 0];
        const link = el.querySelector('a');
        const msg = el.querySelector('.ie-infobar-msg');
        const r = el.getBoundingClientRect();
        const win = q('.win').getBoundingClientRect();
        const addr = q('.xp-address');
        const addrBox = addr ? addr.getBoundingClientRect() : null;
        link.focus();
        const focused = d().activeElement === link;
        let path = '';
        try { path = new URL(ico.src).pathname; } catch (e) {}
        return {
          shown: visible(el), bg: cs.backgroundColor, fg: cs.color,
          border: cs.borderBottomColor + '/' + cs.borderBottomWidth + '/' + cs.borderBottomStyle,
          font: cs.fontSize + '/' + cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(),
          padTop: cs.paddingTop,
          fullWidth: Math.abs(r.width - win.width) <= 8,
          underAddress: !addrBox || addrBox.bottom <= r.top + 1,
          src: path, size: ico.naturalWidth + 'x' + ico.naturalHeight,
          icoXp: icoState[0], icoKde: icoState[1],
          href: link.getAttribute('href'), label: link.textContent.trim(),
          linkColor: w().getComputedStyle(link).color,
          underline: w().getComputedStyle(link).textDecorationLine.indexOf('underline') >= 0,
          focused, msgEn: msg.getAttribute('data-en'), msgFr: msg.getAttribute('data-fr')
        };
      };
      await setTheme('xp');
      const barXp = barInfo();
      let barServed = 0;
      try { barServed = (await fetch(new URL('/img/xp/xp-shield.png', w().location.href), { cache: 'no-store' })).status; } catch (e) { barServed = 0; }
      const barXpOk = !!barXp && barXp.shown && barXp.bg === 'rgb(255, 255, 225)' &&
                      barXp.fg === 'rgb(0, 0, 0)' && barXp.border === 'rgb(172, 168, 153)/1px/solid' &&
                      barXp.font === '11px/Tahoma' && barXp.padTop === '4px' &&
                      barXp.fullWidth && barXp.underAddress &&
                      barXp.src.endsWith('/img/xp/xp-shield.png') && barXp.size === '16x16' &&
                      barXp.icoXp.present && barXp.icoXp.shown && barXp.icoXp.box === '16x16' &&
                      barXp.icoXp.path.endsWith('/img/xp/xp-shield.png') && !barXp.icoKde.shown &&
                      barServed === 200 && barXp.href === '/index.md' && barXp.label === '/index.md' &&
                      barXp.linkColor === 'rgb(0, 0, 204)' && barXp.underline && barXp.focused &&
                      barXp.msgEn === 'Are you an agent? The machine-readable profile is' &&
                      barXp.msgFr === 'Vous êtes un agent ? Le profil lisible par machine est';
      await setTheme('xp-dark');
      const barXd = barInfo();
      const barXdOk = !!barXd && barXd.shown && barXd.bg === 'rgb(44, 44, 48)' &&
                      barXd.fg === 'rgb(230, 230, 230)' && barXd.border === 'rgb(0, 0, 0)/1px/solid' &&
                      barXd.linkColor === 'rgb(138, 180, 248)' && barXd.href === '/index.md' && barXd.focused;
      await setTheme('kde3');
      const barKde = barInfo();
      /* AT-KDE3-NOTICE-1: kde3 swaps the Luna paper for the pale Plastik blue
         strip (#eaf3fb) with its own hairline (#a9c4dd), shows the Crystal
         info icon (img/kde3/cr16-action-info.png) while the XP shield stays
         hidden, and uses the KDE link blue. */
      const barKdeOk = !!barKde && barKde.shown && barKde.bg === 'rgb(234, 243, 251)' &&
                       barKde.fg === 'rgb(0, 0, 0)' && barKde.border === 'rgb(169, 196, 221)/1px/solid' &&
                       barKde.font === '12px/Tahoma' &&
                       barKde.src.endsWith('/img/kde3/cr16-action-info.png') && barKde.size === '16x16' &&
                       barKde.icoKde.present && barKde.icoKde.shown && barKde.icoKde.box === '16x16' &&
                       barKde.icoKde.path.endsWith('/img/kde3/cr16-action-info.png') && !barKde.icoXp.shown &&
                       barKde.href === '/index.md' && barKde.linkColor === 'rgb(0, 0, 238)' && barKde.focused;
      const barOk = barXpOk && barXdOk && barKdeOk;
      /* AT-NOTICE-1 fix: the strip carries a close cross at its right end. It
         is a real button, so it is focusable and Enter or Space activate it
         natively; its name and its title follow the page language; it is
         visible in all three themes, and clicking it hides the bar for the
         session, with the next session bringing it back. The stored key is
         cleared at the end so the harness passes twice in a row.
         AT-NOTICE-1-FIX2: at rest the cross is the bare glyph of the Internet
         Explorer 6 information bar, an 18x18 hit area with no box and no fill
         and the glyph in the text colour of the strip. The one pixel box and
         its pale fill belong to hover and to the keyboard focus ring. */
      const closeBtnInfo = () => {
        const btn = q('#ie-infobar-close');
        const barEl = q('#ie-infobar');
        if (!btn || !barEl) return null;
        const cs = w().getComputedStyle(btn);
        const br = btn.getBoundingClientRect();
        const barR = barEl.getBoundingClientRect();
        const label = btn.getAttribute('aria-label') || '';
        const title = btn.getAttribute('title') || '';
        const en = btn.getAttribute('data-en');
        const fr = btn.getAttribute('data-fr');
        /* The computed style object is live, so the rest face is read off it
           before focus() can light the focus-visible ring: the box and the
           fill a resting cross must not have. */
        const rest = {
          border: cs.borderTopWidth + '/' + cs.borderTopStyle,
          fill: cs.backgroundColor,
          text: cs.color,
          barText: w().getComputedStyle(barEl).color
        };
        btn.focus();
        return {
          button: btn.tagName === 'BUTTON' && btn.getAttribute('type') === 'button',
          focused: d().activeElement === btn,
          shown: visible(btn),
          box: Math.round(br.width) + 'x' + Math.round(br.height),
          onRight: br.left > barR.left + barR.width / 2 && Math.abs(br.right - barR.right) <= 10,
          cursor: cs.cursor,
          rest,
          label, title,
          bilingual: en === 'Dismiss this notice' && fr === 'Masquer cet avis',
          labelIsCurrent: label === en || label === fr
        };
      };
      const closeThemes = [];
      for (const theme of ['xp', 'xp-dark', 'kde3', 'xmas']) {
        await setTheme(theme);
        await ensureEnglish();
        const ci = closeBtnInfo();
        /* AT-NOTICE-1-FIX2: at rest the cross is bare in every theme, kde3
           included - no border, no fill, the glyph in the text colour of the
           strip; the box and the pale fill belong to hover and keyboard focus
           only. (AT-KDE3-NOTICE-1 keeps its own part above: the pale blue
           strip, the Crystal info icon and the hidden XP shield.) */
        closeThemes.push(theme + ':' + (!!ci && ci.button && ci.focused && ci.shown &&
          ci.box === '18x18' && ci.onRight && ci.cursor === 'pointer' &&
          ci.rest.border === '0px/none' && ci.rest.fill === 'rgba(0, 0, 0, 0)' &&
          ci.rest.text === ci.rest.barText && ci.bilingual && ci.labelIsCurrent &&
          ci.title === ci.label && ci.label === 'Dismiss this notice'));
      }
      await setTheme('xp');
      await ensureEnglish();
      const closeBtn = q('#ie-infobar-close');
      /* a real button needs no key handling of its own: Enter and Space fire
         its click, which is what makes it keyboard accessible */
      const closeKeyboard = !!closeBtn && closeBtn.tagName === 'BUTTON' &&
                            closeBtn.getAttribute('type') === 'button' &&
                            qa('#ie-infobar button').length === 1;
      click('#ie-infobar-close');
      const closeHidden = await waitFor(() => hidden(q('#ie-infobar')), 600);
      let closeStored = false;
      try { closeStored = w().sessionStorage.getItem('profile-ie-infobar-dismissed') === '1'; }
      catch (e) { closeStored = false; }
      await reloadFrame();
      const closeSticky = !visible(q('#ie-infobar')) && !!q('#ie-infobar-close');
      try { w().sessionStorage.removeItem('profile-ie-infobar-dismissed'); } catch (e) {}
      await reloadFrame();
      const closeBack = visible(q('#ie-infobar')) && visible(q('#ie-infobar-close'));
      const closeOk = closeThemes.every(x => x.endsWith(':true')) &&
                      closeKeyboard && closeHidden && closeStored && closeSticky && closeBack;
      /* quicklinks gone at 390 px too (the one column layout) */
      frame.style.width = '390px';
      await sleep(220);
      const quickGoneMobile = quickGone();
      frame.style.width = '';
      await sleep(150);
      const deskOk = deskXpOk && deskThemes.every(x => x.endsWith(':true')) &&
                     deskOpened && deskClosed && deskFrame.endsWith('stats.html') && dragOk && trashOk && tipOk;
      const watermark = await watermarkChecks();
      const ok = noPrefTheme === 'xmas' && noPrefScheme === 'light' && noPrefOptions.length === 4 &&
                 noPrefOptions.join(',') === 'xp,xp-dark,kde3,xmas' && noPrefCheckedOk &&
                 wallpaperOk && xpDarkKept && bogusOk && defaultStoredOk && kdeStyled &&
                 mandrivaLabel && mandrivaOk && kdePagesOk && xmasOk && snowXmasOk &&
                 snowOther.every(x => x.endsWith(':true')) &&
                 !shownKde.length && dotsKde === 3 && h1OrnamentGone &&
                 !missingXp.length && dotsXp === 0 && title.indexOf('Microsoft Internet Explorer') >= 0 &&
                 controlsOk && toolbarOneRow && quickGone0.ok && quickGoneXp.ok && quickGoneMobile.ok && minBtnsOk &&
                 sidebarGone && langOk &&
                 macMenuIconsHidden && xpMenuIconsShown &&
                 flagsOk && openwithReady && propertiesMac && deskOk && barOk && closeOk && metadata.ok && webmcp.ok &&
                 watermark.ok;
      return { ok, detail: 'firstVisit=' + noPrefTheme + '/' + noPrefScheme + ', options=' +
                          noPrefOptions.join(',') + '/' + noPrefCheckedOk + ', wallpaper=' + wallpaperOk +
                          ' (sky tiles ' + skyTiles.join(' ') + ')' + ', xpDarkKept=' + xpDarkKept +
                          ', bogus=' + bogusTheme + '/' + bogusScheme + '/' + bogusOk +
                          ', defaultStored=' + defaultStoredOk + ' (' + defAttr + '/' + defScheme + ')' +
                          ', kdeStyled=' + kdeStyled + ', xmas=' + xmasOk +
                          ' (' + [xmasAttr, xmasScheme, xmasStyled, xmasInk,
                           xmasPaper, xmasDesk, xmasSnowOk, xmasLabel, xmasServed].join('/') +
                          ')' + ', snow=' + snowXmasOk + '/' + snowOther.join(',') +
                          ' (cap ' + snowCapBox.join(' ') + ')' + ', mandriva=' + mandrivaLabel + '/' + mandrivaOk +
                          ' (' + mandrivaSize + '/' + mandrivaServed + '/' + mandrivaBg + ', pages=' +
                          kdePages.join('|') + ')' +
                          ', kdeShown=' + shownKde.join(',') +
                          ', dots=' + dotsKde + '/' + dotsXp +
                          ', xpMissing=' + missingXp.join(',') + ', controls=' + controls + '/' + controlsOk + '/' + minBtnsOk +
                          ', toolbar=' + toolbarDetail +
                          ', quicklinksGone=' + quickGone0.ok + '/' + quickGoneXp.ok + '/' + quickGoneMobile.ok +
                          ' (' + quickGone0.hero + quickGone0.sidebar + quickGone0.mdlink + ')' +
                          ', sidebarGone=' + sidebarGone + ' (tracks=' + shellTrack + '/' + shellCols + ')' +
                          ', lang=' + langOk + ' (' + langBefore + '>' + langAfter + '/' + langUrl +
                          ', back=' + langBack + ')' +
                          ', menuIcons=' + macMenuIconsHidden + '/' + xpMenuIconsShown + ', flags=' + flagsOk + '/' + flagClean +
                           ', openwith=' + openwithReady + ', properties=' + propertiesMac +
                           ', desk=' + deskOk + ' (' + deskItems.length + '/' + deskIcons.join('+') + '/' +
                           deskServed.join('+') + '/' + deskLabelsOk + '/' + deskThemes.join(',') + '/' +
                           deskLinks + '/' + repoIconOk + '/' + arrowsOk + '/' + dragOk + '/' +
                           deskOpened + '/' + deskClosed + '/' + deskFrame + '/' + tipOk + ' (' +
                           [tipRest, tipCover, repoTipLbl, trashTipLbl, langTipLbl,
                            tipLangShown, tipLangText, tipLangGone, tipDelayed,
                            tipShown, tipText, tipStyleOk, tipClamped, tipAnchored, titleStashed,
                            tipGoneLeave, titleBack, tipFocus, tipFocusText, tipGoneBlur,
                            tipGoneClick, tipGoneScroll, tip390Ok].join('/') + '))' +
                           ', trash=' + trashOk + ' (' + trashSrc + '/' + trashServed + '/' + trashFixed + '/' +
                           !q('#desk').contains(trash) + '/' + trashLabel + '/' + trashThemes.join(',') + ')' +
                           ', infobar=' + barOk + ' (' + [barXpOk, barXdOk, barKdeOk].join('/') + '/' +
                           [barXp ? barXp.bg : 'none', barXp ? barXp.font : '', barXp ? barXp.size : '',
                            barXp ? barXp.href : '', barServed].join(' ') + ')' +
                           ', noticeClose=' + closeOk + ' (' + closeThemes.join(',') + '/' +
                           [closeKeyboard, closeHidden, closeStored, closeSticky, closeBack].join('/') + ')' +
                           ', metadata=' + metadata.ok + ' [' + metadata.detail + ']' +
                           ', webmcp=' + webmcp.ok + ' [' + webmcp.detail + ']' +
                           ', watermark=' + watermark.ok + ' [' + watermark.detail + ']' };
    }],
);
