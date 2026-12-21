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
   not draw an icon of their own.

   AT-CRISP-DEBUG-1: two ways a click could end in nothing are closed here.
   The queue first: Crisp replaces window.$crisp with its runtime object the
   moment its bundle executes, and copies the array it finds exactly once, at
   that instant. A command pushed on a reference captured before the swap
   lands in an array nobody reads again, so the chat:open sent from the load
   handler of l.js was dropped whenever that handler ran after the swap. Every
   command now goes through the queue window.$crisp names at the time of the
   push, which is the runtime object once it exists and the pending array
   before. The dead end second: one failed or blocked load used to park the
   loader for good, so a network hiccup, an extension or a privacy filter left
   the button silently inert until a reload. An attempt that fails or that
   loads a runtime which never mounts its chatbox is now dropped whole, with
   its tag, and the next click tries again; Crisp's own loader refuses to run
   twice, so a retry cannot mount a second widget. There is no chat:hide
   command in this file: the only thing that hides the chat is the guard style
   below, a CSS rule that cannot race the open command.

   The systray balloon also lands here. It is built in script rather than in
   index.html because its text follows the language switch and the markup of
   the taskbar is not this file's to change, and css/toolbar.css decides where
   it shows: the four desktop themes, above 600 px where the bar is on screen,
   and never while the chat is open. Dismissing it writes one localStorage key
   so a visitor who answered the note is not asked again. */
(() => {
  const WEBSITE_ID = '-K4rlGkym4Yw7OXHl99n';
  const SRC = 'https://client.crisp.chat/l.js';
  /* The page root carries data-crisp-open as the open/closed flag the guard
     below reads, so the launcher selector excludes it: the bare attribute
     would otherwise match the whole document and turn every click on the
     page into a chat trigger. */
  const LAUNCHER = '[data-crisp-open]:not(html):not(body)';
  /* The anchor and toolbar contact commands are chat triggers on the retro
     portal only, the one page that carries them in static markup: on /pro/
     the same click must keep its own meaning (open the mail client, reach
     the contact section) instead of pulling the widget in. The marker is
     the taskbar tray, the same one the systray balloon reads below: /pro/
     has none, so only the launcher selector stays live there. The selector
     string itself is unchanged on the portal, byte for byte. */
  const PORTAL_CTA = 'a[href^="mailto:"], a[href="#contact"], a[href="#contact-fr"], ' +
                     '[data-nav="contact"], [data-ma-nav="contact"], [data-tool="contact"], ' +
                     '#desk-mail';
  let CTA = LAUNCHER;
  const GUARD = 'html:not([data-crisp-open="true"]) #crisp-chatbox{display:none !important;}';
  const ICON = 'crisp-ic';
  /* A runtime that has not mounted its chatbox within this window never will
     in this browser (the widget refuses a headless, a crawler or a viewport
     under its own 280 px floor), so the attempt is dropped and the next click
     starts a clean one. */
  const DEADLINE = 12000;
  const CALLOUT_ID = 'crisp-callout';
  const CALLOUT_KEY = 'profile-crisp-callout';
  /* The tail is a 9 px content box with a 1 px right border: a 10 px border
     box whose centre, after the 45 deg turn, is the point. `right` resolves
     against the padding box, 1 px inside the callout's border box, so the
     offset from getBoundingClientRect().right is 5 + 1. The sheet keeps 44px
     as the fallback for a page with no tray. */
  const TAIL_HALF = 5;
  const CALLOUT_BORDER = 1;
  const CALLOUT_TEXT = {
    fr: 'Contactez-moi directement ici',
    en: 'Contact me directly here'
  };
  const CALLOUT_CLOSE = { fr: 'Masquer ce message', en: 'Dismiss this message' };
  const root = document.documentElement;
  let state = 'idle';
  let tag = null;
  let deadline = 0;
  let hooked = false;
  let callout = null;

  const locale = () => (root.getAttribute('lang') === 'fr' ? 'fr' : 'en');

  /* The queue Crisp is listening to right now. Before its bundle runs that is
     the pending array, which the bundle copies once; after it, the runtime
     object, whose push replays the command once the client is initialised. A
     reference captured at load would silently take the first shape forever. */
  const queue = () => (window.$crisp = window.$crisp || []);
  const push = command => { queue().push(command); };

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
    new MutationObserver(records => {
      records.forEach(record => {
        [...record.addedNodes].forEach(node => decorateAll(node));
      });
      scheduleTail();
    }).observe(document.body, { childList: true, subtree: true });
  };

  /* A click while the script is already there, loading or loaded, only replays
     the open command: closing the chat must not make the next click a no-op. */
  const reopen = () => {
    guard();
    setOpen(true);
    push(['do', 'chat:open']);
  };

  /* Nothing of a failed attempt is left behind: the tag goes away so the retry
     can inject a fresh one, and the flag drops so the guard hides an empty
     corner instead of promising a chat that never arrives. */
  const fail = () => {
    state = 'offline';
    window.clearTimeout(deadline);
    deadline = 0;
    if (tag) {
      tag.remove();
      tag = null;
    }
    setOpen(false);
  };

  /* The runtime answered but mounted nothing: the widget declined this browser
     or this viewport, which is the one case where the script loads and the
     corner stays empty with no error at all. */
  const mounted = () => !!document.getElementById('crisp-chatbox') ||
                        !!document.getElementById('crisp-loader');

  const load = () => {
    if (state === 'loading' || state === 'ready') {
      reopen();
      return state;
    }
    /* Idle, or an earlier attempt that failed: this click is the retry. The
       event hooks are registered once, because a retry would otherwise stack a
       second pair on the same runtime. */
    state = 'loading';
    guard();
    setOpen(true);
    if (!hooked) {
      hooked = true;
      push(['on', 'chat:opened', () => setOpen(true)]);
      push(['on', 'chat:closed', () => setOpen(false)]);
    }
    push(['safe', true]);
    push(['config', 'locale', [locale()]]);
    window.CRISP_WEBSITE_ID = WEBSITE_ID;
    tag = document.createElement('script');
    tag.id = 'crisp-lazy';
    tag.async = true;
    tag.src = SRC;
    tag.addEventListener('load', () => {
      state = 'ready';
      push(['do', 'chat:open']);
      window.clearTimeout(deadline);
      deadline = window.setTimeout(() => {
        deadline = 0;
        if (!mounted()) fail();
      }, DEADLINE);
    });
    tag.addEventListener('error', fail);
    document.head.appendChild(tag);
    return state;
  };

  /* This is an offer of one command, chat:open, and of the language of the
     page: nothing here hides anything, because the guard style is what keeps
     the closed chat out of the corner. The French and English switch writes
     html[lang] and fires profile-langchange; the observer is the fallback for
     anything that only writes the attribute. */
  const sync = () => {
    if (state === 'ready') push(['config', 'locale', [locale()]]);
  };

  /* Version marker of the note. The text follows the page language, and the
     close button names itself in that language too; the stylesheet owns the
     rest of the look, per theme. */
  const calloutText = () => {
    if (!callout) return;
    const lang = locale();
    const label = callout.querySelector('.crisp-callout-text');
    if (label) label.textContent = CALLOUT_TEXT[lang];
    const close = callout.querySelector('.crisp-callout-x');
    if (close) close.setAttribute('aria-label', CALLOUT_CLOSE[lang]);
  };

  const calloutDismissed = () => {
    try { return window.localStorage.getItem(CALLOUT_KEY) === 'off'; } catch (e) { return false; }
  };

  const dismissCallout = () => {
    try { window.localStorage.setItem(CALLOUT_KEY, 'off'); } catch (e) {}
    if (callout) {
      callout.remove();
      callout = null;
    }
  };

  /* The balloon is one note with two controls: its body opens the chat through
     the same delegated listener every other trigger uses, and its cross
     dismisses it for good. It is a sibling of the tray rather than a child of
     it, so it never joins the flex row of the bar, and the stylesheet is what
     keeps it off the phone layout and off the theme without a bar. */
  const buildCallout = () => {
    if (callout || calloutDismissed()) return callout;
    if (!document.querySelector('.tb-tray')) return null;
    const box = document.createElement('div');
    box.id = CALLOUT_ID;
    box.className = 'crisp-callout';
    box.setAttribute('role', 'note');
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'crisp-callout-open';
    open.setAttribute('data-crisp-open', '');
    const icon = document.createElement('span');
    icon.className = ICON;
    icon.setAttribute('aria-hidden', 'true');
    const text = document.createElement('span');
    text.className = 'crisp-callout-text';
    open.append(icon, text);
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'crisp-callout-x';
    box.append(open, close);
    document.body.appendChild(box);
    callout = box;
    calloutText();
    close.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      dismissCallout();
    });
    return box;
  };

  /* The tail is anchored to the right edge of the note, so the icon and the
     note are measured in the same frame: the centre of the tray chat icon,
     half of the tail's border box and the callout's right border give the
     offset the sheet needs. A missing icon, or a note the theme or viewport
     keeps at zero size, leaves the 44px fallback in place. One frame coalesces
     resize and mutation bursts. */
  let tailFrame = 0;

  const placeTail = () => {
    tailFrame = 0;
    if (!callout) return;
    const icon = document.querySelector('.tb-tray [data-crisp-open]') || document.getElementById('tb-crisp');
    if (!icon) { callout.style.removeProperty('--callout-tail-right'); return; }
    const iconRect = icon.getBoundingClientRect();
    const boxRect = callout.getBoundingClientRect();
    if (!iconRect.width || !boxRect.width) return;
    const right = boxRect.right - (iconRect.left + iconRect.width / 2) - TAIL_HALF - CALLOUT_BORDER;
    if (Number.isFinite(right)) callout.style.setProperty('--callout-tail-right', right.toFixed(2) + 'px');
  };

  const scheduleTail = () => {
    if (!tailFrame) tailFrame = window.requestAnimationFrame(placeTail);
  };

  /* A modified or non primary click belongs to the visitor, not to the chat:
     opening in a new tab or downloading stays the browser's decision. The
     cross of the balloon is read before the launcher it sits in, because this
     listener runs in the capture phase and would otherwise open the chat on
     the way to a dismissal. */
  const onClick = event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const node = event.target;
    if (node && typeof node.closest === 'function') {
      if (node.closest('.crisp-callout-x')) return;
      if (node.closest(CTA)) load();
    }
  };

  const listen = () => {
    /* Read once the markup is parsed: the tray decides whether this page is
       the retro portal, and with it whether the anchor commands count. */
    if (document.querySelector('.tb-tray')) CTA = PORTAL_CTA + ', ' + LAUNCHER;
    document.addEventListener('click', onClick, true);
    document.addEventListener('profile-langchange', () => {
      sync();
      calloutText();
      scheduleTail();
    });
    document.addEventListener('profile-themechange', scheduleTail);
    new MutationObserver(records => {
      if (records.some(record => record.attributeName === 'lang')) sync();
      scheduleTail();
    }).observe(root, { attributes: true, attributeFilter: ['lang', 'data-theme'] });
    window.addEventListener('resize', scheduleTail, { passive: true });
    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(scheduleTail);
      [document.querySelector('.tb-tray'), document.querySelector('.tb-tray [data-crisp-open]')]
        .filter(Boolean).forEach(anchor => observer.observe(anchor));
    }
    watch();
    buildCallout();
    placeTail();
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
    get callout() { return CALLOUT_ID; },
    get calloutKey() { return CALLOUT_KEY; },
    get calloutText() { return CALLOUT_TEXT; },
    locale,
    load,
    dismissCallout
  };
})();
