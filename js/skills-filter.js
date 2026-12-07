(() => {
  /* AT-SKILLS-2: the Skills section answers a need instead of asking the
     visitor to read ninety tags. The finder above the list filters as the
     visitor types, on the input event and with no debounce, because walking
     one list of ninety tags is cheaper than a timer that makes the page feel
     late. A tag is a hit when its own label, the label of its category row,
     or the abbreviation it is known by matches the term, so "k8s" finds
     Kubernetes and "AWS" lights the whole AWS row. The confirmation under
     the field is built from the hits and their categories, both read from the
     page: the wording lives in data-msg-en/data-msg-fr and the two fallbacks
     in data-none-* and data-more-*, so no sentence is written here.
     Every tag is also a tooltip host. The context is read from data-tip-en or
     data-tip-fr on the tag, and falls back to the same attributes on the
     category label of its row, which is where the generic context of a
     family sits: this file adds no fact of its own. Hover shows it after a
     short delay, keyboard focus shows it at once, and it goes away when the
     pointer leaves the tag, on focusout, on Escape and on a language switch.
     A scroll keeps it anchored to the tag and drops it only once the tag has
     left the viewport. The tooltip is one element, created on show and
     removed on hide, position fixed and clamped inside the viewport, so the
     scrolling window never cuts it and it never widens the page at 390 px.
     AT-V2-PORTAL-1: on the tabbed page a tag also answers on click, so a
     visitor without a pointer that hovers reads the same context in the line
     under the field. The text is the one the tag already carries, or the one
     of its category row, exactly as the tooltip reads it: nothing is written
     here that the page does not state.
     Everything is scoped to .skills-finder and .skills-list. The Internet
     Explorer find bar is js/toolbar-search.js and is not touched: it works on
     #xp-search and on its own mark[data-search-hit] elements. */
  const finders = [...document.querySelectorAll('.skills-finder')];
  if (!finders.length) return;

  const TIP_ID = 'skills-tip';
  const DELAY = 180;
  const GAP = 6;
  const MARGIN = 6;
  /* Focusing a tag that sits lower in the window makes the browser scroll it
     into view, and those scroll events arrive with the tag still outside the
     viewport: the grace window lets the scroll settle before it may drop the
     tooltip the focus just asked for. */
  const SCROLL_GRACE = 400;
  /* Abbreviations only: k8s names Kubernetes, nothing else is translated. */
  const ALIASES = { k8s: 'kubernetes' };
  const lang = () => (document.documentElement.lang === 'fr' ? 'fr' : 'en');
  const fold = value => (value || '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

  const listOf = finder => {
    const section = finder.closest('section');
    return section ? section.querySelector('.skills-list') : null;
  };
  const clearMarks = list => {
    if (!list) return;
    list.classList.remove('is-filtering');
    list.querySelectorAll('.stag').forEach(tag => tag.classList.remove('is-hit', 'is-miss'));
    list.querySelectorAll('li').forEach(row => row.classList.remove('is-hit', 'is-miss'));
  };
  const matches = (haystack, term) => {
    if (!haystack || !term) return false;
    const target = ALIASES[term] || term;
    if (haystack.indexOf(target) >= 0) return true;
    const tokens = target.split(' ').filter(token => token.length > 1);
    return tokens.length > 1 && tokens.every(token => haystack.indexOf(token) >= 0);
  };
  const attr = (el, name) => (el ? el.getAttribute(name) : '') || '';
  const apply = finder => {
    const input = finder.querySelector('.skills-q');
    const out = finder.querySelector('.skills-out');
    const list = listOf(finder);
    if (!input || !out || !list) return;
    const language = lang();
    const term = fold(input.value);
    clearMarks(list);
    if (!term) { out.textContent = ''; return; }
    list.classList.add('is-filtering');
    const hits = [];
    list.querySelectorAll('li').forEach(row => {
      const cat = row.querySelector('.skill-cat');
      const catLabel = cat ? cat.textContent.trim() : '';
      const rowHit = matches(fold(catLabel), term);
      let rowHits = 0;
      row.querySelectorAll('.stag').forEach(tag => {
        const label = tag.textContent.trim();
        const hit = rowHit || matches(fold(label), term);
        tag.classList.add(hit ? 'is-hit' : 'is-miss');
        if (hit) { rowHits += 1; hits.push(catLabel ? label + ' (' + catLabel + ')' : label); }
      });
      row.classList.add(rowHits ? 'is-hit' : 'is-miss');
    });
    if (!hits.length) {
      out.textContent = attr(out, 'data-none-' + language);
      return;
    }
    const shown = hits.slice(0, 3);
    const rest = hits.length - shown.length;
    const more = rest > 0 ? attr(out, 'data-more-' + language).replace('{n}', String(rest)) : '';
    out.textContent = attr(out, 'data-msg-' + language).replace('{list}', shown.join(' / ')) + more;
  };

  /* ---- the tooltip: one fixed element, created on show ------------------ */
  let tip = null;
  let host = null;
  let timer = null;
  let shownAt = 0;
  const clearTimer = () => { if (timer) { clearTimeout(timer); timer = null; } };
  const hide = () => {
    clearTimer();
    if (host) host.removeAttribute('aria-describedby');
    host = null;
    if (tip) { tip.remove(); tip = null; }
  };
  const textOf = (el, language) => {
    const own = el.getAttribute('data-tip-' + language);
    if (own) return own;
    const row = el.closest('li');
    const cat = row ? row.querySelector('.skill-cat') : null;
    return attr(cat, 'data-tip-' + language);
  };
  const place = () => {
    if (!tip || !host) return;
    const r = host.getBoundingClientRect();
    const vw = window.innerWidth || document.documentElement.clientWidth;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const tw = tip.offsetWidth;
    const th = tip.offsetHeight;
    let left = Math.round(r.left + r.width / 2 - tw / 2);
    left = Math.max(MARGIN, Math.min(left, Math.max(MARGIN, vw - tw - MARGIN)));
    let top = Math.round(r.bottom + GAP);
    if (top + th > vh - MARGIN) top = Math.round(r.top - th - GAP);
    if (top < MARGIN) top = MARGIN;
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  };
  const show = el => {
    const text = textOf(el, lang());
    if (!text) return;
    hide();
    host = el;
    tip = document.createElement('div');
    tip.className = 'skills-tip';
    tip.id = TIP_ID;
    tip.setAttribute('role', 'tooltip');
    const name = document.createElement('b');
    name.textContent = el.textContent.trim();
    tip.appendChild(name);
    tip.appendChild(document.createTextNode(text));
    document.body.appendChild(tip);
    el.setAttribute('aria-describedby', TIP_ID);
    shownAt = Date.now();
    place();
  };
  const tags = [...document.querySelectorAll('.skills-list .stag')];
  tags.forEach(el => {
    /* A tag is a tooltip host, so it has to be reachable without a mouse. */
    el.setAttribute('tabindex', '0');
    el.addEventListener('pointerenter', () => {
      if (host === el && (timer || tip)) return;
      hide();
      host = el;
      timer = setTimeout(() => { timer = null; if (host === el) show(el); }, DELAY);
    });
    el.addEventListener('pointerleave', () => { if (host === el) hide(); });
    /* focusin and focusout, like the desktop infotips of js/tooltips.js: they
       bubble, so one listener per tag is enough and the tag needs no child
       hook to keep the context in step with the keyboard. */
    el.addEventListener('focusin', () => { show(el); });
    el.addEventListener('focusout', () => { if (host === el) hide(); });
    /* Click and tap answer in the line under the field: the same context the
       tooltip shows on hover, without having to hover. */
    el.addEventListener('click', () => {
      const text = textOf(el, lang());
      if (!text) return;
      const list = el.closest('.skills-list');
      const section = list ? list.closest('section') : null;
      const out = section ? section.querySelector('.skills-out') : null;
      if (!out) return;
      out.textContent = el.textContent.trim() + ' : ' + text;
    });
  });
  /* Scrolling follows the tag instead of dropping the tooltip: focusing a tag
     that sits lower in the window makes the browser scroll it into view, and
     a hide-on-scroll rule would erase the tip the focus just asked for. It is
     dropped only once the tag itself has left the viewport. */
  window.addEventListener('scroll', () => {
    if (!tip || !host) return;
    if (Date.now() - shownAt < SCROLL_GRACE) { place(); return; }
    const r = host.getBoundingClientRect();
    if (r.bottom < 0 || r.top > (window.innerHeight || document.documentElement.clientHeight)) {
      hide();
      return;
    }
    place();
  }, { capture: true, passive: true });
  window.addEventListener('resize', () => { if (tip) place(); }, { passive: true });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') hide(); });

  finders.forEach(finder => {
    const input = finder.querySelector('.skills-q');
    if (!input) return;
    input.addEventListener('input', () => apply(finder));
    input.addEventListener('search', () => apply(finder));
    input.addEventListener('keydown', event => {
      if (event.key === 'Escape' && input.value) {
        input.value = '';
        apply(finder);
      }
    });
    apply(finder);
  });
  /* A language switch changes both the labels and the tips, so the filter is
     dropped rather than kept on words that are no longer on screen. */
  document.addEventListener('profile-langchange', () => {
    hide();
    finders.forEach(finder => {
      const input = finder.querySelector('.skills-q');
      const out = finder.querySelector('.skills-out');
      if (input) input.value = '';
      if (out) out.textContent = '';
      clearMarks(listOf(finder));
    });
  });
})();
