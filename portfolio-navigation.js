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

  function withContext(anchor, includeRole) {
    const url = new URL(anchor.href);
    if (url.origin !== location.origin) return;
    if (includeRole && role) url.searchParams.set('focus', role);
    if (pilot) url.searchParams.set('study', 'pilot-01');
    anchor.href = url.href;
  }

  document.querySelectorAll('[data-project-link], .series a, .next a')
    .forEach(anchor => withContext(anchor, true));
  document.querySelectorAll('[data-role-link], [data-portfolio-link]')
    .forEach(anchor => withContext(anchor, false));
  document.querySelectorAll('[data-back-to-role]').forEach(anchor => {
    if (role) {
      anchor.href = '/' + role + '/#projects';
      anchor.textContent = 'Back to ' + roles[role] + ' projects';
    }
    withContext(anchor, false);
  });
  if (pilot) {
    document.querySelectorAll('[data-pilot-banner]').forEach(banner => { banner.hidden = false; });
    document.querySelectorAll('[data-feedback-link]').forEach(anchor => withContext(anchor, true));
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

  document.addEventListener('click', event => {
    const anchor = event.target.closest('a[href]');
    if (!anchor || page === 'feedback') return;
    const target = new URL(anchor.href);
    const targetRole = anchor.dataset.roleLink;
    const targetCase = anchor.dataset.projectLink;
    if (targetRole) capture('portfolio_role_select', {target_role: targetRole});
    if (targetCase) capture('portfolio_project_select', {target_project: targetCase});
    if (anchor.matches('[data-feedback-link]')) capture('portfolio_feedback_open');
    if (anchor.dataset.portfolioContact || target.protocol === 'mailto:' ||
        target.hostname === 'www.linkedin.com') {
      capture('portfolio_contact_click', {channel: target.protocol === 'mailto:' ? 'email' : 'linkedin'});
    }
    if (project === 'creator' && target.hostname === 'www.instagram.com' &&
        target.pathname.includes('/reel/')) {
      capture('portfolio_reel_open', {placement: anchor.closest('#creator-archive-rows') ? 'archive' : 'featured'});
    }
  });

  if (project === 'creator') {
    document.getElementById('creator-season')?.addEventListener('change', () => {
      capture('portfolio_archive_filter', {filter_type: 'season'});
    });
    let searchCaptured = false;
    document.getElementById('creator-search')?.addEventListener('input', event => {
      if (!searchCaptured && event.target.value.trim()) {
        searchCaptured = capture('portfolio_archive_filter', {filter_type: 'search'});
      }
    });
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting && capture('portfolio_section_seen', {section: entry.target.dataset.portfolioSection})) {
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
