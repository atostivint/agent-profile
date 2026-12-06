(() => {
  /* The System Properties sheet: the #props-panel shell, the embedded
     stats.html document and the profile-context, profile-tab, profile-close
     and profile-ready messages it trades with it, plus the desktop icon that
     opens it and the context menu entry that asks for it through the
     namespace. The AT-STATUSBAR-1 scroll cells of this window and of the page
     live here too, because one of them reads the embedded document. */
  const Profile = window.Profile || (window.Profile = {});
  const propsPanel = document.getElementById('props-panel');
  const propsDrag = document.getElementById('props-drag');
  const propsLock = document.getElementById('props-lock');
  const propsAbout = document.getElementById('props-about');
  const propsClose = document.getElementById('props-close');
  const propsFrame = document.getElementById('props-frame');
  let propsOpener = null;
  let propsDragCtl = null;
  let propsFrameKey = null;
  const propsTheme = () => document.documentElement.getAttribute('data-theme') || 'default';
  const propsLang = () => (document.documentElement.lang === 'fr' ? 'fr' : 'en');
  /* tab is optional: only an explicit open names a tab. Theme and language changes
     omit it so the iframe keeps the tab the visitor is on. */
  const postPropsContext = tab => {
    if (!propsFrame || !propsFrame.contentWindow) return;
    const message = { type: 'profile-context', theme: propsTheme(), lang: propsLang(), embedded: true };
    if (typeof tab === 'string') message.tab = tab;
    try {
      propsFrame.contentWindow.postMessage(message, location.origin);
    } catch (e) {}
  };
  const unbindPropsFrame = () => {
    if (!propsFrameKey) return;
    try { propsFrameKey.doc.removeEventListener('keydown', propsFrameKey.fn); } catch (e) {}
    propsFrameKey = null;
  };
  const bindPropsFrame = () => {
    if (!propsFrame) return;
    const doc = propsFrame.contentDocument;
    if (!doc || (propsFrameKey && propsFrameKey.doc === doc)) return;
    unbindPropsFrame();
    const fn = e => {
      if (e.key === 'Escape') { e.preventDefault(); closeProps(); }
    };
    doc.addEventListener('keydown', fn);
    propsFrameKey = { doc, fn };
  };
  const openProps = opener => {
    if (!propsPanel) return;
    propsOpener = opener || null;
    if (propsFrame && !propsFrame.getAttribute('src')) {
      propsFrame.setAttribute('src', propsFrame.dataset.src || 'stats.html');
    }
    propsPanel.hidden = false;
    bindPropsFrame();
    postPropsContext('system');
    if (propsClose) propsClose.focus();
  };
  const closeProps = () => {
    if (!propsPanel || propsPanel.hidden) return;
    propsPanel.hidden = true;
    if (propsDragCtl) propsDragCtl.cancel();
    unbindPropsFrame();
    const usable = el => el && typeof el.focus === 'function' &&
                         !el.closest('[hidden]') && el.getClientRects().length > 0;
    if (usable(propsOpener)) propsOpener.focus();
    else {
      const main = document.getElementById('main-content');
      if (main && typeof main.focus === 'function') main.focus();
    }
  };
  if (propsFrame) propsFrame.addEventListener('load', () => { bindPropsFrame(); postPropsContext(); });
  const deskProps = document.getElementById('desk-props');
  if (deskProps) deskProps.addEventListener('click', () => openProps(deskProps));
  document.addEventListener('profile-themechange', () => postPropsContext());
  document.addEventListener('profile-langchange', () => postPropsContext());
  if (propsAbout) propsAbout.addEventListener('click', () => {
    if (!propsFrame || !propsFrame.contentWindow) return;
    try {
      propsFrame.contentWindow.postMessage({ type: 'profile-tab', tab: 'about' }, location.origin);
    } catch (e) {}
  });
  window.addEventListener('message', e => {
    if (e.origin !== location.origin) return;
    if (!propsFrame || e.source !== propsFrame.contentWindow) return;
    const data = e.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'profile-close') closeProps();
    else if (data.type === 'profile-ready') postPropsContext();
  });
  if (propsClose) propsClose.addEventListener('click', closeProps);
  if (propsLock) {
    propsLock.addEventListener('click', () => {
      const wasLocked = propsLock.getAttribute('aria-checked') === 'true';
      if (wasLocked) {
        const r = propsPanel.getBoundingClientRect();
        propsPanel.classList.add('is-unlocked');
        propsPanel.style.left = Math.round(r.left) + 'px';
        propsPanel.style.top = Math.round(r.top) + 'px';
        propsLock.setAttribute('aria-checked', 'false');
      } else {
        propsLock.setAttribute('aria-checked', 'true');
        if (propsDragCtl) propsDragCtl.cancel();
      }
    });
  }
  /* The title bar drags the sheet through the shared helper, which refuses to
     move it while the lock is on and holds the frame to the viewport. */
  propsDragCtl = Profile.drag.attach(propsDrag, propsPanel, {
    blocked: () => !propsLock || propsLock.getAttribute('aria-checked') === 'true'
  });

  /* The sheet is a popup for the shared Escape handler only: a click outside
     it leaves it open, as the single block did, so a visitor can read the
     page and the sheet side by side. */
  Profile.ui.register('props', { close: closeProps, open: openProps });

  /* AT-STATUSBAR-1: every status bar scroll cell (data-sb-pos) shows the
     scroll position of its window: the visible language panel above 600px
     and the page under it for the main window (no data-sb-target), the
     window body for the in-page dialogs, the embedded document for the
     Properties panel. Updated on scroll and resize. */
  const cells = [...document.querySelectorAll('[data-sb-pos]')];
  const targetOf = cell => {
    const sel = cell.getAttribute('data-sb-target');
    return sel ? document.querySelector(sel) : null;
  };
  /* the scroll host: the page for the main window, the element itself for
     the in-page dialog bodies, the embedded window for the iframe (null
     until stats.html is loaded) */
  const hostOf = cell => {
    const target = targetOf(cell);
    if (!target) return window;
    if (target.tagName === 'IFRAME') return target.contentWindow || null;
    return target;
  };
  /* AT-SCROLL-1: above 600px the main window scrolls its own visible
     language panel, under 600px the page scrolls. Resolved on every read so
     a language switch moves the cell to the panel now on screen. */
  const mainPanel = () => {
    const panel = document.querySelector('.win .lang:not([hidden])');
    if (!panel) return null;
    return panel.scrollHeight - panel.clientHeight > 1 ? panel : null;
  };
  const pctOf = cell => {
    const target = targetOf(cell);
    if (target && target.tagName === 'IFRAME') {
      const doc = target.contentDocument;
      const el = doc && doc.documentElement;
      const max = el ? el.scrollHeight - target.clientHeight : 0;
      return max > 0 ? Math.round((el.scrollTop || 0) / max * 100) : 0;
    }
    if (target) {
      const max = target.scrollHeight - target.clientHeight;
      return max > 0 ? Math.round(target.scrollTop / max * 100) : 0;
    }
    const panel = mainPanel();
    if (panel) {
      const panelMax = panel.scrollHeight - panel.clientHeight;
      return panelMax > 0 ? Math.round(panel.scrollTop / panelMax * 100) : 0;
    }
    const el = document.documentElement;
    const max = el.scrollHeight - window.innerHeight;
    return max > 0 ? Math.round((window.scrollY || el.scrollTop || 0) / max * 100) : 0;
  };
  const update = cell => {
    const txt = pctOf(cell) + ' %';
    if (cell.textContent !== txt) cell.textContent = txt;
  };
  const bind = cell => {
    const host = hostOf(cell);
    if (host && host !== cell._sbHost && host.addEventListener) {
      cell._sbHost = host;
      /* capture: the main window scrolls an inner panel, and scroll does not
         bubble, but it still reaches window on the way down */
      host.addEventListener('scroll', cell._sbFn, { passive: true, capture: true });
    }
    update(cell);
  };
  cells.forEach(cell => { cell._sbFn = () => update(cell); bind(cell); });
  window.addEventListener('resize', () => cells.forEach(update), { passive: true });
  /* the embedded stats.html loads lazily: rebind and refresh once it is in */
  if (propsFrame) propsFrame.addEventListener('load', () => cells.forEach(bind));
})();
