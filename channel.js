// Replays one radar run. Every mark on the canvas is one real job ad: 13,894 at the start,
// then the 28 that were new, the 21 decided, the match, the email, the CV and the 876 ads saved.
(() => {
  const root = document.querySelector('.ch');
  if (!root) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = root.querySelector('canvas'), g = canvas.getContext('2d');
  const parts = [...root.querySelectorAll('.ch-now article')];
  const tabs = [...root.querySelectorAll('.ch-tabs button')];
  const play = root.querySelector('.ch-play');
  const TIME = 6500;
  const TOTAL = 13894, KEPT = 28, CHECKED = 21, SAVED = 876, EMAIL = 4, CV = 5, LEARN = 6, TURN = Math.PI * 2;
  const TEAL = '#7fc4cf', CORAL = '#ff6f59', PALE = '#ffb5a8', INK = '#0f2a33';
  let at = 0, timer, playing = false, reading = false, visible = false, frame, last = 0, w = 0, h = 0, clock = 0, since = 0, settle = 0;
  let crowd, archive, cols = 1, cell = 1, me = 0, cv = 0, lit = 0, archiveNow = 0;

  root.style.setProperty('--t', TIME + 'ms');
  root.classList.add('ready');

  function show(n) {
    at = (n + parts.length) % parts.length;
    since = 0;
    parts.forEach((part, i) => part.classList.toggle('on', i === at));
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-current', String(i === at));
      tab.classList.toggle('done', i < at);
    });
    settle = performance.now() + 5200;
    run();
  }
  function schedule() {
    clearTimeout(timer);
    if (playing && visible && !reading) timer = setTimeout(() => { show(at + 1); schedule(); }, TIME);
  }
  function setPlaying(value) {
    playing = value;
    root.classList.toggle('playing', playing);
    play.textContent = playing ? '❚❚ Pause' : '▶ Play';
    schedule();
    run();
  }
  // the replay waits while someone reads a card with the mouse on it
  const text = root.querySelector('.ch-now');
  const hold = value => { reading = value; root.classList.toggle('reading', value); schedule(); };
  text.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') hold(true); });
  text.addEventListener('pointerleave', () => hold(false));
  const jump = n => { show(n); setPlaying(false); };
  tabs.forEach((tab, i) => tab.addEventListener('click', () => jump(i)));
  root.querySelector('.ch-prev').addEventListener('click', () => jump(at - 1));
  root.querySelector('.ch-next').addEventListener('click', () => jump(at + 1));
  play.addEventListener('click', () => setPlaying(!playing));
  onSwipe(root.querySelector('.ch-now'), way => jump(at + way));

  function onSwipe(element, move) {
    let x, y;
    element.addEventListener('touchstart', event => { x = event.touches[0].clientX; y = event.touches[0].clientY; }, {passive: true});
    element.addEventListener('touchend', event => {
      const dx = event.changedTouches[0].clientX - x, dy = event.changedTouches[0].clientY - y;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
    }, {passive: true});
  }

  let seed = 11;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const mix = (a, b, t) => a + (b - a) * t;
  const photo = ['back', 'front'].map(name => Object.assign(new Image(), {src: `/media/opening/luca-${name}.webp`}));
  // the 28 new ads: 0 is the match, 21 to 27 are on hold. Only 12 come from the wall of
  // career pages; 10 come from a portal and 6 from the agent's own search.
  const kept = Array.from({length: KEPT}, (_, i) => ({i, from: i < 2 || i > 23 ? 'search' : i > 12 && i !== 21 ? 'portal' : 'pages', slot: Math.floor(rnd() * TOTAL), x: 0, y: 0, r: 0, alpha: 0}));

  function sheet(width, height, paint) {
    const c = document.createElement('canvas'), ratio = Math.min(devicePixelRatio || 1, 2);
    c.width = width * ratio; c.height = height * ratio;
    const q = c.getContext('2d');
    q.scale(ratio, ratio); paint(q);
    return c;
  }
  function size() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    if (!w || !h) return;
    canvas.width = w * ratio; canvas.height = h * ratio;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    seed = 5;
    cols = Math.ceil(Math.sqrt(TOTAL * w / h * .62)); cell = w / cols;
    const rows = Math.ceil(TOTAL / cols), tall = h / rows, tones = ['#3f7884', '#5aa0ad', '#7fc4cf', '#35656f'];
    crowd = sheet(w, h, q => {
      for (let n = 0; n < TOTAL; n++) { q.fillStyle = tones[Math.floor(rnd() * 4)]; q.fillRect(n % cols * cell, Math.floor(n / cols) * tall, cell * .72, tall * .66); }
    });
    // half of the saved ads mention AI: those are coral
    archive = sheet(w, h, q => {
      const order = Array.from({length: SAVED}, (_, n) => n % 2).sort(() => rnd() - .5);
      const c = Math.ceil(Math.sqrt(SAVED * w / h * .7)), k = Math.min(w / c, h * .86 / Math.ceil(SAVED / c) * .7);
      for (let n = 0; n < SAVED; n++) {
        q.fillStyle = order[n] ? CORAL : TEAL;
        q.fillRect((w - c * k) / 2 + n % c * k, Math.floor(n / c) * k / .7, k * .72, k * .95);
      }
    });
    settle = performance.now() + 200;
    run();
    if (still) draw(9);
  }

  // where each surviving ad goes at every step: x, y, size, opacity
  function goal(o) {
    const {i} = o, cx = w / 2, cy = h / 2, hold = i >= CHECKED, side = Math.min(w * .27, 250);
    if (at === LEARN) return [cx, h * .46, 1, 0];
    if (i === 0 && at >= EMAIL) return [cx - side, cy, h * .3, 1];
    if (i === 0 && at === 3) return [cx, cy, h * .42, 1];
    if (at === 0 && o.from !== 'pages') return [o.from === 'portal' ? -30 : w + 30, h * (.15 + i / KEPT * .7), 6, 0];
    if (at === 0) return [(o.slot % cols + .4) * cell, Math.floor(o.slot / cols) / Math.ceil(TOTAL / cols) * h, 3, 1];
    const gapX = Math.min(w / 7.4, 118), gapY = h / 4.5, drop = at > 1 && hold ? gapY * .16 : 0;
    return [cx + (i % 7 - 3) * gapX, h * .465 + (Math.floor(i / 7) - 1.5) * gapY + drop, Math.min(gapY * .39, gapX * .5), at >= EMAIL ? .04 : at > 2 ? .1 : 1];
  }

  function card(x, y, s, color, hollow, big) {
    const cw = s * 1.5, ch = s * 2, r = Math.max(1, s * .14), left = x - cw / 2, top = y - ch / 2;
    g.beginPath(); g.roundRect(left, top, cw, ch, r);
    if (hollow) { g.strokeStyle = CORAL; g.lineWidth = 2; g.setLineDash([5, 4]); g.stroke(); g.setLineDash([]); return; }
    g.fillStyle = color; g.fill();
    if (s < 9) return;
    g.fillStyle = 'rgba(15,42,51,.75)'; g.fillRect(left + cw * .14, top + ch * .12, cw * .5, ch * .06);
    g.fillStyle = 'rgba(15,42,51,.28)';
    for (let n = 0; n < (big ? 3 : 5); n++) g.fillRect(left + cw * .14, top + ch * (.27 + n * .1), cw * (n % 3 === 2 ? .45 : .72), ch * .035);
  }
  function word(text, x, y, px, color = '#fff', weight = 700) {
    g.fillStyle = color; g.textAlign = 'center'; g.font = `${weight} ${px}px ${weight === 800 ? 'Poppins' : 'Figtree'}, sans-serif`;
    g.fillText(text, x, y);
  }

  function draw(dt) {
    if (!w || !crowd) return;
    const snap = still ? 1 : 1 - Math.exp(-dt * 8), phone = w < 600, cx = w / 2, cy = h / 2, side = Math.min(w * .27, 250);
    g.clearRect(0, 0, w, h);
    lit += ((at === 0 ? 1 : at < 3 ? .13 : at < LEARN ? .06 : 0) - lit) * snap;
    archiveNow += ((at === LEARN ? 1 : 0) - archiveNow) * snap;

    // the crowd: every other ad read that day
    g.globalAlpha = lit; g.drawImage(crowd, 0, 0, w, h); g.globalAlpha = 1;

    // reading: a beam passes over the ads
    if (at === 0) {
      const x = (clock * .42 % 1.15) * w, beam = g.createLinearGradient(x - w * .16, 0, x, 0);
      beam.addColorStop(0, 'rgba(255,111,89,0)'); beam.addColorStop(1, 'rgba(255,111,89,.5)');
      g.fillStyle = beam; g.fillRect(x - w * .16, 0, w * .16, h); g.fillStyle = CORAL; g.fillRect(x, 0, 3, h);
    }
    // the email travels from the match to me, once I have approved it
    me += ((at === EMAIL ? 1 : 0) - me) * snap;
    if (me > .02) {
      const mx = cx + side, mr = h * .2;
      g.globalAlpha = me; g.strokeStyle = PALE; g.lineWidth = 2; g.setLineDash([2, 8]); g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx - side, cy); g.lineTo(mx, cy); g.stroke(); g.setLineDash([]);
      g.save(); g.beginPath(); g.arc(mx, cy, mr, 0, TURN); g.clip();
      photo.forEach((img, n) => { if (img.naturalWidth) g.drawImage(img, mx - mr * (n ? 1.12 : 1), cy - mr * (n ? 1.12 : 1), mr * (n ? 2.24 : 2), mr * (n ? 2.24 : 2)); });
      g.restore();
      const p = still ? .5 : Math.min(1, Math.max(0, (since - .9) / 1.3)), ease = p * p * (3 - 2 * p);
      const ex = mix(cx - side + h * .24, mx - mr, ease), ew = phone ? 15 : 21;
      if (p > 0 && p < 1) {
        g.fillStyle = '#fff'; g.beginPath(); g.roundRect(ex - ew, cy - ew * .68, ew * 2, ew * 1.36, 4); g.fill();
        g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(ex - ew + 3, cy - ew * .5); g.lineTo(ex, cy + ew * .12); g.lineTo(ex + ew - 3, cy - ew * .5); g.stroke();
      }
      word(p < .02 ? 'I approve it' : p < 1 ? 'On its way' : 'In my inbox', mx, cy + mr + (phone ? 24 : 32), phone ? 15 : 18);
      word('The match', cx - side, cy + mr + (phone ? 24 : 32) + h * .1, phone ? 15 : 18);
      g.globalAlpha = 1;
    }
    // the CV: every requirement of the ad looks for its proof
    cv += ((at === CV ? 1 : 0) - cv) * snap;
    if (cv > .02) {
      const s = h * .3, x = cx + side, left = cx - side + s * .75, right = x - s * .75;
      g.globalAlpha = cv; card(x, cy, s, '#fff', false, false);
      [.3, .42, .54, .66, .78].forEach((row, n) => {
        const y = cy - s + s * 2 * row, grow = still ? 1 : Math.min(1, Math.max(0, (since - .35 - n * .22) * 3)), gap = n === 4;
        g.strokeStyle = gap ? CORAL : TEAL; g.lineWidth = 3; g.setLineDash(gap ? [6, 6] : []);
        g.beginPath(); g.moveTo(left, y); g.lineTo(mix(left, gap ? mix(left, right, .55) : right, grow), y); g.stroke(); g.setLineDash([]);
        if (grow === 1) word(gap ? '?' : '✓', gap ? mix(left, right, .55) + 14 : (left + right) / 2, y - 6, phone ? 14 : 18, gap ? PALE : TEAL, 800);
      });
      word('The ad', cx - side, cy + s + (phone ? 24 : 32), phone ? 15 : 18);
      word('My CV', x, cy + s + (phone ? 24 : 32), phone ? 15 : 18);
      g.globalAlpha = 1;
    }
    // the 28, drawn from the last to the match
    for (let n = KEPT - 1; n >= 0; n--) {
      const o = kept[n], [x, y, r, alpha] = goal(o), k = still || !o.r ? 1 : snap, hold = n >= CHECKED && at >= 2, hero = n === 0 && at >= 3;
      o.x = mix(o.x, x, k); o.y = mix(o.y, y, k); o.r = mix(o.r || r, r, k); o.alpha = mix(o.alpha, alpha, k);
      if (o.alpha < .02) continue;
      g.globalAlpha = o.alpha;
      card(o.x, o.y, o.r, hero || !at ? '#fff' : o.from === 'pages' ? '#d9eef2' : o.from === 'portal' ? TEAL : PALE, hold, hero && at !== CV);
      if (hero && at !== CV) {
        const up = o.r * .5, ring = o.r * .42, share = still ? .84 : Math.min(.84, Math.max(at === EMAIL ? .84 : 0, (since - .3) * 1.2));
        g.lineCap = 'round'; g.lineWidth = Math.max(3, o.r * .08);
        g.strokeStyle = 'rgba(15,42,51,.15)'; g.beginPath(); g.arc(o.x, o.y + up, ring, 0, TURN); g.stroke();
        g.strokeStyle = CORAL; g.beginPath(); g.arc(o.x, o.y + up, ring, -TURN / 4, -TURN / 4 + share * TURN); g.stroke();
        word(String(Math.round(share * 100)), o.x, o.y + up + ring * .24, ring * .68, INK, 800);
      }
    }
    g.globalAlpha = 1;
    if (at === 1) {
      const px = phone ? 13 : 17, gap = phone ? w * .33 : 210;
      word(phone ? '12 pages' : '12 career pages', cx - gap, h - 4, px, '#d9eef2');
      word('10 portal', cx, h - 4, px, TEAL);
      word(phone ? '6 agent' : '6 agent’s search', cx + gap, h - 4, px, PALE);
    }
    if (at === 2) word('Dashed: 7 on hold', cx, h - 4, phone ? 14 : 17, PALE);
    if (archiveNow > .02) {
      g.globalAlpha = archiveNow; g.drawImage(archive, 0, 0, w, h);
      word('Coral: ads that mention AI, half of them', cx, h - 4, phone ? 14 : 16, PALE);
      g.globalAlpha = 1;
    }
  }
  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0);
    last = now; if (playing) clock += dt; since += dt; draw(dt);
    frame = visible && (playing || now < settle) ? requestAnimationFrame(loop) : undefined;
  }
  function run() {
    if (still) { draw(9); return; }
    if (!frame && visible) { last = performance.now(); frame = requestAnimationFrame(loop); }
  }

  show(0);
  new ResizeObserver(size).observe(canvas);
  document.fonts?.ready.then(size);
  photo.forEach(img => img.addEventListener('load', run));
  new IntersectionObserver(entries => { visible = entries[entries.length - 1].isIntersecting; schedule(); run(); }, {threshold: .15}).observe(root);
  setPlaying(!still);
})();
