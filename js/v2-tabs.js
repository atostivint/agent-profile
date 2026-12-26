(() => {
  /* AT-V2-PORTAL-1: the page content is one sheet of four tabs instead of a
     scroll of eleven sections. The header, the tab strip and the scroll area
     live in index.html; this file only decides which panel is on screen, and
     keeps the three places that already named the current section in step with
     it: the URL hash, the two address fields of the chrome (Internet Explorer
     and Konqueror, both written through the single writer of js/core.js) and
     the information cell of the status bar.
     The page is bilingual as two complete layers, #lang-en and #lang-fr, so
     every id exists twice: the English set carries the plain id, the French
     set the -fr suffix, the convention the rest of the page already follows
     (lang-en, about-me-fr, skills-q-fr). A tab therefore drives both sets at
     once: switching the language keeps the tab the visitor was reading, and a
     click on a button of the layer that is not on screen still lands on the
     right panel.
     The four anchors the chrome already navigates to (#missions, #skills,
     #contact and their -fr twins) are kept inside the panels, so the IE
     toolbar, the Konqueror history and the Konqueror location field keep
     working: a hash that names an element of a panel opens that panel before
     the browser is asked to scroll, which is why the scroll is replayed here
     after the panel is shown.
     Nothing is written into the text of the page: the labels, the status
     wording and the panel order are the ones index.html declares. */

  const TABS = ['accueil', 'parcours', 'competences', 'contact'];
  const FALLBACK = 'accueil';
  const STATUS_EN = 'statusEn';
  const STATUS_FR = 'statusFr';

  const lang = () => (document.documentElement.lang === 'fr' ? 'fr' : 'en');
  const byId = id => document.getElementById(id);
  const sets = () => ['', '-fr'];

  const statusCell = () => {
    const bar = byId('xp-statusbar');
    return bar ? bar.querySelector('.sb-info') : null;
  };

  /* The hash is the tab name, so a tab is linkable, and it is written with the
     history API: the visitor stays on one page and the back button is not
     filled with four entries for four tabs. */
  const writeHash = name => {
    try {
      const url = new URL(location.href);
      url.hash = '#' + name;
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (e) {}
  };

  /* The address bar of the chrome has one writer already (js/core.js keeps the
     XP field and the Konqueror field identical), so this file asks it rather
     than writing a second time. The fallback covers the case the file is read
     on its own. */
  const writeAddr = name => {
    const nav = window.Profile && window.Profile.nav;
    if (nav && typeof nav.updateAddr === 'function') {
      nav.updateAddr('#' + name);
      return;
    }
    const url = 'https://alexandre.tostivint.bzh/#' + name;
    ['xp-address-input', 'konq-url-input'].forEach(id => {
      const field = byId(id);
      if (field) field.value = url;
    });
  };

  let current = '';

  const setTab = (name, options) => {
    const wanted = TABS.indexOf(name) < 0 ? FALLBACK : name;
    const opts = options || {};
    TABS.forEach(tab => {
      const on = tab === wanted;
      sets().forEach(sfx => {
        const button = byId('tab-' + tab + sfx);
        const view = byId('view-' + tab + sfx);
        if (button) {
          button.classList.toggle('retro-tab-active', on);
          button.setAttribute('aria-selected', on ? 'true' : 'false');
          /* A tab strip is one stop in the tab order: the arrows move inside
             it, so the panels and the rest of the page stay one Tab away. */
          button.tabIndex = on ? 0 : -1;
        }
        if (view) {
          view.classList.toggle('hidden', !on);
          view.hidden = !on;
        }
      });
    });
    current = wanted;
    if (!opts.keepHash) {
      writeHash(wanted);
      writeAddr(wanted);
    }
    const active = byId('tab-' + wanted + (lang() === 'fr' ? '-fr' : ''));
    /* AT-ANCHOR-REVIEW-1 A-B2: under 600px the tab row is one scrolling strip
       (css/mobile.css), so the tab that was just selected has to be brought
       into view or it stays half cut past the edge of the window. `nearest`
       on both axes is a no-op on the desktop strip, where all four tabs are
       already visible. */
    if (active) active.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const cell = statusCell();
    if (cell) {
      const key = lang() === 'fr' ? STATUS_FR : STATUS_EN;
      const text = active && active.dataset ? active.dataset[key] : '';
      cell.textContent = text || (active ? active.textContent.trim() : '');
    }
  };

  /* A hash names either a tab, or one anchor of the page. The anchors the
     chrome navigates to sit inside a panel, so the panel is opened first and
     the hash is left exactly as the writer of the address bar left it. */
  const tabOfHash = raw => {
    const value = String(raw || '').replace(/^#/, '');
    if (!value) return null;
    const bare = value.replace(/-fr$/, '');
    if (TABS.indexOf(bare) >= 0) {
      const known = byId('view-' + bare) || byId('view-' + bare + '-fr');
      return known ? { tab: bare, target: null } : null;
    }
    const target = byId(value) || byId(bare);
    if (!target) return null;
    const view = target.closest && target.closest('[data-tab-view]');
    const tab = view ? view.getAttribute('data-tab-view') : FALLBACK;
    return TABS.indexOf(tab) < 0 ? null : { tab: tab, target: target };
  };

  const syncFromHash = () => {
    const hit = tabOfHash(location.hash);
    if (!hit) return;
    setTab(hit.tab, { keepHash: true });
    /* Shown or hidden, the anchor was scrolled to by js/core.js while its
       panel still had no height: replay it now that the panel is on screen. */
    if (hit.target && hit.target.closest('[data-tab-view]')) {
      try { hit.target.scrollIntoView({ block: 'start' }); } catch (e) {}
    }
  };

  /* One handler for every control that names a tab: the four tabs of each
     layer, the two calls to action of the header and the three discreet links
     at the bottom of the home panel. */
  document.addEventListener('click', event => {
    const control = event.target && event.target.closest ? event.target.closest('[data-tab]') : null;
    if (!control) return;
    const name = control.getAttribute('data-tab');
    if (TABS.indexOf(name) < 0) return;
    event.preventDefault();
    setTab(name);
  });

  /* at-agent-profile#255: the folded 2013-2014 stretch of the parcours
     timeline (#view-parcours), carried over from the Pro timeline fold.
     The control is a native <details> (its summary is the XP-styled
     button), so it opens and closes with or without JavaScript, by
     click, tap, Enter or Space, and assistive tech announces the
     collapsed/expanded state of the disclosure itself. There is one
     <details> per language layer, so this listener puts every layer in
     the state the visitor chose: switching language then keeps the
     stretch as left. Setting open to the value it already holds fires
     no second toggle, so the sync settles instead of looping. */
  const appliquerRepli = ouvert => {
    document.querySelectorAll('.retro-tl-fold-details').forEach(repli => {
      repli.open = ouvert;
    });
    document.querySelectorAll('.retro-tl-fold').forEach(ligne => {
      ligne.setAttribute('data-open', ouvert ? 'true' : 'false');
    });
  };

  document.querySelectorAll('.retro-tl-fold-details').forEach(repli => {
    repli.addEventListener('toggle', () => appliquerRepli(!!repli.open));
  });

  /* Left and Right walk the strip, Home and End jump to its two ends, and the
     selection follows the focus, the way the rest of the page behaves. */
  [...document.querySelectorAll('.retro-nav[role="tablist"]')].forEach(list => {
    list.addEventListener('keydown', event => {
      const key = event.key;
      if (key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'Home' && key !== 'End') return;
      const buttons = [...list.querySelectorAll('[role="tab"]')];
      if (!buttons.length) return;
      const focused = event.target && event.target.closest ? event.target.closest('[role="tab"]') : null;
      const from = focused ? buttons.indexOf(focused) : buttons.findIndex(b => b.getAttribute('aria-selected') === 'true');
      let index = from < 0 ? 0 : from;
      if (key === 'ArrowLeft') index = (index - 1 + buttons.length) % buttons.length;
      else if (key === 'ArrowRight') index = (index + 1) % buttons.length;
      else if (key === 'Home') index = 0;
      else index = buttons.length - 1;
      event.preventDefault();
      const next = buttons[index];
      setTab(next.getAttribute('data-tab'));
      next.focus({ preventScroll: true });
    });
  });

  window.addEventListener('hashchange', syncFromHash);

  /* js/lang.js shows the other layer and says so with this event: the tab
     stays where it was, and the status cell switches to the wording of the
     language now on screen. */
  document.addEventListener('profile-langchange', () => {
    const hit = tabOfHash(location.hash);
    setTab(hit ? hit.tab : (current || FALLBACK), { keepHash: true });
  });

  /* The two hooks the tests and the console read, so a tab can be opened
     without a click and without a second copy of this logic. */
  const Profile = window.Profile || (window.Profile = {});
  Profile.tabs = { setTab: name => setTab(name), current: () => current, tabs: TABS.slice() };
  window.setTab = name => setTab(name);

  const start = tabOfHash(location.hash);
  setTab(start ? start.tab : FALLBACK, { keepHash: true });
})();
