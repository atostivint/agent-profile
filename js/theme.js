(() => {
  /* The theme writer, and the only place that writes data-theme. The Appearance
     cascade in context-menu.js owns the menu and the arrow keys over its radio
     rows, but a pick only asks Profile.theme.apply: this file then owns every
     side effect of a theme change, so the attribute, the color-scheme meta,
     the three radio rows, the stored preference, the closing menu and the
     profile-themechange event the other modules listen for cannot drift apart.
     The stored theme is applied once on load, which confirms what the head
     script already set from localStorage instead of leaving the first paint to
     the first click. */
  const Profile = window.Profile || (window.Profile = {});
  /* Every value the Appearance menu offers. A stored value outside this list
     is not a choice and falls back to the opening theme, so the list is the
     single source of truth for the attribute, the radio rows and the stored
     preference. */
  const valid = ['xp', 'xp-dark', 'kde3', 'xmas'];
  /* AT-XMAS-DEFAULT-1: Christmas is the opening theme. A visitor with no
     stored preference, or one whose stored value the menu no longer offers,
     gets the theme the head script already painted, so the fallback of this
     writer and the fallback of the first paint cannot drift apart. */
  const fallback = 'xmas';
  const meta = document.querySelector('meta[name="color-scheme"]');
  const options = [...document.querySelectorAll('#xp-submenu [data-theme-value]')];
  const apply = (theme, persist) => {
    const next = valid.indexOf(theme) >= 0 ? theme : fallback;
    document.documentElement.setAttribute('data-theme', next);
    if (meta) meta.setAttribute('content', next === 'xp-dark' ? 'dark' : 'light');
    options.forEach(b => b.setAttribute('aria-checked', String(b.dataset.themeValue === next)));
    if (persist) { try { localStorage.setItem('profile-theme', next); } catch (e) {} }
    if (Profile.ui) Profile.ui.close('menu');
    document.dispatchEvent(new CustomEvent('profile-themechange', { detail: { theme: next } }));
  };
  Profile.theme = { apply };
  options.forEach(b => b.addEventListener('click', () => apply(b.dataset.themeValue, true)));
  let stored = fallback;
  try { stored = localStorage.getItem('profile-theme') || fallback; } catch (e) {}
  apply(stored, false);
})();
