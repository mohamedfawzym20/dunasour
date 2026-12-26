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
    doc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>'
  };

  var PH_ICON = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8h.01"/><path d="M11 12h1v4h1"/></svg>';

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
    } else if (block.type === 'text') {
      if (block.text) wrap.appendChild(el('p', null, block.text));
      else wrap.appendChild(placeholder('يُضاف لاحقًا.'));
    } else {
      wrap.appendChild(placeholder(block.text || 'يُضاف لاحقًا.'));
    }
    return wrap;
  }

  function stagesList(items) {
    var box = el('div', 'acc');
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
      var photo = safeUrl(it.photo);
      if (photo) {
        var img = el('img', 'acc__photo');
        img.src = photo;
        img.alt = it.title || '';
        img.loading = 'lazy';
        inner.appendChild(img);
      }
      if (it.text) {
        String(it.text).split(/\n{2,}/).forEach(function (para) {
          if (para.trim()) inner.appendChild(el('p', null, para));
        });
      } else if (!photo) {
        inner.appendChild(placeholder('الشرح والصورة يُضافان لاحقًا.'));
      } else {
        inner.appendChild(placeholder('الشرح يُضاف لاحقًا.'));
      }
      panel.appendChild(inner);

      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') === 'true';
        if (open) {
          panel.style.height = inner.offsetHeight + 'px';
          void panel.offsetHeight;
          panel.style.height = '0px';
          btn.setAttribute('aria-expanded', 'false');
          item.classList.remove('on');
        } else {
          panel.style.height = inner.offsetHeight + 'px';
          btn.setAttribute('aria-expanded', 'true');
          item.classList.add('on');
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
    if (items.length) {
      var first = box.firstChild;
      var b0 = first.querySelector('.acc__btn');
      var p0 = first.querySelector('.acc__panel');
      if (b0 && p0) {
        b0.setAttribute('aria-expanded', 'true');
        p0.style.height = 'auto';
        first.classList.add('on');
      }
    }
    return box;
  }

  function placeholder(text) {
    var p = el('p', 'ph');
    p.innerHTML = PH_ICON;
    p.appendChild(document.createTextNode(text));
    return p;
  }

  function setFooter(data) {
    var s = data.site || {};
    var o = document.getElementById('owner');
    if (o) o.textContent = s.owner || '';
    var pl = document.getElementById('plant');
    if (pl) pl.textContent = s.plant || '';
  }

  /* ---------- pages ---------- */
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
    (data.sections || []).forEach(function (sec, i) {
      var a = el('a', 'card');
      a.href = 'section.html?id=' + encodeURIComponent(sec.id);
      /* the tick lives on the section icons only */
      a.addEventListener('pointerdown', function () {
        var snd = window.__tickSound;
        if (snd) snd.play();
      });
      a.addEventListener('click', function (e) {
        var snd = window.__tickSound;
        if (!snd || !snd.on()) return;
        if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        var href = a.href;
        setTimeout(function () { location.href = href; }, 100);
      });
      var top = el('span', 'top');
      top.appendChild(iconSvg(sec.icon));
      top.appendChild(el('span', 'num', String(i + 1).padStart(2, '0')));
      a.appendChild(top);
      a.appendChild(el('span', 'lbl', sec.title || ''));
      cards.appendChild(a);
    });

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
      var img = el('img', 'secphoto');
      img.src = secPhoto;
      img.alt = sec.title || '';
      img.loading = 'lazy';
      body.appendChild(img);
    }
    (sec.blocks || []).forEach(function (b) { body.appendChild(renderBlock(b)); });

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

  /* ---------- sound ---------- */
  function initSound() {
    var KEY = 'dunasour-sound';
    var btn = document.getElementById('snd');
    /* On by default. Only the section cards play the tick; everything else
       on the page stays silent. The button just mutes. */
    var on = true;
    try { on = localStorage.getItem(KEY) !== '0'; } catch (e) {}
    var ctx = null;

    function label() {
      if (!btn) return;
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.innerHTML = on
        ? '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 8.5a5 5 0 0 1 0 7"/></svg><span>الصوت شغّال</span>'
        : '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l4 6M21 9l-4 6"/></svg><span>شغّل الصوت</span>';
    }
    function ensureCtx() {
      try {
        if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
      } catch (e) { ctx = null; }
      return ctx;
    }
    function tone(freq, dur, gain) {
      if (!on) return;
      var c = ensureCtx();
      if (!c) return;
      try {
        var t = c.currentTime;
        var o = c.createOscillator(), g = c.createGain();
        o.type = 'sine'; o.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
        g.gain.setValueAtTime(gain, t + dur * 0.45);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(c.destination);
        o.start(t); o.stop(t + dur + 0.03);
      } catch (e) {}
    }
    /* Short tick: about 113 ms end to end. */
    function click() { tone(660, 0.11, 0.30); setTimeout(function () { tone(990, 0.075, 0.24); }, 38); }

    /* Open the audio device on the first touch, silently. */
    function unlock() {
      ensureCtx();
      document.removeEventListener('pointerdown', unlock, true);
      document.removeEventListener('touchstart', unlock, true);
      document.removeEventListener('mousedown', unlock, true);
      document.removeEventListener('keydown', unlock, true);
    }
    document.addEventListener('pointerdown', unlock, true);
    document.addEventListener('touchstart', unlock, true);
    document.addEventListener('mousedown', unlock, true);
    document.addEventListener('keydown', unlock, true);

    label();
    if (btn) btn.addEventListener('click', function () {
      on = !on;
      try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
      label();
    });

    window.__tickSound = { play: click, on: function () { return on; } };
    window.__tick = click;
  }

  /* ---------- boot ---------- */
  var page = document.body.getAttribute('data-page');
  initSound();
  loadContent().then(function (data) {
    if (page === 'home') renderHome(data);
    else if (page === 'section') renderSection(data);
    else if (page === 'station') renderStation(data);
  }).catch(function (e) {
    fail(String(e && e.message ? e.message : e));
  });
})();
