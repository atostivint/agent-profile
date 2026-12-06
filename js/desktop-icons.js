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
