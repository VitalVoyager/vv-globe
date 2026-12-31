/* Meta (Facebook and Instagram ads) tag for the Home page only, version 1.0.0 (30 Dec 2026). Tag id 1737393264611701.
   It only LOADS, so Meta can remember an ad click. It sends no event from this page: no PageView, no button clicks
   or page details (autoConfig off), and no page view when the address changes to /?c=country (disablePushState).
   It does not load when the visitor turned cookies off (vv_analytics_off = '1') or the browser sends a
   Global Privacy Control signal. No noscript image, no customer details, no server connection. */
(function () {
  var ID = '1737393264611701';
  function allowed() {
    try { if (navigator.globalPrivacyControl === true) return false; } catch (e) {}
    try { if (window.localStorage.getItem('vv_analytics_off') === '1') return false; } catch (e) {}
    return true;
  }
  function load() {
    if (window.__vvMetaLoaded || !allowed()) return;
    window.__vvMetaLoaded = true;
    if (!window.fbq) {
      var n = function () { if (n.callMethod) n.callMethod.apply(n, arguments); else n.queue.push(arguments); };
      window.fbq = n; if (!window._fbq) window._fbq = n;
      n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
      var s = document.createElement('script');
      s.async = true; s.referrerPolicy = 'origin'; s.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(s);
    }
    window.fbq.disablePushState = true;
    window.fbq('set', 'autoConfig', false, ID);
    window.fbq('init', ID);
  }
  window.__vvMetaHome = load;   // the cookie notice calls this when a visitor presses "Turn on"
  load();
})();
