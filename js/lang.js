(() => {
  /* The language toggle is a single flag on the desktop strip. The icon is the
     flag of the language one click away, and the label, title and aria-label
     all describe that destination in the language currently on screen. A two
     button selector in the rail made the state explicit but cost a row of the
     rail on every theme; one shortcut carries the same state. */
  const langToggle = document.getElementById('desk-lang');
  const langToggleImg = langToggle && langToggle.querySelector('img');
  const langToggleLbl = langToggle && langToggle.querySelector('.desk-lbl');
  const LANG_TOGGLE = {
    fr: { target: 'en', flag: 'img/icons/xp/flag-us.ico', action: "Passer à l'anglais", label: 'English' },
    en: { target: 'fr', flag: 'img/icons/xp/flag-fr.ico', action: 'Switch to French', label: 'Français' }
  };
  const setLangToggle = lang => {
    if (!langToggle) return;
    const spec = LANG_TOGGLE[lang] || LANG_TOGGLE.en;
    if (langToggleImg) langToggleImg.src = spec.flag;
    if (langToggleLbl) langToggleLbl.textContent = spec.label;
    langToggle.dataset.lang = spec.target;
    langToggle.setAttribute('aria-label', spec.action);
    langToggle.setAttribute('title', spec.action);
  };
  let refreshSpy = null;
  const labelled = [...document.querySelectorAll('[data-en][data-fr]')];
  const setNavLang = lang => {
    document.querySelectorAll('.rail nav a').forEach(a => {
      const base = a.getAttribute('href').slice(1).replace(/-fr$/, '');
      a.setAttribute('href', '#' + base + (lang === 'fr' ? '-fr' : ''));
    });
  };
  const setLabels = lang => labelled.forEach(el => {
    const value = el.dataset[lang];
    if (value === undefined) return;
    if (el.tagName === 'INPUT') {
      el.setAttribute('placeholder', value);
      if (el.hasAttribute('aria-label')) el.setAttribute('aria-label', value);
      if (el.hasAttribute('title')) el.setAttribute('title', value);
    } else if (el.hasAttribute('aria-label') && !el.children.length) {
      el.setAttribute('aria-label', value);
      if (el.textContent.trim() !== '') el.textContent = value;
      if (el.hasAttribute('title')) el.setAttribute('title', value);
    } else if (el.hasAttribute('aria-label')) {
      el.setAttribute('aria-label', value);
      if (el.hasAttribute('title')) el.setAttribute('title', value);
    } else if (el.hasAttribute('title')) el.setAttribute('title', value);
    else {
      el.textContent = value;
    }
  });
  const syncUrl = lang => {
    const u = new URL(location.href);
    u.searchParams.set('lang', lang);
    let hash = location.hash;
    if (lang === 'fr' && hash && !hash.endsWith('-fr')) {
      const base = hash.slice(1);
      if (document.getElementById(base) && document.getElementById(base + '-fr')) hash = '#' + base + '-fr';
    } else if (lang === 'en' && hash.endsWith('-fr')) {
      const base = hash.slice(1, -3);
      if (document.getElementById(base)) hash = '#' + base;
    }
    u.hash = hash;
    history.replaceState(null, '', u.pathname + u.search + u.hash);
  };
  const applyLang = (lang, updateUrl = false) => {
    const next = lang === 'fr' ? 'fr' : 'en';
    document.getElementById('lang-en').hidden = next !== 'en';
    document.getElementById('lang-fr').hidden = next !== 'fr';
    document.documentElement.lang = next;
    setNavLang(next);
    setLabels(next);
    if (updateUrl) syncUrl(next);
    if (refreshSpy) refreshSpy();
    setLangToggle(next);
    document.dispatchEvent(new CustomEvent('profile-langchange', { detail: { lang: next } }));
  };
  const params = new URLSearchParams(location.search);
  const explicit = params.get('lang');
  let saved = null;
  try { saved = localStorage.getItem('profile-lang'); } catch (e) {}
  const initial = explicit || saved || (navigator.language.startsWith('fr') ? 'fr' : 'en');
  applyLang(initial, false);
  if (langToggle) langToggle.addEventListener('click', () => {
    const lang = langToggle.dataset.lang === 'fr' ? 'fr' : 'en';
    applyLang(lang, true);
    try { localStorage.setItem('profile-lang', lang); } catch (e) {}
  });

  const links = [...document.querySelectorAll('.rail nav a')];
  if (!links.length) return;
  const on = id => links.forEach(a => {
    const active = a.getAttribute('href') === '#' + id;
    a.classList.toggle('active', active);
    if (active) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  });
  let io = null;
  const targetsNow = () => links.map(a => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
  refreshSpy = () => {
    if (io) io.disconnect();
    const targets = targetsNow();
    if (!targets.length) return;
    io = new IntersectionObserver(es => {
      const vis = es.filter(e => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (vis.length) on(vis[0].target.id);
    }, { rootMargin: '-8% 0px -72% 0px', threshold: 0 });
    targets.forEach(t => io.observe(t));
    on(targets[0].id);
    if (window.innerWidth < 900) {
      const active = links.find(a => a.classList.contains('active'));
      if (active) active.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  };
  refreshSpy();
})();
