(() => {
  /* The build shown in the corner of the desktop. The markup carries a
     fallback hash, so the line reads correctly with the file:// protocol, on a
     static server and in a test that never waits for a request; the build
     record only refines the hash and adds the build date as the note title.
     A missing or malformed file leaves the markup exactly as it is, and the
     .dv-line sentence is never touched: the tests read it verbatim. */
  const note = document.getElementById('desk-version');
  if (!note) return;
  const build = note.querySelector('.dv-build');
  if (!build) return;
  const apply = info => {
    if (!info || typeof info.build !== 'string' || !info.build) return;
    build.textContent = info.build;
    if (typeof info.date === 'string' && info.date) note.setAttribute('title', info.date);
  };
  try {
    fetch('data/build-info.json', { credentials: 'omit', cache: 'no-store' })
      .then(response => (response.ok ? response.json() : null))
      .then(apply)
      .catch(() => {});
  } catch (e) {
    /* A browser without fetch keeps the fallback hash. */
  }
})();
