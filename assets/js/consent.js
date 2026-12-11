/* Vero site — cookie consent + Meta Pixel.
   UK PECR: the pixel is a marketing cookie, so it loads only after the visitor taps Accept.
   The choice is kept in localStorage for 12 months. "Cookie settings" in the footer
   (any .js-cookie-settings) reopens the bar. Store-badge clicks send a Lead event.
   Inside the Vero app's web view nothing is shown or loaded. Standalone: needs no site.js. */
(() => {
  'use strict';

  const PIXEL_ID = '1703941128061388';
  const KEY = 'vero.cookie-consent';
  const MAX_AGE = 365 * 24 * 60 * 60 * 1000;
  const doc = document;

  // Same check as the inline script on terms / privacy-policy / verdi-companion.
  const ua = navigator.userAgent || '';
  const social = /FBAN|FBAV|Instagram|Line\/|TikTok|musical_ly|Bytedance|Snapchat|LinkedInApp|Twitter|Pinterest|GSA\/|CriOS|FxiOS|EdgiOS/.test(ua);
  const webview = /VeroApp/.test(ua) || (!social && (/; wv\)/.test(ua) || /(iPhone|iPad|iPod).*AppleWebKit(?!.*Safari)/.test(ua)));
  if (window.ReactNativeWebView || webview || /[?&]embed=app\b/.test(location.search)) return;

  const read = () => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (v && (v.ads === true || v.ads === false) && Date.now() - v.at < MAX_AGE) return v.ads;
    } catch (_) { /* storage blocked or bad JSON: ask again */ }
    return null;
  };
  const save = (ads) => {
    try { localStorage.setItem(KEY, JSON.stringify({ ads, at: Date.now() })); } catch (_) { /* private mode */ }
  };

  /* ── Meta Pixel base code (from Meta), wrapped so it runs only after consent ── */
  let pixelOn = false;
  const loadPixel = () => {
    if (pixelOn) return;
    pixelOn = true;
    if (window.fbq) { window.fbq('consent', 'grant'); return; }
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () {
        n.callMethod ?
        n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0';
      n.queue = []; t = b.createElement(e); t.async = !0;
      t.src = v; s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    }(window, doc, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', PIXEL_ID);
    window.fbq('track', 'PageView');
  };

  // Withdrawing: stop the pixel sending and drop its first-party cookies.
  const stopPixel = () => {
    if (window.fbq) window.fbq('consent', 'revoke');
    pixelOn = false;
    const host = location.hostname;
    const domains = ['', host, '.' + host, '.' + host.split('.').slice(-2).join('.')];
    ['_fbp', '_fbc'].forEach((name) => {
      domains.forEach((d) => {
        doc.cookie = `${name}=; Max-Age=0; path=/${d ? `; domain=${d}` : ''}`;
      });
    });
  };

  /* ── Conversion: tapping an App Store / Google Play link ── */
  doc.addEventListener('click', (e) => {
    if (!pixelOn || !window.fbq) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    const store = /apps\.apple\.com\/.*id6759962937/.test(a.href) ? 'App Store'
      : /play\.google\.com\/.*com\.suparat\.verofinance/.test(a.href) ? 'Google Play' : '';
    if (store) window.fbq('track', 'Lead', { content_name: store });
  }, true);

  /* ── Consent bar ── */
  let bar = null;
  const close = () => {
    if (!bar) return;
    const el = bar;
    bar = null;
    el.classList.remove('is-in');
    setTimeout(() => el.remove(), 300);
  };
  const choose = (ads) => {
    save(ads);
    ads ? loadPixel() : stopPixel();
    close();
  };
  const open = () => {
    if (bar) return;
    bar = doc.createElement('section');
    bar.className = 'consent';
    bar.setAttribute('aria-label', 'Cookies');
    bar.innerHTML =
      '<p class="consent__text">Can we use cookies to see which of our ads work? ' +
      '<a class="consent__link" href="/privacy-policy#cookies">Privacy policy</a></p>' +
      '<div class="consent__actions">' +
      '<button type="button" class="app-btn app-btn--secondary app-btn--sm" data-consent="no">' +
      '<span class="app-btn__face"><span class="app-btn__surface">Reject</span></span></button>' +
      '<button type="button" class="app-btn app-btn--sm" data-consent="yes">' +
      '<span class="app-btn__face"><span class="app-btn__surface">Accept</span></span></button>' +
      '</div>';
    bar.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-consent]');
      if (btn) choose(btn.dataset.consent === 'yes');
    });
    doc.body.appendChild(bar);
    requestAnimationFrame(() => requestAnimationFrame(() => bar && bar.classList.add('is-in')));
  };

  doc.addEventListener('click', (e) => {
    const link = e.target.closest && e.target.closest('.js-cookie-settings');
    if (!link) return;
    e.preventDefault();
    open();
  });

  const start = () => {
    const ads = read();
    if (ads === true) loadPixel();
    else if (ads === null) open();
  };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start);
  else start();
})();
