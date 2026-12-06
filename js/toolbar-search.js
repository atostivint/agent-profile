(() => {
  /* The browser chrome of the page: the Internet Explorer address bar and its
     history, the find in page search, the Konqueror location bar and toolbar,
     the rail drawer on a phone, the toolbar buttons and the window caption
     buttons that are not minimize. Hash navigation itself lives in core.js,
     because the context menu and the assistant bubble navigate too; this file
     only feeds it and keeps the address bar in step. */
  const Profile = window.Profile || (window.Profile = {});
  const navTargets = Profile.nav.navTargets;
  const navigateToHash = Profile.nav.navigateToHash;
  const updateAddr = Profile.nav.updateAddr;
  const konqInput = document.getElementById('konq-url-input');
  const win = document.querySelector('.win');

  document.querySelectorAll('.rail nav a').forEach(a => a.addEventListener('click', e => {
    const h = a.getAttribute('href');
    if (h && h.startsWith('#')) {
      e.preventDefault();
      navigateToHash(h);
    }
  }));

  const find = document.getElementById('xp-search');
  const findStatus = document.getElementById('xp-search-status');
  const clearSearchMarks = () => {
    document.querySelectorAll('mark[data-search-hit]').forEach(m => {
      const parent = m.parentNode;
      while (m.firstChild) parent.insertBefore(m.firstChild, m);
      parent.removeChild(m);
      parent.normalize();
    });
  };
  const resetSearch = () => {
    clearSearchMarks();
    if (findStatus) { findStatus.hidden = true; findStatus.textContent = ''; }
  };
  const runSearch = () => {
    if (!find || !findStatus) return;
    clearSearchMarks();
    const term = find.value.trim();
    if (!term) {
      findStatus.hidden = true;
      findStatus.textContent = '';
      return;
    }
    const fr = document.documentElement.lang === 'fr';
    const body = document.querySelector('#lang-' + (fr ? 'fr' : 'en') + ' .body');
    const needle = term.toLowerCase();
    let count = 0;
    let first = null;
    if (body) {
      const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT, {
        acceptNode: node => {
          const parent = node.parentElement;
          if (!parent || /^(SCRIPT|STYLE|MARK)$/.test(parent.tagName)) return NodeFilter.FILTER_REJECT;
          return node.nodeValue.toLowerCase().indexOf(needle) >= 0 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        }
      });
      const hits = [];
      while (walker.nextNode()) hits.push(walker.currentNode);
      hits.forEach(node => {
        const text = node.nodeValue;
        const lower = text.toLowerCase();
        const frag = document.createDocumentFragment();
        let cursor = 0;
        let at = lower.indexOf(needle);
        while (at >= 0) {
          frag.appendChild(document.createTextNode(text.slice(cursor, at)));
          const mark = document.createElement('mark');
          mark.setAttribute('data-search-hit', '');
          mark.textContent = text.slice(at, at + term.length);
          frag.appendChild(mark);
          if (!first) first = mark;
          count += 1;
          cursor = at + term.length;
          at = lower.indexOf(needle, cursor);
        }
        frag.appendChild(document.createTextNode(text.slice(cursor)));
        node.parentNode.replaceChild(frag, node);
      });
    }
    findStatus.hidden = false;
    const unit = fr ? (count === 1 ? ' résultat' : ' résultats') : (count === 1 ? ' result' : ' results');
    findStatus.textContent = count ? count + unit : (fr ? 'Aucun résultat' : 'No results');
    if (first) {
      const details = first.closest('details.projects-details');
      if (details && !details.open) details.open = true;
      first.scrollIntoView({ block: 'center' });
    }
  };

  const addrDrop = document.getElementById('xp-addr-drop');
  const addrHist = document.getElementById('xp-addr-hist');
  const closeAddrHist = () => {
    if (!addrHist) return;
    addrHist.hidden = true;
    if (addrDrop) addrDrop.setAttribute('aria-expanded', 'false');
  };
  if (addrDrop && addrHist) {
    addrDrop.addEventListener('click', e => {
      e.stopPropagation();
      Profile.ui.close('menu');
      const open = addrHist.hidden;
      addrHist.hidden = !open;
      addrDrop.setAttribute('aria-expanded', String(open));
    });
  }

  /* AT-KDE3-3: the Konqueror controls of the kde3 chrome, in the order
     konqueror.rc of kdebase 3.5.9 declares them. The location bar carries the
     history menu and the EraseLocation action, the main toolbar carries back,
     forward, reload, stop and print. Each handler is attached to the element
     the markup already has, and none of them is theme aware: the two XP
     themes hide these controls, so a hidden button is simply never clicked. */
  const konqHistBtn = document.getElementById('konq-hist-btn');
  const konqHist = document.getElementById('konq-hist');
  const closeKonqHist = () => {
    if (!konqHist) return;
    konqHist.hidden = true;
    if (konqHistBtn) konqHistBtn.setAttribute('aria-expanded', 'false');
  };
  if (konqHistBtn && konqHist) {
    konqHistBtn.addEventListener('click', e => {
      e.stopPropagation();
      Profile.ui.close('menu');
      closeAddrHist();
      const open = konqHist.hidden;
      konqHist.hidden = !open;
      konqHistBtn.setAttribute('aria-expanded', String(open));
    });
  }
  /* The location field of Konqueror is editable: Enter and the Go action both
     send what it holds, and anything without a hash goes back to the top. */
  const goKonq = () => {
    if (!konqInput) return;
    const at = konqInput.value.trim().indexOf('#');
    navigateToHash(at >= 0 ? konqInput.value.trim().slice(at) : navTargets().top);
  };
  if (konqInput) konqInput.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    goKonq();
  });
  const konqAction = (id, run) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', e => {
      e.stopPropagation();
      closeKonqHist();
      run();
    });
  };
  konqAction('konq-go', goKonq);
  konqAction('konq-clear', () => {
    if (!konqInput) return;
    konqInput.value = '';
    konqInput.focus();
  });
  konqAction('konq-back', () => history.back());
  konqAction('konq-forward', () => history.forward());
  konqAction('konq-reload', () => location.reload());
  konqAction('konq-stop', () => { try { window.stop(); } catch (e) {} });
  konqAction('konq-print', () => { try { window.print(); } catch (e) {} });

  const railToggle = document.getElementById('rail-toggle');
  const railClose = document.getElementById('rail-close');
  const railBackdrop = document.getElementById('rail-backdrop');
  const mobileMq = window.matchMedia ? window.matchMedia('(max-width: 600px)') : null;
  const openDrawer = () => {
    if (!railToggle || !railBackdrop) return;
    Profile.ui.close('menu');
    closeAddrHist();
    closeKonqHist();
    document.documentElement.classList.add('nav-open');
    railToggle.setAttribute('aria-expanded', 'true');
    railBackdrop.hidden = false;
    if (railClose) railClose.focus({ preventScroll: true });
  };
  const closeDrawer = restoreFocus => {
    if (!document.documentElement.classList.contains('nav-open')) return;
    document.documentElement.classList.remove('nav-open');
    if (railToggle) railToggle.setAttribute('aria-expanded', 'false');
    if (railBackdrop) railBackdrop.hidden = true;
    if (restoreFocus && railToggle && railToggle.getClientRects().length > 0) {
      railToggle.focus({ preventScroll: true });
    }
  };
  if (railToggle) railToggle.addEventListener('click', e => {
    e.stopPropagation();
    if (document.documentElement.classList.contains('nav-open')) closeDrawer(true);
    else openDrawer();
  });
  if (railClose) railClose.addEventListener('click', () => closeDrawer(true));
  if (railBackdrop) railBackdrop.addEventListener('click', () => closeDrawer(true));
  document.querySelectorAll('.rail nav a').forEach(a => a.addEventListener('click', () => {
    if (mobileMq && mobileMq.matches) closeDrawer(false);
  }));
  if (mobileMq && typeof mobileMq.addEventListener === 'function') {
    mobileMq.addEventListener('change', e => { if (!e.matches) closeDrawer(false); });
  } else {
    window.addEventListener('resize', () => { if (window.innerWidth > 600) closeDrawer(false); });
  }

  document.querySelectorAll('[data-nav]').forEach(b => b.addEventListener('click', e => {
    e.stopPropagation();
    closeAddrHist();
    closeKonqHist();
    const target = navTargets()[b.dataset.nav];
    if (target) navigateToHash(target);
  }));
  /* Toolbar buttons */
  const searchBtn = document.querySelector('[data-tool="search"]');
  if (searchBtn) searchBtn.addEventListener('click', () => {
    if (find && find.value.trim()) runSearch();
    else if (find) { find.focus(); find.select(); }
  });
  if (find) {
    find.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); runSearch(); }
    });
    find.addEventListener('input', () => { if (!find.value) resetSearch(); });
    find.addEventListener('search', () => { if (!find.value) resetSearch(); });
  }
  const goBtn = document.querySelector('.xp-go');
  if (goBtn) goBtn.addEventListener('click', () => navigateToHash(location.hash || navTargets().top));
  /* AT-RESIZE-1: a maximized window ignores the geometry the resize handles
     pinned, and gets that size back on restore, so maximize, restore and the
     manual size do not fight over width and margins. */
  let maxGeometry = null;
  document.querySelectorAll('[data-window]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.window === 'max') {
      const on = win.classList.toggle('is-maximized');
      b.setAttribute('aria-pressed', String(on));
      if (on) {
        if (win.classList.contains('is-sized')) {
          maxGeometry = ['width', 'height', 'marginLeft', 'marginTop'].map(p => win.style[p]);
          win.style.width = '';
          win.style.height = '';
          win.style.marginLeft = '';
          win.style.marginTop = '';
        }
      } else if (maxGeometry) {
        ['width', 'height', 'marginLeft', 'marginTop'].forEach((p, i) => { win.style[p] = maxGeometry[i]; });
        maxGeometry = null;
      }
    }
  }));
  const deskLang = document.getElementById('desk-lang');
  if (deskLang) deskLang.addEventListener('click', () => {
    Profile.ui.close('menu');
    closeAddrHist();
    resetSearch();
    updateAddr(location.hash);
  });

  /* The three transient chrome popups close on the shared click and Escape
     handlers in core.js: the containment selectors are the ones the single
     block inlined, and the drawer answers the key while it is open. */
  Profile.ui.register('addrHist', { close: closeAddrHist, outside: '.xp-addr-box' });
  Profile.ui.register('konqHist', { close: closeKonqHist, outside: '.konq-url' });
  Profile.ui.register('drawer', {
    close: restoreFocus => closeDrawer(!!restoreFocus),
    isOpen: () => document.documentElement.classList.contains('nav-open')
  });
})();
