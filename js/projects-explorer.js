(() => {
  /* Projets folder: an Explorer window inside the page, not a page. The nine
     projects, their descriptions in both languages and their links are
     already in the markup, so this script opens, closes, drags and swaps the
     visible card. It adds no content of its own. The details window is a
     Properties sheet: the title bar carries the project icon and the
     "Propriétés de" prefix is localized by the page language script. */
  const Profile = window.Profile || (window.Profile = {});
  const win = document.getElementById('proj-win');
  if (!win) return;
  const deskBtn = document.getElementById('desk-projets');
  const winBar = document.getElementById('proj-bar');
  const winClose = document.getElementById('proj-close');
  const detail = document.getElementById('proj-detail');
  const detailBar = document.getElementById('proj-detail-bar');
  const detailClose = document.getElementById('proj-detail-close');
  const detailName = document.getElementById('proj-detail-name');
  const detailStatusName = document.getElementById('proj-detail-status-name');
  const detailIco = document.getElementById('proj-detail-ico');
  const items = [...win.querySelectorAll('[data-proj]')];
  const cards = [...detail.querySelectorAll('.proj-card')];
  let opener = null;
  let detailOpener = null;
  const viewport = () => ({
    w: document.documentElement.clientWidth,
    h: document.documentElement.clientHeight
  });
  /* Every move lands on a whole pixel and stays inside the viewport, so a
     dragged window never adds a scrollbar to the page behind it. */
  const put = (el, x, y) => {
    const v = viewport();
    el.classList.add('is-moved');
    el.style.left = Math.round(Math.max(0, Math.min(x, v.w - el.offsetWidth))) + 'px';
    el.style.top = Math.round(Math.max(0, Math.min(y, v.h - el.offsetHeight))) + 'px';
  };
  const openDetail = item => {
    detailOpener = item;
    const slug = item.dataset.proj;
    cards.forEach(card => { card.hidden = card.dataset.proj !== slug; });
    const label = item.querySelector('.proj-lbl');
    if (detailName) detailName.textContent = label ? label.textContent.trim() : slug;
    /* AT-STATUSBAR-1: the Properties window status bar names the project. */
    if (detailStatusName) detailStatusName.textContent = detailName ? detailName.textContent : slug;
    const ico = item.querySelector('img');
    if (detailIco && ico) detailIco.setAttribute('src', ico.getAttribute('src'));
    items.forEach(i => i.setAttribute('aria-expanded', String(i === item)));
    detail.hidden = false;
    /* Beside the folder window when there is room, under it otherwise, and
       above it as a last resort. */
    const r = win.getBoundingClientRect();
    const v = viewport();
    let x = r.right + 10;
    let y = r.top + 8;
    if (x + detail.offsetWidth > v.w) {
      x = r.left;
      y = r.bottom + 10;
      if (y + detail.offsetHeight > v.h) y = r.top - detail.offsetHeight - 10;
    }
    put(detail, x, y);
    if (detailClose) detailClose.focus();
  };
  const closeDetail = restore => {
    if (detail.hidden) return;
    detail.hidden = true;
    items.forEach(i => i.setAttribute('aria-expanded', 'false'));
    if (!restore) return;
    /* The icon that opened the details takes the focus back, as a dialog that
       is not modal should. */
    const back = detailOpener && detailOpener.getClientRects().length ? detailOpener : items[0];
    if (back) back.focus();
  };
  const openWin = from => {
    opener = from || null;
    win.hidden = false;
    win.classList.remove('is-moved');
    win.style.left = '';
    win.style.top = '';
    if (deskBtn) deskBtn.setAttribute('aria-expanded', 'true');
    if (items[0]) items[0].focus();
  };
  const closeWin = () => {
    if (win.hidden) return;
    closeDetail(false);
    win.hidden = true;
    if (deskBtn) deskBtn.setAttribute('aria-expanded', 'false');
    if (opener && opener.getClientRects().length) opener.focus();
  };
  if (deskBtn) deskBtn.addEventListener('click', () => {
    if (win.hidden) openWin(deskBtn);
    else closeWin();
  });
  if (winClose) winClose.addEventListener('click', closeWin);
  if (detailClose) detailClose.addEventListener('click', () => closeDetail(true));
  detail.querySelectorAll('[data-close-detail]').forEach(btn => btn.addEventListener('click', () => closeDetail(true)));
  items.forEach(item => item.addEventListener('click', () => openDetail(item)));
  /* Both windows drag by their title bar through the shared helper, which
     pins the geometry on press and clamps every move to the viewport. */
  Profile.drag.attach(winBar, win, { moved: true, pin: true });
  Profile.drag.attach(detailBar, detail, { moved: true, pin: true });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!detail.hidden) {
      e.preventDefault();
      closeDetail(true);
    } else if (!win.hidden) {
      e.preventDefault();
      closeWin();
    }
  });
})();
