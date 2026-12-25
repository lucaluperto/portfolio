// Lets the radar tile step through the five levels by itself.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('.radar-tile').forEach(tile => {
    const radar = tile.querySelector('.radar'), now = tile.querySelector('.rt-now');
    const steps = JSON.parse(tile.dataset.steps);
    let n = 0, timer;
    function next() {
      n = n % steps.length + 1;
      radar.dataset.level = n;
      now.innerHTML = '<b></b><span></span>';
      now.firstChild.textContent = steps[n - 1][0];
      now.lastChild.textContent = steps[n - 1][1];
    }
    if (still) return;
    new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      if (entry.isIntersecting) { next(); timer = setInterval(next, 2600); }
    }, {threshold: 0.4}).observe(tile);
  });
})();
