(() => {
  /* The XP context menu: one menu, opened by right click, by a 500 ms touch
     press and by the Menu fallback button, with its Appearance and Open with
     cascades. It registers itself as the menu popup, so the shared handlers in
     core and every other feature close it through the namespace. The theme
     writer lives in theme.js: the radio rows here only ask
     Profile.theme.apply, and that call closes this menu again. */
  const Profile = window.Profile || (window.Profile = {});
  const menu = document.getElementById('xp-menu');
  const submenu = document.getElementById('xp-submenu');
  const themeParent = document.getElementById('xp-theme-parent');
  const openwithMenu = document.getElementById('xp-openwith-submenu');
  const openwithParent = document.getElementById('xp-openwith-parent');
  const openwithOptions = [...openwithMenu.querySelectorAll('[data-open-target]')];
  /* AT-ABOUT-2: the Help cascade, the third one, holds the About row. */
  const helpMenu = document.getElementById('xp-help-submenu');
  const helpParent = document.getElementById('xp-help-parent');
  const helpOptions = [...helpMenu.querySelectorAll('[role="menuitem"]')];
  const aboutItem = document.getElementById('xp-about');
  const touchMenuBtn = document.getElementById('touch-menu');
  const items = [...menu.querySelectorAll('.xp-item')];
  const options = [...submenu.querySelectorAll('[data-theme-value]')];
  const place = (el, x, y) => {
    el.hidden = false;
    el.setAttribute('aria-hidden', 'false');
    const w = el.offsetWidth, h = el.offsetHeight;
    el.style.left = Math.max(8, Math.min(x, innerWidth - w - 8)) + 'px';
    el.style.top = Math.max(8, Math.min(y, innerHeight - h - 8)) + 'px';
  };
  /* A cascade submenu opens against the right edge of its parent item, the way
     Windows opens one, so the parent menu keeps its items visible. When the
     right side lacks room it flips to the left of the item instead of covering
     the parent; only a viewport too narrow for both panels leaves the submenu
     clamped inside the screen and partly over the parent. */
  const placeCascade = (el, anchor) => {
    el.hidden = false;
    el.setAttribute('aria-hidden', 'false');
    const w = el.offsetWidth, h = el.offsetHeight;
    const margin = 8;
    let left = anchor.right + 2;
    if (left + w > innerWidth - margin) {
      const flipped = anchor.left - w - 2;
      left = flipped >= margin ? flipped : Math.max(margin, Math.min(left, innerWidth - w - margin));
    }
    el.style.left = left + 'px';
    el.style.top = Math.max(margin, Math.min(anchor.top, innerHeight - h - margin)) + 'px';
  };
  let returning = false;
  let submenuTimer = null;
  let openwithTimer = null;
  let openwithReturning = false;
  const closeOpenwith = () => {
    clearTimeout(openwithTimer);
    openwithMenu.hidden = true;
    openwithMenu.setAttribute('aria-hidden', 'true');
    openwithParent.setAttribute('aria-expanded', 'false');
  };
  const openOpenwith = moveFocus => {
    placeCascade(openwithMenu, openwithParent.getBoundingClientRect());
    openwithParent.setAttribute('aria-expanded', 'true');
    if (moveFocus) openwithOptions[0].focus();
  };
  const closeSubmenu = () => {
    clearTimeout(submenuTimer);
    submenu.hidden = true;
    submenu.setAttribute('aria-hidden', 'true');
    themeParent.setAttribute('aria-expanded', 'false');
  };
  /* The fallback button hands its focus to the menu; closing it while focus is
     inside gives that focus back, so a keyboard or switch user is not dropped
     on the body. A right-click menu opened from the page has no host. */
  let menuFocusHost = null;
  let menuOpenedAt = 0;
  let menuOpenPoint = null;
  const closeAll = () => {
    const active = document.activeElement;
    const inside = !!active && (menu.contains(active) || submenu.contains(active) ||
                                openwithMenu.contains(active) || helpMenu.contains(active));
    const host = menuFocusHost;
    menu.hidden = true;
    menu.setAttribute('aria-hidden', 'true');
    if (touchMenuBtn) touchMenuBtn.setAttribute('aria-expanded', 'false');
    closeSubmenu();
    closeOpenwith();
    closeHelp();
    menuFocusHost = null;
    if (host && inside) host.focus({ preventScroll: true });
  };
  const openSubmenu = () => {
    placeCascade(submenu, themeParent.getBoundingClientRect());
    themeParent.setAttribute('aria-expanded', 'true');
    options[0].focus();
  };
  document.addEventListener('contextmenu', e => {
    e.preventDefault();
    if (menu.contains(e.target) || submenu.contains(e.target) || openwithMenu.contains(e.target)) return;
    /* Android fires contextmenu around 500 ms as well, just after the long
       press opened the menu: reopening would close, replace and refocus it.
       A mouse right-click must keep repositioning at once, so the guard only
       applies to a touch-sourced event. When sourceCapabilities is missing,
       the same open point is the fallback signal. */
    const caps = e.sourceCapabilities;
    const fromTouch = caps ? !!caps.firesTouchEvents :
      (!!menuOpenPoint && Math.abs(e.clientX - menuOpenPoint.x) <= 2 &&
       Math.abs(e.clientY - menuOpenPoint.y) <= 2);
    if (fromTouch && !menu.hidden && Date.now() - menuOpenedAt < 1000) return;
    openMenuAt(e.clientX, e.clientY);
  });
  let keyboardFocus = false;
  const cycle = (list, e) => {
    if (['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].indexOf(e.key) < 0) return;
    e.preventDefault();
    const visibleItems = list.filter(el => el.getClientRects().length > 0 &&
                                     window.getComputedStyle(el).display !== 'none');
    if (!visibleItems.length) return;
    const i = visibleItems.indexOf(document.activeElement);
    const step = (e.key === 'ArrowDown' || e.key === 'ArrowRight') ? 1 : -1;
    keyboardFocus = true;
    visibleItems[(i + step + visibleItems.length) % visibleItems.length].focus();
    keyboardFocus = false;
  };
  menu.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' && document.activeElement === themeParent) {
      e.preventDefault();
      openSubmenu();
      return;
    }
    if (e.key === 'ArrowRight' && document.activeElement === openwithParent) {
      e.preventDefault();
      openOpenwith(true);
      return;
    }
    if (e.key === 'ArrowRight' && document.activeElement === helpParent) {
      e.preventDefault();
      openHelp(true);
      return;
    }
    cycle(items, e);
  });
  submenu.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      closeSubmenu();
      returning = true;
      themeParent.focus();
      returning = false;
      return;
    }
    cycle(options, e);
  });
  const maybeOpenSubmenu = () => { if (!returning && !keyboardFocus) openSubmenu(); };
  themeParent.addEventListener('mouseenter', maybeOpenSubmenu);
  themeParent.addEventListener('click', maybeOpenSubmenu);
  menu.addEventListener('focusin', e => { if (e.target === themeParent) maybeOpenSubmenu(); });
  themeParent.addEventListener('mouseleave', () => {
    clearTimeout(submenuTimer);
    submenuTimer = setTimeout(() => { if (!submenu.matches(':hover')) closeSubmenu(); }, 120);
  });
  submenu.addEventListener('mouseenter', () => clearTimeout(submenuTimer));
  options.forEach(b => b.addEventListener('click', () => Profile.theme.apply(b.dataset.themeValue, true)));

  /* AT-A11Y-READ-1: the reading view, the one row of the View menu that changes
     how the document is displayed without changing a single colour. It writes
     data-reading="pure" on <html>, which is the only hook css/base.css reads:
     the wallpaper, the shortcut strip, the Recycle Bin, the build watermark,
     the caption bar, the toolbar, the address bar, the information bar, the
     status bar and the heading prefixes leave, and the window becomes a flat
     sheet of text at the same measured contrasts.

     The choice is kept in localStorage (profile-reading, value pure) and it is
     the only place it is written: nothing turns the reading view on before the
     visitor asks for it, so a first visit always gets the XP Luna desktop. The
     preference is read here rather than in the early head script, which owns
     the theme and belongs to another lane; this file is deferred, so it runs
     after the parse and before the first paint, and the desktop never flashes
     back on a reload.

     The row is a menuitemcheckbox, so the menu stays open while it is toggled
     and aria-checked carries the state to a screen reader: closing the menu
     would hide the only feedback the choice has. Shift+F10 or the ContextMenu
     key opens this menu from the keyboard, which is how a keyboard user turns
     the reading view on and off again once the shortcut strip is gone. */
  const readingRow = document.getElementById('xp-reading-toggle');
  const READING_KEY = 'profile-reading';
  const readingOn = () => document.documentElement.getAttribute('data-reading') === 'pure';
  const paintReading = () => {
    if (readingRow) readingRow.setAttribute('aria-checked', readingOn() ? 'true' : 'false');
  };
  const applyReading = on => {
    if (on) {
      /* Focus must never stay inside something the reading view hides: a
         shortcut of the strip, or a caption button of the bar, would be
         unfocusable and invisible at the same time. The main landmark takes it
         back, without scrolling, and the skip link is its tab stop. */
      const active = document.activeElement;
      if (active && active.closest &&
          active.closest('.desk, .desk-trash, .bar, .xp-toolbar, .xp-address, .xp-statusbar, .konq-toolbar, .konq-menubar, .ie-infobar')) {
        const main = document.getElementById('main-content');
        if (main) main.focus({ preventScroll: true });
      }
      document.documentElement.setAttribute('data-reading', 'pure');
    } else {
      document.documentElement.removeAttribute('data-reading');
    }
    try {
      if (on) localStorage.setItem(READING_KEY, 'pure');
      else localStorage.removeItem(READING_KEY);
    } catch (e) {}
    paintReading();
  };
  if (readingRow) {
    try { if (localStorage.getItem(READING_KEY) === 'pure') {
      document.documentElement.setAttribute('data-reading', 'pure');
    } } catch (e) {}
    paintReading();
    /* A button fires click for Enter, for Space and for a tap, so one listener
       is the whole keyboard and pointer surface of the row. */
    readingRow.addEventListener('click', () => applyReading(!readingOn()));
  }
  Profile.reading = { on: readingOn, apply: applyReading, toggle: () => applyReading(!readingOn()) };

  openwithMenu.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'Escape') {
      e.preventDefault();
      closeOpenwith();
      openwithReturning = true;
      openwithParent.focus();
      openwithReturning = false;
      return;
    }
    cycle(openwithOptions, e);
  });
  const maybeOpenWith = moveFocus => { if (!openwithReturning && !keyboardFocus) openOpenwith(moveFocus); };
  openwithParent.addEventListener('mouseenter', () => maybeOpenWith(false));
  openwithParent.addEventListener('click', () => maybeOpenWith(true));
  menu.addEventListener('focusin', e => { if (e.target === openwithParent) maybeOpenWith(false); });
  openwithParent.addEventListener('mouseleave', () => {
    clearTimeout(openwithTimer);
    openwithTimer = setTimeout(() => { if (!openwithMenu.matches(':hover')) closeOpenwith(); }, 120);
  });
  openwithMenu.addEventListener('mouseenter', () => clearTimeout(openwithTimer));
  openwithOptions.forEach(b => b.addEventListener('click', e => {
    e.stopPropagation();
    closeAll();
    const win = window.open(b.dataset.openTarget, '_blank', 'noopener');
    if (!win) window.location.href = b.dataset.openTarget;
  }));

  /* AT-ABOUT-2: the Help cascade, opened exactly like the two others, so a
     pointer hover, a click and ArrowRight from the parent row all reach the
     About row, and the row keeps its parent readable while it is open. */
  let helpTimer = null;
  let helpReturning = false;
  const closeHelp = () => {
    clearTimeout(helpTimer);
    helpMenu.hidden = true;
    helpMenu.setAttribute('aria-hidden', 'true');
    helpParent.setAttribute('aria-expanded', 'false');
  };
  const openHelp = moveFocus => {
    placeCascade(helpMenu, helpParent.getBoundingClientRect());
    helpParent.setAttribute('aria-expanded', 'true');
    if (moveFocus && helpOptions[0]) helpOptions[0].focus();
  };
  helpMenu.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'Escape') {
      e.preventDefault();
      closeHelp();
      helpReturning = true;
      helpParent.focus();
      helpReturning = false;
      return;
    }
    cycle(helpOptions, e);
  });
  const maybeOpenHelp = moveFocus => { if (!helpReturning && !keyboardFocus) openHelp(moveFocus); };
  helpParent.addEventListener('mouseenter', () => maybeOpenHelp(false));
  helpParent.addEventListener('click', () => maybeOpenHelp(true));
  menu.addEventListener('focusin', e => { if (e.target === helpParent) maybeOpenHelp(false); });
  helpParent.addEventListener('mouseleave', () => {
    clearTimeout(helpTimer);
    helpTimer = setTimeout(() => { if (!helpMenu.matches(':hover')) closeHelp(); }, 120);
  });
  helpMenu.addEventListener('mouseenter', () => clearTimeout(helpTimer));

  /* ---- AT-ABOUT-2: the About box ---------------------------------------- */
  /* Opened by the About row of the Help cascade, closed by its OK button, by
     the X of its title bar and by Escape, and moved by the shared drag helper
     of js/window-drag.js by its title bar. It is a window, not a modal: the
     page behind stays reachable, the way the Recycle Bin and the two Projects
     windows behave, so nothing here traps the Tab key. Closing gives the focus
     back to the control that opened the menu, or to the main landmark when the
     menu came from a right click and has no host, so a keyboard or switch user
     is never dropped on the body. The build hash and its date are the record
     js/watermark.js already fetched, read here through Profile.build: the
     markup carries the values of the last stamp, so the box reads correctly on
     file:// and in a test that never waits for the request. */
  const aboutWin = document.getElementById('about-win');
  const aboutBar = document.getElementById('about-drag');
  const aboutClose = document.getElementById('about-close');
  const aboutOk = document.getElementById('about-ok');
  const aboutBuild = document.getElementById('about-build');
  const aboutDate = document.getElementById('about-date');
  let aboutOpener = null;
  const aboutIsOpen = () => !!aboutWin && !aboutWin.hidden;
  /* The drag helper is published by js/window-drag.js, which loads after this
     defer script, so the window arms its move on the first open instead of at
     parse time: a helper that is not there yet is not an error. */
  let aboutDrag = null;
  const armAboutDrag = () => {
    if (aboutDrag || !aboutBar || !aboutWin) return;
    if (!window.Profile || !window.Profile.drag) return;
    aboutDrag = window.Profile.drag.attach(aboutBar, aboutWin, { moved: true, pin: true });
  };
  const closeAbout = () => {
    if (!aboutWin || aboutWin.hidden) return;
    aboutWin.hidden = true;
    if (aboutDrag) aboutDrag.cancel();
    const target = aboutOpener;
    aboutOpener = null;
    if (target && target.getClientRects().length) target.focus({ preventScroll: true });
  };
  const openAbout = from => {
    if (!aboutWin) return;
    armAboutDrag();
    syncAboutBuild();
    aboutOpener = from || document.getElementById('main-content');
    aboutWin.hidden = false;
    aboutWin.classList.remove('is-moved');
    aboutWin.style.left = '';
    aboutWin.style.top = '';
    const first = aboutOk || aboutClose;
    if (first) first.focus({ preventScroll: true });
  };
  if (aboutClose) aboutClose.addEventListener('click', closeAbout);
  if (aboutOk) aboutOk.addEventListener('click', closeAbout);
  if (aboutItem) aboutItem.addEventListener('click', e => {
    e.stopPropagation();
    /* The menu button that opened the menu is the focus host, and closeAll
       drops it, so it is read before the menu closes. */
    const host = menuFocusHost;
    closeAll();
    openAbout(host);
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !aboutIsOpen()) return;
    /* One key press closes one window: while another in page window is open,
       Escape belongs to that one, exactly like the Recycle Bin. */
    const others = ['#proj-win', '#proj-detail', '#props-panel', '#trash-win', '#coco-win']
      .map(sel => document.querySelector(sel))
      .filter(panel => !!panel && !panel.hidden);
    if (others.length) return;
    e.preventDefault();
    closeAbout();
  });
  /* js/watermark.js loads after this defer script, so Profile.build does not
     exist yet at parse time: the stamp is synced on each open instead, when
     the promise is published for sure. */
  const syncAboutBuild = () => {
    if (!aboutBuild || !window.Profile || !Profile.build || typeof Profile.build.then !== 'function') return;
    Profile.build.then(info => {
      if (!info || !Profile.isBuildHash || !Profile.isBuildHash(info.build)) return;
      aboutBuild.textContent = info.build.trim();
      if (aboutDate && typeof info.date === 'string' && info.date) {
        aboutDate.textContent = info.date;
        aboutDate.setAttribute('title', info.date);
      }
    });
  };

  const copyUrl = () => { try { navigator.clipboard.writeText(location.href).catch(() => {}); } catch (e) {} };
  const actions = {
    open: () => { location.href = '/index.md'; },
    copy: () => copyUrl(),
    quick: () => {
      const box = document.querySelector('#lang-' + (document.documentElement.lang === 'fr' ? 'fr' : 'en') + ' details.projects-details');
      if (box) { box.open = true; box.scrollIntoView({ block: 'center' }); }
    },
    refresh: () => Profile.nav.navigateToHash(location.hash || Profile.nav.navTargets().top),
    properties: btn => Profile.ui.open('props', btn)
  };
  menu.querySelectorAll('[data-action]').forEach(b => b.addEventListener('click', () => {
    closeAll();
    actions[b.dataset.action](b);
  }));

  /* Touch: a 500 ms press on the page opens the same #xp-menu, at the finger.
     The visible Menu button is the fallback where a long press is not
     discoverable. Both go through place(), so there is one menu, not two. */
  const openMenuAt = (x, y, host) => {
    closeAll();
    Profile.ui.close('addrHist');
    Profile.ui.close('drawer');
    menuFocusHost = host || null;
    menuOpenedAt = Date.now();
    menuOpenPoint = { x, y };
    place(menu, x, y);
    if (touchMenuBtn) touchMenuBtn.setAttribute('aria-expanded', 'true');
    const first = items.find(el => el.getClientRects().length > 0 &&
      window.getComputedStyle(el).display !== 'none');
    if (first) first.focus({ preventScroll: true });
  };
  let pressTimer = null;
  let pressPoint = null;
  let pressSwallow = false;
  let pressOpenedMenu = false;
  const clearPress = () => {
    if (pressTimer) clearTimeout(pressTimer);
    pressTimer = null;
    pressPoint = null;
    document.documentElement.classList.remove('is-long-pressing');
    /* The release click of a press that opened the menu is swallowed, however
       long the finger stayed down: no timer, no window. */
    if (pressOpenedMenu) {
      pressOpenedMenu = false;
      pressSwallow = true;
    }
  };
  /* A press on a field, a link or a button is that control's tap, never ours. */
  const pressBlocked = el => !el || !el.closest ||
    !!el.closest('input, textarea, select, a, button, [contenteditable], .xp-menu, .xp-addr-hist, .rail-backdrop');
  document.addEventListener('touchstart', e => {
    clearPress();
    /* A new gesture starts clean: whatever the previous release left armed is
       spent by its own click, never carried into this tap. */
    pressSwallow = false;
    if (e.touches.length !== 1 || pressBlocked(e.target)) return;
    const t = e.touches[0];
    pressPoint = { x: t.clientX, y: t.clientY };
    document.documentElement.classList.add('is-long-pressing');
    pressTimer = setTimeout(() => {
      pressTimer = null;
      const at = pressPoint;
      pressPoint = null;
      document.documentElement.classList.remove('is-long-pressing');
      if (!at) return;
      /* Android may have fired contextmenu first and opened the menu: opening
         again here would close, replace and refocus it. Either way this press
         owns a menu, so its release click has to be swallowed. */
      pressOpenedMenu = true;
      if (!menu.hidden && Date.now() - menuOpenedAt < 1000) return;
      openMenuAt(at.x, at.y);
    }, 500);
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!pressPoint || !e.touches.length) return;
    const t = e.touches[0];
    const dx = t.clientX - pressPoint.x;
    const dy = t.clientY - pressPoint.y;
    if (dx * dx + dy * dy > 100) clearPress();
  }, { passive: true });
  document.addEventListener('touchend', clearPress, { passive: true });
  document.addEventListener('touchcancel', clearPress, { passive: true });
  window.addEventListener('scroll', clearPress, { passive: true, capture: true });
  /* place() may clamp the menu under the finger, so the release click can land
     on an item. Swallow the first click after a long press whatever its
     target, exactly once: the next tap is a normal tap. */
  document.addEventListener('click', e => {
    if (!pressSwallow) return;
    pressSwallow = false;
    e.preventDefault();
    e.stopPropagation();
  }, true);
  if (touchMenuBtn) touchMenuBtn.addEventListener('click', e => {
    e.stopPropagation();
    if (!menu.hidden) { closeAll(); return; }
    const r = touchMenuBtn.getBoundingClientRect();
    openMenuAt(r.left, r.bottom + 4, touchMenuBtn);
  });

  /* The containment selector keeps a click on an item, or on a cascade, from
     closing the menu it belongs to. */
  Profile.ui.register('menu', {
    close: closeAll,
    outside: '#xp-menu, #xp-submenu, #xp-openwith-submenu, #xp-help-submenu'
  });
})();
