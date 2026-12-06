(() => {
  /* AT-MINIMIZE-1: minimize/restore through local mini-bars, XP themes only.
     The "_" caption button of an XP window (.win, #proj-win, #proj-detail,
     #props-panel) hides the window and leaves a 160x28 mini-bar in #min-dock
     in the bottom right corner of the desktop; clicking a mini-bar restores
     its window and removes the mini-bar. Several minimized windows stack as
     several mini-bars in the same dock. Outside the XP and XP dark themes
     the buttons are hidden and this handler is a no-op, so KDE 3 keeps its
     exact behaviour. */
  const root = document.documentElement;
  const dock = document.getElementById('min-dock');
  if (!dock) return;
  const isXp = () => {
    const t = root.getAttribute('data-theme');
    return t === 'xp' || t === 'xp-dark';
  };
  const bars = new Map();
  const windows = [
    { key: 'main', el: document.querySelector('.win'),
      btn: document.querySelector('.win [data-window="min"]'),
      title: () => { const t = document.querySelector('.win .bar .title-xp'); return (t ? t.textContent : '').trim(); },
      ico: () => { const i = document.querySelector('.win .bar .xp-window-icon img'); return i ? i.getAttribute('src') : ''; },
      hide: el => el.classList.add('is-minimized'),
      show: el => el.classList.remove('is-minimized'),
      isHidden: el => el.classList.contains('is-minimized') },
    { key: 'proj-win', el: document.getElementById('proj-win'),
      btn: document.getElementById('proj-min'),
      title: () => { const t = document.querySelector('#proj-win .proj-title'); return (t ? t.textContent : '').trim(); },
      ico: () => { const i = document.querySelector('#proj-win .proj-bar-ico'); return i ? i.getAttribute('src') : ''; },
      hide: el => { el.hidden = true; },
      show: el => { el.hidden = false; },
      isHidden: el => el.hidden },
    { key: 'proj-detail', el: document.getElementById('proj-detail'),
      btn: document.getElementById('proj-detail-min'),
      title: () => { const t = document.getElementById('proj-detail-title'); return (t ? t.textContent : '').trim(); },
      ico: () => { const i = document.getElementById('proj-detail-ico'); return i ? i.getAttribute('src') : ''; },
      hide: el => { el.hidden = true; },
      show: el => { el.hidden = false; },
      isHidden: el => el.hidden },
    { key: 'props', el: document.getElementById('props-panel'),
      btn: document.getElementById('props-min'),
      title: () => { const t = document.getElementById('props-title'); return (t ? t.textContent : '').trim(); },
      ico: () => 'img/xp/xp-properties.png',
      hide: el => { el.hidden = true; },
      show: el => { el.hidden = false; },
      isHidden: el => el.hidden }
  ].filter(cfg => cfg.el && cfg.btn);

  const syncDock = () => { dock.hidden = bars.size === 0; };
  const removeBar = cfg => {
    const bar = bars.get(cfg.el);
    if (bar) bar.remove();
    bars.delete(cfg.el);
    cfg.el.removeAttribute('data-minimized');
    syncDock();
  };
  const restore = cfg => {
    if (!bars.has(cfg.el)) return;
    removeBar(cfg);
    cfg.show(cfg.el);
    try { cfg.btn.focus({ preventScroll: true }); } catch (e) { cfg.btn.focus(); }
  };
  const minimize = cfg => {
    if (!isXp() || bars.has(cfg.el) || cfg.isHidden(cfg.el)) return;
    cfg.hide(cfg.el);
    cfg.el.setAttribute('data-minimized', 'true');
    const label = cfg.title();
    const bar = document.createElement('button');
    bar.type = 'button';
    bar.className = 'min-bar';
    bar.setAttribute('data-win', cfg.key);
    const ico = cfg.ico();
    if (ico) {
      const img = document.createElement('img');
      img.src = ico; img.alt = ''; img.width = 16; img.height = 16;
      bar.appendChild(img);
    }
    const lbl = document.createElement('span');
    lbl.className = 'min-bar-lbl';
    lbl.textContent = label;
    bar.appendChild(lbl);
    bar.setAttribute('aria-label', (root.getAttribute('lang') === 'fr' ? 'Restaurer ' : 'Restore ') + label);
    bar.addEventListener('click', () => restore(cfg));
    dock.appendChild(bar);
    bars.set(cfg.el, bar);
    syncDock();
  };
  windows.forEach(cfg => cfg.btn.addEventListener('click', () => minimize(cfg)));
  /* A window reopened by another control while minimized (desktop icon,
     Escape, context menu) drops its mini-bar: the minimized state is gone. */
  const mo = new MutationObserver(muts => {
    muts.forEach(m => {
      if (m.attributeName === 'hidden' && !m.target.hidden) {
        const cfg = windows.find(c => c.el === m.target);
        if (cfg && bars.has(cfg.el)) removeBar(cfg);
      }
    });
  });
  windows.forEach(cfg => {
    if (cfg.key !== 'main') mo.observe(cfg.el, { attributes: true, attributeFilter: ['hidden'] });
  });
})();
