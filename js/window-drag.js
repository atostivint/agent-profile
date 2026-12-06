(() => {
  /* The Projects folder, its details sheet and the Properties sheet all move
     by their title bar, so the pointer logic lives in one place. The options
     carry the differences the windows have: the Projects windows pin their
     geometry on press and mark themselves as moved, and the Properties sheet
     only moves while its lock is unlocked, so it is the one that needs the
     returned cancel handle when it is closed or locked mid drag. */
  const Profile = window.Profile || (window.Profile = {});
  const viewport = () => ({
    w: document.documentElement.clientWidth,
    h: document.documentElement.clientHeight
  });
  /* Every move lands on a whole pixel and stays inside the viewport, so a
     dragged window never adds a scrollbar to the page behind it. */
  const attach = (handle, panel, options) => {
    const opts = options || {};
    const noop = { cancel: () => {} };
    if (!handle || !panel) return noop;
    const blocked = typeof opts.blocked === 'function' ? opts.blocked : () => false;
    let state = null;
    const put = (x, y) => {
      const v = viewport();
      if (opts.moved) panel.classList.add('is-moved');
      panel.style.left = Math.round(Math.max(0, Math.min(x, v.w - panel.offsetWidth))) + 'px';
      panel.style.top = Math.round(Math.max(0, Math.min(y, v.h - panel.offsetHeight))) + 'px';
    };
    handle.addEventListener('pointerdown', e => {
      if (blocked()) return;
      if (e.target.closest('button')) return;
      e.preventDefault();
      const r = panel.getBoundingClientRect();
      state = { id: e.pointerId, x: e.clientX, y: e.clientY, left: r.left, top: r.top };
      if (opts.moved) panel.classList.add('is-moved');
      if (opts.pin) {
        panel.style.left = Math.round(r.left) + 'px';
        panel.style.top = Math.round(r.top) + 'px';
      }
      try { handle.setPointerCapture(e.pointerId); } catch (err) {}
    });
    const move = e => {
      if (!state || (e.pointerId !== undefined && e.pointerId !== state.id)) return;
      if (blocked()) return;
      put(state.left + (e.clientX - state.x), state.top + (e.clientY - state.y));
    };
    const end = e => {
      if (!state) return;
      if (e && e.pointerId !== undefined && e.pointerId !== state.id) return;
      try { if (e && e.pointerId !== undefined) handle.releasePointerCapture(e.pointerId); } catch (err) {}
      state = null;
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    /* Closing a window or locking it mid drag drops the armed state, so the
       next pointer move does not write a position onto a hidden panel. */
    return { cancel: () => { state = null; } };
  };
  Profile.drag = { attach };
})();
