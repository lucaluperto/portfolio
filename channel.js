// Replays one radar run: job ads flow through five gates while the commentary changes.
(() => {
  const root = document.querySelector('.ch');
  if (!root) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = root.querySelector('canvas'), g = canvas.getContext('2d');
  const parts = [...root.querySelectorAll('.ch-now article')];
  const tabs = [...root.querySelectorAll('.ch-tabs button')];
  const play = root.querySelector('.ch-play');
  const TIME = 9000;
  const counts = ['13,894', '28', '21', '1', '1'];
  const reasons = ['page read', 'seen yesterday', 'closed', 'no proof in my CV', 'not approved'];
  const gates = [.13, .32, .51, .69, .85];
  // How far the channel is open after each gate; drawn, not to scale.
  const open = [1, .52, .36, .16, .16];
  const keep = [1, .3, .6, .16, 1];
  let at = 0, timer, playing = false, visible = false, frame, last = 0, w = 0, h = 0, spawn = 0, dots = [], notes = [];

  root.style.setProperty('--t', TIME + 'ms');
  root.classList.add('ready');

  function show(n) {
    at = (n + parts.length) % parts.length;
    parts.forEach((part, i) => part.classList.toggle('on', i === at));
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-current', String(i === at));
      tab.classList.toggle('done', i < at);
    });
    if (!frame) draw();
  }
  function schedule() {
    clearTimeout(timer);
    if (playing && visible) timer = setTimeout(() => { show(at + 1); schedule(); }, TIME);
  }
  function setPlaying(value) {
    playing = value;
    root.classList.toggle('playing', playing);
    play.textContent = playing ? '❚❚ Pause' : '▶ Play';
    schedule();
    run();
  }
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

  const half = x => {
    const size = h * .34;
    let value = 1;
    gates.forEach((gate, i) => {
      if (i === 0) return;
      const t = Math.min(1, Math.max(0, (x - gate + .05) / .05));
      value += (open[i] - value) * t * t * (3 - 2 * t);
    });
    return size * value;
  };
  function size() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * ratio; canvas.height = h * ratio;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (!frame) draw();
  }
  function add(x = -.02) {
    dots.push({x, lane: Math.random() * 1.8 - .9, speed: .075 + Math.random() * .035, passed: gates.filter(gate => gate < x).length, fall: 0});
  }
  function step(dt) {
    const rate = w < 600 ? 16 : 34;
    spawn += dt * rate;
    while (spawn > 1) { spawn--; add(); }
    for (const dot of dots) {
      if (dot.fall) { dot.fall += dt; dot.dy += dt * h * .55 * dot.side; dot.x += dt * .02; continue; }
      dot.x += dt * dot.speed;
      if (dot.passed < 5 && dot.x > gates[dot.passed]) {
        const gate = dot.passed++;
        if (Math.random() > keep[gate]) {
          dot.fall = .001; dot.dy = 0; dot.side = dot.lane < 0 ? -1 : 1; dot.y = h / 2 + dot.lane * half(dot.x);
          if (gate && notes.every(note => note.gate !== gate || note.age > 1.9) && Math.random() < .3) notes.push({gate, age: 0, side: dot.side});
        }
      }
    }
    dots = dots.filter(dot => dot.x < 1 && dot.fall < .6);
    notes.forEach(note => { note.age += dt; });
    notes = notes.filter(note => note.age < 2.4);
  }
  function draw() {
    if (!w) return;
    g.clearRect(0, 0, w, h);
    const narrow = w < 600;
    const lit = Math.min(at, 4);
    // channel walls
    const wall = new Path2D();
    for (let i = 0; i <= 100; i++) wall.lineTo(w * i / 100, h / 2 - half(i / 100));
    for (let i = 100; i >= 0; i--) wall.lineTo(w * i / 100, h / 2 + half(i / 100));
    wall.closePath();
    g.fillStyle = 'rgba(127,196,207,.10)'; g.fill(wall);
    g.strokeStyle = 'rgba(127,196,207,.35)'; g.lineWidth = 1.5; g.stroke(wall);
    // the part being explained
    const from = at === 5 ? .85 : lit ? gates[lit - 1] : 0, to = at === 5 ? 1 : gates[lit] + .03;
    g.save(); g.beginPath(); g.rect(w * from, 0, w * (to - from), h); g.clip();
    g.fillStyle = 'rgba(127,196,207,.20)'; g.fill(wall); g.restore();
    for (const dot of dots) {
      const y = dot.fall ? dot.y + dot.dy : h / 2 + dot.lane * half(dot.x);
      g.globalAlpha = dot.fall ? Math.max(0, 1 - dot.fall * 1.7) : 1;
      g.fillStyle = dot.fall ? '#ff9a88' : dot.passed >= 4 ? '#ffffff' : '#7fc4cf';
      const r = (narrow ? 2.4 : 3.4) * (dot.passed >= 4 ? 1.7 : dot.passed >= 2 ? 1.25 : 1);
      g.beginPath(); g.arc(w * dot.x, y, r, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    g.textAlign = 'center';
    gates.forEach((gate, i) => {
      const x = w * gate, on = i === at;
      g.strokeStyle = on ? '#ff6f59' : 'rgba(255,255,255,.55)'; g.lineWidth = on ? 5 : 2.5;
      const reach = half(gate) + 8;
      g.beginPath(); g.moveTo(x, h / 2 - reach); g.lineTo(x, h / 2 + reach); g.stroke();
      g.fillStyle = on ? '#fff' : '#c6dde2';
      g.font = `800 ${narrow ? (on ? 19 : 14) : (on ? 30 : 20)}px Poppins, sans-serif`;
      g.fillText(counts[i], Math.max(narrow ? 30 : 0, x), h / 2 - h * .34 - (narrow ? 14 : 18));
    });
    g.font = `600 ${narrow ? 12 : 15}px Figtree, sans-serif`;
    if (!narrow) for (const note of notes) {
      g.globalAlpha = Math.min(1, note.age * 4, (2.4 - note.age) * 2);
      g.fillStyle = '#ffb5a8';
      g.fillText(reasons[note.gate], w * gates[note.gate] + 26, h - 12);
    }
    g.globalAlpha = 1;
    // me, at the end of the channel
    const mx = w * .955, mr = narrow ? 15 : 26;
    g.fillStyle = at >= 4 ? '#ff6f59' : '#fff';
    g.beginPath(); g.arc(mx, h / 2, mr, 0, 7); g.fill();
    g.fillStyle = '#0f2a33'; g.font = `800 ${narrow ? 10 : 14}px Poppins, sans-serif`;
    g.fillText('Luca', mx, h / 2 + (narrow ? 4 : 5));
  }
  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0);
    last = now; step(dt); draw();
    frame = playing && visible ? requestAnimationFrame(loop) : undefined;
  }
  function run() {
    if (!frame && playing && visible) { last = performance.now(); frame = requestAnimationFrame(loop); }
  }

  for (let i = 0; i < 260; i++) add(-.02 - Math.random() * 1.1);
  for (let i = 0; i < 200; i++) step(.05);   // start with a full channel
  notes = [];
  show(0);
  new ResizeObserver(size).observe(canvas);
  document.fonts?.ready.then(() => { if (!frame) draw(); });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); run(); }, {threshold: .15}).observe(root);
  setPlaying(!still);
})();
