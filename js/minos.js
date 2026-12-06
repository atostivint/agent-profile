(() => {
  /* Minos the pet and its assistant bubble. The bubble is the only popup here:
     it registers itself so the shared Escape handler closes it, and the theme
     switch in theme.js puts the pet away through the profile-themechange
     event, the same way the single block did. */
  const Profile = window.Profile || (window.Profile = {});
  const baguette = document.getElementById('xp-baguette');
  const minos = document.getElementById('minos');
  let sitTimer = null;
  let petTimer = null;
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sit = () => { if (!minos) return; minos.classList.add('is-sitting'); sitTimer = setTimeout(stand, 2600); };
  const stand = () => { if (!minos) return; minos.classList.remove('is-sitting'); sitTimer = setTimeout(sit, 6000); };
  const petMinos = e => {
    if (!minos || minos.hidden) return;
    if (e) e.stopPropagation();
    clearTimeout(sitTimer);
    clearTimeout(petTimer);
    minos.classList.remove('is-sitting', 'is-petted');
    void minos.offsetWidth;
    minos.classList.add('is-petted');
    petTimer = setTimeout(() => {
      minos.classList.remove('is-petted');
      if (minos.hidden) return;
      if (reduced()) { minos.classList.add('is-sitting'); return; }
      sitTimer = setTimeout(sit, 6000);
    }, 2000);
  };
  if (minos) {
    minos.addEventListener('click', petMinos);
    minos.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        petMinos(e);
      }
    });
  }
  const setBaguette = on => {
    if (baguette) baguette.setAttribute('aria-checked', String(on));
    if (!minos) return;
    minos.hidden = !on;
    clearTimeout(sitTimer);
    clearTimeout(petTimer);
    if (!on) {
      minos.classList.remove('is-petted', 'is-sitting');
      minos.classList.add('is-paused');
      hideAssistant();
      return;
    }
    minos.classList.remove('is-paused', 'is-sitting', 'is-petted');
    if (reduced()) { minos.classList.add('is-sitting'); scheduleAssistant(); return; }
    sitTimer = setTimeout(sit, 6000);
    scheduleAssistant();
  };
  document.addEventListener('profile-themechange', () => { setBaguette(false); hideAssistant(); });
  if (baguette) baguette.addEventListener('click', e => {
    e.stopPropagation();
    setBaguette(baguette.getAttribute('aria-checked') !== 'true');
    Profile.ui.close('menu');
  });
  /* Minos assistant: an XP-only Clippy-style bubble, once per session, plus a
     pinned launcher that opens and closes it on demand. */
  const menu = document.getElementById('xp-menu');
  const assistant = document.getElementById('minos-assistant');
  const assistantClose = document.getElementById('minos-assistant-close');
  const assistantTail = assistant ? assistant.querySelector('.ma-tail') : null;
  const assistantLauncher = document.getElementById('minos-launcher');
  const assistantDismissBox = document.getElementById('minos-assistant-dismiss');
  const assistantGroup = assistant ? assistant.querySelector('[role="radiogroup"]') : null;
  const assistantOptions = assistant ? [...assistant.querySelectorAll('[role="radio"]')] : [];
  const assistantSeenKey = 'profile-minos-assistant';
  const assistantDismissKey = 'profile-minos-assistant-dismissed';
  let assistantTimer = null;
  let assistantSeen = false;
  let assistantDismissed = false;
  let assistantTrackFrame = 0;
  try { assistantSeen = sessionStorage.getItem(assistantSeenKey) === 'seen'; } catch (e) {}
  try { assistantDismissed = localStorage.getItem(assistantDismissKey) === '1'; } catch (e) {}
  const assistantIsXp = () => (document.documentElement.getAttribute('data-theme') || 'default') === 'xp';
  const assistantDelay = () => {
    const value = assistant ? parseInt(assistant.dataset.delay, 10) : NaN;
    return value >= 0 ? value : 6000;
  };
  const rememberAssistant = () => {
    assistantSeen = true;
    try { sessionStorage.setItem(assistantSeenKey, 'seen'); } catch (e) {}
  };
  const syncDismissBox = () => { if (assistantDismissBox) assistantDismissBox.checked = assistantDismissed; };
  const rememberDismiss = on => {
    assistantDismissed = !!on;
    try {
      if (assistantDismissed) localStorage.setItem(assistantDismissKey, '1');
      else localStorage.removeItem(assistantDismissKey);
    } catch (e) {}
    syncDismissBox();
    if (assistantDismissed) rememberAssistant();
  };
  syncDismissBox();
  /* hideAssistant is a declaration because setBaguette above refers to it, but
     nothing relies on hoisting across a temporal dead zone: it only runs from
     event handlers and from the closing applyTheme call, once this block has
     finished. Focus has to be read before the dialog is hidden, because hiding
     it moves activeElement to body. */
  const assistantFallbackFocus = () => {
    const shown = el => !!el && !el.hidden && el.getClientRects().length > 0;
    if (shown(minos)) return minos;
    if (shown(menu) && baguette) return baguette;
    return document.getElementById('main-content');
  };
  /* Hand focus back when it came from the dialog, from nowhere (body), or from a
     control the close just hid (the theme menu). A field of the visitor's own,
     or a control they moved on to, keeps its focus. */
  const assistantHandBack = () => {
    const active = document.activeElement;
    if (!active || !assistant) return false;
    if (assistant.contains(active)) return true;
    if (active.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) return false;
    return active === document.body || active === document.documentElement ||
           active.getClientRects().length === 0;
  };
  function hideAssistant() {
    clearTimeout(assistantTimer);
    assistantTimer = null;
    if (!assistant || assistant.hidden) return;
    stopAssistantTracking();
    const handBack = assistantHandBack();
    assistant.hidden = true;
    syncLauncher();
    if (!handBack) return;
    const target = assistantFallbackFocus();
    if (target && typeof target.focus === 'function') target.focus({ preventScroll: true });
  }
  /* The bubble follows the pet horizontally, clamped to the viewport, with the
     tail underneath pointing at it. The launcher is the anchor when the pet is
     off, so the bubble never flies to a corner with nothing to point at. */
  const assistantAnchor = () => {
    if (minos && !minos.hidden && minos.getClientRects().length) return minos.getBoundingClientRect();
    if (assistantLauncher && assistantLauncher.getClientRects().length) return assistantLauncher.getBoundingClientRect();
    return null;
  };
  const placeAssistant = () => {
    if (!assistant || assistant.hidden) return;
    const anchor = assistantAnchor();
    const w = assistant.offsetWidth;
    const h = assistant.offsetHeight;
    let left = Math.max(8, window.innerWidth - w - 8);
    let top = Math.max(8, window.innerHeight - h - 8);
    if (anchor) {
      left = Math.max(8, Math.min(anchor.left + anchor.width / 2 - w / 2, window.innerWidth - w - 8));
      top = Math.max(8, Math.min(anchor.top - h - 12, window.innerHeight - h - 8));
    }
    assistant.style.left = left + 'px';
    assistant.style.top = top + 'px';
    assistant.style.bottom = 'auto';
    /* The tail keeps pointing at the pet even when the bubble is clamped to a
       screen edge, so it never runs off the side of the bubble. */
    if (assistantTail) {
      const centre = anchor ? anchor.left + anchor.width / 2 : window.innerWidth - 28;
      assistantTail.style.left = Math.max(8, Math.min(centre - left - 8, w - 24)) + 'px';
    }
  };
  /* Redraw each frame so the bubble keeps up with the walking pet. */
  function trackAssistant() {
    assistantTrackFrame = 0;
    if (!assistant || assistant.hidden) return;
    placeAssistant();
    assistantTrackFrame = requestAnimationFrame(trackAssistant);
  }
  const startAssistantTracking = () => {
    if (!assistantTrackFrame) assistantTrackFrame = requestAnimationFrame(trackAssistant);
  };
  const stopAssistantTracking = () => {
    if (assistantTrackFrame) cancelAnimationFrame(assistantTrackFrame);
    assistantTrackFrame = 0;
  };
  const syncLauncher = () => {
    if (assistantLauncher && assistant) {
      assistantLauncher.setAttribute('aria-expanded', String(!assistant.hidden));
    }
  };
  const openAssistant = () => {
    assistantTimer = null;
    if (!assistant || assistantSeen || assistantDismissed) return;
    if (!assistantIsXp() || !minos || minos.hidden) return;
    rememberAssistant();
    assistant.hidden = false;
    syncDismissBox();
    syncLauncher();
    /* Minos stops to speak, and the bubble is placed just above it. */
    minos.classList.add('is-paused');
    placeAssistant();
    startAssistantTracking();
    /* Non-modal bubble: never take focus from a visitor who is already typing
       in a field of their own. When nothing meaningful holds focus, the close
       control takes it so a screen reader announces the bubble. */
    const active = document.activeElement;
    const editing = !!active && (active.isContentEditable ||
      /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName));
    const idle = !active || active === document.body || active === document.documentElement;
    if (assistantClose && idle && !editing) assistantClose.focus({ preventScroll: true });
  };
  function scheduleAssistant() {
    clearTimeout(assistantTimer);
    assistantTimer = null;
    if (!assistant || assistantSeen || assistantDismissed || !assistantIsXp() ||
        !minos || minos.hidden) return;
    assistantTimer = setTimeout(openAssistant, assistantDelay());
  }
  window.addEventListener('resize', placeAssistant);
  const closeAssistant = () => {
    if (!assistant || assistant.hidden) return;
    hideAssistant();
    if (minos && !minos.hidden) minos.classList.remove('is-paused');
    rememberAssistant();
  };
  /* The pinned icon is an explicit request, so it still opens a bubble the
     visitor dismissed earlier; dismissing only silences the unsolicited tip. */
  const toggleAssistant = () => {
    if (!assistant) return;
    if (!assistant.hidden) { closeAssistant(); return; }
    if (!assistantIsXp()) return;
    rememberAssistant();
    assistant.hidden = false;
    syncDismissBox();
    syncLauncher();
    if (minos && !minos.hidden) minos.classList.add('is-paused');
    placeAssistant();
    startAssistantTracking();
    const first = assistantOptions.find(o => o.getAttribute('aria-checked') === 'true') || assistantOptions[0];
    if (first) first.focus({ preventScroll: true });
  };
  if (assistantLauncher) assistantLauncher.addEventListener('click', toggleAssistant);
  /* One option checked at a time, roving tabindex: the group is one tab stop
     and the arrows move the selection, as a native radio group does. */
  const selectAssistantOption = (option, moveFocus) => {
    if (!option) return;
    assistantOptions.forEach(o => {
      const on = o === option;
      o.setAttribute('aria-checked', String(on));
      o.tabIndex = on ? 0 : -1;
    });
    if (moveFocus) option.focus({ preventScroll: true });
  };
  const activateAssistantOption = option => {
    if (!option) return;
    selectAssistantOption(option, false);
    const target = Profile.nav.navTargets()[option.dataset.maNav];
    if (target) Profile.nav.navigateToHash(target);
  };
  assistantOptions.forEach(option => {
    option.addEventListener('click', () => activateAssistantOption(option));
  });
  if (assistantGroup) assistantGroup.addEventListener('keydown', e => {
    const focused = assistantOptions.indexOf(document.activeElement);
    const checked = assistantOptions.findIndex(o => o.getAttribute('aria-checked') === 'true');
    const from = focused >= 0 ? focused : (checked >= 0 ? checked : 0);
    const count = assistantOptions.length;
    if (!count) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      const current = assistantOptions[from];
      if (!current) return;
      e.preventDefault();
      activateAssistantOption(current);
      return;
    }
    let next = -1;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (from + 1) % count;
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (from - 1 + count) % count;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = count - 1;
    if (next < 0) return;
    e.preventDefault();
    selectAssistantOption(assistantOptions[next], true);
  });
  if (assistantDismissBox) assistantDismissBox.addEventListener('change', () => {
    rememberDismiss(assistantDismissBox.checked);
  });
  if (assistantClose) assistantClose.addEventListener('click', closeAssistant);

  /* The bubble is a popup only for the shared Escape handler: no click outside
     closes it, because a non-modal tip must survive a click on the page. */
  Profile.ui.register('assistant', { close: closeAssistant });
})();
