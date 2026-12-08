(() => {
  /* AT-COCO-1: the Coco mini-window. The Contact tab closes on a human note
     that asks a reader to say hello to Coco, the budgie of the house, and the
     name is a button: it opens a small window that holds nothing but her
     photo. The whole behaviour is the behaviour of every other window of the
     shell - it drags by its title bar through the shared helper of
     js/window-drag.js, it closes from its caption button and from Escape, and
     it hands the focus back to the button that opened it, as a dialog that is
     not modal should.
     One window, two layers: the page is bilingual as two complete layers, so
     the Contact box exists twice and carries two buttons. Both open the same
     #coco-win, declared once outside the layers, so there is never a second
     instance to keep in step; only the alt text of the photo depends on the
     language, and the language change event of js/lang.js updates it.
     Escape is only taken while no other in page window is open, so one key
     press still closes one window, and js/desktop-icons.js leaves it to this
     file while this window is the one on screen. */
  const win = document.getElementById('coco-win');
  if (!win) return;
  const photo = document.getElementById('coco-photo');
  const bar = document.getElementById('coco-drag');
  const closeBtn = document.getElementById('coco-close');
  const openers = [...document.querySelectorAll('[data-coco-open]')];
  const ALT = {
    en: 'Coco, a white budgie hanging upside down in her cage',
    fr: 'Coco, une perruche ondulée blanche, accrochée la tête en bas dans sa cage'
  };
  const lang = () => (document.documentElement.lang === 'fr' ? 'fr' : 'en');
  const setAlt = () => { if (photo) photo.alt = ALT[lang()]; };
  let opener = null;
  const open = from => {
    opener = from || openers[0] || null;
    win.hidden = false;
    win.classList.remove('is-moved');
    win.style.left = '';
    win.style.top = '';
    openers.forEach(button => button.setAttribute('aria-expanded', 'true'));
    setAlt();
    const first = closeBtn || win;
    first.focus();
  };
  const close = () => {
    if (win.hidden) return;
    win.hidden = true;
    openers.forEach(button => button.setAttribute('aria-expanded', 'false'));
    if (opener && opener.getClientRects().length) opener.focus();
  };
  openers.forEach(button => {
    button.addEventListener('click', () => {
      if (win.hidden) open(button);
      else close();
    });
  });
  if (closeBtn) closeBtn.addEventListener('click', close);
  if (window.Profile && window.Profile.drag && bar) {
    window.Profile.drag.attach(bar, win, { moved: true, pin: true });
  }
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || win.hidden) return;
    /* Escape belongs to the window that paints over this one: the Recycle Bin
       (335) and the About box (336) hand it over in their own handlers, and
       the only panels above 337 are the two Projets windows. */
    const others = ['#proj-win', '#proj-detail', '#props-panel']
      .map(sel => document.querySelector(sel))
      .filter(panel => !!panel && !panel.hidden);
    if (others.length) return;
    e.preventDefault();
    close();
  });
  /* The page opens on one of the two layers, so the alt text of the photo is
     set once here, in the language of that first paint. */
  document.addEventListener('profile-langchange', setAlt);
  setAlt();
})();
