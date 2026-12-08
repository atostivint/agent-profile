(() => {
  /* AT-DESKTOP-2: the desktop icons are draggable, like icons on a real
     desktop. A drag starts after 5 px of travel, the icon then floats
     absolutely inside the strip, clamped to it, and its final position is
     stored in localStorage under a dedicated key and restored on the next
     load. A drag never fires the click (the guard swallows the release
     click), and a plain click still opens the link or the window. */
  const desk = document.getElementById('desk');
  if (!desk) return;
  const KEY = 'profile-desk-layout';
  const items = [...desk.querySelectorAll('.desk-item')];
  const keyOf = el => el.getAttribute('data-desk') || el.id || ('i' + items.indexOf(el));
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
  const load = () => {
    try {
      const raw = localStorage.getItem(KEY);
      const p = raw ? JSON.parse(raw) : null;
      return p && typeof p === 'object' ? p : {};
    } catch (e) { return {}; }
  };
  const save = pos => { try { localStorage.setItem(KEY, JSON.stringify(pos)); } catch (e) {} };
  const deskBox = () => desk.getBoundingClientRect();
  const place = (el, x, y) => {
    const r = deskBox();
    el.classList.add('is-floating');
    el.style.left = Math.round(clamp(x, 0, Math.max(0, r.width - el.offsetWidth))) + 'px';
    el.style.top = Math.round(clamp(y, 0, Math.max(0, r.height - el.offsetHeight))) + 'px';
  };
  /* Restore the saved positions once the layout is known: the icons have
     fixed 32 px boxes, so the strip is already at its final size here. */
  const saved = load();
  items.forEach(el => {
    const p = saved[keyOf(el)];
    if (p && typeof p.x === 'number' && typeof p.y === 'number') place(el, p.x, p.y);
  });
  window.addEventListener('resize', () => {
    const r = deskBox();
    items.forEach(el => {
      if (!el.classList.contains('is-floating')) return;
      const b = el.getBoundingClientRect();
      place(el, b.left - r.left, b.top - r.top);
    });
  });
  const clickGuard = new WeakMap();
  let drag = null;
  items.forEach(el => {
    el.addEventListener('click', e => {
      if (clickGuard.get(el)) {
        clickGuard.delete(el);
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
    el.addEventListener('pointerdown', e => {
      clickGuard.delete(el);
      if (e.button !== undefined && e.button !== 0) return;
      drag = { el, id: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, ox: 0, oy: 0 };
    });
    el.addEventListener('pointermove', e => {
      if (!drag || drag.el !== el || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
      const dx = e.clientX - drag.sx;
      const dy = e.clientY - drag.sy;
      if (!drag.moved) {
        if (Math.sqrt(dx * dx + dy * dy) < 5) return;
        drag.moved = true;
        const b = el.getBoundingClientRect();
        const r = deskBox();
        drag.ox = b.left - r.left;
        drag.oy = b.top - r.top;
        el.classList.add('is-floating', 'is-dragging');
        try { el.setPointerCapture(e.pointerId); } catch (err) {}
      }
      place(el, drag.ox + dx, drag.oy + dy);
      e.preventDefault();
    });
    const end = e => {
      if (!drag || drag.el !== el) return;
      if (e && e.pointerId !== undefined && e.pointerId !== drag.id) return;
      if (drag.moved) {
        const b = el.getBoundingClientRect();
        const r = deskBox();
        const pos = load();
        pos[keyOf(el)] = { x: Math.round(b.left - r.left), y: Math.round(b.top - r.top) };
        save(pos);
        clickGuard.set(el, true);
        el.classList.remove('is-dragging');
      }
      drag = null;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  });
})();

(() => {
  /* AT-TRASH-2, rebuilt by AT-TRASH-3: the Recycle Bin easter egg. A click on
     the desktop bin opens the Explorer window declared with the other windows
     in index.html, and the window behaves like the rest of the shell: it drags
     by its title bar through the shared helper of js/window-drag.js, resizes
     through js/window-resize.js, closes from its caption button, from Escape or
     from a second click on the bin, and it hands the focus back to the bin when
     it closes, as a dialog that is not modal should. Escape is only taken while
     no other in page window is open, so one key press still closes one window.
     What changed with AT-TRASH-3 is the client area: it is the two pane
     Explorer window of Windows XP, not the alert box. The two tasks live in the
     left task pane, so this module drives two task buttons and no footer:
     "Empty the Recycle Bin" hides the four rows and shows the clean empty
     state, "Restore all items" brings them back, and each task is disabled in
     the state where it has nothing to do. The rows of the details list are
     selectable, by click or with the arrow keys of a grid, and the single
     status bar counts them. The list is markup, never built here, and the count
     is the only text this module writes: it keeps its data-en/data-fr pair in
     step with the rows on screen, so the page language script can swap it like
     any other label. The state is not persisted: the bin belongs to the page
     load that opened it. */
  const win = document.getElementById('trash-win');
  if (!win) return;
  const bin = document.getElementById('desk-trash');
  const bar = document.getElementById('trash-drag');
  const closeBtn = document.getElementById('trash-close');
  const table = document.getElementById('trash-table');
  const list = document.getElementById('trash-list');
  const emptyMsg = document.getElementById('trash-empty');
  const emptyBtn = document.getElementById('trash-empty-btn');
  const restoreBtn = document.getElementById('trash-restore-btn');
  const count = document.getElementById('trash-count');
  const rows = list ? [...list.querySelectorAll('.trash-item')] : [];
  const COUNT = {
    full: { en: rows.length + ' objects', fr: rows.length + ' objets' },
    empty: { en: '0 objects', fr: '0 objet' }
  };
  let opener = null;
  /* The count is the one node whose text follows the state, so its pair of
     labels is rewritten first and the visible text is then read back from the
     pair: the language script does exactly the same on a language change. */
  const setCount = emptied => {
    if (!count) return;
    const spec = emptied ? COUNT.empty : COUNT.full;
    count.dataset.en = spec.en;
    count.dataset.fr = spec.fr;
    const lang = document.documentElement.lang === 'fr' ? 'fr' : 'en';
    count.textContent = spec[lang];
  };
  /* One selected row at a time, the roving tabindex of a grid: the selected row
     is the only one a Tab reaches, and the arrow keys walk the list. */
  const selectedRow = () => rows.filter(row => row.getAttribute('aria-selected') === 'true')[0] || null;
  const selectRow = (row, focus) => {
    rows.forEach(other => {
      const on = other === row;
      other.setAttribute('aria-selected', on ? 'true' : 'false');
      other.tabIndex = on ? 0 : -1;
    });
    if (focus && row) row.focus();
  };
  const clearSelection = () => rows.forEach(row => {
    row.setAttribute('aria-selected', 'false');
    row.tabIndex = row === rows[0] ? 0 : -1;
  });
  const render = emptied => {
    rows.forEach(row => { row.hidden = emptied; });
    if (list) list.hidden = emptied;
    if (table) table.hidden = emptied;
    if (emptyMsg) emptyMsg.hidden = !emptied;
    if (emptyBtn) emptyBtn.disabled = emptied;
    if (restoreBtn) restoreBtn.disabled = !emptied;
    clearSelection();
    setCount(emptied);
  };
  const open = from => {
    opener = from || bin;
    win.hidden = false;
    win.classList.remove('is-moved');
    win.style.left = '';
    win.style.top = '';
    if (bin) bin.setAttribute('aria-expanded', 'true');
    const first = closeBtn || win;
    first.focus();
  };
  const close = () => {
    if (win.hidden) return;
    win.hidden = true;
    if (bin) bin.setAttribute('aria-expanded', 'false');
    if (opener && opener.getClientRects().length) opener.focus();
  };
  if (bin) {
    bin.addEventListener('click', () => {
      if (win.hidden) open(bin);
      else close();
    });
  }
  if (closeBtn) closeBtn.addEventListener('click', close);
  /* A click selects the row it lands on; the arrow keys walk the same list from
     the keyboard, so the four files can be selected without a pointer. */
  rows.forEach(row => row.addEventListener('click', () => selectRow(row, false)));
  if (list) {
    list.addEventListener('keydown', e => {
      const row = e.target.closest ? e.target.closest('.trash-item') : null;
      if (!row || row.hidden) return;
      const at = rows.indexOf(row);
      const last = rows.length - 1;
      let next = null;
      if (e.key === 'ArrowDown') next = rows[Math.min(last, at + 1)];
      else if (e.key === 'ArrowUp') next = rows[Math.max(0, at - 1)];
      else if (e.key === 'Home') next = rows[0];
      else if (e.key === 'End') next = rows[last];
      else if (e.key === ' ' || e.key === 'Enter') next = row;
      if (!next) return;
      e.preventDefault();
      selectRow(next, true);
    });
  }
  if (emptyBtn) emptyBtn.addEventListener('click', () => {
    render(true);
    /* A disabled control cannot keep the focus, so the one task left takes it:
       the keyboard path empties and restores without leaving the window. */
    if (restoreBtn) restoreBtn.focus();
  });
  if (restoreBtn) restoreBtn.addEventListener('click', () => {
    render(false);
    /* Restoring brings the list back and disables the task that just ran, so the
       focus lands on the first row of the list instead of on a dead button. */
    if (rows[0]) rows[0].focus();
  });
  if (window.Profile && window.Profile.drag && bar) {
    window.Profile.drag.attach(bar, win, { moved: true, pin: true });
  }
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || win.hidden) return;
    /* AT-COCO-1: the Coco mini-window of the Contact tab paints over this one
       (337 against 335), so Escape belongs to it while both are open: one key
       press still closes one window. */
    const others = ['#proj-win', '#proj-detail', '#props-panel', '#coco-win']
      .map(sel => document.querySelector(sel))
      .filter(panel => !!panel && !panel.hidden);
    if (others.length) return;
    e.preventDefault();
    close();
  });
  render(false);
})();
