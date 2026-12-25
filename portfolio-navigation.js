(() => {
  const page = document.body.dataset.portfolioPage;
  const roles = {paid: 'Paid Digital', content: 'Content', growth: 'Growth'};
  const params = new URLSearchParams(location.search);
  const isRole = value => Object.hasOwn(roles, value);
  const routeRole = document.body.dataset.portfolioRole;
  const referringRole = params.get('focus');
  const role = isRole(routeRole) ? routeRole : isRole(referringRole) ? referringRole : '';
  const pilot = params.get('study') === 'pilot-01';
  const project = document.body.dataset.portfolioCase;
  let pageCaptured = false;

  function capture(event, properties = {}) {
    try {
      if (localStorage.getItem('ll-internal') === 'yes' ||
          localStorage.getItem('ll-analytics') !== 'yes' ||
          sessionStorage.getItem('ll-preview') === 'yes' ||
          !['lucaluperto.it', 'www.lucaluperto.it'].includes(location.hostname) ||
          typeof window.posthog?.capture !== 'function') return false;
      const payload = {
        page_type: page,
        portfolio_role: role || 'general',
        portfolio_audience: pilot ? 'pilot-01' : 'regular',
        ...(project ? {project} : {}),
        ...properties
      };
      window.posthog.capture(event, payload);
      if (typeof window.gtag === 'function') window.gtag('event', event, payload);
      return true;
    } catch (error) {
      return false;
    }
  }

  function recordPage() {
    if (pageCaptured || page === 'feedback') return;
    pageCaptured = capture('portfolio_page_view');
  }

  let lastReaderCase;
  function recordReaderCase() {
    const selected = document.getElementById(location.hash.slice(1))?.closest('[data-reader-case]')?.dataset.readerCase;
    if (!selected) lastReaderCase = undefined;
    else if (selected !== lastReaderCase && capture('portfolio_case_open', {project: selected})) lastReaderCase = selected;
  }
  window.addEventListener('hashchange', recordReaderCase);
  document.addEventListener('portfolio:analytics-ready', recordReaderCase);
  recordReaderCase();

  function withContext(anchor) {
    const url = new URL(anchor.href);
    if (url.origin !== location.origin) return;
    if (role) url.searchParams.set('focus', role);
    if (pilot) url.searchParams.set('study', 'pilot-01');
    anchor.href = url.href;
  }

  document.querySelectorAll('[data-project-link], [data-role-link], [data-portfolio-link], .series a, .next a')
    .forEach(withContext);
  if (pilot) {
    document.querySelectorAll('[data-pilot-banner]').forEach(banner => { banner.hidden = false; });
    document.querySelectorAll('[data-feedback-link]').forEach(withContext);
  }

  const copy = document.querySelector('[data-copy-role]');
  if (copy && navigator.clipboard) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      const link = 'https://lucaluperto.it/' + role + '/';
      const status = document.querySelector('[data-copy-status]');
      try {
        await navigator.clipboard.writeText(link);
        status.textContent = 'Link copied.';
      } catch {
        status.textContent = link;
      }
    });
  }

  // The animated opening of the home page (opening.js) reports choices here.
  document.addEventListener('portfolio:opening', ({detail: {event, ...properties}}) => capture(event, properties));

  document.addEventListener('click', event => {
    const anchor = event.target.closest('a[href]');
    if (!anchor || page === 'feedback') return;
    const target = new URL(anchor.href);
    const targetRole = anchor.dataset.roleLink;
    const targetCase = anchor.dataset.projectLink;
    if (anchor.dataset.ifpReel && anchor.closest('#azzurro-top-ten')) {
      capture('portfolio_reel_open', {project: 'overview', placement: 'top_ten', video_id: anchor.dataset.ifpReel});
    }
    if (targetRole) capture('portfolio_role_select', {target_role: targetRole});
    if (targetCase) {
      const reel = anchor.closest('[data-reel]')?.dataset.reel;
      capture('portfolio_project_select', {
        target_project: targetCase,
        ...(reel ? {placement: 'video_gallery', video_id: reel} : {}),
        ...(anchor.closest('.opening') ? {placement: 'opening'} : {})
      });
    }
    if (anchor.matches('[data-feedback-link]')) capture('portfolio_feedback_open');
    if (target.hostname.endsWith('substack.com')) capture('portfolio_substack_click', {placement: anchor.dataset.substack || 'post'});
    if (anchor.dataset.portfolioContact || target.protocol === 'mailto:' ||
        target.hostname === 'www.linkedin.com') {
      capture('portfolio_contact_click', {channel: target.protocol === 'mailto:' ? 'email' : 'linkedin'});
    }
    if ((project === 'creator' || anchor.closest('[data-reader-case="creator"]')) && target.hostname === 'www.instagram.com' &&
        target.pathname.includes('/reel/')) {
      capture('portfolio_reel_open', {project: 'creator', placement: anchor.closest('#creator-archive-rows') ? 'archive' : 'featured'});
    }
  });

  // Real plays only: the silent preview loops have no controls and are ignored.
  const videoSteps = new WeakMap();
  function captureVideo(event) {
    const video = event.target;
    if (!(video instanceof HTMLVideoElement) || !video.controls) return;
    const done = videoSteps.get(video) || new Set();
    if (done.has(event.type)) return;
    const source = video.currentSrc || video.querySelector('source')?.src || '';
    const id = video.closest('[data-reel]')?.dataset.reel || source.split('/').pop().replace(/\.mp4.*$/, '');
    if (capture(event.type === 'ended' ? 'portfolio_video_complete' : 'portfolio_video_play', {
      video_id: id,
      placement: video.closest('[data-reel]') ? 'video_gallery' : 'case',
      ...(video.closest('[data-reader-case]') ? {project: video.closest('[data-reader-case]').dataset.readerCase} : {})
    })) videoSteps.set(video, done.add(event.type));
  }
  document.addEventListener('play', captureVideo, true);
  document.addEventListener('ended', captureVideo, true);

  if (document.getElementById('creator-season')) {
    document.getElementById('creator-season')?.addEventListener('change', () => {
      capture('portfolio_archive_filter', {project: 'creator', filter_type: 'season'});
    });
    let searchCaptured = false;
    document.getElementById('creator-search')?.addEventListener('input', event => {
      if (!searchCaptured && event.target.value.trim()) {
        searchCaptured = capture('portfolio_archive_filter', {project: 'creator', filter_type: 'search'});
      }
    });
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting && capture('portfolio_section_seen', {section: entry.target.dataset.portfolioSection, project: entry.target.closest('[data-reader-case]')?.dataset.readerCase || project})) {
          observer.unobserve(entry.target);
        }
      });
    });
    function observeSections() {
      document.querySelectorAll('[data-portfolio-section]').forEach(section => observer.observe(section));
    }
    document.addEventListener('portfolio:analytics-ready', observeSections);
    if (window.posthog) observeSections();
  }
  document.addEventListener('portfolio:analytics-ready', recordPage);
  recordPage();
})();
