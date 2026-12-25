// Animated opening of the home page: Luca walks in and becomes the sun, the projects
// orbit him like planets, and lines join the projects that share a kind of work.
// A planet stops the system and opens into a short abstract. No dependencies.
(() => {
  const root = document.querySelector('.opening');
  if (!root) return;
  const $ = s => root.querySelector(s), all = s => [...root.querySelectorAll(s)];
  const stage = $('.op-stage'), sun = $('.op-sun'), man = $('.op-man'), hello = $('.op-hello');
  const back = $('.op-sky.back'), front = $('.op-sky.front');
  const planets = all('.op-planet'), cards = all('.op-card');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'), small = matchMedia('(max-width: 720px)');
  const TILT = -7 * Math.PI / 180, TURN = Math.PI * 2;
  const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  let sel = -1, near = -1, w = 0, h = 0, cy = 0, orbits = [], angle = .35, speed = 1;
  let lean = 0, leanTo = 0, hop = -1e6, start = 0, last = 0, frame = 0, seen = true, timers = [];

  const svg = (parent, name) => parent.appendChild(document.createElementNS('http://www.w3.org/2000/svg', name));
  const backArcs = [svg(back, 'path'), svg(back, 'path')], frontArcs = [svg(front, 'path'), svg(front, 'path')];
  // data-links on a planet lists the projects it shares a kind of work with
  const names = planets.map(p => p.dataset.project);
  const links = planets.flatMap((p, a) => (p.dataset.links || '').split(' ').filter(Boolean).map(n => ({a, b: names.indexOf(n), el: svg(back, 'line')})));

  // portfolio-navigation.js listens to this and applies the consent rules
  const track = (event, detail) => document.dispatchEvent(new CustomEvent('portfolio:opening', {detail: {event, ...detail}}));

  const point = (orbit, a) => {
    const x = orbit.rx * Math.cos(a), y = orbit.ry * Math.sin(a);
    return [w / 2 + x * Math.cos(TILT) - y * Math.sin(TILT), cy + x * Math.sin(TILT) + y * Math.cos(TILT)];
  };

  function measure() {
    w = stage.offsetWidth;
    h = stage.offsetHeight;
    cy = small.matches ? 235 : 300;
    orbits = small.matches
      ? [{rx: w * .33, ry: 122}, {rx: w * .43, ry: 196}]
      : [{rx: Math.min(370, w * .34), ry: 158}, {rx: w / 2 - 84, ry: 238}];
    orbits.forEach((o, i) => {
      const [x0, y0] = point(o, 0), [x1, y1] = point(o, Math.PI), r = `${o.rx} ${o.ry} ${TILT * 180 / Math.PI} 0`;
      frontArcs[i].setAttribute('d', `M${x0} ${y0}A${r} 1 ${x1} ${y1}`);
      backArcs[i].setAttribute('d', `M${x1} ${y1}A${r} 1 ${x0} ${y0}`);
    });
    if (sel >= 0) place(sel);
    if (reduced.matches) draw(1e6);
  }

  function draw(t, now) {
    const dt = now ? Math.min(50, now - last) : 0;
    if (now) last = now;
    // four steps in, then he breathes, leans towards the pointer and hops
    const walk = Math.min(1, t / 1500);
    const x = -(1 - ease(walk)) * (innerWidth / 2 + 320);
    let y = 0, turn = 0, breath = 1;
    if (walk < 1) {
      y = -Math.abs(Math.sin(walk * Math.PI * 4)) * 20 * (1 - walk * .5);
      turn = Math.sin(walk * Math.PI * 4) * 4;
    } else if (now) {
      breath = 1 + Math.sin(t / 900) * .006;
      const k = (now - hop) / 480;
      if (k > 0 && k < 1) y = -Math.sin(k * Math.PI) * 20;
    }
    lean += (leanTo - lean) * (now ? .09 : 1);
    man.style.transform = `translate(${x + lean * 10}px, ${y}px) rotate(${turn + lean * 2.5}deg) scaleY(${breath})`;
    // the sun rises behind him with a small overshoot
    const q = Math.min(1, Math.max(0, (t - 1400) / 520)) - 1;
    sun.style.transform = `scale(${q <= -1 ? 0 : 1 + 2.7 * q * q * q + 1.7 * q * q})`;
    // the whole system turns; it slows to a stop when a planet is touched or open
    speed += ((near >= 0 || sel >= 0 ? 0 : 1) - speed) * .12;
    angle += dt * .00022 * speed;
    const spread = ease((t - 1900) / 1100);
    back.style.opacity = front.style.opacity = spread;
    const at = planets.map((el, i) => {
      const a = angle + i / planets.length * TURN, s = Math.sin(a);
      const o = orbits[i % 2], [ox, oy] = point({rx: o.rx * spread, ry: o.ry * spread}, a);
      const size = (.84 + (s + 1) * .1) * (.3 + .7 * spread), ew = el.offsetWidth, r = el.firstElementChild.offsetWidth / 2;
      const px = Math.min(w - ew * size / 2 - 2, Math.max(ew * size / 2 + 2, ox));
      el.style.transformOrigin = `50% ${r}px`;
      el.style.transform = `translate(${px - ew / 2}px, ${oy - r}px) scale(${size})`;
      el.style.zIndex = s > 0 ? 7 : 3;
      el.style.opacity = i === sel ? 0 : spread;
      el.style.visibility = spread === 0 || i === sel ? 'hidden' : 'visible';
      return [px, oy];
    });
    const active = sel >= 0 ? sel : near;
    links.forEach(({a, b, el}) => {
      el.setAttribute('x1', at[a][0]); el.setAttribute('y1', at[a][1]);
      el.setAttribute('x2', at[b][0]); el.setAttribute('y2', at[b][1]);
      el.classList.toggle('near', a === active || b === active);
    });
    return at;
  }

  function loop(now) {
    draw(now - start, now);
    frame = seen ? requestAnimationFrame(loop) : 0;
  }

  function begin() {
    cancelAnimationFrame(frame);
    timers.forEach(clearTimeout);
    root.classList.remove('op-lit');
    hello.textContent = '';
    if (reduced.matches) { root.classList.add('op-lit'); hello.textContent = 'Hello!'; draw(1e6); return; }
    start = last = performance.now();
    timers = [
      setTimeout(() => root.classList.add('op-lit'), 1500),
      setTimeout(() => greet('Hello!'), 2000)
    ];
    draw(0, start);
    frame = requestAnimationFrame(loop);
  }

  function greet(word) {
    hello.textContent = word;
    timers.push(setTimeout(() => { hello.textContent = ''; }, 3500));
  }

  // The card grows out of its planet, on the side where it leaves his face free.
  function place(i) {
    const el = planets[i], card = cards[i], box = stage.getBoundingClientRect(), dot = el.firstElementChild.getBoundingClientRect();
    const px = dot.left + dot.width / 2 - box.left, py = dot.top + dot.height / 2 - box.top;
    const cw = card.offsetWidth, ch = card.offsetHeight, free = small.matches ? 0 : 130;
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, Math.max(lo, hi)));
    const left = small.matches ? 0 : px < w / 2 ? clamp(px - cw / 2, 0, w / 2 - free - cw) : Math.min(w - cw, Math.max(px - cw / 2, w / 2 + free));
    const top = clamp(py - ch / 2, 0, h - ch);
    card.style.left = left + 'px';
    card.style.top = top + 'px';
    card.style.transformOrigin = `${px - left}px ${py - top}px`;
  }

  function open(i) {
    if (sel >= 0) cards[sel].classList.remove('on');
    sel = i;
    near = -1;
    hop = performance.now();
    hello.textContent = '';
    cards[i].querySelectorAll('img[data-src]').forEach(img => { img.src = img.dataset.src; img.removeAttribute('data-src'); });
    place(i);
    void cards[i].offsetWidth;
    cards[i].classList.add('on');
    cards[i].querySelector('a').focus({preventScroll: true});
    if (reduced.matches) draw(1e6);
    const top = stage.getBoundingClientRect().top;
    if (top < 0) stage.scrollIntoView({block: 'start', behavior: reduced.matches ? 'auto' : 'smooth'});
    track('portfolio_opening_select', {target_project: names[i], placement: 'orbit'});
  }

  function close() {
    if (sel < 0) return;
    const i = sel, inside = cards[i].contains(document.activeElement);
    cards[i].classList.remove('on');
    sel = -1;
    planets[i].style.visibility = 'visible';
    if (inside) planets[i].focus({preventScroll: true});
    near = -1;
    if (reduced.matches) draw(1e6);
  }

  planets.forEach((el, i) => {
    el.addEventListener('click', e => { e.stopPropagation(); open(i); });
    el.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') near = i; });
    el.addEventListener('pointerleave', () => { near = -1; });
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) near = i; });
    el.addEventListener('blur', () => { near = -1; });
  });
  cards.forEach(card => {
    card.addEventListener('click', e => e.stopPropagation());
    card.querySelector('.op-close').addEventListener('click', close);
  });
  man.addEventListener('click', () => {
    hop = performance.now();
    if (sel < 0) { greet('Ciao!'); }
  });
  stage.addEventListener('click', close);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  stage.addEventListener('pointermove', e => {
    if (reduced.matches || e.pointerType === 'touch') return;
    const box = stage.getBoundingClientRect();
    leanTo = Math.max(-1, Math.min(1, (e.clientX - box.left) / box.width * 2 - 1));
  });
  stage.addEventListener('pointerleave', () => { leanTo = 0; });

  root.classList.add('op-on');
  measure();
  new ResizeObserver(measure).observe(stage);
  new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    if (seen && !frame && !reduced.matches) { last = performance.now(); frame = requestAnimationFrame(loop); }
  }).observe(stage);
  reduced.addEventListener('change', begin);
  begin();
})();
