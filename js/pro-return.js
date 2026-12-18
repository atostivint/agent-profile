/* js/pro-return.js
 * AT-PRO-RETURN-1: the Windows skin's return path to the Pro skin.
 *
 * Two jobs, nothing else: the XP shut down dialog of the Start menu, and the
 * CRT shutdown that follows one of its three choices. Cancel and Escape close
 * the dialog and leave the visitor exactly where they were. This page sets a
 * flag that pro/pro.js consumes on load to replay its boot veil, so Pro fades
 * in from black after the CRT shutdown. Under prefers-reduced-motion the flag
 * is skipped and navigation is immediate.
 *
 * The Pro skin is the site root, reached through ../ from /legacy/, a plain
 * link in the taskbar tray, so every command here degrades to a real link when
 * JavaScript is absent (at-agent-profile#152).
 */
(() => {
  'use strict';
  const root = document.documentElement;
  const dialog = document.getElementById('ap-shutdown');
  const Profile = window.Profile || (window.Profile = {});
  if (!dialog) return;

  const PRO = '../';
  const FLAG = 'ap-pro-return';
  let opener = null;
  let leaving = false;

  const reduced = () => !!(window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const focusables = () => [...dialog.querySelectorAll(
    'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])')]
    .filter(el => el.getClientRects().length > 0);
  const focus = el => { if (!el) return; try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } };
  /* The backdrop is part of the dialog, every other child of <body> is the
     page behind it. inert keeps Tab and the pointer out of that page even if
     a click drops the focus on <body>; CSS mirrors it with a scroll and
     pointer lock under html.ap-dialog-open. */
  const background = () => [...document.body.children]
    .filter(el => el !== dialog && !el.classList.contains('ap-crt') && !el.classList.contains('ap-crt-line'));
  const lockBackground = on => background().forEach(el => {
    if (on) el.setAttribute('inert', '');
    else el.removeAttribute('inert');
  });

  /* Remember an explicit Pro choice so a later bare / still opens Pro.
     Storage may be blocked: the link itself always works. */
  document.addEventListener('click', event => {
    const link = event.target && event.target.closest && event.target.closest('[data-skin-pro]');
    if (!link) return;
    try { localStorage.setItem('profile-skin', 'pro'); } catch (e) {}
  });

  function close(restore) {
    if (dialog.hidden) return;
    dialog.hidden = true;
    root.classList.remove('ap-dialog-open');
    lockBackground(false);
    if (restore && opener) focus(opener);
    opener = null;
  }

  function open(trigger) {
    if (!dialog.hidden || leaving) return;
    /* The row itself may have been activated without ever taking focus; in
       that case the button that owns the menu is still the right restore
       point, so Escape always lands back where a visitor can continue. */
    const menu = trigger && trigger.closest && trigger.closest('[role="menu"]');
    const owner = menu && menu.id && document.querySelector('[aria-controls="' + menu.id + '"]');
    opener = owner || trigger || document.activeElement;
    dialog.hidden = false;
    root.classList.add('ap-dialog-open');
    lockBackground(true);
    const rows = focusables();
    focus(rows[0] || dialog.querySelector('.ap-shutdown-cancel'));
  }

  /* The whole page folds into a bright line, the line folds into a point,
     then the Pro page takes over. The overlays hang off <html>, outside the
     transformed <body>, so they stay full size while it collapses. */
  function shutdown() {
    if (leaving) return;
    if (reduced()) { window.location.assign(PRO); return; }
    leaving = true;
    close(false);
    try { sessionStorage.setItem(FLAG, '1'); } catch (e) {}
    const veil = document.createElement('div');
    veil.className = 'ap-crt';
    veil.setAttribute('aria-hidden', 'true');
    const line = document.createElement('div');
    line.className = 'ap-crt-line';
    line.setAttribute('aria-hidden', 'true');
    root.appendChild(veil);
    root.appendChild(line);
    root.classList.add('ap-crt-off');
    /* A single timer, not an animationend race: the effect is decoration and
       the visitor always leaves even if the engine drops the event. */
    window.setTimeout(() => window.location.assign(PRO), 640);
  }

  dialog.addEventListener('click', event => {
    const target = event.target;
    if (target === dialog) { focus(focusables()[0] || dialog.querySelector('.ap-shutdown-cancel')); return; }
    if (!target || !target.closest) return;
    if (target.closest('.ap-shutdown-cancel')) { event.preventDefault(); close(true); return; }
    const choice = target.closest('[data-return]');
    if (choice) { event.preventDefault(); shutdown(); }
  });

  /* One listener on the document, active only while the dialog is open: a
     click on the backdrop can leave the focus on <body>, and a handler bound
     to the dialog alone would then stop answering Tab and Escape. */
  document.addEventListener('keydown', event => {
    if (dialog.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close(true);
      return;
    }
    if (event.key !== 'Tab') return;
    const rows = focusables();
    if (!rows.length) return;
    const first = rows[0];
    const last = rows[rows.length - 1];
    if (!dialog.contains(document.activeElement)) {
      event.preventDefault(); focus(event.shiftKey ? last : first); return;
    }
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault(); focus(last);
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); focus(first);
    }
  });

  Profile.proReturn = { open, close, isOpen: () => !dialog.hidden };
})();
