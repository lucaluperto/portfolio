(function () {
  var KEY = 'll-analytics';
  var started = false;
  try {
    var internalChoice = new URLSearchParams(location.search).get('internal');
    if (internalChoice === '1') localStorage.setItem('ll-internal', 'yes');
    if (internalChoice === '0') localStorage.removeItem('ll-internal');
    if (localStorage.getItem('ll-internal') === 'yes') return;
  } catch (e) {}
  try {
    if (new URLSearchParams(location.search).get('preview') === '1') {
      sessionStorage.setItem('ll-preview', 'yes');
      return;
    }
    if (sessionStorage.getItem('ll-preview') === 'yes') return;
  } catch (e) {}
  if (location.hostname !== 'lucaluperto.it' && location.hostname !== 'www.lucaluperto.it') return;

  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function write(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  // PostHog non viene nemmeno scaricato finche' non c'e' un si'.
  function start() {
    if (started) {
      if (window.posthog) window.posthog.opt_in_capturing({captureEventName: false});
      document.dispatchEvent(new Event('portfolio:analytics-ready'));
      return;
    }
    started = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', 'G-GW23H28THC');
    var googleTag = document.createElement('script');
    googleTag.async = true;
    googleTag.src = 'https://www.googletagmanager.com/gtag/js?id=G-GW23H28THC';
    document.head.appendChild(googleTag);
    !function(t,e){var o,n,p,r;e.__SV||(window.posthog && window.posthog.__loaded)||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}p||((p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",p.onerror=function(){p=null},(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r));var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],Object.defineProperty(u,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e}}),Object.defineProperty(u.people,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(){return u.toString(1)+".people (stub)"}}),o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagResult isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
    posthog.init('phc_v96eDoyRSB9aAFanDd546SFta744k8Ng2YSQQuPfHL4T', {
      api_host: 'https://eu.i.posthog.com',
      defaults: '2026-05-30'
    });
    window.posthog.opt_in_capturing({captureEventName: false});
    document.dispatchEvent(new Event('portfolio:analytics-ready'));
  }

  // un no non lascia in giro quello che un si' precedente aveva scritto
  function purge() {
    try {
      var host = location.hostname.replace(/^www\./, '');
      document.cookie.split(';').forEach(function (c) {
        var n = c.split('=')[0].trim();
        if (n.indexOf('ph_') === 0 || n === '_ga' || n.indexOf('_ga_') === 0) {
          ['', '; domain=' + host, '; domain=.' + host].forEach(function (d) {
            document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
          });
        }
      });
      [localStorage, sessionStorage].forEach(function (store) {
        Object.keys(store).forEach(function (k) {
          if (k.indexOf('ph_') === 0) { store.removeItem(k); }
        });
      });
    } catch (e) {}
  }

  function syncLink() {
    var b = document.querySelector('.clink');
    if (b) { b.hidden = !read(); }
  }

  function ask() {
    var ex = document.querySelector('.consent');
    if (ex) {                      // gia' aperta: la faccio notare invece di non fare nulla
      ex.classList.remove('pulse');
      void ex.offsetWidth;
      ex.classList.add('pulse');
      return;
    }
    var w = document.createElement('div');
    w.className = 'consent';
    w.setAttribute('role', 'dialog');
    w.setAttribute('aria-label', 'Cookies');
    w.innerHTML =
      '<p class="consent-h">Cookies</p>' +
      '<p>This site uses cookies and similar technologies to measure traffic and to ' +
      'record browsing sessions using PostHog and Google Analytics. Analytics only: no advertising, no profiling, ' +
      'no data sold or shared with third parties. Processing takes place in the European ' +
      'Union for PostHog. Google processes analytics under its privacy terms. You can change your choice at any time from the link in the footer.</p>' +
      '<div class="consent-b">' +
      '<button type="button" data-a="no">Reject</button>' +
      '<button type="button" class="yes" data-a="yes">Accept</button>' +
      '</div>';
    document.body.appendChild(w);
    requestAnimationFrame(function () { w.classList.add('in'); });
    w.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== w && !(t.tagName === 'BUTTON' && t.getAttribute('data-a'))) { t = t.parentNode; }
      if (!t || t === w) return;
      var v = t.getAttribute('data-a');
      write(v);
      w.parentNode.removeChild(w);
      syncLink();
      if (v === 'yes') { start(); } else {
        window['ga-disable-G-GW23H28THC'] = true;
        if (window.posthog) {
          window.posthog.opt_out_capturing();
          location.reload();
        } else {
          purge();
        }
      }
    });
  }

  // il link "Change" nel footer: ritirare il consenso costa un clic come darlo
  window.llAnalytics = function () {
    ask();
  };

  function boot() {
    syncLink();
    var c = read();
    if (c === 'yes') { start(); }
    else if (c === 'no') { purge(); }   // clears what a tracker rewrote while the page was closing
    else { ask(); }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
