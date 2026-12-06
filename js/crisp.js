/* Crisp support chat, on demand. The widget is a third party script, so this
   page never asks for it on arrival: a cold load, and tests.html with it,
   stays free of client.crisp.chat. One click on a contact call to action, in
   any of the three themes, pulls the script in, syncs the French or English
   locale, and opens the chat. The default floating bubble stays hidden while
   the chat is closed so it never covers the minimized windows docked at the
   bottom right; closing the chat leaves the corner empty again.

   AT-CRISP-POLISH-1: every trigger goes through one delegated click listener
   on the document, so the markup order does not matter. The hero and mission
   calls to action carry data-crisp-open and are wired whether they arrive in
   index.html or are inserted later by another module; the toolbar Contact
   button, the desktop mail icon, the Konqueror and menu entries and the in
   page Contact anchors keep working through the same selector. A launcher
   also gets the themed icon of its theme (XP bitmap, Crystal SVG, neutral
   drawn bubble) from css/toolbar.css, applied here only when the author did
   not draw an icon of their own. */
(() => {
  const WEBSITE_ID = '-K4rlGkym4Yw7OXHl99n';
  const SRC = 'https://client.crisp.chat/l.js';
  /* The page root carries data-crisp-open as the open/closed flag the guard
     below reads, so the launcher selector excludes it: the bare attribute
     would otherwise match the whole document and turn every click on the
     page into a chat trigger. */
  const LAUNCHER = '[data-crisp-open]:not(html):not(body)';
  const CTA = 'a[href^="mailto:"], a[href="#contact"], a[href="#contact-fr"], ' +
              '[data-nav="contact"], [data-ma-nav="contact"], [data-tool="contact"], ' +
              '#desk-mail, ' + LAUNCHER;
  const GUARD = 'html:not([data-crisp-open="true"]) #crisp-chatbox{display:none !important;}';
  const ICON = 'crisp-ic';
  const root = document.documentElement;
  let state = 'idle';

  const locale = () => (root.getAttribute('lang') === 'fr' ? 'fr' : 'en');

  const guard = () => {
    let style = document.getElementById('crisp-bubble-guard');
    if (style) return style;
    style = document.createElement('style');
    style.id = 'crisp-bubble-guard';
    style.textContent = GUARD;
    document.head.appendChild(style);
    return style;
  };

  /* The flag drives the guard and the aria-expanded state of the triggers, so
     an assistive technology hears the chat open and close on the button that
     started it. Links keep their own semantics: only a real button is a
     disclosure control. */
  const setOpen = open => {
    root.setAttribute('data-crisp-open', open ? 'true' : 'false');
    document.querySelectorAll('button' + LAUNCHER).forEach(button => {
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  };

  /* A trigger that already shows a bitmap keeps it: the XP toolbar button and
     the desktop icon stay as drawn by their own module. A bare launcher, like
     a hero call to action, gets the decorative span the theme sheet paints. */
  const decorate = node => {
    if (!node || node.nodeType !== 1 || !node.matches(LAUNCHER)) return;
    if (node.querySelector('.' + ICON)) return;
    if (node.querySelector('img, svg, .xp-ic, .konq-tool-icon')) return;
    const icon = document.createElement('span');
    icon.className = ICON;
    icon.setAttribute('aria-hidden', 'true');
    node.insertBefore(icon, node.firstChild);
  };

  const decorateAll = scope => {
    if (!scope || !scope.querySelectorAll) return;
    if (typeof scope.matches === 'function') decorate(scope);
    scope.querySelectorAll(LAUNCHER).forEach(decorate);
  };

  /* Delegation covers a launcher inserted after this file ran; the observer is
     only there to paint its icon at the same moment. Nothing else is watched. */
  const watch = () => {
    decorateAll(document);
    new MutationObserver(records => records.forEach(record => {
      [...record.addedNodes].forEach(node => decorateAll(node));
    })).observe(document.body, { childList: true, subtree: true });
  };

  /* A click while the script is already there, loading or loaded, only replays
     the open command: closing the chat must not make the next click a no-op. */
  const reopen = () => {
    guard();
    setOpen(true);
    (window.$crisp = window.$crisp || []).push(['do', 'chat:open']);
  };

  const load = () => {
    if (state === 'offline') return state;
    if (state !== 'idle') {
      reopen();
      return state;
    }
    state = 'loading';
    guard();
    setOpen(true);
    const crisp = (window.$crisp = window.$crisp || []);
    crisp.push(['safe', true]);
    crisp.push(['config', 'locale', [locale()]]);
    crisp.push(['on', 'chat:opened', () => setOpen(true)]);
    crisp.push(['on', 'chat:closed', () => setOpen(false)]);
    window.CRISP_WEBSITE_ID = WEBSITE_ID;
    /* The language switch writes html[lang] and fires profile-langchange; the
       observer is the fallback for anything that only writes the attribute. */
    const sync = () => {
      if (state === 'ready') crisp.push(['config', 'locale', [locale()]]);
    };
    document.addEventListener('profile-langchange', sync);
    new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['lang'] });
    const script = document.createElement('script');
    script.id = 'crisp-lazy';
    script.async = true;
    script.src = SRC;
    script.addEventListener('load', () => {
      state = 'ready';
      crisp.push(['do', 'chat:open']);
    });
    /* A third party that fails to answer leaves the button as the only broken
       thing on the page: the page keeps working and no retry loop hammers the
       network. */
    script.addEventListener('error', () => {
      state = 'offline';
      setOpen(false);
    });
    document.head.appendChild(script);
    return state;
  };

  /* A modified or non primary click belongs to the visitor, not to the chat:
     opening in a new tab or downloading stays the browser's decision. */
  const onClick = event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const node = event.target;
    if (node && typeof node.closest === 'function' && node.closest(CTA)) load();
  };

  const listen = () => {
    document.addEventListener('click', onClick, true);
    watch();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', listen);
  else listen();

  window.profileCrisp = {
    get state() { return state; },
    get src() { return SRC; },
    get websiteId() { return WEBSITE_ID; },
    get cta() { return CTA; },
    get launcher() { return LAUNCHER; },
    get icon() { return ICON; },
    get guard() { return GUARD; },
    locale,
    load
  };
})();
