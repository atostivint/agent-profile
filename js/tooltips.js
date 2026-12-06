(() => {
  /* AT-TOOLTIPS-1: native-style Windows XP tooltips on the desktop icons.
     Every .desk-item (the strip icons, the language flag and the Recycle
     Bin) carries its label in data-en/data-fr, the same attributes the rest
     of the site localizes; the tooltip reads the one of the current language.
     The language flag carries no data-en/data-fr (its label names the target
     language, not the current one, and setLabels would wipe the button), so
     for it the tooltip falls back to the title, which the language script
     keeps in the current language. On hover (pointerenter) and on keyboard
     focus (focusin) the infotip appears after the Windows delay of about
     500 ms; it hides on leave, focus loss, click, pointerdown (a drag never
     keeps a tooltip), scroll and Escape. While visible, the native title
     bubble is stashed away so the two never overlap, and restored on hide.
     The single tooltip element is created on show and removed from the DOM
     on hide: nothing tooltip related sits in the DOM at rest. It is
     position: fixed, anchored to its icon, flipped above the icon when there
     is no room below (the Recycle Bin sits at the bottom) and clamped inside
     the viewport on both axes, so it is never cut and never widens the page,
     at 390 px included. */
  const DELAY = 500;
  const GAP = 6;
  const MARGIN = 4;
  const items = [...document.querySelectorAll('.desk-item')];
  if (!items.length) return;
  let tip = null;
  let host = null;
  let timer = null;
  let pressed = false;
  const stash = new WeakMap();
  const lang = () => (document.documentElement.lang === 'fr' ? 'fr' : 'en');
  const textOf = el => el.getAttribute('data-' + lang()) || el.getAttribute('title') || el.getAttribute('data-en') || '';
  const clearTimer = () => { if (timer) { clearTimeout(timer); timer = null; } };
  const restoreTitle = el => {
    if (!el) return;
    const t = stash.get(el);
    if (t !== undefined && t !== null) el.setAttribute('title', t);
    stash.delete(el);
    el.removeAttribute('aria-describedby');
  };
  const hide = () => {
    clearTimer();
    if (host) restoreTitle(host);
    host = null;
    if (tip) { tip.remove(); tip = null; }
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
    const text = textOf(el);
    if (!text) return;
    if (!stash.has(el)) stash.set(el, el.getAttribute('title'));
    el.removeAttribute('title');
    el.setAttribute('aria-describedby', 'xp-tooltip');
    tip = document.createElement('div');
    tip.className = 'xp-tooltip';
    tip.id = 'xp-tooltip';
    tip.setAttribute('role', 'tooltip');
    tip.setAttribute('data-en', el.getAttribute('data-en') || el.getAttribute('title') || '');
    tip.setAttribute('data-fr', el.getAttribute('data-fr') || el.getAttribute('title') || '');
    tip.textContent = text;
    document.body.appendChild(tip);
    place();
  };
  const enter = el => {
    if (pressed) return;
    if (host === el && (timer || tip)) return;
    hide();
    host = el;
    clearTimer();
    timer = setTimeout(() => { timer = null; if (host === el && !pressed) show(el); }, DELAY);
  };
  const leave = el => {
    if (host !== el) return;
    hide();
  };
  items.forEach(el => {
    el.addEventListener('pointerenter', () => enter(el));
    el.addEventListener('pointerleave', () => leave(el));
    el.addEventListener('focusin', () => enter(el));
    el.addEventListener('focusout', () => leave(el));
    el.addEventListener('pointerdown', () => { pressed = true; hide(); });
    el.addEventListener('click', hide);
  });
  window.addEventListener('pointerup', () => { pressed = false; }, { passive: true });
  window.addEventListener('pointercancel', () => { pressed = false; }, { passive: true });
  window.addEventListener('scroll', hide, { capture: true, passive: true });
  window.addEventListener('resize', () => { if (tip) place(); }, { passive: true });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
  document.addEventListener('profile-langchange', () => {
    if (tip && host) {
      tip.setAttribute('data-en', host.getAttribute('data-en') || host.getAttribute('title') || '');
      tip.setAttribute('data-fr', host.getAttribute('data-fr') || host.getAttribute('title') || '');
      tip.textContent = textOf(host);
      stash.set(host, host.getAttribute('title'));
      place();
    }
  });
})();
