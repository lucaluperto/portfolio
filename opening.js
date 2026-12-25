// Animated opening of the home page: Luca is the sun and the projects orbit him.
// They turn by themselves or with a swipe. A tap on a planet brings it to the front, the
// system makes room and the project card opens from that planet. No dependencies.
(() => {
  const root = document.querySelector('.opening');
  if (!root) return;
  const $ = s => root.querySelector(s), all = s => [...root.querySelectorAll(s)];
  const stage = $('.op-stage'), sun = $('.op-sun'), scene = $('.op-sun img'), man = $('.op-man'), hello = $('.op-hello');
  const back = $('.op-sky.back'), front = $('.op-sky.front');
  const planets = all('.op-planet'), cards = all('.op-card'), N = planets.length;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'), small = matchMedia('(max-width: 720px)');
  const TURN = Math.PI * 2, mod = (v, n) => ((v % n) + n) % n;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), mix = (a, b, t) => a + (b - a) * t;
  const ease = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3);

  const svg = (parent, name) => parent.appendChild(document.createElementNS('http://www.w3.org/2000/svg', name));
  const names = planets.map(p => p.dataset.project);
  // data-links on a planet lists the projects it shares a kind of work with
  const links = planets.flatMap((p, a) => (p.dataset.links || '').split(' ').filter(Boolean).map(n => ({a, b: names.indexOf(n), el: svg(back, 'line')})));
  const backArc = svg(back, 'path'), frontArc = svg(front, 'path');

  // The galaxy: stars scattered along spiral arms, drawn once and then only turned.
  const space = $('.op-space'), galaxy = $('.op-galaxy');
  const SKY = {stars: ['#ffffff', '#ffffff', '#cfe6ea', '#ff9b8a', '#6fc3cf'], glow: ['255,111,89', '40,150,168'], power: .3};
  function paint() {
    const size = small.matches ? 760 : 1500, dpr = Math.min(2, devicePixelRatio || 1) * (small.matches ? 1 : .75);
    galaxy.width = galaxy.height = size * dpr;
    galaxy.style.width = galaxy.style.height = size + 'px';
    const c = galaxy.getContext('2d'), half = size / 2;
    let seed = 7;   // the same sky on every visit
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, bell = () => (rnd() + rnd() + rnd()) / 1.5 - 1;
    c.scale(dpr, dpr);
    c.translate(half, half);
    const arm = (n, d) => n * Math.PI + d * 5.2, cloud = (x, y, r, color, a) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${color},${a})`);
      g.addColorStop(1, `rgba(${color},0)`);
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    };
    for (let i = 0; i < 44; i++) {
      const d = .16 + i / 44 * .62, a = arm(i % 2, d);
      cloud(Math.cos(a) * d * half + bell() * 30, Math.sin(a) * d * half + bell() * 30, half * (.13 + rnd() * .12), SKY.glow[i % 2], SKY.power * (1 - d) * .8);
    }
    for (let i = 0, n = small.matches ? 750 : 1700; i < n; i++) {
      const loose = i % 4 === 0, d = loose ? Math.sqrt(rnd()) : .12 + Math.pow(rnd(), .8) * .84, a = loose ? rnd() * TURN : arm(i % 2, d) + bell() * (.75 - d * .3);
      const big = rnd() > .965;
      c.globalAlpha = (.25 + rnd() * .75) * clamp((1 - d) * 4, 0, 1);
      c.fillStyle = SKY.stars[Math.floor(rnd() * SKY.stars.length)];
      c.beginPath();
      c.arc(Math.cos(a) * d * half, Math.sin(a) * d * half, big ? 1.9 + rnd() * 1.3 : .5 + rnd() * .9, 0, TURN);
      c.fill();
    }
  }

  // portfolio-navigation.js listens to this and applies the consent rules
  const track = placement => document.dispatchEvent(new CustomEvent('portfolio:opening', {detail: {
    event: 'portfolio_opening_select', target_project: names[mod(target, N)], placement}}));

  // turn: how many planets have passed in front. target: where a tap or a swipe sends it.
  let turn = 0, target = null, open = 0, resting = false, coast = 0, shown = -1, drag = null, moved = false;
  let w = 0, tall = 0, orbit = {}, lean = 0, hop = -1e6, start = 0, last = 0, frame = 0, seen = true, bubble = 0, wide = null;
  let look = [0, 0], lookTo = [0, 0], mouse = false;

  // open goes from 0, the free galaxy, to 1, the smaller system standing on the card
  function layout() {
    const phone = small.matches, wideX = w / 2 - 80;
    const free = phone ? {cy: 232, d: 262, rx: w / 2 - 36, ry: 196, end: 512} : {cy: 268, d: 390, rx: Math.min(wideX, 520), ry: 222, end: 590};
    const card = phone ? {cy: 162, d: 204, rx: w / 2 - 34, ry: 132} : {cy: 196, d: 280, rx: Math.min(wideX, 470), ry: 160};
    card.end = card.cy + card.ry + tall + 12;
    for (const k in free) orbit[k] = mix(free[k], card[k], open);
    const dock = orbit.cy + orbit.ry, style = stage.style;
    style.setProperty('--d', orbit.d + 'px');
    style.setProperty('--cy', orbit.cy + 'px');
    style.setProperty('--dock', dock + 'px');
    style.height = orbit.end + 'px';
    // with a card open the sky ends behind it, so the card joins the galaxy to the page
    space.style.height = stage.offsetTop + mix(free.end, card.cy + card.ry + tall * .55, open) + 'px';
    galaxy.style.top = stage.offsetTop + orbit.cy + 'px';
  }

  function measure() {
    w = stage.offsetWidth;
    // every card is as tall as the tallest, so nothing below jumps from one to the next
    stage.style.setProperty('--card', 'auto');
    tall = Math.max(...cards.map(c => c.offsetHeight));
    stage.style.setProperty('--card', tall + 'px');
    layout();
    if (wide !== small.matches) { wide = small.matches; paint(); }
  }

  function show(i) {
    if (i === shown) return;
    shown = i;
    root.classList.toggle('op-open', i >= 0);
    cards.forEach((card, k) => { card.classList.toggle('on', k === i); card.inert = k !== i; });
    if (i >= 0) cards[i].querySelectorAll('img[data-src]').forEach(img => {
      img.src = img.dataset.src;
      img.removeAttribute('data-src');
    });
  }

  function draw(t, dt) {
    const still = reduced.matches;
    if (drag && drag.on) { /* the finger drives */ }
    else if (target !== null) turn = still || Math.abs(target - turn) < .001 ? target : turn + (target - turn) * (1 - Math.exp(-dt / 170));
    else {
      turn += coast * dt;
      coast *= Math.exp(-dt / 420);
      if (!resting && !still && t > 1200) turn += dt / 3600;
    }
    const goal = target === null ? 0 : 1;
    if (open !== goal) {
      open = still || Math.abs(open - goal) < .002 ? goal : open + (goal - open) * (1 - Math.exp(-dt / 170));
      layout();
    }

    // the scene opens, then he rises in front of it, sways and breathes
    const rise = still ? 1 : ease((t - 450) / 800), spread = still ? 1 : ease((t - 800) / 900), live = still ? 0 : 1;
    const pop = clamp((last - hop) / 480, 0, 1), d = orbit.d;
    lean += (clamp((turn - Math.round(turn)) * 2, -1, 1) * live * open - lean) * .08;
    // near and far move in opposite directions; without a mouse the view drifts by itself
    const aim = mouse ? lookTo : [Math.sin(t / 1300) * .9, Math.sin(t / 1900) * .6];
    look = look.map((v, i) => v + (aim[i] * live - v) * .1);
    const x = look[0] * d * .034 + lean * 8, y = (1 - rise) * d * 1.2 + look[1] * d * .018 + Math.sin(t / 1000) * 2 * live;
    man.style.transform = `translate(${x}px, ${y}px) rotate(${(Math.sin(t / 1500) * .5 + look[0]) * live}deg) scale(${1 + Math.sin(pop * Math.PI) * .04 * live})`;
    scene.style.transform = `translate(${-look[0] * d * .045}px, ${-look[1] * d * .03}px) scale(1.14)`;
    const q = clamp(t / 520, 0, 1) - 1;
    sun.style.transform = `scale(${still ? 1 : q <= -1 ? 0 : 1 + 2.7 * q * q * q + 1.7 * q * q})`;

    const tilt = Math.sin(t / 2400) * .045 * live, rx = orbit.rx * spread, ry = orbit.ry * spread;
    const point = a => {
      const x = rx * Math.cos(a), v = ry * Math.sin(a);
      return [w / 2 + x * Math.cos(tilt) - v * Math.sin(tilt), orbit.cy + x * Math.sin(tilt) + v * Math.cos(tilt)];
    };
    const [x0, y0] = point(0), [x1, y1] = point(Math.PI), r = `${rx} ${ry} ${tilt * 180 / Math.PI} 0`;
    frontArc.setAttribute('d', `M${x0} ${y0}A${r} 1 ${x1} ${y1}`);
    backArc.setAttribute('d', `M${x1} ${y1}A${r} 1 ${x0} ${y0}`);
    back.style.opacity = front.style.opacity = spread;

    // the stars follow the planets more slowly, which gives depth
    galaxy.style.transform = `translate(-50%, -50%) rotate(${tilt * 57.3}deg) scaleY(${small.matches ? .92 : .52}) rotate(${-turn * 21 + t * .0011 * live}deg)`;
    galaxy.style.opacity = spread;

    show(target === null ? -1 : mod(drag && drag.on ? Math.round(turn) : target, N));
    root.classList.toggle('op-ready', spread > .35);

    const at = planets.map((el, i) => {
      const from = mod(i - turn + N / 2, N) - N / 2, a = Math.PI / 2 + from * TURN / N, s = Math.sin(a);
      const dock = open * clamp(1 - Math.abs(from), 0, 1), ew = el.offsetWidth, half = el.firstElementChild.offsetWidth / 2;
      const size = (.78 + (s + 1) * .13 + dock * .32) * (.3 + .7 * spread), [ox, oy] = point(a);
      const x = mix(clamp(ox, ew * size / 2 + 2, w - ew * size / 2 - 2), w / 2, dock);
      const v = mix(oy + Math.sin(t / 800 + i * 1.7) * 3 * live, orbit.cy + ry, dock);
      el.style.transformOrigin = `50% ${half}px`;
      el.style.transform = `translate(${x - ew / 2}px, ${v - half}px) scale(${size})`;
      el.style.zIndex = dock > .4 ? 12 : Math.abs(from) < 2.4 ? 7 : 3;
      el.style.opacity = spread;
      // the name fades where the card or his hair would cover it
      el.style.setProperty('--label', Math.min(clamp(1 - dock * 5, 0, 1), mix(1, clamp((2.85 - Math.abs(from)) * 3, 0, 1), open)));
      el.classList.toggle('kin', links.some(l => (l.a === shown && l.b === i) || (l.b === shown && l.a === i)));
      el.setAttribute('aria-expanded', i === shown);
      return [x, v];
    });
    links.forEach(({a, b, el}) => {
      el.setAttribute('x1', at[a][0]); el.setAttribute('y1', at[a][1]);
      el.setAttribute('x2', at[b][0]); el.setAttribute('y2', at[b][1]);
      el.classList.toggle('near', a === shown || b === shown);
    });
  }

  function loop(now) {
    const dt = clamp(now - last, 0, 50);
    last = now;
    draw(now - start, dt);
    frame = seen && !document.hidden ? requestAnimationFrame(loop) : 0;
  }
  function wake() {
    if (frame) cancelAnimationFrame(frame);
    last = performance.now();
    frame = requestAnimationFrame(loop);
  }

  function go(i, keyboard) {
    let steps = mod(i - turn, N);
    if (steps > N / 2) steps -= N;
    target = Math.round(turn + steps);
    coast = 0;
    hop = performance.now();
    show(i);
    if (keyboard) cards[i].querySelector('a').focus({preventScroll: true});
    // bring the whole card into view, but keep the planets on screen
    const top = stage.getBoundingClientRect().top, below = top + (small.matches ? 294 : 356) + tall + 16 - innerHeight;
    const by = top < 72 ? top - 72 : Math.min(Math.max(0, below), top - 72);
    if (Math.abs(by) > 4) scrollBy({top: by, behavior: reduced.matches ? 'auto' : 'smooth'});
    track('orbit');
  }
  function close() {
    if (target === null) return;
    const i = mod(target, N), inside = cards[i].contains(document.activeElement);
    target = null;
    resting = false;
    show(-1);
    if (inside) planets[i].focus({preventScroll: true});
  }
  function greet(word) {
    clearTimeout(bubble);
    hello.textContent = word;
    bubble = setTimeout(() => { hello.textContent = ''; }, 3000);
  }

  planets.forEach((el, i) => {
    el.addEventListener('click', e => { if (moved) return; if (i === shown) close(); else go(i, e.detail === 0); });
    // the system waits while the mouse is on a planet
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') resting = true; });
    el.addEventListener('pointerleave', () => { resting = false; });
  });
  cards.forEach(card => card.querySelector('.op-close').addEventListener('click', close));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  man.addEventListener('click', () => { if (!moved) { hop = performance.now(); greet('Ciao!'); close(); } });
  // a click beside the planets and the card closes it
  stage.addEventListener('click', e => { if (!moved && !e.target.closest('button, .op-card')) close(); });
  // the end of a swipe is not a click on the card
  stage.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  stage.addEventListener('dragstart', e => e.preventDefault());
  stage.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) resting = true; });
  stage.addEventListener('focusout', () => { resting = false; });

  stage.addEventListener('pointerdown', e => {
    if (e.button || !e.isPrimary) return;
    moved = false;
    coast = 0;
    drag = {x: e.clientX, y: e.clientY, turn, on: false, speed: 0, lx: e.clientX, lt: performance.now()};
  });
  addEventListener('pointermove', e => {
    if (!drag || !e.isPrimary) return;
    const dx = e.clientX - drag.x, unit = w * (small.matches ? .42 : .26), now = performance.now();
    if (!drag.on && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - drag.y)) drag.on = moved = true;
    if (!drag.on) return;
    turn = drag.turn + dx / unit;
    drag.speed = mix(drag.speed, (e.clientX - drag.lx) / unit / Math.max(1, now - drag.lt), .4);
    drag.lx = e.clientX;
    drag.lt = now;
  });
  function drop() {
    if (drag && drag.on) {
      if (target === null) coast = clamp(drag.speed, -.006, .006);
      else { target = Math.round(turn + clamp(drag.speed * 260, -1.6, 1.6)); track('swipe'); }
      setTimeout(() => { moved = false; }, 60);
    }
    drag = null;
  }
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);

  // with a mouse he turns towards the pointer, wherever it is on the page
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || !seen) return;
    mouse = true;
    const box = stage.getBoundingClientRect(), dx = e.clientX - box.left - w / 2, dy = e.clientY - box.top - orbit.cy;
    const far = Math.hypot(dx, dy) || 1, pull = Math.min(1, far / 260);
    lookTo = [dx / far * pull, dy / far * pull];
  });
  document.documentElement.addEventListener('pointerleave', () => { mouse = false; });

  root.classList.add('op-on');
  measure();
  new ResizeObserver(() => { if (stage.offsetWidth !== w) measure(); }).observe(stage);
  if (document.fonts) document.fonts.ready.then(measure);
  // the latest entry counts: an older one could leave the system stopped on screen
  new IntersectionObserver(entries => { seen = entries[entries.length - 1].isIntersecting; if (seen && !frame) wake(); }).observe(stage);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  addEventListener('pageshow', wake);
  start = performance.now();
  if (!reduced.matches) setTimeout(() => greet('Hello!'), 1500);
  wake();
})();
