// Tooltips for chart marks + entrance animations. No dependencies.
(function () {
  /* ---------- tooltip ---------- */
  var tip = document.createElement('div');
  tip.className = 'tip';
  tip.setAttribute('role', 'tooltip');
  document.body.appendChild(tip);
  function show(e) {
    var t = e.target.closest && e.target.closest('[data-tip]');
    if (!t) return;
    tip.textContent = t.getAttribute('data-tip');
    tip.style.opacity = 1;
    move(e);
  }
  function move(e) {
    var x = (e.clientX || 0) + 14, y = (e.clientY || 0) + 14;
    if (!e.clientX && e.target.getBoundingClientRect) {
      var r = e.target.getBoundingClientRect(); x = r.left; y = r.bottom + 6;
    }
    var w = tip.offsetWidth;
    if (x + w > window.innerWidth - 8) x = window.innerWidth - w - 8;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  function hide() { tip.style.opacity = 0; }
  document.addEventListener('mouseover', show);
  document.addEventListener('mousemove', function (e) { if (tip.style.opacity == 1) move(e); });
  document.addEventListener('mouseout', function (e) { if (e.target.closest && e.target.closest('[data-tip]')) hide(); });
  document.addEventListener('focusin', show);
  document.addEventListener('focusout', hide);

  /* ---------- motion ---------- */
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !('IntersectionObserver' in window)) {
    document.documentElement.classList.add('no-anim');
    return;
  }
  document.documentElement.classList.add('anim-ready');

  // elements that fade+rise once, with a small stagger inside a group
  // Direzione B: il movimento resta solo dove significa qualcosa — i numeri
  // che salgono e le barre che crescono. Niente fade generico sui testi:
  // il movimento applicato in modo uniforme e' decorazione, non informazione.
  var groups = [
    ['.num-row .num', 80],
    ['.stats .stat', 60],
    ['figure', 0]
  ];
  var seen = new WeakSet();
  groups.forEach(function (g) {
    var els = document.querySelectorAll(g[0]);
    Array.prototype.forEach.call(els, function (el, i) {
      if (seen.has(el)) return;
      seen.add(el);
      el.classList.add('rise');
      if (g[1]) el.style.transitionDelay = Math.min(i * g[1], 320) + 'ms';
    });
  });

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      io.unobserve(en.target);
      if (en.target.tagName === 'FIGURE') animateChart(en.target);
      if (en.target.matches('.num, .stat')) countUp(en.target.querySelector('b'));
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

  document.querySelectorAll('.rise').forEach(function (el) { io.observe(el); });

  // bars grow from their baseline, staggered
  function animateChart(fig) {
    fig.querySelectorAll('svg.chart').forEach(function (svg) {
      var horizontal = svg.classList.contains('chart-h');
      svg.querySelectorAll('path.bar').forEach(function (bar, i) {
        bar.style.animationDelay = Math.min(i * 22, 500) + 'ms';
        bar.classList.add(horizontal ? 'grow-x' : 'grow-y');
      });
    });
  }

  // headline numbers count up, keeping any prefix/suffix ("32.8M", "110000€", "30+")
  function countUp(el) {
    if (!el || el.dataset.counted) return;
    var txt = el.textContent;
    var m = txt.match(/^([^\d]*)([\d.,]+)(.*)$/);
    if (!m) return;
    var raw = m[2].replace(/\./g, function (d, idx) { return d; });
    var target = parseFloat(m[2].replace(/,/g, ''));
    if (!isFinite(target)) return;
    var decimals = (m[2].split('.')[1] || '').length;
    var grouped = m[2].indexOf(',') > -1;
    el.dataset.counted = '1';
    var start = performance.now(), dur = 900;
    function frame(now) {
      var p = Math.min((now - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      var v = target * eased;
      var s = decimals ? v.toFixed(decimals) : String(Math.round(v));
      if (grouped) s = Number(s).toLocaleString('en-US');
      el.textContent = m[1] + s + m[3];
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
})();

/* ---------- analytics: gli eventi che contano ---------- */
(function () {
  function cap(name, props) {
    if (window.posthog && typeof window.posthog.capture === 'function') {
      window.posthog.capture(name, props || {});
    }
  }

  var pageName = (location.pathname.split('/').pop() || 'index.html');

  // click con un nome leggibile, invece del solo autocapture
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (/\.pdf($|\?)/i.test(href)) {
      cap('cv_download', { file: href, from: pageName });
      if (window.posthog && typeof window.gtag === 'function') { window.gtag('event', 'cv_download', { from: pageName }); }
    } else if (href.indexOf('mailto:') === 0) {
      cap('contact_click', { channel: 'email', from: pageName });
    } else if (href.indexOf('linkedin.com') > -1) {
      cap('outbound_click', { destination: 'linkedin', from: pageName });
    } else if (href.indexOf('instagram.com') > -1 || href.indexOf('youtube.com') > -1 ||
               href.indexOf('youtu.be') > -1 || href.indexOf('tiktok.com') > -1) {
      cap('reel_click', { url: href, from: pageName });
    } else if (/\.html($|#|\?)/i.test(href) && href.indexOf('index.html') !== 0) {
      cap('case_open', { to: href.split('#')[0], from: pageName });
    }
  });

  // profondità di lettura: dice se il caso viene letto o solo aperto
  var marks = [25, 50, 75, 100], seen = {};
  window.addEventListener('scroll', function () {
    var h = document.body.scrollHeight - window.innerHeight;
    if (h <= 0) return;
    var p = Math.round(window.scrollY / h * 100);
    for (var i = 0; i < marks.length; i++) {
      var m = marks[i];
      if (p >= m && !seen[m]) {
        seen[m] = 1;
        cap('scroll_depth', { percent: m, page: pageName });
      }
    }
  }, { passive: true });
})();

/* ---------- modulo di contatto ---------- */
(function () {
  // La prima provenienza della visita, tenuta solo per la durata della scheda:
  // sessionStorage e non localStorage, cosi' e' un dato di servizio che muore
  // con la visita e non una traccia che sopravvive al consenso.
  function firstTouch() {
    try {
      var k = 'll-src';
      var had = sessionStorage.getItem(k);
      if (had) { return had; }
      var q = new URLSearchParams(location.search);
      var bits = [];
      ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (n) {
        var v = q.get(n);
        if (v) { bits.push(n.replace('utm_', '') + '=' + v); }
      });
      if (!bits.length && document.referrer) { bits.push('referrer=' + document.referrer); }
      var val = bits.join(' / ') || 'direct';
      sessionStorage.setItem(k, val);
      return val;
    } catch (e) { return 'unknown'; }
  }

  var src = firstTouch();

  var f = document.getElementById('cform');
  if (!f) { return; }

  var hid = document.getElementById('cf-src');
  if (hid) { hid.value = src; }

  var out = document.getElementById('cform-s');
  var btn = f.querySelector('button[type="submit"]');

  f.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!f.checkValidity()) { f.reportValidity(); return; }
    btn.disabled = true;
    out.className = 'cform-s';
    out.textContent = 'Sending…';

    fetch(f.action, {
      method: 'POST',
      body: new FormData(f),
      headers: { 'Accept': 'application/json' }
    }).then(function (r) {
      if (!r.ok) { throw new Error('http ' + r.status); }
      f.innerHTML = '<p class="cform-h">Thank you</p>' +
        '<p>Your message has been sent.</p>';
      if (window.posthog && typeof window.posthog.capture === 'function') {
        window.posthog.capture('form_submit', {
          from: (location.pathname.split('/').pop() || 'index.html'),
          source: src
        });
        if (typeof window.gtag === 'function') { window.gtag('event', 'generate_lead', { method: 'contact_form' }); }
      }
    }).catch(function () {
      btn.disabled = false;
      out.className = 'cform-s bad';
      out.textContent = 'That did not go through. Write to lucaluperto99@gmail.com instead.';
    });
  });
})();
