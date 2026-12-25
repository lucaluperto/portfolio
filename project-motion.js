// Project pages: the story, charts, funnels and numbers move once, when they come on screen.
// Everything stays visible without this script and with reduced motion.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('go');
  document.querySelectorAll('.funnel-metrics').forEach(list => [...list.children].forEach((row, n) => row.style.setProperty('--n', n)));

  // counts the first number of a text and keeps the words around it
  function count(element) {
    const node = [...element.childNodes].find(n => n.nodeType === 3 && /\d/.test(n.data));
    const match = node?.data.match(/^(\D*)([\d,]+(?:\.\d+)?)([\s\S]*)$/);
    if (!match) return;
    const final = node.data, goal = parseFloat(match[2].replace(/,/g, '')), places = (match[2].split('.')[1] || '').length;
    if (goal < 10 && !places) return;
    const start = performance.now();
    element.style.fontVariantNumeric = 'tabular-nums';
    (function step(now) {
      const t = Math.min(1, Math.max(0, (now - start) / 1100)), value = goal * (1 - Math.pow(1 - t, 3));
      node.data = t === 1 ? final : match[1] + value.toLocaleString('en-US', {minimumFractionDigits: places, maximumFractionDigits: places}) + match[3];
      if (t < 1) requestAnimationFrame(step);
    })(start);
  }

  const observer = new IntersectionObserver(entries => entries.forEach(({isIntersecting, target}) => {
    if (!isIntersecting) return;
    observer.unobserve(target);
    target.classList.add('seen');
    if (target.matches('.star-r strong, .reel-count, .ifp-view-count strong, .ad-facts dd')) count(target);
    if (target.matches('.funnel-metrics')) target.querySelectorAll('strong').forEach((number, n) => setTimeout(count, 150 + n * 400, number));
  }), {threshold: .12, rootMargin: '0px 0px -6% 0px'});
  document.querySelectorAll('.star, .vbars, .planets, .duos, .lanes, .star-r strong, .funnel-metrics, .creator-track, .ifp-reel, .reel-count, .ifp-view-count strong, .ad-facts dd').forEach(element => observer.observe(element));
})();
