/* ==========================================================================
   Privacy-friendly visit analytics
   - Runs only on the production host (muhirabazram.github.io)
   - Respects Do Not Track (DNT) and Global Privacy Control (GPC)
   - Never calls external IP/geolocation services; only coarse, non-identifying
     fields are stored in the owner-only Firestore collection `visitor_logs`
   - Uses sessionStorage so each browser session is counted once
   ========================================================================== */
(function () {
  'use strict';

  var PRODUCTION_HOST = 'muhirabazram.github.io';
  var SESSION_KEY = 'mira_analytics_tracked_v2';
  var VISITOR_KEY = 'visitor_uuid';
  var FIREBASE_VERSION = '11.6.1';
  var FIREBASE_CONFIG = {
    apiKey: 'AIzaSyD-gRc1DYHYnnWezRKLJwDx3Oxdg3LMHYk',
    authDomain: 'muhirabazram-portfolio.firebaseapp.com',
    projectId: 'muhirabazram-portfolio',
    storageBucket: 'muhirabazram-portfolio.firebasestorage.app',
    messagingSenderId: '920807391822',
    appId: '1:920807391822:web:a358e5a1bd65a0bd27b91f',
  };

  function shouldSkip() {
    if (window.location.hostname !== PRODUCTION_HOST) return true;
    if (!/^https?:$/.test(window.location.protocol)) return true;

    var path = window.location.pathname || '';
    if (path.indexOf('admin') !== -1) return true;

    // Honour Do Not Track (all vendor spellings) and Global Privacy Control
    if (navigator.globalPrivacyControl === true) return true;
    if (navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.msDoNotTrack === '1') return true;

    return false;
  }

  function getReferrerSource() {
    var ref = document.referrer;
    if (!ref) return 'Direct';
    try {
      var url = new URL(ref);
      var host = url.hostname.toLowerCase();
      if (host === window.location.hostname) return 'Internal';
      if (host.indexOf('linkedin.com') !== -1 || host.indexOf('lnkd.in') !== -1) return 'LinkedIn';
      if (host.indexOf('github.com') !== -1) return 'GitHub';
      if (host.indexOf('google.') !== -1) return 'Google';
      if (host === 't.co' || host.indexOf('twitter.com') !== -1 || host.indexOf('x.com') !== -1) return 'X (Twitter)';
      if (host.indexOf('facebook.com') !== -1 || host.indexOf('fb.me') !== -1) return 'Facebook';
      if (host.indexOf('instagram.com') !== -1) return 'Instagram';
      if (host.indexOf('youtube.com') !== -1 || host.indexOf('youtu.be') !== -1) return 'YouTube';
      return host.replace(/^www\./, '') || 'External';
    } catch (err) {
      return 'External';
    }
  }

  function getBrowserName(ua) {
    if (!ua) return 'Unknown';
    if (/Edg\//.test(ua) || /EdgA\//.test(ua) || /EdgiOS\//.test(ua)) return 'Edge';
    if (/OPR\/|Opera/.test(ua)) return 'Opera';
    if (/SamsungBrowser\//.test(ua)) return 'Samsung Internet';
    if (/Firefox\/|FxiOS\//.test(ua)) return 'Firefox';
    if (/CriOS\//.test(ua)) return 'Chrome';
    if (/Chrome\//.test(ua)) return 'Chrome';
    if (/Safari\//.test(ua)) return 'Safari';
    return 'Other';
  }

  function getOSName(ua, platform) {
    if (ua) {
      if (/Windows NT/.test(ua)) return 'Windows';
      if (/Android/.test(ua)) return 'Android';
      if (/iPhone|iPad|iPod/.test(ua)) return 'iOS';
      if (/Mac OS X|Macintosh/.test(ua)) return 'macOS';
      if (/CrOS/.test(ua)) return 'ChromeOS';
      if (/Linux/.test(ua)) return 'Linux';
    }
    if (platform) {
      if (/Win/.test(platform)) return 'Windows';
      if (/Mac/.test(platform)) return 'macOS';
      if (/Linux/.test(platform)) return 'Linux';
    }
    return 'Other';
  }

  function getIsNewVisitor() {
    try {
      var uuid = localStorage.getItem(VISITOR_KEY);
      if (uuid) return false;
      var newId = 'v_' + Math.random().toString(36).slice(2, 14) + Date.now().toString(36);
      localStorage.setItem(VISITOR_KEY, newId);
      return true;
    } catch (err) {
      return false;
    }
  }

  function getTimeZone() {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Unknown';
    } catch (err) {
      return 'Unknown';
    }
  }

  function getLocaleRegion() {
    try {
      var resolved = Intl.DateTimeFormat().resolvedOptions().locale;
      if (resolved) return resolved;
    } catch (err) { /* ignore */ }
    return navigator.language || 'en';
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var existing = document.querySelector('script[data-mira-analytics][src="' + src + '"]');
      if (existing) {
        if (existing.dataset.loaded === '1') resolve();
        else {
          existing.addEventListener('load', function () { resolve(); }, { once: true });
          existing.addEventListener('error', function () { reject(new Error('Script failed')); }, { once: true });
        }
        return;
      }
      var script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.defer = true;
      script.dataset.miraAnalytics = '1';
      script.addEventListener('load', function () {
        script.dataset.loaded = '1';
        resolve();
      }, { once: true });
      script.addEventListener('error', function () { reject(new Error('Script failed to load')); }, { once: true });
      document.head.appendChild(script);
    });
  }

  function logVisit() {
    try {
      if (sessionStorage.getItem(SESSION_KEY)) return;
    } catch (err) { /* storage blocked: continue without dedupe */ }

    var base = 'https://www.gstatic.com/firebasejs/' + FIREBASE_VERSION + '/';
    Promise.all([
      loadScript(base + 'firebase-app-compat.js'),
      loadScript(base + 'firebase-firestore-compat.js'),
    ]).then(function () {
      if (typeof window.firebase === 'undefined') return;
      if (!window.firebase.apps || !window.firebase.apps.length) {
        window.firebase.initializeApp(FIREBASE_CONFIG);
      }
      var db = window.firebase.firestore();
      var ua = navigator.userAgent || '';
      var lang = document.documentElement.lang === 'id' ? 'id' : 'en';
      var payload = {
        page: 'index.html',
        browser: getBrowserName(ua),
        os: getOSName(ua, navigator.platform || ''),
        referrer: getReferrerSource(),
        timezone: getTimeZone(),
        localeRegion: getLocaleRegion(),
        language: lang,
        isNew: getIsNewVisitor(),
        timestamp: window.firebase.firestore.FieldValue.serverTimestamp(),
      };
      return db.collection('visitor_logs').add(payload).then(function () {
        try { sessionStorage.setItem(SESSION_KEY, '1'); } catch (err) { /* ignore */ }
      });
    }).catch(function (err) {
      // Silently ignore: analytics must never affect the visitor experience.
      if (window.console && console.debug) console.debug('[Analytics] Visit not logged:', err && err.message ? err.message : err);
    });
  }

  if (!shouldSkip()) {
    if (document.readyState === 'complete') {
      window.setTimeout(logVisit, 900);
    } else {
      window.addEventListener('load', function () {
        window.setTimeout(logVisit, 900);
      }, { once: true });
    }
  }
})();
