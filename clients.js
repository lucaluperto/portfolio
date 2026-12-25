// Draws the growth chart once it is on screen, and opens the photo viewer.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!still && 'IntersectionObserver' in window) {
    const seen = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.remove('wait');
      seen.unobserve(entry.target);
    }), {threshold: 0.35});
    document.querySelectorAll('.grow').forEach(chart => { chart.classList.add('wait'); seen.observe(chart); });
  }

  const shots = [...document.querySelectorAll('.shots button')];
  if (!shots.length || !window.HTMLDialogElement) return;
  const view = document.createElement('dialog');
  view.className = 'view';
  view.setAttribute('aria-label', 'Photo viewer');
  view.innerHTML = '<img alt=""><div><button type="button" aria-label="Previous photo">←</button><span role="status"></span><button type="button" aria-label="Next photo">→</button><button type="button">Close ×</button></div>';
  document.body.append(view);
  const [previous, next, close] = view.querySelectorAll('button');
  const picture = view.querySelector('img');
  let at = 0;
  function show(n) {
    at = (n + shots.length) % shots.length;
    const source = shots[at].querySelector('img');
    picture.src = source.src;
    picture.alt = source.alt;
    view.querySelector('span').textContent = (at + 1) + ' / ' + shots.length;
  }
  shots.forEach((button, n) => button.addEventListener('click', () => { show(n); view.showModal(); }));
  previous.addEventListener('click', () => show(at - 1));
  next.addEventListener('click', () => show(at + 1));
  close.addEventListener('click', () => view.close());
  view.addEventListener('click', event => { if (event.target === view) view.close(); });
  view.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') show(at - 1);
    if (event.key === 'ArrowRight') show(at + 1);
  });
  let x;
  picture.addEventListener('touchstart', event => { x = event.touches.length === 1 ? event.touches[0].clientX : undefined; }, {passive: true});
  picture.addEventListener('touchend', event => {
    const dx = x === undefined ? 0 : event.changedTouches[0].clientX - x;
    if (Math.abs(dx) > 45) show(at + (dx < 0 ? 1 : -1));
  }, {passive: true});
  view.addEventListener('close', () => shots[at].focus({preventScroll: true}));
})();
