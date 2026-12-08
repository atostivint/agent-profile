(() => {
  /* AT-RESIZE-1: manual resizing of the windows in the page. The main window,
     the System Properties panel and the Projects folder each get the eight hit
     zones of a Windows frame, plus the status bar grip they already draw as
     their bottom right corner. A drag pins the geometry first, so the box stops
     recentring and only the dragged edge follows the pointer; every frame is
     clamped to the minimum size of that window and to the viewport, the content
     box of main for the window in the document flow and the viewport for the
     two floating windows. Below 601px the handles are hidden by CSS and a
     pinned size is dropped here, so the mobile layout keeps its full width
     window and no horizontal overflow. Drag, minimize and maximize keep their
     own behaviour: minimize hides the window with its size intact, maximize
     clears the pinned size and restore puts it back. */
  const dirs = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
  const viewport = () => ({
    w: document.documentElement.clientWidth,
    h: document.documentElement.clientHeight
  });
  /* Content box of the container a window in the document flow sits in, in
     client pixels: a resize there must stay inside that box, not the viewport,
     or the page behind it would grow a horizontal scrollbar. */
  const contentBox = el => {
    const host = el.parentElement || document.body;
    const cs = getComputedStyle(host);
    const r = host.getBoundingClientRect();
    const pl = parseFloat(cs.paddingLeft) || 0;
    const pr = parseFloat(cs.paddingRight) || 0;
    const pt = parseFloat(cs.paddingTop) || 0;
    return { left: r.left + pl, top: r.top + pt, width: Math.max(0, r.width - pl - pr) };
  };
  const resizable = (el, cfg) => {
    if (!el) return null;
    const minW = cfg.minW;
    const minH = cfg.minH;
    let st = null;
    const pin = r => {
      el.classList.add('is-sized');
      el.style.width = Math.round(r.width) + 'px';
      el.style.height = Math.round(r.height) + 'px';
      if (cfg.flow) {
        const box = contentBox(el);
        el.style.marginLeft = Math.round(r.left - box.left) + 'px';
        el.style.marginTop = Math.round(r.top - box.top) + 'px';
      } else {
        el.style.left = Math.round(r.left) + 'px';
        el.style.top = Math.round(r.top) + 'px';
      }
    };
    const start = (e, dir) => {
      if (!el.getClientRects().length) return;
      if (e.button !== undefined && e.button !== 0) return;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      e.preventDefault();
      pin(r);
      st = {
        id: e.pointerId, dir, x: e.clientX, y: e.clientY,
        left: r.left, top: r.top, w: r.width, h: r.height,
        box: cfg.flow ? contentBox(el) : null
      };
      el.classList.add('is-resizing');
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
    };
    const move = e => {
      if (!st) return;
      if (e.pointerId !== undefined && st.id !== undefined && e.pointerId !== st.id) return;
      const v = viewport();
      const east = st.dir.indexOf('e') >= 0;
      const west = st.dir.indexOf('w') >= 0;
      const north = st.dir.indexOf('n') >= 0;
      const south = st.dir.indexOf('s') >= 0;
      /* 16px of gutter around a floating window, so a window grown to its
         maximum stays clear of the scrollbar; below that it stops instead of
         overflowing the viewport. */
      const bounds = st.box
        ? { left: st.box.left, top: 0, right: st.box.left + st.box.width, bottom: 1e9 }
        : { left: 0, top: 0, right: v.w - 16, bottom: v.h - 16 };
      let w = st.w;
      let h = st.h;
      let left = st.left;
      let top = st.top;
      if (east) w = st.w + (e.clientX - st.x);
      else if (west) w = st.w - (e.clientX - st.x);
      if (south) h = st.h + (e.clientY - st.y);
      else if (north) h = st.h - (e.clientY - st.y);
      w = Math.max(minW, Math.min(w, Math.max(minW, bounds.right - bounds.left)));
      h = Math.max(minH, Math.min(h, Math.max(minH, bounds.bottom - bounds.top)));
      if (west) left = st.left + (st.w - w);
      if (north) top = st.top + (st.h - h);
      if ((east || west) && left < bounds.left) { w -= bounds.left - left; left = bounds.left; }
      if ((east || west) && left + w > bounds.right) w = bounds.right - left;
      if ((north || south) && top < bounds.top) { h -= bounds.top - top; top = bounds.top; }
      if ((north || south) && top + h > bounds.bottom) h = bounds.bottom - top;
      w = Math.max(w, minW);
      h = Math.max(h, minH);
      el.style.width = Math.round(w) + 'px';
      el.style.height = Math.round(h) + 'px';
      if (st.box) {
        el.style.marginLeft = Math.round(left - st.box.left) + 'px';
        el.style.marginTop = Math.round(top - st.box.top) + 'px';
      } else {
        el.style.left = Math.round(left) + 'px';
        el.style.top = Math.round(top) + 'px';
      }
    };
    const end = e => {
      if (!st) return;
      if (e && e.pointerId !== undefined && st.id !== undefined && e.pointerId !== st.id) return;
      st = null;
      el.classList.remove('is-resizing');
    };
    if (cfg.flow) el.classList.add('rz-on');
    dirs.forEach(dir => {
      const handle = document.createElement('span');
      handle.className = 'rz rz-' + dir;
      handle.setAttribute('data-rz', dir);
      handle.setAttribute('aria-hidden', 'true');
      handle.addEventListener('pointerdown', e => start(e, dir));
      el.appendChild(handle);
    });
    if (cfg.grip) cfg.grip.addEventListener('pointerdown', e => start(e, 'se'));
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    return {
      /* Back to the CSS geometry: the window recentres, the mobile layout is
         untouched. */
      reset: () => {
        st = null;
        el.classList.remove('is-sized', 'is-resizing');
        el.style.width = '';
        el.style.height = '';
        if (cfg.flow) {
          el.style.marginLeft = '';
          el.style.marginTop = '';
        } else {
          el.style.left = '';
          el.style.top = '';
        }
      },
      /* A shrunken viewport must not leave a window wider than the room it has:
         the same clamp, applied to the size the visitor chose. */
      clamp: () => {
        if (!el.classList.contains('is-sized') || !el.getClientRects().length) return;
        const r = el.getBoundingClientRect();
        const v = viewport();
        if (cfg.flow) {
          const limit = contentBox(el).width;
          el.style.width = Math.round(Math.min(Math.max(r.width, minW), Math.max(minW, limit))) + 'px';
          return;
        }
        const w = Math.min(Math.max(r.width, minW), Math.max(minW, v.w - 16));
        const h = Math.min(Math.max(r.height, minH), Math.max(minH, v.h - 16));
        el.style.width = Math.round(w) + 'px';
        el.style.height = Math.round(h) + 'px';
        el.style.left = Math.round(Math.max(0, Math.min(r.left, v.w - 16 - w))) + 'px';
        el.style.top = Math.round(Math.max(0, Math.min(r.top, v.h - 16 - h))) + 'px';
      }
    };
  };
  const wins = [
    resizable(document.querySelector('.win'), { flow: true, minW: 360, minH: 320,
      grip: document.querySelector('#xp-statusbar .sb-grip') }),
    resizable(document.getElementById('props-panel'), { minW: 420, minH: 340,
      grip: document.querySelector('#props-status .sb-grip') }),
    resizable(document.getElementById('proj-win'), { minW: 340, minH: 260,
      grip: document.querySelector('#proj-status .sb-grip') }),
    /* AT-TRASH-3: the Recycle Bin is an Explorer window too, so it takes the
       eight hit zones of the frame and the grip of its status bar. Its floor is
       the two panes side by side, 180px of task pane plus a list that can still
       hold the three columns. */
    resizable(document.getElementById('trash-win'), { minW: 420, minH: 260,
      grip: document.querySelector('#trash-grip') })
  ].filter(Boolean);
  const onViewport = () => {
    const narrow = window.matchMedia ? window.matchMedia('(max-width: 600px)').matches : window.innerWidth <= 600;
    wins.forEach(win => { if (narrow) win.reset(); else win.clamp(); });
  };
  window.addEventListener('resize', onViewport, { passive: true });
  onViewport();
})();
