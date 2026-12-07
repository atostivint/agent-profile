(() => {
  /* Projets folder: one Explorer window inside the page, not two. AT-PROJ-3
     (2026-12-06) merged the Properties sheet into the folder window: the left
     pane lists the nine projects of projects.md grouped by the app they belong
     to, and the right pane is the preview pane of that same window. This file
     opens and closes the window, swaps the visible card on a click, keeps the
     caption strip and the status line of the pane in step, and hides a field
     the page has no value for instead of printing an empty word. It adds no
     content of its own: names, descriptions, links and metadata are in the
     markup, copied from projects.md, in both languages. */
  const Profile = window.Profile || (window.Profile = {});
  const win = document.getElementById('proj-win');
  if (!win) return;
  const deskBtn = document.getElementById('desk-projets');
  const winBar = document.getElementById('proj-bar');
  const winClose = document.getElementById('proj-close');
  const detail = document.getElementById('proj-detail');
  const detailBody = document.getElementById('proj-detail-body');
  const detailName = document.getElementById('proj-detail-name');
  const detailIco = document.getElementById('proj-detail-ico');
  const detailStatus = document.getElementById('proj-detail-status-name');
  const items = [...win.querySelectorAll('.proj-item[data-proj]')];
  const cards = detail ? [...detail.querySelectorAll('.proj-card')] : [];
  const cardOf = slug => cards.filter(card => card.dataset.proj === slug)[0] || null;
  let opener = null;
  let current = null;
  /* A field the page has no value for never renders: the row is hidden, so
     neither language can show an empty placeholder. Runs once, on the served
     markup, before the window is ever opened. */
  const hideEmptyFields = () => {
    detail.querySelectorAll('.proj-f').forEach(field => {
      const value = field.querySelector('dd');
      const text = value ? value.textContent.trim() : '';
      const empty = !value || text === '' || value.classList.contains('proj-empty');
      field.hidden = empty;
    });
    detail.querySelectorAll('.proj-empty').forEach(node => { node.hidden = true; });
  };
  /* The header image alt text follows the page language, like every other
     string of the pane. */
  const syncAlts = lang => {
    detail.querySelectorAll('.proj-hero-img[data-alt-en]').forEach(img => {
      const alt = lang === 'fr' ? img.dataset.altFr : img.dataset.altEn;
      if (alt) img.setAttribute('alt', alt);
    });
  };
  /* AT-PROJ-5: the buttons at the bottom of the pane carry a real icon, the
     official GitHub mark and the Bootstrap Icons store glyph, both served by
     this repository (img/MANIFEST.md) and tinted by css/projects-explorer.css
     in the colour of the button text, so every theme keeps its contrast. The
     target of the link picks the icon; the label stays in the markup. */
  const decoratePbtn = () => {
    detail.querySelectorAll('.proj-actions .proj-pbtn').forEach(btn => {
      if (btn.querySelector('.proj-pbtn-ico')) return;
      const href = btn.getAttribute('href') || '';
      const key = /\/\/github\.com\//.test(href) ? 'github'
        : /\/marketplace\//.test(href) ? 'marketplace' : '';
      if (!key) return;
      const ico = document.createElement('span');
      ico.className = 'proj-pbtn-ico';
      ico.dataset.ico = key;
      ico.setAttribute('aria-hidden', 'true');
      btn.insertBefore(ico, btn.firstChild);
    });
  };
  const select = item => {
    if (!item) return;
    const slug = item.dataset.proj;
    const card = cardOf(slug);
    if (!card) return;
    current = item;
    cards.forEach(c => { c.hidden = c !== card; });
    items.forEach(i => i.setAttribute('aria-expanded', String(i === item)));
    const label = item.querySelector('.proj-lbl');
    const name = label ? label.textContent.trim() : slug;
    if (detailName) detailName.textContent = name;
    /* AT-STATUSBAR-1: the pane status line names the repository of the
       project, the way an XP status bar names the selected item. */
    const repo = card.querySelector('.proj-f dd a');
    if (detailStatus) detailStatus.textContent = repo ? repo.textContent.trim() : name;
    const ico = item.querySelector('img');
    if (detailIco && ico) detailIco.setAttribute('src', ico.getAttribute('src'));
    if (detailBody) detailBody.scrollTop = 0;
  };
  const openWin = from => {
    opener = from || null;
    win.hidden = false;
    win.classList.remove('is-moved');
    win.style.left = '';
    win.style.top = '';
    if (detail) detail.hidden = false;
    if (deskBtn) deskBtn.setAttribute('aria-expanded', 'true');
    /* A project is always selected when the window opens: the one that was
       picked last, or the first one of the list. */
    const back = current && current.getClientRects().length ? current : items[0];
    select(back);
    if (back) back.focus();
  };
  const closeWin = () => {
    if (win.hidden) return;
    win.hidden = true;
    /* The pane is hidden with its window, so the Escape key of the other
       in page windows keeps belonging to them (js/context-menu.js,
       js/desktop-icons.js read this flag). */
    if (detail) detail.hidden = true;
    if (deskBtn) deskBtn.setAttribute('aria-expanded', 'false');
    if (opener && opener.getClientRects().length) opener.focus();
  };
  if (deskBtn) deskBtn.addEventListener('click', () => {
    if (win.hidden) openWin(deskBtn);
    else closeWin();
  });
  if (winClose) winClose.addEventListener('click', closeWin);
  items.forEach(item => item.addEventListener('click', () => select(item)));
  /* The list behaves like an Explorer icon view: the arrow keys move the
     selection, Home and End jump to its ends. */
  const move = delta => {
    if (!items.length) return;
    const at = items.indexOf(document.activeElement);
    const next = at < 0 ? 0 : Math.min(items.length - 1, Math.max(0, at + delta));
    items[next].focus();
    select(items[next]);
  };
  items.forEach(item => item.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Home') { e.preventDefault(); items[0].focus(); select(items[0]); }
    else if (e.key === 'End') {
      e.preventDefault();
      items[items.length - 1].focus();
      select(items[items.length - 1]);
    }
  }));
  /* The window drags by its own title bar through the shared helper. The pane
     is not a window any more, so it does not drag and has no geometry. */
  if (winBar && Profile.drag) Profile.drag.attach(winBar, win, { moved: true, pin: true });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || win.hidden) return;
    e.preventDefault();
    closeWin();
  });
  document.addEventListener('profile-langchange', e => {
    syncAlts(e && e.detail && e.detail.lang === 'fr' ? 'fr' : 'en');
  });
  decoratePbtn();
  hideEmptyFields();
  syncAlts(document.documentElement.lang === 'fr' ? 'fr' : 'en');
  if (detail) detail.hidden = true;
})();
