/* Crisp support chat, on demand. The widget is a third party script, so this
   page never asks for it on arrival: a cold load, and tests.html with it,
   stays free of client.crisp.chat. One click on a contact call to action, in
   any of the three themes, pulls the script in, syncs the French or English
   locale, and opens the chat. The default floating bubble stays hidden while
   the chat is closed so it never covers the minimized windows docked at the
   bottom right; closing the chat leaves the corner empty again. */
(() => {
  const WEBSITE_ID = '-K4rlGkym4Yw7OXHl99n';
  const SRC = 'https://client.crisp.chat/l.js';
  const CTA = 'a[href^="mailto:"], a[href="#contact"], a[href="#contact-fr"], ' +
              '[data-nav="contact"], [data-ma-nav="contact"], [data-tool="contact"], #desk-mail';
  const GUARD = 'html:not([data-crisp-open="true"]) #crisp-chatbox{display:none !important;}';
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

  const setOpen = open => root.setAttribute('data-crisp-open', open ? 'true' : 'false');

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
    new MutationObserver(() => {
      if (state === 'ready') crisp.push(['config', 'locale', [locale()]]);
    }).observe(root, { attributes: true, attributeFilter: ['lang'] });
    const script = document.createElement('script');
    script.id = 'crisp-lazy';
    script.async = true;
    script.src = SRC;
    script.addEventListener('load', () => {
      state = 'ready';
      crisp.push(['do', 'chat:open']);
    });
    script.addEventListener('error', () => {
      state = 'offline';
      setOpen(false);
    });
    document.head.appendChild(script);
    return state;
  };

  document.addEventListener('click', event => {
    const node = event.target;
    if (node && typeof node.closest === 'function' && node.closest(CTA)) load();
  }, true);

  window.profileCrisp = {
    get state() { return state; },
    get src() { return SRC; },
    get websiteId() { return WEBSITE_ID; },
    get cta() { return CTA; },
    get guard() { return GUARD; },
    locale,
    load
  };
})();
