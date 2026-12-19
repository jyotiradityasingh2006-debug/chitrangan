(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* localStorage is a CACHE for a faster first paint - never the source of truth.
     Shared data comes from the API; images.json is a shared static fallback so every
     browser/device shows the same photos even if the database API is unavailable. */
  var CACHE = 'chitra-cache-';
  var LEGACY_IMAGES = 'chitrangan-admin-images';

  function getJSON(url) {
    return fetch(url, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  function readCache(key) {
    try { return JSON.parse(localStorage.getItem(CACHE + key) || 'null'); } catch (e) { return null; }
  }
  function writeCache(key, value) {
    try { localStorage.setItem(CACHE + key, JSON.stringify(value)); } catch (e) { /* cache is optional */ }
  }
  function legacyImages() {
    try { return JSON.parse(localStorage.getItem(LEGACY_IMAGES) || '[]') || []; } catch (e) { return []; }
  }

  var style = document.createElement('style');
  style.textContent = [
    '#chitrangan-v2 .cv-photo-strip{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:22px}',
    '#chitrangan-v2 .cv-photo-strip figure{margin:0;border:1px solid rgba(201,154,74,.35);background:#100d0b}',
    '#chitrangan-v2 .cv-photo-strip img{width:100%;height:auto;display:block}',
    '#chitrangan-v2 .cv-photo-strip figcaption{padding:8px 10px;font-size:10px;color:#c8bca9}',
    '@media(max-width:600px){#chitrangan-v2 .cv-photo-strip{grid-template-columns:repeat(2,1fr)}}'
  ].join('');
  document.head.appendChild(style);

  var sharedImages = null;
  function loadSharedImages() {
    if (sharedImages) return sharedImages;
    sharedImages = getJSON('images.json').catch(function () { return []; });
    return sharedImages;
  }

  document.querySelectorAll('[data-place]').forEach(function (strip) {
    var place = strip.getAttribute('data-place');
    var cacheKey = 'images-place-' + place;
    function render(list) {
      strip.innerHTML = '';
      (list || []).forEach(function (img) {
        var fig = document.createElement('figure');
        var pic = document.createElement('img');
        pic.src = img.url || img.dataUrl;
        pic.alt = img.caption || 'Chitrangan photo';
        pic.loading = 'lazy';
        fig.appendChild(pic);
        if (img.caption) {
          var cap = document.createElement('figcaption');
          cap.textContent = img.caption;
          fig.appendChild(cap);
        }
        strip.appendChild(fig);
      });
    }
    function fromShared(list) {
      return (list || []).filter(function (img) { return (img.place || '') === place; });
    }
    function useShared() {
      loadSharedImages().then(function (list) {
        var picked = fromShared(list);
        render(picked);
        writeCache(cacheKey, picked);
      });
    }

    var cached = readCache(cacheKey);
    if (!cached) cached = legacyImages().filter(function (img) { return (img.place || '') === place; });
    if (cached) render(cached);

    getJSON('/api/images?place=' + encodeURIComponent(place))
      .then(function (list) {
        if (!Array.isArray(list)) return useShared();
        if (!list.length) return useShared(); /* shared fallback may have the photos */
        render(list);
        writeCache(cacheKey, list);
      })
      .catch(useShared);
  });

  function guestCard(item) {
    return '<article class="cv-guest">' +
      (item.photo ? '<img src="' + esc(item.photo) + '" alt="' + esc(item.title) + '" style="width:100%;height:90px;object-fit:cover;margin-bottom:10px;border:1px solid rgba(201,154,74,.35)">' : '') +
      '<b>' + esc(item.title) + '</b><small>' + esc(item.subtitle) + '</small></article>';
  }
  function featureCard(item, index) {
    var n = ('0' + (index + 1)).slice(-2);
    return '<article class="cv-feature-card">' +
      (item.photo ? '<img src="' + esc(item.photo) + '" alt="' + esc(item.title) + '" style="width:100%;height:110px;object-fit:cover;margin-bottom:10px;border:1px solid rgba(201,154,74,.35)">' : '') +
      '<span class="cv-number">' + n + '</span>' +
      '<span class="cv-label">' + esc(item.subtitle) + '</span>' +
      '<h3>' + esc(item.title) + '</h3>' +
      '<p>' + esc(item.text) + '</p></article>';
  }

  document.querySelectorAll('[data-list]').forEach(function (container) {
    var name = container.getAttribute('data-list');
    var cacheKey = 'list-' + name;
    function render(items) {
      if (!items || !items.length) return;
      container.innerHTML = items.map(function (item, i) {
        return name === 'guests' ? guestCard(item) : featureCard(item, i);
      }).join('');
    }
    var cached = readCache(cacheKey);
    if (cached && cached.length) render(cached);
    getJSON('/api/lists?name=' + encodeURIComponent(name))
      .then(function (doc) {
        if (doc && Array.isArray(doc.items) && doc.items.length) {
          render(doc.items);
          writeCache(cacheKey, doc.items);
        }
      })
      .catch(function () { /* cached copy stays visible */ });
  });
})();
