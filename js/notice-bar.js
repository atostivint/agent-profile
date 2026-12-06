(() => {
  /* AT-NOTICE-1 fix: the cross on the right end of the information bar hides
     the strip. The dismissal is kept in sessionStorage, so the bar stays gone
     for the rest of the session and comes back on the next one - which is what
     an Internet Explorer information bar does - and the head script reads the
     same key before the first paint so it never flashes back on a reload. */
  const KEY = 'profile-ie-infobar-dismissed';
  const close = document.getElementById('ie-infobar-close');
  if (!close) return;
  close.addEventListener('click', () => {
    document.documentElement.classList.add('is-notice-dismissed');
    try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
  });
})();
