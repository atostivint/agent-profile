/* js/startmenu.js
 * AT-STARTMENU-1: the desktop taskbar of the four desktop themes, the XP Start
 * menu and the KDE 3.5 K menu.
 *
 * Three jobs, and nothing else:
 * 1. The bar takes its place at the bottom of the desktop, above the desktop
 *    furniture and under the windows, and it reads the minimized windows state
 *    only to stay out of the dock: AT-MINIMIZE-1 to AT-MINIMIZE-3 own the
 *    mini-bars of #min-dock, and css/startmenu.css lifts that dock above the
 *    bar so the two never overlap. Nothing about minimizing changes here.
 * 2. The clock of the tray, in the format the page language asks for.
 * 3. The two menus. Each one is opened by its button, closed by Escape, by a
 *    click outside, by a language or theme change, and by the row that was
 *    clicked; the arrow keys, Home and End walk the rows, the theme rows are a
 *    radio group like the Appearance cascade of the context menu, and the
 *    focus always goes back to the button that opened the menu.
 *
 * The menus only reach what already exists on the page: the sections of the
 * profile, the three in page windows, the CV, /index.md, the Crisp chat and
 * the theme writer of js/theme.js. No Run box, no invented link, no new
 * window. The bar and its menus are painted by css/startmenu.css, per theme.
 */
(() => {
  const Profile = window.Profile || (window.Profile = {});
  const root = document.documentElement;
  const bar = document.getElementById('tb');
  if (!bar) return;
  const clock = document.getElementById('tb-clock');
  const xpMenu = document.getElementById('tb-menu');
  const kMenu = document.getElementById('tb-kmenu');
  const startBtn = document.getElementById('tb-start');
  const kBtn = document.getElementById('tb-k');
  const isFr = () => root.getAttribute('lang') === 'fr';

  /* 1. The minimized windows stay where AT-MINIMIZE-3 put them: the #min-dock
     of js/window-minimize.js, in the bottom right corner, above the Recycle
     Bin. They are not reparented into the bar, because a mini-bar reports a
     fixed geometry (right edge of the viewport, 160x28, at least one bar height
     clear of the bottom edge) and a bar that hides itself under 600 px would
     take the mini-bars with it. css/startmenu.css lifts the dock above the bar
     instead, so the bar and the stack never overlap. */

  /* 2. The clock, 24 hour in French and 12 hour in English, the way the XP
     tray follows the locale. The full date is the tooltip, so the bar stays
     one line tall. */
  const two = n => (n < 10 ? '0' + n : String(n));
  const writeClock = () => {
    if (!clock) return;
    const now = new Date();
    const fr = isFr();
    const h = now.getHours();
    const m = two(now.getMinutes());
    clock.textContent = fr ? two(h) + ':' + m
                           : (h % 12 === 0 ? 12 : h % 12) + ':' + m + (h < 12 ? ' AM' : ' PM');
    const day = now.toLocaleDateString(fr ? 'fr-FR' : 'en-GB',
                                       { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    clock.setAttribute('title', day);
  };
  writeClock();
  setInterval(writeClock, 15000);

  /* 3. The menus. */
  const menus = [
    { el: xpMenu, btn: startBtn },
    { el: kMenu, btn: kBtn }
  ].filter(m => m.el && m.btn);
  if (!menus.length) return;
  const rowsOf = menu => [...menu.querySelectorAll('[role="menuitem"], [role="menuitemradio"]')]
    .filter(el => el.offsetParent !== null);
  const focus = el => { if (!el) return; try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } };
  let current = null;
  const disclosureOf = menu => menu.querySelector('[data-tb-action="themes"]');
  const themeListOf = menu => menu.querySelector('.tb-themes');
  const collapseThemes = () => menus.forEach(m => {
    const list = themeListOf(m.el);
    const parent = disclosureOf(m.el);
    if (list) list.hidden = true;
    if (parent) parent.setAttribute('aria-expanded', 'false');
  });
  const close = () => {
    if (!current) { collapseThemes(); return; }
    const host = current;
    const active = document.activeElement;
    menus.forEach(m => {
      m.el.hidden = true;
      m.btn.setAttribute('aria-expanded', 'false');
    });
    current = null;
    collapseThemes();
    if (active && host.el.contains(active)) focus(host.btn);
  };
  const open = (menu, last) => {
    close();
    menu.el.hidden = false;
    menu.btn.setAttribute('aria-expanded', 'true');
    current = menu;
    /* The theme list of the context menu is a disclosure; the one of the bar
       opens with the menu, closed, so the eight actions of the menu stay the
       first thing a keyboard user walks. */
    const rows = rowsOf(menu.el);
    focus(last ? rows[rows.length - 1] : rows[0]);
  };
  menus.forEach(m => {
    m.btn.addEventListener('click', () => { if (current === m) close(); else open(m, false); });
    m.btn.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp') { e.preventDefault(); open(m, true); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); open(m, false); }
      else if (e.key === 'Escape' && current === m) { e.preventDefault(); close(); }
    });
    m.el.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
      /* Tab leaves the menu the way it leaves any popup: the menu closes and
         the browser takes the focus where the visitor asked. */
      if (e.key === 'Tab') { close(); return; }
      const rows = rowsOf(m.el);
      if (!rows.length) return;
      const at = rows.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); focus(rows[(at + 1) % rows.length]); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); focus(rows[(at - 1 + rows.length) % rows.length]); }
      else if (e.key === 'Home') { e.preventDefault(); focus(rows[0]); }
      else if (e.key === 'End') { e.preventDefault(); focus(rows[rows.length - 1]); }
    });
  });
  /* One popup for the bar, so the click outside handling of js/core.js closes
     it and no module has to know the bar exists. */
  Profile.ui.register('startmenu', { close, isOpen: () => !!current, outside: '#tb, #tb-menu, #tb-kmenu' });

  /* The rows that are not links: the three in page windows, the theme
     disclosure and the theme radios. A row that is a link, or the Crisp
     launcher of the tray, only closes the menu and lets its own module work. */
  const showWindow = (id, opener) => {
    const win = document.getElementById(id);
    if (!win || !win.hidden) return;
    const trigger = document.getElementById(opener);
    if (trigger) trigger.click();
  };
  const showProps = () => {
    const win = document.getElementById('props-panel');
    if (!win || !win.hidden) return;
    Profile.ui.open('props');
    if (win.hidden) showWindow('props-panel', 'desk-props');
  };
  const themeRows = [...document.querySelectorAll('#tb-menu [data-theme-value], #tb-kmenu [data-theme-value]')];
  const syncThemes = () => {
    const theme = root.getAttribute('data-theme');
    themeRows.forEach(button => button.setAttribute('aria-checked', String(button.dataset.themeValue === theme)));
  };
  const pickTheme = value => {
    if (Profile.theme && typeof Profile.theme.apply === 'function') Profile.theme.apply(value, true);
    syncThemes();
  };
  const toggleThemes = row => {
    const menu = row.closest('.tb-menu, .tb-kmenu');
    const list = menu && themeListOf(menu);
    if (!list) return;
    const opening = list.hidden;
    list.hidden = !opening;
    row.setAttribute('aria-expanded', String(opening));
    if (opening) focus(list.querySelector('[role="menuitemradio"]'));
  };
  menus.forEach(m => {
    m.el.addEventListener('click', event => {
      const row = event.target.closest('.tb-mi');
      if (!row) return;
      const theme = row.dataset.themeValue;
      if (theme) { pickTheme(theme); close(); return; }
      const action = row.dataset.tbAction;
      if (action === 'themes') { event.preventDefault(); toggleThemes(row); return; }
      if (action === 'projects') { close(); showWindow('proj-win', 'desk-projets'); return; }
      if (action === 'props') { close(); showProps(); return; }
      if (action === 'trash') { close(); showWindow('trash-win', 'desk-trash'); return; }
      /* AT-PRO-RETURN-1: the shut down row opens the XP dialog instead of
         closing into nothing. The dialog owns its focus and its Escape key; this
         module only hands it the row that opened it, for the focus restore. */
      if (action === 'shutdown') { close(); if (Profile.proReturn) Profile.proReturn.open(row); return; }
      close();
    });
  });

  /* The one row whose target depends on the language: the profile is written
     twice on the page, once per language, and js/core.js already owns the
     pairs. Read them instead of restating the anchors here. */
  const syncLinks = () => {
    const nav = Profile.nav && typeof Profile.nav.navTargets === 'function' ? Profile.nav.navTargets() : null;
    const hash = nav && nav.top ? nav.top : (isFr() ? '#alexandre-tostivint-fr' : '#alexandre-tostivint');
    document.querySelectorAll('.tb-link-profile').forEach(link => link.setAttribute('href', hash));
  };
  syncLinks();
  syncThemes();
  document.addEventListener('profile-langchange', () => { close(); syncLinks(); writeClock(); });
  document.addEventListener('profile-themechange', () => { close(); syncThemes(); });
})();
