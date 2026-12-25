// The whole ad with sound, in a window over the page. Without this script the link opens the file.
(() => {
  if (!window.HTMLDialogElement) return;
  document.addEventListener('click', event => {
    const link = event.target.closest('.vplay');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    const box = document.createElement('dialog'), label = link.getAttribute('aria-label');
    box.className = link.closest('.wall') ? 'player small' : 'player'; // the wall files are 320 px wide
    box.setAttribute('aria-label', label);
    box.innerHTML = '<video controls playsinline></video><button type="button">Close</button>';
    const video = box.firstChild;
    video.setAttribute('aria-label', label);
    video.src = link.href;
    box.addEventListener('click', e => { if (e.target === box || e.target.matches('button')) box.close(); });
    box.addEventListener('close', () => { video.pause(); box.remove(); link.focus({preventScroll: true}); });
    (link.closest('section[id]') || document.querySelector('main')).append(box); // inside its case, so the visit is counted for the right project
    box.showModal();
    video.play().catch(() => {});
  });
})();
