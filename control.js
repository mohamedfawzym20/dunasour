/* لوحة تحكم موقع محطة دناصور.
   بتعدّل content.json في مستودع GitHub مباشرة، والتوكن بيتخزن في متصفح المالك بس. */
(function () {
  'use strict';

  var OWNER = 'mohamedfawzym20';
  var REPO = 'dunasour';
  var BRANCH = 'main';
  var PATH = 'content.json';
  var TKEY = 'dunasour.gh-token';
  var LASTKEY = 'dunasour.last-save';

  var ICON_NAMES = ['stages', 'security', 'admin', 'store', 'workshop', 'power', 'diesel', 'blowers', 'chlorine', 'scada', 'lab', 'maint', 'safety', 'hr', 'doc'];
  var ICON_LABELS = {
    photos: 'صور', stages: 'مراحل', security: 'أمن', admin: 'إداري', store: 'مخزن', workshop: 'ورشة',
    power: 'كهرباء', diesel: 'ديزل', blowers: 'بلاورات', chlorine: 'كلور',
    scada: 'مكتب/SCADA', lab: 'معمل', maint: 'صيانة', safety: 'سلامة', hr: 'موارد بشرية', doc: 'عام'
  };

  var state = { token: null, sha: null, orig: null, draft: null, canWrite: false, user: null, busy: false };

  /* ---- قفل اللوحة بكلمة سر ---- */
  var GATE_SALT = '92c3257561037f40';
  var GATE_HASH = '51b4ef4be34a7f87800052c189cb1be2d89c4f12b4951ec01b2ff070f99144ae';
  var GATE_KEY = 'dunasour.gate';
  function sha256hex(txt) {
    var enc = new TextEncoder().encode(txt);
    return crypto.subtle.digest('SHA-256', enc).then(function (buf) {
      return [].map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    });
  }
  function unlock() {
    document.body.classList.remove('locked');
    var g = document.getElementById('gate');
    if (g) g.parentNode.removeChild(g);
  }
  function initGate() {
    var form = document.getElementById('gate-form');
    var input = document.getElementById('gate-pass');
    var err = document.getElementById('gate-err');
    if (!form || !input) return;
    if (localStorage.getItem(GATE_KEY) === GATE_HASH) { unlock(); return; }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var val = input.value || '';
      if (!val) return;
      sha256hex(GATE_SALT + ':' + val).then(function (h) {
        if (h === GATE_HASH) {
          localStorage.setItem(GATE_KEY, GATE_HASH);
          unlock();
        } else {
          err.textContent = 'كلمة السر غلط';
          input.value = '';
          input.focus();
        }
      }).catch(function () { err.textContent = 'مش قادر أتحقق، جرّب تاني'; });
    });
    setTimeout(function () { input.focus(); }, 100);
  }


  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function short(v, n) {
    v = String(v == null ? '' : v);
    n = n || 40;
    return v.length > n ? v.slice(0, n) + '…' : v;
  }
  function esc(s) { return String(s == null ? '' : s); }
  /* نفس القاعدة في اللوحة: أي نص جاي من content.json بيتحط كـ textContent،
     وأي رابط بيتفلتر قبل ما يتحط في src. */
  function safeSrc(u) {
    var v = String(u == null ? '' : u).trim();
    if (!v) return '';
    var m = /^([a-z][a-z0-9+.\-]*):/i.exec(v);
    if (!m) return v;
    var sch = m[1].toLowerCase();
    if (sch === 'http' || sch === 'https') return v;
    if (sch === 'data' && /^data:image\//i.test(v)) return v;
    return '';
  }
  function h(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch];
    });
  }

  /* ---------------- GitHub API ---------------- */
  function api(path, opts) {
    opts = opts || {};
    var headers = { 'Accept': 'application/vnd.github+json' };
    if (state.token) headers.Authorization = 'Bearer ' + state.token;
    if (opts.headers) Object.keys(opts.headers).forEach(function (k) { headers[k] = opts.headers[k]; });
    opts.headers = headers;
    return fetch('https://api.github.com' + path, opts).then(function (r) {
      if (!r.ok) {
        return r.text().then(function (t) {
          var msg = 'GitHub ' + r.status;
          try { msg += ': ' + (JSON.parse(t).message || ''); } catch (e) { msg += ': ' + t.slice(0, 160); }
          var err = new Error(msg);
          err.status = r.status;
          throw err;
        });
      }
      return r.json();
    });
  }

  function b64enc(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function b64dec(b64) {
    var bin = atob(String(b64 || '').replace(/\s/g, ''));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function loadRemote() {
    return api('/repos/' + OWNER + '/' + REPO + '/contents/' + PATH + '?ref=' + BRANCH + '&t=' + Date.now())
      .then(function (f) {
        state.sha = f.sha;
        var json = JSON.parse(b64dec(f.content));
        state.orig = json;
        state.draft = clone(json);
        return json;
      });
  }

  function verifyToken() {
    if (!state.token) { state.canWrite = false; return Promise.resolve(false); }
    return api('/repos/' + OWNER + '/' + REPO).then(function (repo) {
      state.canWrite = !!(repo.permissions && repo.permissions.push);
      return api('/user').then(function (u) { state.user = u.login; return state.canWrite; })
        .catch(function () { return state.canWrite; });
    }).catch(function () { state.canWrite = false; return false; });
  }

  function putContent(json, message) {
    var body = {
      message: message,
      content: b64enc(JSON.stringify(json, null, 2) + '\n'),
      branch: BRANCH
    };
    if (state.sha) body.sha = state.sha;
    return api('/repos/' + OWNER + '/' + REPO + '/contents/' + PATH, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (res) {
      state.sha = res.content.sha;
      state.orig = clone(json);
      return res;
    });
  }

  function getAt(ref) {
    return api('/repos/' + OWNER + '/' + REPO + '/contents/' + PATH + '?ref=' + ref)
      .then(function (f) { return JSON.parse(b64dec(f.content)); });
  }

  function listCommits() {
    return api('/repos/' + OWNER + '/' + REPO + '/commits?path=' + PATH + '&per_page=15');
  }

  function uploadImage(file, sectionId) {
    if (file.size > 1600000) return Promise.reject(new Error('الصورة كبيرة. خليها أقل من ١.٥ ميجا.'));
    var ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    var name = 'images/' + sectionId + '-' + Date.now() + '.' + ext;
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () {
        var b64 = String(fr.result).split(',')[1];
        api('/repos/' + OWNER + '/' + REPO + '/contents/' + name, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: 'إضافة صورة للقسم ' + sectionId, content: b64, branch: BRANCH })
        }).then(function () { resolve(name); }).catch(reject);
      };
      fr.onerror = function () { reject(new Error('مش قادر أقرأ الصورة.')); };
      fr.readAsDataURL(file);
    });
  }

  /* ---------------- validation ---------------- */
  function validate(d) {
    var errs = [];
    if (!d || typeof d !== 'object') return ['الملف فاضي.'];
    if (!d.site || typeof d.site !== 'object') errs.push('بيانات العنوان ناقصة.');
    else {
      if (!String(d.site.title || '').trim()) errs.push('عنوان الموقع فاضي.');
      if (String(d.site.title || '').length > 80) errs.push('عنوان الموقع أطول من ٨٠ حرف.');
      if (String(d.site.tagline || '').length > 160) errs.push('الجملة التعريفية أطول من ١٦٠ حرف.');
      if (String(d.site.owner || '').length > 80) errs.push('اسم الفوتر أطول من ٨٠ حرف.');
    }
    ['facts', 'stats'].forEach(function (key) {
      var arr = d[key];
      if (!Array.isArray(arr) || !arr.length) { errs.push((key === 'facts' ? 'الأرقام السريعة' : 'بطاقات بيانات المحطة') + ' فاضية.'); return; }
      if (arr.length > 12) errs.push((key === 'facts' ? 'الأرقام السريعة' : 'البطاقات') + ' أكتر من ١٢ عنصر.');
      arr.forEach(function (it, i) {
        if (!String(it.label || '').trim()) errs.push('عنصر رقم ' + (i + 1) + ' في ' + (key === 'facts' ? 'الأرقام السريعة' : 'البطاقات') + ' من غير عنوان.');
        if (!String(it.value || '').trim()) errs.push('عنصر رقم ' + (i + 1) + ' في ' + (key === 'facts' ? 'الأرقام السريعة' : 'البطاقات') + ' من غير قيمة.');
        if (String(it.label || '').length > 60 || String(it.value || '').length > 60) errs.push('العنصر رقم ' + (i + 1) + ' أطول من ٦٠ حرف.');
      });
    });
    if (!Array.isArray(d.sections) || !d.sections.length) errs.push('لازم قسم واحد على الأقل.');
    else {
      var ids = {};
      d.sections.forEach(function (s, i) {
        var n = i + 1;
        if (!/^[a-z0-9-]{2,24}$/.test(String(s.id || ''))) errs.push('القسم رقم ' + n + ': المعرف لازم حروف إنجليزي صغيرة وأرقام وشرطات (٢–٢٤).');
        if (ids[s.id]) errs.push('فيه قسمين بنفس المعرف: ' + s.id);
        ids[s.id] = 1;
        if (!String(s.title || '').trim()) errs.push('القسم رقم ' + n + ' من غير عنوان.');
        if (String(s.title || '').length > 60) errs.push('عنوان القسم رقم ' + n + ' أطول من ٦٠ حرف.');
        if (String(s.lead || '').length > 300) errs.push('مقدمة القسم رقم ' + n + ' أطول من ٣٠٠ حرف.');
        if (s.photo && !/^(https?:\/\/|\/|images\/)/.test(s.photo)) errs.push('رابط صورة القسم رقم ' + n + ' مش مفهوم.');
        (s.blocks || []).forEach(function (b, j) {
          var bn = 'القسم ' + n + ' / بلوك ' + (j + 1);
          if (['text', 'placeholder', 'table', 'steps', 'stages', 'photos', 'icons'].indexOf(b.type) < 0) errs.push(bn + ': نوع غير معروف.');
          if (String(b.title || '').length > 80) errs.push(bn + ': العنوان أطول من ٨٠ حرف.');
          if (b.type === 'table') {
            if (!Array.isArray(b.rows) || !b.rows.length) errs.push(bn + ': الجدول فاضي.');
            else {
              b.rows.forEach(function (r) {
                if (!Array.isArray(r) || r.length !== 2) errs.push(bn + ': كل صف لازم خانتين.');
                else if (String(r[0]).length > 120 || String(r[1]).length > 300) errs.push(bn + ': خلية أطول من المسموح.');
              });
            }
          }
          if (b.type === 'steps') {
            if (!Array.isArray(b.items) || !b.items.length) errs.push(bn + ': الخطوات فاضية.');
            else b.items.forEach(function (it) { if (String(it).length > 160) errs.push(bn + ': خطوة أطول من ١٦٠ حرف.'); });
          }
          if (b.type === 'stages') {
            if (!Array.isArray(b.items) || !b.items.length) errs.push(bn + ': مفيش مراحل.');
            else if (b.items.length > 20) errs.push(bn + ': المراحل أكتر من ٢٠.');
            else b.items.forEach(function (it, k) {
              var sn = bn + ' / مرحلة ' + (k + 1);
              if (!String(it.title || '').trim()) errs.push(sn + ': من غير اسم.');
              if (String(it.title || '').length > 60) errs.push(sn + ': الاسم أطول من ٦٠ حرف.');
              if (String(it.text || '').length > 1500) errs.push(sn + ': الشرح أطول من ١٥٠٠ حرف.');
              if (it.photo && !/^(https?:\/\/|\/|images\/)/.test(it.photo)) errs.push(sn + ': رابط الصورة مش مفهوم.');
            });
          }
          if ((b.type === 'text' || b.type === 'placeholder') && String(b.text || '').length > 1200) errs.push(bn + ': النص أطول من ١٢٠٠ حرف.');
        });
      });
    }
    if (!d.station || !Array.isArray(d.station.tables)) errs.push('جداول بيانات المحطة ناقصة.');
    else {
      d.station.tables.forEach(function (t, i) {
        if (String(t.title || '').length > 80) errs.push('عنوان جدول ' + (i + 1) + ' أطول من ٨٠ حرف.');
        (t.rows || []).forEach(function (r) {
          if (!Array.isArray(r) || r.length !== 2) errs.push('جدول ' + (i + 1) + ': كل صف لازم خانتين.');
        });
      });
    }
    if (JSON.stringify(d).length > 200000) errs.push('المحتوى أكبر من الحد المسموح.');
    return errs;
  }

  /* ---------------- diff in plain Arabic ---------------- */
  function diffList(a, b) {
    var out = [];
    var siteKeys = [['title', 'عنوان الموقع'], ['subtitle', 'السطر تحت العنوان'], ['tagline', 'الجملة التعريفية'],
      ['owner', 'الاسم في الفوتر'], ['plant', 'اسم المحطة في الفوتر'], ['qrCaption', 'كلام كود QR']];
    siteKeys.forEach(function (k) {
      var av = (a.site || {})[k[0]] || '', bv = (b.site || {})[k[0]] || '';
      if (av !== bv) {
        out.push('<b>غيّرت ' + k[1] + '</b>' +
          '<span class="dv">من: <bdi>' + h(short(av, 60)) + '</bdi></span>' +
          '<span class="dv">إلى: <bdi>' + h(short(bv, 60)) + '</bdi></span>');
      }
    });
    if (JSON.stringify(a.facts) !== JSON.stringify(b.facts)) out.push('عدّلت الأرقام السريعة (بقت ' + (b.facts || []).length + ' رقم)');
    if (JSON.stringify(a.stats) !== JSON.stringify(b.stats)) out.push('عدّلت بطاقات بيانات المحطة (بقت ' + (b.stats || []).length + ' بطاقة)');
    if ((a.statsNote || '') !== (b.statsNote || '')) out.push('غيّرت سطر التوضيح تحت البطاقات');

    var aS = a.sections || [], bS = b.sections || [];
    var aIds = aS.map(function (s) { return s.id; });
    var bIds = bS.map(function (s) { return s.id; });
    bS.forEach(function (s) {
      if (aIds.indexOf(s.id) < 0) out.push('<b>ضفت قسم</b><span class="dv"><bdi>' + h(s.title) + '</bdi></span>');
      else {
        var old = aS.filter(function (x) { return x.id === s.id; })[0];
        if (JSON.stringify(old) !== JSON.stringify(s)) out.push('<b>عدّلت قسم</b><span class="dv"><bdi>' + h(s.title) + '</bdi></span>');
      }
    });
    aS.forEach(function (s) {
      if (bIds.indexOf(s.id) < 0) out.push('<b>حذفت قسم</b><span class="dv"><bdi>' + h(s.title) + '</bdi></span>');
    });
    if (aIds.slice().sort().join() === bIds.slice().sort().join() && aIds.join() !== bIds.join()) {
      out.push('غيّرت ترتيب الأقسام');
    }
    if (JSON.stringify(a.station) !== JSON.stringify(b.station)) out.push('عدّلت بيانات المحطة');
    return out;
  }

  /* ---------------- UI helpers ---------------- */
  function markDirty() {
    var btn = $('save-btn');
    if (btn) btn.disabled = false;   // الزرار شغال دايمًا؛ المراجعة بتحصل وقت الحفظ
    var box = $('save-msg');
    if (box && !state.busy) msg(box, 'note', 'فيه تعديلات لسه متحفظتش. دوس «احفظ التغييرات».');
  }

  function setStatus(kind, text) {
    var s = $('status');
    if (!s) return;
    s.className = 'ctl-status' + (kind ? ' ' + kind : '');
    s.textContent = text;
  }

  function bindText(input, obj, key) {
    if (!input) return;
    input.value = esc(obj[key]);
    input.addEventListener('input', function () { obj[key] = input.value; markDirty(); });
  }

  function msg(box, kind, html) {
    if (!box) return;
    box.className = kind === 'err' ? 'err' : (kind === 'ok' ? 'okbox' : 'note');
    box.innerHTML = html;
  }

  /* ---------------- main pane ---------------- */
  function renderMain() {
    var d = state.draft;
    d.site = d.site || {};
    d.facts = d.facts || [];
    d.stats = d.stats || [];
    bindText($('f-title'), d.site, 'title');
    bindText($('f-subtitle'), d.site, 'subtitle');
    bindText($('f-tagline'), d.site, 'tagline');
    bindText($('f-owner'), d.site, 'owner');
    bindText($('f-plant'), d.site, 'plant');
    bindText($('f-qr'), d.site, 'qrCaption');
    bindText($('f-statsnote'), d, 'statsNote');
    renderPairs('facts-list', d.facts);
    renderPairs('stats-list', d.stats);
  }

  function renderPairs(listId, arr) {
    var box = $(listId);
    if (!box) return;
    box.innerHTML = '';
    arr.forEach(function (item, i) {
      var row = el('div', 'row2');
      var f1 = el('label', 'field');
      f1.appendChild(el('span', null, 'العنوان'));
      var i1 = el('input');
      i1.type = 'text';
      i1.value = esc(item.label);
      i1.addEventListener('input', function () { item.label = i1.value; markDirty(); });
      f1.appendChild(i1);
      var f2 = el('label', 'field');
      f2.appendChild(el('span', null, 'القيمة'));
      var i2 = el('input');
      i2.type = 'text';
      i2.value = esc(item.value);
      i2.addEventListener('input', function () { item.value = i2.value; markDirty(); });
      f2.appendChild(i2);
      row.appendChild(f1); row.appendChild(f2);
      var wrap = el('div', 'item');
      wrap.appendChild(row);
      var del = el('button', 'mbtn danger', 'احذف');
      del.type = 'button';
      del.addEventListener('click', function () {
        arr.splice(i, 1);
        renderMain();
        markDirty();
      });
      var acts = el('div', 'ctl-actions');
      acts.appendChild(del);
      wrap.appendChild(acts);
      box.appendChild(wrap);
    });
  }

  /* ---------------- sections pane ---------------- */
  function renderSections() {
    var box = $('sections-list');
    if (!box) return;
    box.innerHTML = '';
    (state.draft.sections || []).forEach(function (sec, i) {
      var item = el('div', 'item');
      var head = el('div', 'item__head');
      head.appendChild(el('b', null, (i + 1) + '. ' + (sec.title || 'من غير عنوان')));
      item.appendChild(head);
      item.appendChild(el('p', 'small', 'المعرف: ' + sec.id + ' — عدد البلوكات: ' + (sec.blocks || []).length + (sec.photo ? ' — فيها صورة' : '')));
      var acts = el('div', 'ctl-actions');
      var edit = el('button', 'mbtn primary', 'عدّل');
      edit.type = 'button';
      edit.addEventListener('click', function () { openSection(i); });
      acts.appendChild(edit);
      if (i > 0) {
        var up = el('button', 'mbtn', '↑');
        up.type = 'button';
        up.addEventListener('click', function () {
          var s = state.draft.sections;
          var tmp = s[i - 1]; s[i - 1] = s[i]; s[i] = tmp;
          renderSections(); markDirty();
        });
        acts.appendChild(up);
      }
      if (i < state.draft.sections.length - 1) {
        var dn = el('button', 'mbtn', '↓');
        dn.type = 'button';
        dn.addEventListener('click', function () {
          var s = state.draft.sections;
          var tmp = s[i + 1]; s[i + 1] = s[i]; s[i] = tmp;
          renderSections(); markDirty();
        });
        acts.appendChild(dn);
      }
      var del = el('button', 'mbtn danger', 'احذف');
      del.type = 'button';
      del.addEventListener('click', function () {
        if (!confirm('تحذف قسم «' + sec.title + '»؟')) return;
        state.draft.sections.splice(i, 1);
        renderSections(); markDirty();
      });
      acts.appendChild(del);
      item.appendChild(acts);
      box.appendChild(item);
    });
  }

  function newSection() {
    var n = (state.draft.sections || []).length + 1;
    var id = 'section-' + Date.now().toString(36);
    return {
      id: id,
      title: 'قسم جديد',
      icon: 'doc',
      lead: '',
      photo: '',
      blocks: [
        { type: 'text', title: 'نبذة عن القسم', text: '' },
        { type: 'placeholder', title: 'الصور', text: 'صور القسم تُضاف لاحقًا.' }
      ]
    };
  }

  /* ---------------- section editor sheet ---------------- */
  var sheet = $('sheet');
  var sheetIn = $('sheet-in');
  var editing = -1;

  function closeSheet() {
    sheet.classList.remove('on');
    sheetIn.innerHTML = '';
    editing = -1;
  }

  function openSection(i) {
    editing = i;
    sheet.classList.add('on');
    renderSheet();
  }

  function renderSheet() {
    var sec = state.draft.sections[editing];
    if (!sec) { closeSheet(); return; }
    sheetIn.innerHTML = '';

    var head = el('div', 'sheet__head');
    head.appendChild(el('b', null, 'تعديل القسم'));
    var close = el('button', 'mbtn', 'تم');
    close.type = 'button';
    close.addEventListener('click', function () { closeSheet(); renderSections(); markDirty(); });
    head.appendChild(close);
    sheetIn.appendChild(head);

    var f1 = el('label', 'field');
    f1.appendChild(el('span', null, 'عنوان القسم'));
    var t = el('input'); t.type = 'text'; t.value = esc(sec.title);
    t.addEventListener('input', function () { sec.title = t.value; });
    f1.appendChild(t);
    sheetIn.appendChild(f1);

    var f2 = el('label', 'field');
    f2.appendChild(el('span', null, 'المقدمة (سطر تحت العنوان)'));
    var ta = el('textarea'); ta.value = esc(sec.lead);
    ta.addEventListener('input', function () { sec.lead = ta.value; });
    f2.appendChild(ta);
    sheetIn.appendChild(f2);

    var f3 = el('div', 'field');
    f3.appendChild(el('span', null, 'الأيقونة'));
    var chips = el('div', 'chips');
    ICON_NAMES.forEach(function (name) {
      var b = el('button', null, ICON_LABELS[name] || name);
      b.type = 'button';
      b.setAttribute('aria-pressed', sec.icon === name ? 'true' : 'false');
      b.addEventListener('click', function () { sec.icon = name; renderSheet(); });
      chips.appendChild(b);
    });
    f3.appendChild(chips);
    sheetIn.appendChild(f3);

    var f4 = el('div', 'item');
    f4.appendChild(el('b', null, 'صورة القسم'));
    var ph = el('div', 'small', sec.photo ? 'الصورة الحالية: ' + sec.photo : 'مفيش صورة للقسم ده.');
    f4.appendChild(ph);
    var prev = safeSrc(sec.photo);
    if (prev) {
      var img = el('img', 'photoprev');
      img.src = prev;
      img.alt = '';
      f4.appendChild(img);
    }
    var file = el('input');
    file.type = 'file';
    file.accept = 'image/*';
    file.className = 'field';
    file.addEventListener('change', function () {
      var f = file.files && file.files[0];
      if (!f) return;
      ph.textContent = 'بترفع الصورة…';
      uploadImage(f, sec.id).then(function (path) {
        sec.photo = path;
        renderSheet();
        markDirty();
      }).catch(function (e) {
        ph.textContent = 'مشكلة في رفع الصورة: ' + e.message;
      });
    });
    f4.appendChild(file);
    if (sec.photo) {
      var rm = el('button', 'mbtn danger', 'شيل الصورة');
      rm.type = 'button';
      rm.addEventListener('click', function () { sec.photo = ''; renderSheet(); markDirty(); });
      var acts0 = el('div', 'ctl-actions');
      acts0.appendChild(rm);
      f4.appendChild(acts0);
    }
    sheetIn.appendChild(f4);

    sheetIn.appendChild(el('b', null, 'محتوى القسم'));
    (sec.blocks || []).forEach(function (block, j) {
      sheetIn.appendChild(blockEditor(sec, block, j));
    });

    var addWrap = el('div', 'ctl-actions');
    [['text', '+ نص'], ['table', '+ جدول'], ['steps', '+ خطوات'], ['stages', '+ مراحل بأزرار'], ['photos', '+ صور'], ['icons', '+ أيقونات'], ['placeholder', '+ ملاحظة «يُضاف لاحقًا»']].forEach(function (pair) {
      var b = el('button', 'mbtn', pair[1]);
      b.type = 'button';
      b.addEventListener('click', function () {
        var nb = { type: pair[0], title: '' };
        if (pair[0] === 'table') { nb.rows = [['', '']]; nb.note = ''; }
        if (pair[0] === 'steps') { nb.items = ['']; }
        if (pair[0] === 'stages') { nb.items = [{ id: 'st1', title: '', text: '', photo: '' }]; }
        if (pair[0] === 'text' || pair[0] === 'placeholder') { nb.text = ''; }
        if (pair[0] === 'photos') { nb.photos = []; nb.note = ''; }
        if (pair[0] === 'icons') { nb.items = [{ icon: 'doc', title: '', text: '' }]; }
        sec.blocks.push(nb);
        renderSheet();
      });
      addWrap.appendChild(b);
    });
    sheetIn.appendChild(addWrap);
  }

  function blockEditor(sec, block, j) {
    var item = el('div', 'item');
    var head = el('div', 'item__head');
    head.appendChild(el('b', null, 'بلوك ' + (j + 1) + ' — ' + blockTypeLabel(block.type)));
    item.appendChild(head);

    var typeRow = el('div', 'chips');
    [['text', 'نص'], ['table', 'جدول'], ['steps', 'خطوات'], ['stages', 'مراحل بأزرار'], ['photos', 'صور'], ['icons', 'أيقونات'], ['placeholder', 'يُضاف لاحقًا']].forEach(function (pair) {
      var b = el('button', null, pair[1]);
      b.type = 'button';
      b.setAttribute('aria-pressed', block.type === pair[0] ? 'true' : 'false');
      b.addEventListener('click', function () {
        if (block.type === pair[0]) return;
        block.type = pair[0];
        if (pair[0] === 'table' && !block.rows) { block.rows = [['', '']]; block.note = block.note || ''; }
        if (pair[0] === 'steps' && !block.items) block.items = [''];
        if (pair[0] === 'stages' && !Array.isArray(block.items)) {
          block.items = (block.items || []).map(function (x, k) { return { id: 'st' + (k + 1), title: String(x), text: '', photo: '' }; });
          if (!block.items.length) block.items = [{ id: 'st1', title: '', text: '', photo: '' }];
        }
        if ((pair[0] === 'text' || pair[0] === 'placeholder') && block.text == null) block.text = '';
        if (pair[0] === 'icons' && !Array.isArray(block.items)) block.items = [{ icon: 'doc', title: '', text: '' }];
        renderSheet();
      });
      typeRow.appendChild(b);
    });
    item.appendChild(typeRow);

    var ft = el('label', 'field');
    ft.appendChild(el('span', null, 'عنوان البلوك'));
    var it = el('input'); it.type = 'text'; it.value = esc(block.title);
    it.addEventListener('input', function () { block.title = it.value; });
    ft.appendChild(it);
    item.appendChild(ft);

    if (block.type === 'text' || block.type === 'placeholder') {
      var f = el('label', 'field');
      f.appendChild(el('span', null, 'النص'));
      var ta = el('textarea'); ta.value = esc(block.text);
      ta.addEventListener('input', function () { block.text = ta.value; });
      f.appendChild(ta);
      item.appendChild(f);
    } else if (block.type === 'steps') {
      var f2 = el('label', 'field steps-edit');
      f2.appendChild(el('span', null, 'الخطوات — كل خطوة في سطر'));
      var ta2 = el('textarea');
      ta2.value = (block.items || []).join('\n');
      ta2.addEventListener('input', function () {
        block.items = ta2.value.split('\n').map(function (x) { return x.trim(); }).filter(function (x) { return x; });
      });
      f2.appendChild(ta2);
      item.appendChild(f2);
    } else if (block.type === 'stages') {
      item.appendChild(el('p', 'small', 'كل مرحلة بتظهر زرار في الموقع، ولما الزائر يدوس عليه بيفتح الشرح والصورة تحته.'));
      block.items = block.items || [];
      block.items.forEach(function (stg, k) {
        var box = el('div', 'item');
        var hd = el('div', 'item__head');
        hd.appendChild(el('b', null, 'مرحلة ' + (k + 1)));
        var delS = el('button', 'mbtn danger', 'احذف المرحلة');
        delS.type = 'button';
        delS.addEventListener('click', function () { block.items.splice(k, 1); renderSheet(); markDirty(); });
        hd.appendChild(delS);
        box.appendChild(hd);

        var f1 = el('label', 'field');
        f1.appendChild(el('span', null, 'اسم المرحلة'));
        var ti = el('input'); ti.type = 'text'; ti.value = esc(stg.title); ti.placeholder = 'مثال: المدخل';
        ti.addEventListener('input', function () { stg.title = ti.value; markDirty(); });
        f1.appendChild(ti);
        box.appendChild(f1);

        var f2 = el('label', 'field');
        f2.appendChild(el('span', null, 'شرح المرحلة'));
        var ta = el('textarea'); ta.value = esc(stg.text); ta.placeholder = 'اكتب شرح المرحلة هنا (سيب سطر فاضي بين الفقرات)';
        ta.addEventListener('input', function () { stg.text = ta.value; markDirty(); });
        f2.appendChild(ta);
        box.appendChild(f2);

        var f3 = el('div', 'field');
        f3.appendChild(el('span', null, 'صورة المرحلة'));
        var info = el('div', 'small', stg.photo ? 'الصورة الحالية: ' + stg.photo : 'مفيش صورة للمرحلة دي.');
        f3.appendChild(info);
        if (stg.photo) {
          var im = el('img', 'photoprev'); im.src = safeSrc(stg.photo); im.alt = '';
          f3.appendChild(im);
        }
        var file = el('input'); file.type = 'file'; file.accept = 'image/*'; file.className = 'field';
        file.addEventListener('change', function () {
          var f = file.files && file.files[0];
          if (!f) return;
          info.textContent = 'بترفع الصورة…';
          uploadImage(f, sec.id + '-stage' + (k + 1)).then(function (path) {
            stg.photo = path; renderSheet(); markDirty();
          }).catch(function (e) { info.textContent = 'مشكلة في رفع الصورة: ' + e.message; });
        });
        f3.appendChild(file);
        if (stg.photo) {
          var rp = el('button', 'mbtn danger', 'شيل الصورة');
          rp.type = 'button';
          rp.addEventListener('click', function () { stg.photo = ''; renderSheet(); markDirty(); });
          f3.appendChild(rp);
        }
        box.appendChild(f3);

        var mv = el('div', 'ctl-actions');
        if (k > 0) {
          var up = el('button', 'mbtn', '↑ فوق'); up.type = 'button';
          up.addEventListener('click', function () {
            var a = block.items; var t = a[k - 1]; a[k - 1] = a[k]; a[k] = t; renderSheet(); markDirty();
          });
          mv.appendChild(up);
        }
        if (k < block.items.length - 1) {
          var dn = el('button', 'mbtn', '↓ تحت'); dn.type = 'button';
          dn.addEventListener('click', function () {
            var a = block.items; var t = a[k + 1]; a[k + 1] = a[k]; a[k] = t; renderSheet(); markDirty();
          });
          mv.appendChild(dn);
        }
        if (mv.childElementCount) box.appendChild(mv);

        item.appendChild(box);
      });
      var addS = el('button', 'mbtn primary', '+ مرحلة');
      addS.type = 'button';
      addS.addEventListener('click', function () {
        block.items.push({ id: 'st' + Date.now(), title: '', text: '', photo: '' });
        renderSheet(); markDirty();
      });
      item.appendChild(addS);
    } else if (block.type === 'photos') {
      var fph = el('label', 'field');
      fph.appendChild(el('span', null, 'صور البلوك — مسار الصورة في سطر (مثال: images/photo.webp)'));
      var ta3 = el('textarea');
      ta3.rows = 4;
      ta3.value = (block.photos || []).join('\n');
      ta3.addEventListener('input', function () {
        block.photos = ta3.value.split('\n').map(function (x) { return x.trim(); }).filter(function (x) { return x; });
      });
      fph.appendChild(ta3);
      item.appendChild(fph);

      var fnote2 = el('label', 'field');
      fnote2.appendChild(el('span', null, 'ملاحظة تحت الصور (اختياري)'));
      var note2 = el('input'); note2.type = 'text'; note2.value = esc(block.note || '');
      note2.addEventListener('input', function () { block.note = note2.value; });
      fnote2.appendChild(note2);
      item.appendChild(fnote2);
    } else if (block.type === 'icons') {
      block.items = block.items || [];
      block.items.forEach(function (it, k) {
        var box = el('div', 'item');
        var fic = el('label', 'field');
        fic.appendChild(el('span', null, 'أيقونة الوحدة'));
        var sel = el('select');
        [['scada', 'مكتب / SCADA'], ['lab', 'معمل'], ['maint', 'صيانة'], ['safety', 'سلامة'], ['hr', 'موارد بشرية'], ['admin', 'مبنى إداري'], ['doc', 'عام']].forEach(function (o) {
          var op = el('option', null, o[1]);
          op.value = o[0];
          if ((it.icon || 'doc') === o[0]) op.selected = true;
          sel.appendChild(op);
        });
        sel.addEventListener('change', function () { it.icon = sel.value; });
        fic.appendChild(sel);
        box.appendChild(fic);

        var fti = el('label', 'field');
        fti.appendChild(el('span', null, 'اسم الوحدة'));
        var ti = el('input'); ti.type = 'text'; ti.value = esc(it.title || '');
        ti.addEventListener('input', function () { it.title = ti.value; });
        fti.appendChild(ti);
        box.appendChild(fti);

        var ftx = el('label', 'field');
        ftx.appendChild(el('span', null, 'وصف مختصر'));
        var tx = el('input'); tx.type = 'text'; tx.value = esc(it.text || '');
        tx.addEventListener('input', function () { it.text = tx.value; });
        ftx.appendChild(tx);
        box.appendChild(ftx);

        var fph2 = el('label', 'field');
        fph2.appendChild(el('span', null, 'صور الوحدة (مسار الصورة في سطر، اختياري)'));
        var ta2 = el('textarea');
        ta2.rows = 2;
        ta2.value = (it.photos || []).join('\n');
        ta2.addEventListener('input', function () {
          it.photos = ta2.value.split('\n').map(function (x) { return x.trim(); }).filter(function (x) { return x; });
        });
        fph2.appendChild(ta2);
        box.appendChild(fph2);

        var rmi = el('button', 'mbtn danger', 'احذف الوحدة');
        rmi.type = 'button';
        rmi.addEventListener('click', function () { block.items.splice(k, 1); renderSheet(); });
        box.appendChild(rmi);
        item.appendChild(box);
      });
      var addI = el('button', 'mbtn', '+ وحدة');
      addI.type = 'button';
      addI.addEventListener('click', function () {
        block.items = block.items || [];
        block.items.push({ icon: 'doc', title: '', text: '' });
        renderSheet(); markDirty();
      });
      item.appendChild(addI);
    } else if (block.type === 'table') {
      (block.rows || []).forEach(function (row, k) {
        var r = el('div', 'row2');
        var a = el('input'); a.type = 'text'; a.value = esc(row[0]); a.placeholder = 'العنوان';
        a.addEventListener('input', function () { row[0] = a.value; });
        var b = el('input'); b.type = 'text'; b.value = esc(row[1]); b.placeholder = 'القيمة';
        b.addEventListener('input', function () { row[1] = b.value; });
        r.appendChild(a); r.appendChild(b);
        item.appendChild(r);
        var rm = el('button', 'mbtn danger', 'احذف الصف');
        rm.type = 'button';
        rm.addEventListener('click', function () { block.rows.splice(k, 1); renderSheet(); });
        item.appendChild(rm);
      });
      var addRow = el('button', 'mbtn', '+ صف');
      addRow.type = 'button';
      addRow.addEventListener('click', function () { block.rows.push(['', '']); renderSheet(); });
      item.appendChild(addRow);

      var fnote = el('label', 'field');
      fnote.appendChild(el('span', null, 'ملاحظة تحت الجدول (اختياري)'));
      var note = el('input'); note.type = 'text'; note.value = esc(block.note || '');
      note.addEventListener('input', function () { block.note = note.value; });
      fnote.appendChild(note);
      item.appendChild(fnote);
    }

    var acts = el('div', 'ctl-actions');
    if (j > 0) {
      var up = el('button', 'mbtn', '↑ فوق');
      up.type = 'button';
      up.addEventListener('click', function () {
        var arr = sec.blocks; var tmp = arr[j - 1]; arr[j - 1] = arr[j]; arr[j] = tmp; renderSheet();
      });
      acts.appendChild(up);
    }
    if (j < sec.blocks.length - 1) {
      var dn = el('button', 'mbtn', '↓ تحت');
      dn.type = 'button';
      dn.addEventListener('click', function () {
        var arr = sec.blocks; var tmp = arr[j + 1]; arr[j + 1] = arr[j]; arr[j] = tmp; renderSheet();
      });
      acts.appendChild(dn);
    }
    var del = el('button', 'mbtn danger', 'احذف البلوك');
    del.type = 'button';
    del.addEventListener('click', function () { sec.blocks.splice(j, 1); renderSheet(); });
    acts.appendChild(del);
    item.appendChild(acts);
    return item;
  }

  function blockTypeLabel(t) {
    return { text: 'نص', table: 'جدول', steps: 'خطوات', stages: 'مراحل بأزرار', photos: 'صور', icons: 'أيقونات', placeholder: 'يُضاف لاحقًا' }[t] || t;
  }

  /* ---------------- station pane ---------------- */
  function renderStation() {
    var box = $('station-list');
    if (!box) return;
    box.innerHTML = '';
    var st = state.draft.station = state.draft.station || { tables: [], authority: '', source: '' };
    st.tables = st.tables || [];
    st.tables.forEach(function (tbl, i) {
      var item = el('div', 'item');
      var head = el('div', 'item__head');
      head.appendChild(el('b', null, 'جدول ' + (i + 1)));
      item.appendChild(head);
      var f = el('label', 'field');
      f.appendChild(el('span', null, 'عنوان الجدول'));
      var inp = el('input'); inp.type = 'text'; inp.value = esc(tbl.title);
      inp.addEventListener('input', function () { tbl.title = inp.value; });
      f.appendChild(inp);
      item.appendChild(f);
      (tbl.rows || []).forEach(function (row, k) {
        var r = el('div', 'row2');
        var a = el('input'); a.type = 'text'; a.value = esc(row[0]); a.placeholder = 'العنوان';
        a.addEventListener('input', function () { row[0] = a.value; });
        var b = el('input'); b.type = 'text'; b.value = esc(row[1]); b.placeholder = 'القيمة';
        b.addEventListener('input', function () { row[1] = b.value; });
        r.appendChild(a); r.appendChild(b);
        item.appendChild(r);
        var rm = el('button', 'mbtn danger', 'احذف الصف');
        rm.type = 'button';
        rm.addEventListener('click', function () { tbl.rows.splice(k, 1); renderStation(); markDirty(); });
        item.appendChild(rm);
      });
      var acts = el('div', 'ctl-actions');
      var addRow = el('button', 'mbtn', '+ صف');
      addRow.type = 'button';
      addRow.addEventListener('click', function () { tbl.rows.push(['', '']); renderStation(); markDirty(); });
      acts.appendChild(addRow);
      var del = el('button', 'mbtn danger', 'احذف الجدول');
      del.type = 'button';
      del.addEventListener('click', function () {
        if (!confirm('تحذف الجدول ده؟')) return;
        st.tables.splice(i, 1); renderStation(); markDirty();
      });
      acts.appendChild(del);
      item.appendChild(acts);
      box.appendChild(item);
    });
    bindText($('f-authority'), st, 'authority');
    bindText($('f-source'), st, 'source');
  }

  /* ---------------- save pane ---------------- */
  function review() {
    var box = $('save-msg');
    var errs = validate(state.draft);
    if (errs.length) {
      msg(box, 'err', '<b>فيه حاجات لازم تتظبط قبل الحفظ:</b><ul>' + errs.map(function (e) { return '<li>' + h(e) + '</li>'; }).join('') + '</ul>');
      $('diff-box').hidden = true;
      return false;
    }
    var lines = diffList(state.orig, state.draft);
    if (!lines.length) {
      msg(box, 'note', 'مفيش أي تغيير عن النسخة المنشورة. عدّل حاجة الأول وبعدين احفظ.');
      $('diff-box').hidden = true;
      return false;
    }
    $('diff-list').innerHTML = lines.map(function (l) { return '<li>' + l + '</li>'; }).join('');
    $('diff-box').hidden = false;
    msg(box, 'note', 'كل حاجة سليمة. راجع التغييرات تحت وبعدين دوس «احفظ التغييرات».');
    return true;
  }

  function save() {
    var box = $('save-msg');
    if (!state.token) {
      msg(box, 'err', 'محتاج توكن الأول. روح تبويب «الإعداد» واعمل واحد والصقه.');
      return;
    }
    if (!state.canWrite) {
      msg(box, 'err', 'التوكن مش معاه صلاحية كتابة على المستودع. اتأكد إن Contents = Read and write.');
      return;
    }
    if (!review()) return;
    var btn = $('save-btn');
    btn.disabled = true;
    btn.textContent = 'بيحفظ…';
    var d = new Date();
    var stamp = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) + ' ' +
      ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    var message = 'تحديث محتوى الموقع — ' + stamp;
    state.busy = true;
    function refreshSha() {
      return api('/repos/' + OWNER + '/' + REPO + '/contents/' + PATH + '?ref=' + BRANCH + '&t=' + Date.now())
        .then(function (f) { state.sha = f.sha; });
    }
    putContent(state.draft, message).catch(function (e) {
      // لو النسخة اللي في اللوحة بقت قديمة، بنجيب آخر نسخة ونجرب تاني مرة واحدة
      if (e.status === 409 || e.status === 422) {
        return refreshSha().then(function () { return putContent(state.draft, message); });
      }
      throw e;
    }).then(function (res) {
      var sha = (res && res.commit && res.commit.sha) ? res.commit.sha.slice(0, 7) : '';
      var link = 'index.html?t=' + Date.now();
      try { localStorage.setItem(LASTKEY, JSON.stringify({ sha: sha, at: Date.now() })); } catch (e) {}
      msg(box, 'ok',
        '<b>اتحفظ ✓</b> التغييرات بقت في GitHub' + (sha ? ' — كوميت <bdi>' + h(sha) + '</bdi>' : '') + '.' +
        '<br>الموقع بياخد دقيقة تقريبًا يظهر عليه التغيير.' +
        '<div class="ctl-actions" style="margin-top:10px">' +
        '<a class="mbtn primary" href="' + link + '" target="_blank" rel="noopener">افتح الموقع</a>' +
        '</div>');
      $('diff-box').hidden = true;
      renderSections();
      showLastSave();
    }).catch(function (e) {
      msg(box, 'err', '<b>الحفظ فشل.</b> ' + h(e.message) + '<br>التغييرات لسه في اللوحة، جرّب تاني.');
    }).then(function () {
      state.busy = false;
      btn.textContent = 'احفظ التغييرات';
      btn.disabled = false;
    });
  }

  /* ---------------- history ---------------- */
  function renderHistory() {
    var box = $('hist-list');
    msg(box, 'note', 'بيجيب النسخ…');
    listCommits().then(function (commits) {
      box.innerHTML = '';
      if (!commits.length) { msg(box, 'note', 'مفيش نسخ.'); return; }
      commits.forEach(function (c, i) {
        var item = el('div', 'item');
        var head = el('div', 'item__head');
        head.appendChild(el('b', null, (i === 0 ? 'النسخة الحالية — ' : '') + (c.commit.message || '').split('\n')[0]));
        item.appendChild(head);
        var when = c.commit.author && c.commit.author.date ? new Date(c.commit.author.date) : null;
        item.appendChild(el('p', 'small', when ? when.toLocaleString('ar-EG') + ' — ' + c.sha.slice(0, 7) : c.sha.slice(0, 7)));
        if (i > 0) {
          var acts = el('div', 'ctl-actions');
          var b = el('button', 'mbtn', 'رجّع النسخة دي');
          b.type = 'button';
          b.addEventListener('click', function () {
            if (!confirm('ترجّع المحتوى للنسخة دي؟')) return;
            b.disabled = true;
            b.textContent = 'بيرجّع…';
            getAt(c.sha).then(function (json) {
              state.draft = json;
              return putContent(json, 'استعادة نسخة ' + c.sha.slice(0, 7));
            }).then(function () {
              renderAll();
              msg($('save-msg'), 'ok', 'اترجعت النسخة ' + c.sha.slice(0, 7) + ' واتحفظت كنسخة جديدة. الموقع هيتحدث خلال دقيقة.');
            }).catch(function (e) {
              b.disabled = false;
              b.textContent = 'رجّع النسخة دي';
              msg($('save-msg'), 'err', 'الاستعادة فشلت: ' + h(e.message));
            });
          });
          acts.appendChild(b);
          item.appendChild(acts);
        }
        box.appendChild(item);
      });
    }).catch(function (e) {
      msg(box, 'err', 'مش قادر أجيب النسخ: ' + h(e.message));
    });
  }

  /* ---------------- boot ---------------- */
  function renderAll() {
    renderMain();
    renderSections();
    renderStation();
    var btn = $('save-btn');
    if (btn) btn.disabled = false;
    $('diff-box').hidden = true;
    msg($('save-msg'), 'note', 'لما تخلص التعديلات دوس «احفظ التغييرات» — اللوحة بتراجعها الأول وبتوريك ملخصها قبل ما تتحفظ.');
    showLastSave();
  }

  function showLastSave() {
    var box = $('last-save');
    if (!box) return;
    var raw = null;
    try { raw = localStorage.getItem(LASTKEY); } catch (e) {}
    var v = null;
    if (raw) { try { v = JSON.parse(raw); } catch (e) {} }
    if (!v || !v.at) { box.hidden = true; box.textContent = ''; return; }
    box.hidden = false;
    box.innerHTML = 'آخر حفظ ناجح من اللوحة: <bdi>' + new Date(v.at).toLocaleString('ar-EG') + '</bdi>' +
      (v.sha ? ' — كوميت <bdi>' + h(v.sha) + '</bdi>' : '');
  }

  function tabs() {
    document.querySelectorAll('.ctl-tabs button').forEach(function (b) {
      b.addEventListener('click', function () {
        document.querySelectorAll('.ctl-tabs button').forEach(function (x) { x.setAttribute('aria-selected', 'false'); });
        b.setAttribute('aria-selected', 'true');
        document.querySelectorAll('.tabpane').forEach(function (p) { p.classList.remove('on'); });
        var pane = $('pane-' + b.getAttribute('data-tab'));
        if (pane) pane.classList.add('on');
        if (b.getAttribute('data-tab') === 'history' && !$('hist-list').childElementCount) renderHistory();
      });
    });
  }

  function wire() {
    tabs();
    $('facts-add').addEventListener('click', function () {
      state.draft.facts.push({ label: '', value: '' }); renderMain(); markDirty();
    });
    $('stats-add').addEventListener('click', function () {
      state.draft.stats.push({ label: '', value: '' }); renderMain(); markDirty();
    });
    $('section-add').addEventListener('click', function () {
      state.draft.sections.push(newSection());
      renderSections(); markDirty();
      openSection(state.draft.sections.length - 1);
    });
    $('station-add').addEventListener('click', function () {
      state.draft.station.tables.push({ title: 'جدول جديد', rows: [['', '']] });
      renderStation(); markDirty();
    });
    $('check-btn').addEventListener('click', review);
    $('save-btn').addEventListener('click', save);
    $('revert-btn').addEventListener('click', function () {
      if (!confirm('ترجّع كل التعديلات اللي في اللوحة من غير حفظ؟')) return;
      state.draft = clone(state.orig);
      renderAll();
      msg($('save-msg'), 'note', 'رجعت كل حاجة زي ما كانت.');
    });
    $('hist-load').addEventListener('click', renderHistory);
    $('token-save').addEventListener('click', function () {
      var v = $('token-input').value.trim();
      if (!v) { msg($('setup-msg'), 'err', 'الصق التوكن الأول.'); return; }
      state.token = v;
      setStatus('', 'بنتحقق…');
      verifyToken().then(function (ok) {
        if (ok) {
          try { localStorage.setItem(TKEY, v); } catch (e) {}
          setStatus('ok', 'متصل' + (state.user ? ' — ' + state.user : '') + ' ✓');
          msg($('setup-msg'), 'ok', 'اتصل ✓ التوكن شغال وله صلاحية كتابة. تقدر تحفظ من تبويب «الحفظ».');
          $('token-input').value = '';
        } else {
          state.token = null;
          setStatus('bad', 'التوكن مش شغال');
          msg($('setup-msg'), 'err', 'التوكن مرفوض أو مالوش صلاحية كتابة على المستودع. راجع الخطوات.');
        }
      });
    });
    $('token-clear').addEventListener('click', function () {
      try { localStorage.removeItem(TKEY); } catch (e) {}
      state.token = null; state.canWrite = false; state.user = null;
      setStatus('bad', 'مش متصل');
      msg($('setup-msg'), 'note', 'التوكن اتمسح من المتصفح.');
    });
    sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
  }

  function boot() {
    wire();
    try { state.token = localStorage.getItem(TKEY); } catch (e) {}
    var p = loadRemote().then(function () {
      renderAll();
      return verifyToken();
    }).then(function (ok) {
      if (ok) setStatus('ok', 'متصل' + (state.user ? ' — ' + state.user : '') + ' ✓');
      else if (state.token) setStatus('bad', 'التوكن مش شغال');
      else setStatus('bad', 'مش متصل — محتاج توكن');
    }).catch(function (e) {
      setStatus('bad', 'مشكلة في التحميل');
      msg($('save-msg'), 'err', 'مش قادر أقرأ content.json: ' + h(e.message));
    });
    return p;
  }

  try { initGate(); } catch (e) {}
  boot();
})();
