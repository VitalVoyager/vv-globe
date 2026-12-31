/* Vital Voyager cookie notice for the Webflow pages, version 2.0.0 (30 Dec 2026).
   Same keys, wording and behaviour as the member pages under /app (Analytics.tsx):
   - vv_analytics_off = '1' : the visitor turned analytics and ad cookies off.
   - vv_cookie_notice = 'seen2' : the notice that names Meta was answered. The older value 'seen' no longer counts.
   - The notice opens by itself only when it was not answered, cookies are not off, and the browser sends no
     Global Privacy Control signal. The "Cookie Preferences" link always opens it.
   - Turn off, and a Global Privacy Control signal, also delete Google's (_ga...) and Meta's (_fbp, _fbc) cookies. */
(function () {
  var GA = 'G-PXKMBH8H5B', OFF = 'vv_analytics_off', KEY = 'vv_cookie_notice', SEEN = 'seen2';
  var TEXT = 'We use Google Analytics and Meta cookies to count visits and sign-ups, including sign-ups from our ads. ';
  function get(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }
  function del(k) { try { window.localStorage.removeItem(k); } catch (e) {} }
  function gpc() { try { return navigator.globalPrivacyControl === true; } catch (e) { return false; } }
  function clearCookies() {
    try {
      var host = window.location.hostname, base = host.split('.').slice(-2).join('.');
      document.cookie.split(';').forEach(function (c) {
        var name = c.split('=')[0].trim();
        if (name.indexOf('_ga') !== 0 && name !== '_fbp' && name !== '_fbc') return;
        var gone = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
        document.cookie = gone;
        [host, '.' + host, '.' + base].forEach(function (d) { document.cookie = gone + '; domain=' + d; });
      });
    } catch (e) {}
  }
  function button(label, solid, fn) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = label; b.className = 'vv-ck-btn' + (solid ? ' vv-ck-solid' : '');
    b.addEventListener('click', fn); return b;
  }
  var bar = null;
  function close() { if (bar) { bar.remove(); bar = null; } }
  function open() {
    close();
    var off = get(OFF) === '1';
    bar = document.createElement('div');
    bar.setAttribute('role', 'dialog'); bar.setAttribute('aria-label', 'Cookie preferences'); bar.className = 'vv-ck-bar';
    var span = document.createElement('span');
    if (gpc()) {
      // With the signal there is no choice to offer.
      span.textContent = 'Your browser sends a Global Privacy Control signal, so analytics cookies are off in this browser.';
      bar.appendChild(span); bar.appendChild(button('OK', true, close));
      document.body.appendChild(bar); return;
    }
    span.appendChild(document.createTextNode(TEXT));
    var a = document.createElement('a');
    a.href = '/privacy-policy'; a.textContent = 'Privacy Policy'; a.style.color = '#ffffff'; a.style.textDecoration = 'underline';
    span.appendChild(a);
    if (off) span.appendChild(document.createTextNode(' Analytics cookies are off in this browser.'));
    bar.appendChild(span);
    bar.appendChild(button(off ? 'Turn on' : 'OK', true, function () {
      if (gpc()) { close(); return; }
      var was = get(OFF) === '1';
      del(OFF); set(KEY, SEEN);
      try { window['ga-disable-' + GA] = false; } catch (e) {}
      if (was && typeof window.gtag === 'function') window.gtag('event', 'page_view');
      if (was && typeof window.__vvMetaHome === 'function') window.__vvMetaHome();   // Home only: the Meta tag may load now
      close();
    }));
    bar.appendChild(button(off ? 'Keep off' : 'Turn off', false, function () {
      set(OFF, '1'); set(KEY, SEEN);
      try { window['ga-disable-' + GA] = true; } catch (e) {}
      clearCookies(); close();
    }));
    document.body.appendChild(bar);
  }
  function start() {
    var strip = document.createElement('div'); strip.className = 'vv-ck-strip';
    var link = document.createElement('button'); link.type = 'button'; link.textContent = 'Cookie Preferences';
    link.addEventListener('click', open); strip.appendChild(link); document.body.appendChild(strip);
    var signal = gpc(), off = signal || get(OFF) === '1';
    if (signal) clearCookies();
    if (!signal && !off && get(KEY) !== SEEN) open();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
