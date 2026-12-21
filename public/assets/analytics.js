// Google Analytics with consent. gtag.js is fetched only after the visitor accepts (basic consent mode),
// so nothing reaches Google and no _ga cookie is set before that. The choice lives in localStorage.
(function () {
  var ID = 'G-MR850JGVQZ', KEY = 'consent-analytics';
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });

  var loaded = false;
  function load() {
    if (loaded) return; loaded = true;
    gtag('consent', 'update', { analytics_storage: 'granted' });
    gtag('js', new Date());
    gtag('config', ID);
    var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(s);
  }
  // Withdrawing consent: stop sending and delete the GA cookies on this domain and its parents.
  function clear() {
    window['ga-disable-' + ID] = true;
    gtag('consent', 'update', { analytics_storage: 'denied' });
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim(); if (!/^_ga/.test(n)) return;
      var parts = location.hostname.split('.');
      for (var i = 0; i < parts.length; i++) {
        var d = parts.slice(i).join('.');
        document.cookie = n + '=; Max-Age=0; path=/; domain=' + d;
      }
      document.cookie = n + '=; Max-Age=0; path=/';
    });
  }
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  function choose(v) {
    set(v);
    if (v === 'granted') { window['ga-disable-' + ID] = false; load(); } else clear();
    var b = document.getElementById('consent'); if (b) b.hidden = true;
    document.dispatchEvent(new Event('consentchange'));
  }
  window.consent = { get: get, choose: choose, open: function () { var b = document.getElementById('consent'); if (b) { b.hidden = false; b.querySelector('button').focus(); } } };

  if (get() === 'granted') load();
  document.addEventListener('DOMContentLoaded', function () {
    var b = document.getElementById('consent'); if (!b) return;
    b.querySelector('[data-consent="granted"]').addEventListener('click', function () { choose('granted'); });
    b.querySelector('[data-consent="denied"]').addEventListener('click', function () { choose('denied'); });
    if (!get()) b.hidden = false;
  });
})();
