(() => {
  /* The build shown in the corner of the desktop. The markup carries a
     fallback hash, so the line reads correctly with the file:// protocol, on a
     static server and in a test that never waits for a request; the build
     record only refines the hash and adds the build date as the note title.
     A missing or malformed file leaves the markup exactly as it is: the value
     is accepted only when it looks like a commit hash, which is the shape the
     watermark test reads, and the .dv-line sentence is never touched because
     the tests read it verbatim. data/build-info.json is written by
     tools/update-build-info.sh (AT-BUILDINFO-HOOK-1).
     AT-ABOUT-2: the same record feeds the About box of the Help menu, so the
     fetch lives here once and the resolved promise is published as
     Profile.build. The about module awaits it instead of asking the server for
     the same file twice, and a visitor who never opens the box costs one
     request, the one this watermark always made. */
  const Profile = window.Profile || (window.Profile = {});
  const hash = /^[0-9a-f]{7,40}$/;
  const load = () => {
    try {
      /* The record lives at the site root and this script is served from /js/
         on both pages that load it (the root and /legacy/ since
         at-agent-profile#152), so the URL is derived from the script own src,
         not from the page URL: /js/watermark.js resolves ../data/build-info.json
         to /data/build-info.json wherever the page sits. */
      const script = document.currentScript;
      const url = script && script.src
        ? new URL('../data/build-info.json', script.src).href
        : 'data/build-info.json';
      return fetch(url, { credentials: 'omit', cache: 'no-store' })
        .then(response => (response.ok ? response.json() : null))
        .catch(() => null);
    } catch (e) {
      /* A browser without fetch keeps the fallback hash. */
      return Promise.resolve(null);
    }
  };
  Profile.build = load();
  Profile.isBuildHash = value => typeof value === 'string' && hash.test(value.trim());
  const note = document.getElementById('desk-version');
  const build = note && note.querySelector('.dv-build');
  if (!build) return;
  Profile.build.then(info => {
    if (!info || typeof info.build !== 'string') return;
    const value = info.build.trim();
    if (!hash.test(value)) return;
    if (build.textContent.trim() !== value) build.textContent = value;
    if (typeof info.date === 'string' && info.date) note.setAttribute('title', info.date);
  });
})();
