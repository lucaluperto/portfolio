// The radar tile: a small wall of job ads that empties step by step until one is left.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('.radar-tile').forEach(tile => {
    const canvas = tile.querySelector('.rt-wall'), g = canvas.getContext('2d'), now = tile.querySelector('.rt-now');
    const steps = JSON.parse(tile.dataset.steps), cols = 45, rows = 32;
    let seed = 7, n = 0, timer, frame, w = 0, h = 0, last = 0, beam = 0;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    // each mark is a group of ads here; rank says how long it stays lit
    const marks = Array.from({length: cols * rows}, (_, i) => ({i, order: rnd(), tone: rnd(), light: 0}));
    [...marks].sort((a, b) => a.order - b.order).forEach((mark, rank) => { mark.rank = rank; });
    const hero = {size: 0};

    function draw(dt) {
      const k = still ? 1 : 1 - Math.exp(-dt * 8), cw = w / cols, ch = h / rows, keep = [cols * rows, cols * rows, 28, 21, 0, 0][n];
      beam = (beam + dt * .75) % 1.2;
      g.clearRect(0, 0, w, h);
      for (const mark of marks) {
        const x = mark.i % cols, y = Math.floor(mark.i / cols), on = mark.rank < keep;
        mark.light += ((on ? n > 1 ? 1 : .35 + mark.tone * .5 : .1) - mark.light) * k;
        const scan = n === 1 && !still ? Math.max(0, 1 - Math.abs(x / cols - beam) * 9) : 0;
        g.globalAlpha = Math.min(1, mark.light + scan * .6);
        g.fillStyle = scan > .25 ? '#ff6f59' : on && n > 1 ? '#fff' : '#7fc4cf';
        g.fillRect(x * cw, y * ch, cw * .72, ch * .66);
      }
      hero.size += ((n > 3 ? 1 : 0) - hero.size) * k;
      if (hero.size > .02) {
        const s = hero.size, a = h * .72 * s, b = a * .74, x = w / 2, y = h / 2;
        g.globalAlpha = Math.min(1, s * 1.4); g.fillStyle = '#fff';
        g.beginPath(); g.roundRect(x - b / 2, y - a / 2, b, a, 14 * s); g.fill();
        g.fillStyle = 'rgba(15,42,51,.75)'; g.fillRect(x - b * .36, y - a * .39, b * .5, a * .06);
        g.fillStyle = 'rgba(15,42,51,.25)'; for (const line of [0, 1]) g.fillRect(x - b * .36, y - a * (.26 - line * .09), b * .72, a * .035);
        const cy = y + a * .18, r = a * .2;
        g.lineCap = 'round'; g.lineWidth = r * .2;
        g.strokeStyle = 'rgba(15,42,51,.14)'; g.beginPath(); g.arc(x, cy, r, 0, 7); g.stroke();
        g.strokeStyle = '#ff6f59'; g.beginPath(); g.arc(x, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (n > 4 ? 1 : .84)); g.stroke();
        g.fillStyle = '#0f2a33'; g.textAlign = 'center'; g.font = `800 ${r * .74}px Poppins, sans-serif`;
        if (n > 4) { g.strokeStyle = '#0f2a33'; g.lineWidth = r * .17; g.beginPath(); g.moveTo(x - r * .36, cy); g.lineTo(x - r * .08, cy + r * .28); g.lineTo(x + r * .4, cy - r * .28); g.stroke(); }
        else g.fillText('84', x, cy + r * .27);
      }
      g.globalAlpha = 1;
    }
    function loop(time) { draw(Math.min(.05, (time - last) / 1000 || 0)); last = time; frame = requestAnimationFrame(loop); }
    function next() {
      n = n % steps.length + 1;
      if (n === 1) beam = 0;
      now.innerHTML = '<b></b><span></span>';
      now.firstChild.textContent = steps[n - 1][0];
      now.lastChild.textContent = steps[n - 1][1];
    }
    new ResizeObserver(() => {
      const ratio = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * ratio; canvas.height = h * ratio;
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(0);
    }).observe(canvas);
    if (still) return;
    new IntersectionObserver(entries => {
      clearInterval(timer);
      cancelAnimationFrame(frame);
      if (entries[entries.length - 1].isIntersecting) { next(); timer = setInterval(next, 1900); frame = requestAnimationFrame(loop); }
    }, {threshold: .3}).observe(tile);
  });
})();
