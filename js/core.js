(() => {
  /* The split scripts share one namespace and nothing else. This file is the
     only one every other file reads: it owns the popup registry the document
     level click, Escape and blur handlers close through, and the hash
     navigation helpers that more than one feature needs. A popup registers
     what it owns, so no module reaches into another one: close is required,
     open and isOpen are optional, and outside is the selector a click has to
     land in for the popup to stay open, which keeps the containment test the
     single block used to inline next to each close call. */
  const Profile = window.Profile || (window.Profile = {});
  const popups = Object.create(null);
  const ui = {
    register: (name, spec) => { popups[name] = spec || {}; },
    close: (name, arg) => {
      const popup = popups[name];
      if (popup && typeof popup.close === 'function') popup.close(arg);
    },
    open: (name, arg) => {
      const popup = popups[name];
      if (popup && typeof popup.open === 'function') popup.open(arg);
    },
    closeAll: arg => Object.keys(popups).forEach(name => ui.close(name, arg)),
    isOpen: name => {
      const popup = popups[name];
      return !!(popup && typeof popup.isOpen === 'function' && popup.isOpen());
    }
  };
  Profile.ui = ui;

  /* Address bar tracks the current in-page section. AT-KDE3-3: the Konqueror
     location bar shows the same URL in kde3, so one writer feeds both and the
     two chromes cannot drift apart. */
  const addrInput = document.getElementById('xp-address-input');
  const konqInput = document.getElementById('konq-url-input');
  const updateAddr = hash => {
    const clean = (!hash || hash === '#alexandre-tostivint' || hash === '#alexandre-tostivint-fr') ? '' : hash;
    const url = 'https://alexandre.tostivint.bzh/' + clean;
    if (addrInput) addrInput.value = url;
    if (konqInput) konqInput.value = url;
  };
  updateAddr(location.hash);

  const navigateToHash = hash => {
    if (!hash) return;
    if (hash.indexOf('#appendix-rules-for-agents') === 0) {
      const box = document.getElementById(hash.slice(1));
      if (box) box.open = true;
    }
    location.hash = hash;
    const target = document.getElementById(hash.slice(1));
    if (target) target.scrollIntoView({ block: 'start' });
    updateAddr(hash);
  };

  window.addEventListener('hashchange', () => updateAddr(location.hash));

  const navTargets = () => {
    const fr = document.documentElement.lang === 'fr';
    return {
      top: fr ? '#alexandre-tostivint-fr' : '#alexandre-tostivint',
      about: fr ? '#about-me-fr' : '#about-me',
      missions: fr ? '#missions-fr' : '#missions',
      work: fr ? '#selected-work-fr' : '#selected-work',
      projects: fr ? '#open-source-projects-fr' : '#open-source-projects',
      skills: fr ? '#skills-fr' : '#skills',
      certifications: fr ? '#certifications-fr' : '#certifications',
      career: fr ? '#career-fr' : '#career',
      contact: fr ? '#contact-fr' : '#contact',
      agents: fr ? '#appendix-rules-for-agents-fr' : '#appendix-rules-for-agents'
    };
  };

  Profile.nav = { navigateToHash, navTargets, updateAddr };

  /* One click handler and one Escape handler for every registered popup, in
     the place the single block kept its three document listeners. The blur
     handler closes the three transient chrome popups and nothing else, so a
     window losing focus does not dismiss a dialog the visitor opened. */
  document.addEventListener('click', e => {
    const target = e.target;
    Object.keys(popups).forEach(name => {
      const popup = popups[name];
      if (!popup || !popup.outside || typeof popup.close !== 'function') return;
      if (target && target.closest && target.closest(popup.outside)) return;
      popup.close();
    });
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      /* The drawer takes the key while it is open, the way the single block
         let it consume the press instead of closing everything at once. */
      if (ui.isOpen('drawer')) {
        ui.close('drawer', true);
        return;
      }
      ui.close('menu');
      ui.close('addrHist');
      ui.close('konqHist');
      ui.close('props');
      ui.close('assistant');
    }
  });
  window.addEventListener('blur', () => {
    ui.close('menu');
    ui.close('addrHist');
    ui.close('konqHist');
  });
})();
