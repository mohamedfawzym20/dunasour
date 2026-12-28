/* Shared renderer for the Dunasour plant site.
   Every page loads content.json and renders from it, so the control panel
   can change the site without touching any code. */
(function () {
  'use strict';

  var ICONS = {
    stages: '<path d="M4 20V6a2 2 0 0 1 2-2h5"/><path d="M14 12h6"/><path d="M17 9l3 3-3 3"/>',
    security: '<path d="M12 3l7 3v6c0 4.2-2.9 7.6-7 9-4.1-1.4-7-4.8-7-9V6l7-3z"/><path d="M9.5 12.2l1.8 1.8 3.4-3.6"/>',
    admin: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    store: '<path d="M3 9l1.6-4.2A1 1 0 0 1 5.5 4h13a1 1 0 0 1 .9.8L21 9"/><path d="M4 9h16v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9z"/><path d="M9 13h6"/>',
    workshop: '<path d="M14.5 6.5a3.5 3.5 0 0 1 4.8 4.8L11 19.6l-4.6 1 1-4.6 7.1-9.5z"/><path d="M4 4l4 4"/>',
    power: '<path d="M13 2L4.5 13.5H11l-1 8.5L19.5 10H13l0-8z"/>',
    diesel: '<rect x="4" y="7" width="12" height="10" rx="2"/><path d="M16 11h2.5a1.5 1.5 0 0 1 1.5 1.5V17"/><path d="M7 4h6"/><path d="M7 17v3M13 17v3"/>',
    blowers: '<circle cx="12" cy="12" r="3"/><path d="M12 9c0-3 1.5-5 4-5s3.5 2 3 4-2.5 3-4.5 3"/><path d="M12 15c0 3-1.5 5-4 5s-3.5-2-3-4 2.5-3 4.5-3"/><path d="M9 12c-3 0-5-1.5-5-4s2-3.5 4-3 3 2.5 3 4.5"/>',
    chlorine: '<path d="M9 3h6"/><path d="M10 3v5.2l-4.4 8A2 2 0 0 0 7.4 19h9.2a2 2 0 0 0 1.8-2.8L14 8.2V3"/><path d="M7.6 14.5h8.8"/>',
    doc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
    tsm: '<circle cx="12" cy="9" r="5"/><path d="M9.2 13.4L8 21l4-2 4 2-1.2-7.6"/><path d="M10.4 9.2l1.1 1.1 2.1-2.2"/>',
    pump: '<circle cx="9" cy="14" r="4"/><path d="M9 10V5h6"/><path d="M15 5l3 3"/><path d="M3 20h18"/><path d="M13 14h6"/>',
    station: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M7 13v-3M11 13V8M15 13v-2"/><path d="M12 17v3M9 20h6"/>',
    scada: '<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M6 13l3-3 2.5 2.5L15 8l3 3"/><path d="M9 20h6"/>',
    lab: '<path d="M8 3v10a2 2 0 0 0 4 0V3"/><path d="M8 8h4"/><path d="M15 6v8a2 2 0 0 0 4 0V6"/><path d="M14 3h6"/>',
    maint: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.2 5.2l2.1 2.1M16.7 16.7l2.1 2.1M18.8 5.2l-2.1 2.1M7.3 16.7l-2.1 2.1"/>',
    safety: '<path d="M4 16v-2a8 8 0 0 1 16 0v2"/><path d="M2.5 16.5h19"/><path d="M10 6.6V4.2h4v2.4"/>',
    hr: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6.2 16.2c.7-1.5 1.6-2.2 2.8-2.2s2.1.7 2.8 2.2"/><path d="M15 10.5h3M15 13.5h3"/>'
  };

  var PH_ICON = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8h.01"/><path d="M11 12h1v4h1"/></svg>';

  var FB_PATH = '<path d="M13.6 21v-7.1h2.4l.4-2.9h-2.8V9.1c0-.8.2-1.4 1.4-1.4h1.5V5.1c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.2H8.1v2.9h2.5V21h3z"/>';
  var WA_PATH = '<path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.8 14.13c-.24.68-1.4 1.3-1.93 1.36-.53.06-1.03.08-1.65-.12-.38-.12-.87-.28-1.5-.55-2.64-1.14-4.36-3.8-4.5-3.97-.13-.18-1.07-1.42-1.07-2.71 0-1.29.68-1.92.92-2.19.24-.26.53-.33.71-.33.18 0 .35 0 .51.01.16.01.38-.06.6.45.22.53.75 1.83.82 1.96.07.13.11.28.02.45-.09.18-.13.29-.26.45-.13.15-.28.35-.4.47-.13.13-.27.27-.12.53.15.26.66 1.09 1.42 1.77.98.87 1.8 1.14 2.06 1.27.26.13.41.11.56-.07.15-.18.65-.76.82-1.02.18-.26.35-.22.59-.13.24.09 1.53.72 1.79.85.26.13.44.2.5.31.06.11.06.63-.18 1.31z"/>';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* Content values may come from content.json, which is edited outside this
     code. Nothing from it is ever parsed as HTML: text always goes through
     textContent, and URLs are only allowed to be relative, http(s) or an
     inline image. */
  function safeUrl(u) {
    var v = String(u == null ? '' : u).trim();
    if (!v) return '';
    var m = /^([a-z][a-z0-9+.\-]*):/i.exec(v);
    if (!m) return v;                                  /* relative path */
    var sch = m[1].toLowerCase();
    if (sch === 'http' || sch === 'https') return v;
    if (sch === 'data' && /^data:image\//i.test(v)) return v;
    return '';
  }

  /* a photo that retries once with a fresh URL (a phone can keep a failed
     image in its cache), and never leaves a broken-image icon on the page */
  function loadImg(src, cls, onFail) {
    var im = el('img', cls);
    im.alt = '';
    im.loading = 'lazy';
    var tried = false;
    im.addEventListener('error', function () {
      if (!tried) {
        tried = true;
        im.src = src + (src.indexOf('?') >= 0 ? '&' : '?') + 'r=' + Date.now();
        return;
      }
      if (typeof onFail === 'function') onFail(im);
      else im.style.display = 'none';
    });
    im.src = src;
    return im;
  }

  /* when a thumb cannot load, drop the button and keep the grid tidy */
  function dropThumb(im, grid, emptyText) {
    var btn = im.parentNode;
    if (btn && btn.parentNode) btn.parentNode.removeChild(btn);
    if (grid && !grid.children.length) grid.appendChild(placeholder(emptyText || 'الصور تُضاف لاحقًا.'));
  }

  function iconSvg(name) {
    var body = ICONS[name] || ICONS.doc;
    var span = el('span', 'ico');
    span.setAttribute('aria-hidden', 'true');
    span.innerHTML = '<svg viewBox="0 0 24 24">' + body + '</svg>';
    return span;
  }

  function loadContent() {
    return fetch('content.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      });
  }

  function fail(msg) {
    var box = el('div', 'loaderr');
    box.appendChild(el('b', null, 'تعذر تحميل محتوى الموقع.'));
    box.appendChild(el('p', null, msg || ''));
    var b = el('button', 'btn', 'حاول تاني');
    b.type = 'button';
    b.addEventListener('click', function () { location.reload(); });
    box.appendChild(b);
    document.body.appendChild(box);
  }

  /* ---------- blocks ---------- */
  function renderBlock(block) {
    var wrap = el('section', 'panel');
    var h = el('h2', null, block.title || '');
    if (block.title) wrap.appendChild(h);

    if (block.type === 'table') {
      var t = el('table', 'datatable');
      var tb = el('tbody');
      (block.rows || []).forEach(function (row) {
        var tr = el('tr');
        var th = el('th', null, row[0] || '');
        th.setAttribute('scope', 'row');
        var td = el('td', null, row[1] || '');
        tr.appendChild(th); tr.appendChild(td); tb.appendChild(tr);
      });
      t.appendChild(tb);
      if (block.foot && block.foot.length) {
        var tf = el('tfoot');
        var ftr = el('tr');
        var fth = el('th', null, block.foot[0] || '');
        fth.setAttribute('scope', 'row');
        ftr.appendChild(fth);
        ftr.appendChild(el('td', null, block.foot[1] || ''));
        tf.appendChild(ftr); t.appendChild(tf);
      }
      wrap.appendChild(t);
      if (block.note) wrap.appendChild(el('p', 'src', block.note));
    } else if (block.type === 'stages') {
      wrap.appendChild(stagesList(block.items || []));
      if (block.note) wrap.appendChild(el('p', 'src', block.note));
    } else if (block.type === 'steps') {
      var ol = el('ol', 'steps');
      (block.items || []).forEach(function (it) {
        ol.appendChild(el('li', null, it));
      });
      wrap.appendChild(ol);
    } else if (block.type === 'photos') {
      if (block.icon) {
        var bh = wrap.querySelector('h2');
        if (bh) bh.insertBefore(iconSvg(block.icon), bh.firstChild);
      }
      var purls = (block.photos || []).map(safeUrl).filter(function (u) { return !!u; });
      if (purls.length) wrap.appendChild(photoGrid(purls, block.title || ''));
      else wrap.appendChild(placeholder('الصور تُضاف لاحقًا.'));
      if (block.note) wrap.appendChild(el('p', 'src', block.note));
    } else if (block.type === 'icons') {
      wrap.appendChild(iconGrid(block.items || []));
      if (block.note) wrap.appendChild(el('p', 'src', block.note));
    } else if (block.type === 'text') {
      if (block.text) wrap.appendChild(el('p', null, block.text));
      else wrap.appendChild(placeholder('يُضاف لاحقًا.'));
    } else {
      wrap.appendChild(placeholder(block.text || 'يُضاف لاحقًا.'));
    }
    return wrap;
  }

  /* a stage may hold one photo or several, separated by commas */
  function photoList(raw) {
    return String(raw == null ? '' : raw)
      .split(',')
      .map(function (p) { return safeUrl(p); })
      .filter(function (p) { return !!p; });
  }

  /* full-size viewer: opens the photo the visitor tapped, and can step through the rest */
  function openLightbox(urls, start, title) {
    if (!urls || !urls.length) return;
    var at = Math.max(0, Math.min(start || 0, urls.length - 1));
    var prevFocus = document.activeElement;

    var box = el('div', 'lb');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', title || 'صورة');

    var fig = el('figure', 'lb__fig');
    var img = el('img', 'lb__img');
    img.alt = title || '';
    fig.appendChild(img);

    var cap = el('figcaption', 'lb__cap');
    fig.appendChild(cap);
    box.appendChild(fig);

    var close = el('button', 'lb__close');
    close.type = 'button';
    close.setAttribute('aria-label', 'قفل الصورة');
    close.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    box.appendChild(close);

    var prev = null, next = null;
    if (urls.length > 1) {
      prev = el('button', 'lb__nav lb__nav--prev');
      prev.type = 'button';
      prev.setAttribute('aria-label', 'الصورة السابقة');
      prev.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>';
      next = el('button', 'lb__nav lb__nav--next');
      next.type = 'button';
      next.setAttribute('aria-label', 'الصورة التالية');
      next.innerHTML = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
      box.appendChild(prev);
      box.appendChild(next);
    }

    function show(k) {
      at = (k + urls.length) % urls.length;
      img.src = urls[at];
      cap.textContent = (title ? title + ' — ' : '') + (at + 1) + ' / ' + urls.length;
    }

    function shut() {
      document.removeEventListener('keydown', onKey);
      if (box.parentNode) box.parentNode.removeChild(box);
      document.documentElement.classList.remove('lb-open');
      if (prevFocus && prevFocus.focus) { try { prevFocus.focus(); } catch (e) {} }
    }

    function onKey(e) {
      if (e.key === 'Escape') { shut(); }
      else if (e.key === 'ArrowLeft' && urls.length > 1) { show(at + 1); }
      else if (e.key === 'ArrowRight' && urls.length > 1) { show(at - 1); }
    }

    close.addEventListener('click', shut);
    box.addEventListener('click', function (e) { if (e.target === box) shut(); });
    if (prev) prev.addEventListener('click', function () { show(at - 1); });
    if (next) next.addEventListener('click', function () { show(at + 1); });
    document.addEventListener('keydown', onKey);

    show(at);
    document.documentElement.classList.add('lb-open');
    document.body.appendChild(box);
    close.focus();
  }

  /* a small data table used inside a stage or a sub card */
  function dataTable(rows) {
    var t = el('table', 'datatable datatable--mini');
    var tb = el('tbody');
    rows.forEach(function (row) {
      if (!Array.isArray(row)) return;
      var tr = el('tr');
      var th = el('th', null, row[0] == null ? '' : String(row[0]));
      th.setAttribute('scope', 'row');
      tr.appendChild(th);
      tr.appendChild(el('td', null, row[1] == null ? '' : String(row[1])));
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    return t;
  }

  /* a grid of photos; tapping one opens the full-size viewer */
  function photoGrid(urls, title) {
    var grid = el('div', 'secgal');
    urls.forEach(function (src, k) {
      var b = el('button', 'secgal__t');
      b.type = 'button';
      b.setAttribute('aria-label', 'تكبير صورة ' + (k + 1) + ' من ' + urls.length);
      var im = loadImg(src, null, function (node) { dropThumb(node, grid); });
      b.appendChild(im);
      b.addEventListener('click', function () { openLightbox(urls, k, title || ''); });
      grid.appendChild(b);
    });
    return grid;
  }

  /* a small icon card that sits inside a stage, for a unit that belongs to it */
  function subCard(sb) {
    var card = el('div', 'subcard');
    var head = el('div', 'subcard__h');
    head.appendChild(iconSvg(sb.icon || 'doc'));
    head.appendChild(el('b', null, sb.title || ''));
    card.appendChild(head);
    if (sb.text) card.appendChild(el('p', 'subcard__p', String(sb.text)));
    var urls = (sb.photos || []).map(safeUrl).filter(function (u) { return !!u; });
    if (urls.length) card.appendChild(photoGrid(urls, sb.title || ''));
    return card;
  }

  /* a grid of small icon cards: an SVG, a name and one line about what it does.
     No photo needed, and a photo can be swapped in later through the same item. */
  function iconGrid(items) {
    var grid = el('div', 'icongrid');
    items.forEach(function (it) {
      if (!it) return;
      var urls = (it.photos || []).map(safeUrl).filter(function (u) { return !!u; });
      var card = el('div', 'iconcard' + (urls.length ? ' iconcard--wide' : ''));
      var head = el('div', 'iconcard__h');
      head.appendChild(iconSvg(it.icon || 'doc'));
      var box = el('div', 'iconcard__b');
      if (it.title) box.appendChild(el('b', null, String(it.title)));
      if (it.text) box.appendChild(el('p', null, String(it.text)));
      head.appendChild(box);
      card.appendChild(head);
      if (urls.length) card.appendChild(photoGrid(urls, it.title || ''));
      grid.appendChild(card);
    });
    if (!grid.children.length) grid.appendChild(placeholder('يُضاف لاحقًا.'));
    return grid;
  }

  function stagesList(items) {
    var box = el('div', 'acc');

    /* one stage open at a time: opening a card closes the one already open */
    function openCard(node, btn, panel, inner) {
      panel.style.height = inner.offsetHeight + 'px';
      btn.setAttribute('aria-expanded', 'true');
      node.classList.add('on');
    }
    function closeCard(node, btn, panel, inner) {
      panel.style.height = inner.offsetHeight + 'px';
      void panel.offsetHeight;
      panel.style.height = '0px';
      btn.setAttribute('aria-expanded', 'false');
      node.classList.remove('on');
    }
    function closeOthers(current) {
      [].forEach.call(box.children, function (node) {
        if (node === current) return;
        var b = node.querySelector('.acc__btn');
        var p = node.querySelector('.acc__panel');
        var inn = node.querySelector('.acc__inner');
        if (!b || !p || !inn) return;
        if (b.getAttribute('aria-expanded') !== 'true') return;
        closeCard(node, b, p, inn);
      });
    }

    items.forEach(function (it, i) {
      var item = el('div', 'acc__item');
      var btn = el('button', 'acc__btn');
      btn.type = 'button';
      btn.setAttribute('aria-expanded', 'false');

      var num = el('span', 'acc__num', String(i + 1));
      num.setAttribute('aria-hidden', 'true');
      var ttl = el('span', 'acc__ttl', it.title || ('مرحلة ' + (i + 1)));
      var chev = el('span', 'acc__chev');
      chev.setAttribute('aria-hidden', 'true');
      chev.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>';
      btn.appendChild(num); btn.appendChild(ttl); btn.appendChild(chev);

      var panel = el('div', 'acc__panel');
      panel.style.height = '0px';
      var inner = el('div', 'acc__inner');
      var photos = photoList(it.photo);
      if (photos.length === 1) {
        var img = loadImg(photos[0], 'acc__photo', function (node) {
          if (node.parentNode) node.parentNode.replaceChild(placeholder('الصورة تُضاف لاحقًا.'), node);
        });
        img.alt = it.title || '';
        img.setAttribute('role', 'button');
        img.setAttribute('tabindex', '0');
        img.setAttribute('aria-label', 'تكبير الصورة');
        img.addEventListener('click', function () { openLightbox(photos, 0, it.title); });
        img.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(photos, 0, it.title); }
        });
        inner.appendChild(img);
      } else if (photos.length > 1) {
        var gal = el('div', 'acc__gal');
        photos.forEach(function (src, k) {
          var th = el('button', 'acc__thumb');
          th.type = 'button';
          th.setAttribute('aria-label', 'تكبير صورة ' + (k + 1) + ' من ' + photos.length);
          var timg = loadImg(src, null, function (node) { dropThumb(node, gal); });
          th.appendChild(timg);
          th.addEventListener('click', function () { openLightbox(photos, k, it.title); });
          gal.appendChild(th);
        });
        inner.appendChild(gal);
      }
      if (it.text) {
        String(it.text).split(/\n+/).forEach(function (para) {
          if (para.trim()) inner.appendChild(el('p', null, para));
        });
      } else if (!photos.length) {
        inner.appendChild(placeholder('الشرح والصورة يُضافان لاحقًا.'));
      } else {
        inner.appendChild(placeholder('الشرح يُضاف لاحقًا.'));
      }
      if (Array.isArray(it.rows) && it.rows.length) {
        inner.appendChild(dataTable(it.rows));
      }
      if (Array.isArray(it.subs)) {
        it.subs.forEach(function (sb) { inner.appendChild(subCard(sb)); });
      }
      panel.appendChild(inner);

      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') === 'true';
        if (open) {
          closeCard(item, btn, panel, inner);
        } else {
          closeOthers(item);
          openCard(item, btn, panel, inner);
        }
      });
      panel.addEventListener('transitionend', function (e) {
        if (e.propertyName !== 'height') return;
        if (btn.getAttribute('aria-expanded') === 'true') panel.style.height = 'auto';
      });

      item.appendChild(btn);
      item.appendChild(panel);
      box.appendChild(item);
    });
    return box;
  }

  function placeholder(text) {
    var p = el('p', 'ph');
    p.innerHTML = PH_ICON;
    p.appendChild(document.createTextNode(text));
    return p;
  }

  /* a section may hold its own photo grid; with no photos yet it shows
     ready empty frames so pictures can be added later */
  function galleryPanel(sec) {
    var wrap = el('section', 'panel');
    wrap.appendChild(el('h2', null, sec.galleryTitle || 'صور الشهادات'));
    var urls = (sec.gallery || []).map(safeUrl).filter(function (u) { return !!u; });
    var grid = el('div', 'secgal');
    if (urls.length) {
      urls.forEach(function (src, k) {
        var b = el('button', 'secgal__t');
        b.type = 'button';
        b.setAttribute('aria-label', 'تكبير صورة ' + (k + 1) + ' من ' + urls.length);
        var im = loadImg(src, null, function (node) { dropThumb(node, grid); });
        b.appendChild(im);
        b.addEventListener('click', function () { openLightbox(urls, k, sec.galleryTitle || 'صور الشهادات'); });
        grid.appendChild(b);
      });
    } else {
      var n = sec.gallerySlots == null ? 3 : Math.max(1, Math.min(9, sec.gallerySlots));
      for (var i = 0; i < n; i++) {
        var slot = el('div', 'secgal__s');
        var ic = el('span', 'secgal__ico');
        ic.setAttribute('aria-hidden', 'true');
        ic.innerHTML = '<svg viewBox="0 0 24 24">' + ICONS.tsm + '</svg>';
        slot.appendChild(ic);
        slot.appendChild(document.createTextNode('تُضاف صورة الشهادة لاحقًا.'));
        grid.appendChild(slot);
      }
    }
    wrap.appendChild(grid);
    if (sec.galleryNote) wrap.appendChild(el('p', 'src', sec.galleryNote));
    return wrap;
  }

  function setFooter(data) {
    var s = data.site || {};
    var o = document.getElementById('owner');
    if (o) {
      o.innerHTML = '';
      var label = s.owner || '';
      var fb = safeUrl(s.facebook);
      if (fb) {
        var a = el('a', 'owner-link');
        a.href = fb;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.setAttribute('aria-label', label + ' — Facebook');
        a.appendChild(document.createTextNode(label));
        var ic = el('span', 'fbico');
        ic.setAttribute('aria-hidden', 'true');
        ic.innerHTML = '<svg viewBox="0 0 24 24">' + FB_PATH + '</svg>';
        a.appendChild(ic);
        o.appendChild(a);
      } else {
        o.textContent = label;
      }
    }
    var pl = document.getElementById('plant');
    if (pl) pl.textContent = s.plant || '';

    /* زرار «تواصل» بواتساب تحت اسم صاحب الموقع في آخر الصفحة */
    var footWrap = (pl && pl.parentNode) || (o && o.parentNode);
    if (footWrap && !footWrap.querySelector('.wa-contact')) {
      var wa = el('a', 'wa-contact');
      wa.href = 'https://wa.me/201101318719';
      wa.target = '_blank';
      wa.rel = 'noopener noreferrer';
      wa.setAttribute('aria-label', 'تواصل معنا على واتساب');
      var wi = el('span', 'wa-contact__ico');
      wi.setAttribute('aria-hidden', 'true');
      wi.innerHTML = '<svg viewBox="0 0 24 24">' + WA_PATH + '</svg>';
      wa.appendChild(wi);
      wa.appendChild(el('span', 'wa-contact__t', 'تواصل'));
      footWrap.appendChild(wa);
    }
  }

  /* ---------- pages ---------- */
  /* links that are not plant sections: they sit under the sections grid,
     each one a card of its own */
  function renderExtras(data, cardsBox) {
    var host = document.getElementById('extras');
    if (!host) {
      host = el('div', 'extras');
      host.id = 'extras';
      if (cardsBox && cardsBox.parentNode) cardsBox.parentNode.insertBefore(host, cardsBox.nextSibling);
    }
    host.innerHTML = '';
    var items = (data.sections || []).filter(function (s) { return s.extra; })
      .map(function (s) {
        return { title: s.title || '', icon: s.icon || 'doc',
                 href: 'section.html?id=' + encodeURIComponent(s.id) };
      });
    items.push({ title: 'بيانات المحطة', icon: 'station', href: 'station.html' });
    host.appendChild(el('h2', 'extras__h', 'المزيد'));
    var list = el('div', 'extras__list');
    items.forEach(function (it) {
      var a = el('a', 'xcard');
      a.href = it.href;
      var ico = iconSvg(it.icon);
      ico.className = 'ico ico--xl';
      a.appendChild(ico);
      a.appendChild(el('span', 'xcard__lbl', it.title));
      var ar = el('span', 'xcard__arrow');
      ar.setAttribute('aria-hidden', 'true');
      ar.innerHTML = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
      a.appendChild(ar);
      list.appendChild(a);
    });
    host.appendChild(list);
  }

  function renderHome(data) {
    var s = data.site || {};
    var h1 = document.getElementById('site-title');
    if (h1) h1.innerHTML = '';
    if (h1) {
      h1.appendChild(document.createTextNode(s.title || ''));
      var sub = el('span', null, s.subtitle || '');
      h1.appendChild(sub);
    }
    var tag = document.getElementById('site-tagline');
    if (tag) tag.textContent = s.tagline || '';

    var cards = document.getElementById('cards');
    cards.innerHTML = '';
    var cardNo = 0;
    (data.sections || []).forEach(function (sec) {
      if (sec.extra) return;                    /* lives under the grid, not in it */
      cardNo += 1;
      var a = el('a', 'card');
      a.href = 'section.html?id=' + encodeURIComponent(sec.id);
      var top = el('span', 'top');
      top.appendChild(iconSvg(sec.icon));
      top.appendChild(el('span', 'num', String(cardNo).padStart(2, '0')));
      a.appendChild(top);
      a.appendChild(el('span', 'lbl', sec.title || ''));
      cards.appendChild(a);
    });
    renderExtras(data, cards);

    var facts = document.getElementById('facts');
    facts.innerHTML = '';
    (data.facts || []).forEach(function (f) {
      var d = el('div', 'fact');
      d.appendChild(el('dt', null, f.label || ''));
      d.appendChild(el('dd', null, f.value || ''));
      facts.appendChild(d);
    });

    var stats = document.getElementById('stats');
    stats.innerHTML = '';
    (data.stats || []).forEach(function (st) {
      var d = el('div', 'stat');
      d.appendChild(el('b', null, st.value || ''));
      d.appendChild(el('span', null, st.label || ''));
      stats.appendChild(d);
    });

    var note = document.getElementById('stats-note');
    if (note) note.textContent = data.statsNote || '';

    var qr = document.getElementById('qr-caption');
    if (qr) qr.textContent = s.qrCaption || '';

    setFooter(data);
    if (s.plant) document.title = s.plant;
  }

  function renderSection(data) {
    var id = new URLSearchParams(location.search).get('id');
    var list = data.sections || [];
    var idx = -1;
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) { idx = i; break; } }
    if (idx < 0) {
      document.getElementById('sec-title').textContent = 'القسم غير موجود';
      document.getElementById('sec-lead').textContent = 'يمكن القسم ده اتشال أو اللينك قديم.';
      var body0 = document.getElementById('sec-body');
      body0.innerHTML = '';
      var back = el('a', 'btn btn--ghost', 'رجوع لأقسام المحطة');
      back.href = 'index.html';
      body0.appendChild(back);
      return;
    }
    var sec = list[idx];
    setFooter(data);
    document.getElementById('sec-title').textContent = sec.title || '';
    document.getElementById('sec-lead').textContent = sec.lead || '';
    document.title = (sec.title || '') + ' — ' + ((data.site && data.site.plant) || '');
    var topbarTitle = document.getElementById('topbar-title');
    if (topbarTitle) topbarTitle.textContent = sec.title || '';

    var body = document.getElementById('sec-body');
    body.innerHTML = '';
    var secPhoto = safeUrl(sec.photo);
    if (secPhoto) {
      var img = loadImg(secPhoto, 'secphoto');
      img.alt = sec.title || '';
      body.appendChild(img);
    }
    (sec.blocks || []).forEach(function (b) { body.appendChild(renderBlock(b)); });
    if (Array.isArray(sec.gallery)) body.appendChild(galleryPanel(sec));

    var pager = document.getElementById('pager');
    pager.innerHTML = '';
    if (idx > 0) {
      var prev = el('a');
      prev.href = 'section.html?id=' + encodeURIComponent(list[idx - 1].id);
      prev.appendChild(el('span', 'lbl', 'السابق: '));
      prev.appendChild(document.createTextNode(list[idx - 1].title || ''));
      pager.appendChild(prev);
    }
    if (idx < list.length - 1) {
      var next = el('a');
      next.href = 'section.html?id=' + encodeURIComponent(list[idx + 1].id);
      next.appendChild(el('span', 'lbl', 'التالي: '));
      next.appendChild(document.createTextNode(list[idx + 1].title || ''));
      pager.appendChild(next);
    }
    var all = el('a');
    all.href = 'index.html';
    all.appendChild(el('span', 'lbl', 'كل الأقسام'));
    pager.appendChild(all);
    var st = el('a');
    st.href = 'station.html';
    st.appendChild(el('span', 'lbl', 'بيانات المحطة'));
    pager.appendChild(st);
  }

  function renderStation(data) {
    var st = data.station || {};
    var body = document.getElementById('station-body');
    body.innerHTML = '';
    (st.tables || []).forEach(function (tbl) {
      var wrap = el('section', 'panel');
      if (tbl.title) wrap.appendChild(el('h2', null, tbl.title));
      var t = el('table', 'datatable');
      var tb = el('tbody');
      (tbl.rows || []).forEach(function (row) {
        var tr = el('tr');
        var th = el('th', null, row[0] || '');
        th.setAttribute('scope', 'row');
        tr.appendChild(th);
        tr.appendChild(el('td', null, row[1] || ''));
        tb.appendChild(tr);
      });
      t.appendChild(tb);
      wrap.appendChild(t);
      if (tbl.note) wrap.appendChild(el('p', 'src', tbl.note));
      body.appendChild(wrap);
    });
    if (st.authority) {
      var a = el('section', 'panel');
      a.appendChild(el('h2', null, 'الجهة التابعة'));
      a.appendChild(el('p', null, st.authority));
      body.appendChild(a);
    }
    if (st.source) body.appendChild(el('p', 'src', st.source));
    setFooter(data);
    if (data.site && data.site.plant) document.title = 'بيانات المحطة — ' + data.site.plant;
  }

  /* ---------- boot ---------- */
  var page = document.body.getAttribute('data-page');
  loadContent().then(function (data) {
    if (page === 'home') renderHome(data);
    else if (page === 'section') renderSection(data);
    else if (page === 'station') renderStation(data);
  }).catch(function (e) {
    fail(String(e && e.message ? e.message : e));
  });
})();
