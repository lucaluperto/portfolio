// Silent preview loops. They load near the screen, play while visible and stop when
// scrolled away. Reduced motion and data saver keep the still image.
(() => {
  const loops = [...document.querySelectorAll('video[data-loop]')];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;
  if (!still && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(({isIntersecting, target}) => {
      if (!isIntersecting) return target.pause();
      if (!target.src) target.src = target.dataset.loop;
      target.play().catch(() => {});
    }), {threshold: 0.35});
    loops.forEach(video => observer.observe(video));
  }

  document.querySelectorAll('.clip-play').forEach(button => button.addEventListener('click', () => {
    const player = button.parentElement.querySelector('video[controls]');
    button.remove();
    player.focus({preventScroll: true});
    player.play().catch(() => {});
  }));

  // one player at a time
  document.addEventListener('play', event => {
    if (!event.target.controls) return;
    document.querySelectorAll('video[controls]').forEach(video => { if (video !== event.target) video.pause(); });
  }, true);
})();
