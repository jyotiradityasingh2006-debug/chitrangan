(function () {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function localImages() {
    try { return JSON.parse(localStorage.getItem('chitrangan-admin-images') || '[]') || []; } catch (e) { return []; }
  }
  function localLists() {
    try { return JSON.parse(localStorage.getItem('chitra-lists') || '{}') || {}; } catch (e) { return {}; }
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

  document.querySelectorAll('[data-place]').forEach(function (strip) {
    var place = strip.getAttribute('data-place');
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
    render(localImages().filter(function (i) { return (i.place || '') === place; }));
    fetch('/api/images?place=' + encodeURIComponent(place))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (list) { if (Array.isArray(list)) render(list); })
      .catch(function () {});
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
    function render(items) {
      if (!items || !items.length) return;
      container.innerHTML = items.map(function (item, i) {
        return name === 'guests' ? guestCard(item) : featureCard(item, i);
      }).join('');
    }
    var local = localLists()[name];
    if (local) render(local);
    fetch('/api/lists?name=' + encodeURIComponent(name))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (doc) { if (doc && doc.items && doc.items.length) render(doc.items); })
      .catch(function () {});
  });
})();
