// Moves the radar to the level being read, plays one run on request, and lets tiles cycle.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const stage = document.querySelector('.rs');
  if (stage) {
    const radar = stage.querySelector('.radar');
    const levels = [...stage.querySelectorAll('.rl')];
    const buttons = [...stage.querySelectorAll('[data-go]')];
    const play = stage.querySelector('.rs-play');
    const narrow = matchMedia('(max-width: 860px)').matches;
    let timer;
    function show(n) {
      radar.dataset.level = n;
      levels.forEach((level, i) => level.classList.toggle('on', i + 1 === n));
      buttons.forEach(button => button.setAttribute('aria-current', String(Number(button.dataset.go) === n)));
    }
    function stop() { clearInterval(timer); timer = undefined; play.textContent = '▶ Play'; }
    new Set(['wheel', 'touchmove']).forEach(type => addEventListener(type, () => timer && stop(), {passive: true}));
    const go = n => levels[n - 1].scrollIntoView({block: narrow ? 'start' : 'center', behavior: still ? 'auto' : 'smooth'});
    buttons.forEach(button => button.addEventListener('click', () => { stop(); go(Number(button.dataset.go)); }));
    play.hidden = false;
    play.addEventListener('click', () => {
      if (timer) return stop();
      let n = 1;
      play.textContent = '❚❚ Pause';
      go(n);
      timer = setInterval(() => { if (++n > levels.length) return stop(); go(n); }, 3200);
    });
    const line = narrow ? '-65% 0px -30% 0px' : '-48% 0px -48% 0px';
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) show(levels.indexOf(entry.target) + 1);
    }), {rootMargin: line});
    levels.forEach(level => observer.observe(level));
  }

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
