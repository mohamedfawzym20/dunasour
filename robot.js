/* ============================================================
   الروبوت المرشد — robot.js
   The guide character of the Dunasour plant site: flies in, welcomes
   the visitor, tours the sections on the home page, then docks as a
   small assistant with a quick menu. Voice: recorded mp3 per station
   (voice/), Web Speech (ar-EG) as fallback. Text and voice lines live
   at the top of this file.
   ============================================================ */
(function () {
  'use strict';
  if (window.__dunaRobot) return;
  window.__dunaRobot = true;

  var page = document.body.getAttribute('data-page') || 'home';
  var isHome = page === 'home';
  var LS_SEEN = 'dunasour-robot-tour';
  var LS_MUTE = 'dunasour-robot-mute';
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------------- words ---------------- */
  var WELCOME_TEXT = 'أهلا بيك في محطتنا، أنا مساعدك الذكي، تحب آخدك في جولة سريعة؟';
  var WELCOME_VOICE = "Hello and welcome! Let's explore together.";
  var CLOSING_TEXT = 'كده خلصنا الجولة، لو احتجت أي حاجة اضغط عليا وأنا اساعدك';
  var MENU_TITLE = 'تحب نروح فين؟';

  var TEXT = {
    home: 'أهلا بيك في محطة دناصور لمعالجة مياه الصرف الصحي. الصفحة دي فيها كل أقسام المحطة، وكل قسم تقدر تدخله وتشوف تفاصيله.',
    stages: 'مراحل المعالجة. هنا المراحل بالترتيب، من المدخل لحد مخرج المياه المعالجة، وتقدر تدوس على أي مرحلة تشوف شرحها.',
    security: 'مبنى الأمن. أول حاجة بتقابلك في المحطة، ومسؤول عن تنظيم الدخول والخروج.',
    admin: 'المبنى الإداري. فيه متابعة شغل المحطة، وفيه جدول بأعداد العاملين.',
    store: 'المخزن. مكان حفظ المستلزمات وقطع الغيار اللي المحطة محتاجاها.',
    workshop: 'الورشة. مكان الصيانة والإصلاح لمعدات المحطة.',
    power: 'عنبر الكهرباء. المسؤول عن تغذية المحطة بالكهرباء.',
    diesel: 'عنبر الديزل. مصدر الطاقة الاحتياطي وقت ما الكهرباء تقطع.',
    blowers: 'عنبر البلاورات، وهي المنافيخ اللي بتخدم أحواض المعالجة.',
    chlorine: 'عنبر الكلور. التطهير بالكلور آخر مرحلة في مسار المياه قبل ما تخرج من المحطة.'
  };
  var FALLBACK_SECTIONS = [
    ['stages', 'مراحل المعالجة'], ['security', 'مبنى الأمن'], ['admin', 'المبنى الإداري'],
    ['store', 'المخزن'], ['workshop', 'الورشة'], ['power', 'عنبر الكهرباء'],
    ['diesel', 'عنبر الديزل'], ['blowers', 'عنبر البلاورات'], ['chlorine', 'عنبر الكلور']
  ];

  /* ---------------- small helpers ---------------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function svg(path) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = path;
    return s;
  }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  /* ---------------- voice ---------------- */
  /* Recorded voice: one mp3 per station in voice/. If a file is missing
     or the browser refuses it, Web Speech (ar-EG) takes over. Nothing is
     spoken before the visitor's first tap. */
  var VOICE_DIR = 'voice/';
  var VOICE_FILES = {
    welcome: 'robot_welcome.mp3',
    home: 'robot_home.mp3',
    stages: 'robot_stages.mp3',
    security: 'robot_security.mp3',
    admin: 'robot_admin.mp3',
    store: 'robot_store.mp3',
    workshop: 'robot_workshop.mp3',
    power: 'robot_power.mp3',
    diesel: 'robot_diesel.mp3',
    blowers: 'robot_blowers.mp3',
    chlorine: 'robot_chlorine.mp3',
    outro: 'robot_outro.mp3'
  };
  var synth = window.speechSynthesis;
  var voices = [];
  var muted = read(LS_MUTE) === '1';
  var speaking = false;
  var activated = false;
  var audioEl = null;
  var audioDead = {};
  var preloaded = {};
  var preloadPool = [];

  function markActivated() {
    if (activated) return;
    activated = true;
    preloadVoice('welcome');
    preloadVoice('home');
  }
  ['pointerdown', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) {
    document.addEventListener(ev, markActivated, true);
  });

  function loadVoices() {
    try { voices = synth ? synth.getVoices() || [] : []; } catch (e) { voices = []; }
  }
  if (synth) {
    loadVoices();
    if (synth.addEventListener) synth.addEventListener('voiceschanged', loadVoices);
    else synth.onvoiceschanged = loadVoices;
  }
  function pickVoice(lang) {
    var want = String(lang).toLowerCase().replace('_', '-');
    var base = want.split('-')[0], i, v, vl;
    for (i = 0; i < voices.length; i++) {
      v = voices[i]; vl = String(v.lang || '').toLowerCase().replace('_', '-');
      if (vl === want) return v;
    }
    for (i = 0; i < voices.length; i++) {
      v = voices[i]; vl = String(v.lang || '').toLowerCase();
      if (vl.indexOf(base) === 0) return v;
    }
    return null;
  }

  function speak(text, lang, done) {
    done = done || function () {};
    if (!synth || muted || !text) { done(); return; }
    try { synth.cancel(); } catch (e) {}
    var u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    var v = pickVoice(lang);
    if (v) u.voice = v;
    u.rate = 0.97; u.pitch = 1.02; u.volume = 1;
    u.onstart = function () { speaking = true; talk(true); waves(true); };
    u.onend = function () { speaking = false; talk(false); waves(false); done(); };
    u.onerror = function () { speaking = false; talk(false); waves(false); done(); };
    setTimeout(function () { try { synth.speak(u); } catch (e) { done(); } }, 60);
  }

  function player() {
    if (!audioEl) {
      audioEl = new Audio();
      audioEl.preload = 'auto';
      audioEl.setAttribute('playsinline', '');
    }
    return audioEl;
  }
  function preloadVoice(key) {
    var f = VOICE_FILES[key];
    if (!f || preloaded[key] || audioDead[key] || typeof Audio === 'undefined') return;
    preloaded[key] = true;
    try {
      var a = new Audio();
      a.preload = 'auto';
      a.src = VOICE_DIR + f;
      preloadPool.push(a);
    } catch (e) {}
  }
  function clearPlayer(a) {
    a.onplaying = null; a.onended = null; a.onerror = null;
  }
  /* narrate: play the recorded line, or fall back to the spoken text. */
  function narrate(key, text, lang, done) {
    done = done || function () {};
    if (muted) { done(); return; }
    if (!activated) { done(); return; }
    var file = VOICE_FILES[key];
    if (!file || audioDead[key] || typeof Audio === 'undefined') { speak(text, lang, done); return; }
    var a = player(), settled = false;
    clearPlayer(a);
    function ended() {
      if (settled) return; settled = true;
      speaking = false; talk(false); waves(false); done();
    }
    function fallback() {
      if (settled) return; settled = true;
      audioDead[key] = true;
      clearPlayer(a);
      try { a.pause(); } catch (e) {}
      speaking = false; talk(false); waves(false);
      speak(text, lang, done);
    }
    a.onplaying = function () { speaking = true; talk(true); waves(true); };
    a.onended = ended;
    a.onerror = fallback;
    try {
      a.src = VOICE_DIR + file;
      try { a.currentTime = 0; } catch (e) {}
      var p = a.play();
      if (p && typeof p.catch === 'function') p.catch(fallback);
    } catch (e) { fallback(); }
  }
  function stopSpeech() {
    if (audioEl) {
      clearPlayer(audioEl);
      try { audioEl.pause(); audioEl.currentTime = 0; } catch (e) {}
    }
    try { if (synth) synth.cancel(); } catch (e) {}
    speaking = false; talk(false); waves(false);
  }

  /* ---------------- DOM ---------------- */
  var root = el('div', 'rb-root');
  var stage = el('div', 'rb-stage');
  var img = el('img', 'rb-img');
  img.src = 'robot%20(2).png';
  img.alt = 'الروبوت المرشد لمحطة دناصور';
  img.width = 760; img.height = 1095;
  img.setAttribute('role', 'button');
  img.setAttribute('tabindex', '0');
  img.setAttribute('aria-label', 'مساعد المحطة');
  var shadow = el('div', 'rb-shadow');
  stage.appendChild(img);
  stage.appendChild(shadow);
  root.appendChild(stage);

  var bubble = el('div', 'rb-bubble');
  var card = el('div', 'rb-card');
  var tail = el('div', 'rb-tail');
  var head = el('div', 'rb-head');
  var textNode = el('p', 'rb-text');
  var wavesBox = el('div', 'rb-waves');
  for (var wi = 0; wi < 4; wi++) wavesBox.appendChild(el('i'));
  var rowMain = el('div', 'rb-row');
  var rowTools = el('div', 'rb-row rb-row--tools');
  var prog = el('div', 'rb-prog');
  var bar = el('div', 'rb-bar');
  var barFill = el('i');
  var count = el('span', 'rb-count');
  bar.appendChild(barFill);
  prog.appendChild(bar);
  prog.appendChild(count);
  card.appendChild(tail);
  card.appendChild(head);
  card.appendChild(textNode);
  card.appendChild(wavesBox);
  card.appendChild(rowMain);
  card.appendChild(rowTools);
  card.appendChild(prog);
  bubble.appendChild(card);

  var spot = el('div', 'rb-spot');
  var menu = el('div', 'rb-menu');

  var pill = el('button', 'rb-pill is-hide');
  pill.type = 'button';
  pill.appendChild(svg('<path d="M12 3v3"/><path d="M12 18v3"/><path d="M3 12h3"/><path d="M18 12h3"/><circle cx="12" cy="12" r="4"/>'));
  pill.appendChild(document.createTextNode('ابدأ الجولة'));

  document.body.appendChild(root);
  document.body.appendChild(spot);
  document.body.appendChild(bubble);
  document.body.appendChild(menu);
  document.body.appendChild(pill);

  /* ---------------- state ---------------- */
  var state = {
    mode: 'idle',      /* idle | welcome | tour | menu | done */
    i: -1,
    pos: { x: 14, y: 0 },
    targetEl: null,
    typer: 0,
    timer: 0,
    pending: null,
    sections: []
  };

  function talk(on) { stage.classList.toggle('rb-talk', !!on); }
  function waves(on) { bubble.classList.toggle('is-talk', !!on); }
  function viewport() { return { w: window.innerWidth, h: window.innerHeight }; }
  function robotW() { return root.offsetWidth || 112; }
  function robotH() { return root.offsetHeight || 160; }
  function dockPos() {
    var v = viewport();
    return { x: 14, y: Math.max(10, v.h - robotH() - 14) };
  }
  function setScale(s) { stage.style.setProperty('--rb-scale', String(s)); }
  function setTilt(d) { stage.style.setProperty('--rb-tilt', d + 'deg'); }

  function setPos(x, y) {
    state.pos = { x: x, y: y };
    root.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
  }
  function flyTo(x, y, dur) {
    var from = { x: state.pos.x, y: state.pos.y };
    var dy = y - from.y;
    var mid = { x: (from.x + x) / 2, y: Math.min(from.y, y) - Math.abs(dy) * 0.16 - 34 };
    state.pos = { x: x, y: y };
    root.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    if (reduce || !root.animate) return;
    try {
      root.animate([
        { transform: 'translate3d(' + from.x + 'px,' + from.y + 'px,0)' },
        { transform: 'translate3d(' + mid.x + 'px,' + mid.y + 'px,0)', offset: 0.55 },
        { transform: 'translate3d(' + x + 'px,' + y + 'px,0)' }
      ], { duration: dur || 900, easing: 'cubic-bezier(.36,.05,.2,1)' });
    } catch (e) {}
  }

  /* ---------------- bubble ---------------- */
  function bubbleWidth() {
    var v = viewport();
    return Math.min(340, v.w - 28);
  }
  function setBubbleWidth() {
    bubble.style.width = bubbleWidth() + 'px';
  }
  function clearRows() {
    rowMain.innerHTML = '';
    rowTools.innerHTML = '';
  }
  function addBtn(row, label, cls, fn, aria) {
    var b = el('button', 'rb-btn' + (cls ? ' ' + cls : ''));
    b.type = 'button';
    b.textContent = label;
    if (aria) b.setAttribute('aria-label', aria);
    b.addEventListener('click', fn);
    row.appendChild(b);
    return b;
  }
  function addIconBtn(row, path, aria, fn, pressed) {
    var b = el('button', 'rb-btn rb-btn--ico');
    b.type = 'button';
    b.setAttribute('aria-label', aria);
    b.title = aria;
    if (pressed != null) b.setAttribute('aria-pressed', pressed ? 'true' : 'false');
    b.appendChild(svg(path));
    b.addEventListener('click', fn);
    row.appendChild(b);
    return b;
  }

  function typeText(text) {
    clearInterval(state.typer);
    textNode.textContent = '';
    if (reduce) { textNode.textContent = text; return; }
    var words = String(text).split(' ');
    var k = 0;
    state.typer = setInterval(function () {
      k++;
      textNode.textContent = words.slice(0, k).join(' ');
      if (k >= words.length) clearInterval(state.typer);
    }, 58);
  }

  function placeBubble(robotPos, targetEl) {
    var v = viewport();
    var bw = bubbleWidth();
    setBubbleWidth();
    var bh = bubble.offsetHeight || 140;
    var rw = robotW(), rh = robotH();
    var x, y, above = true;

    if (v.w < 680) {
      /* phone: bubble is a sheet at the bottom, robot sits above it */
      x = 14;
      y = Math.max(10, v.h - bh - 12);
      above = true;
    } else {
      x = clamp(robotPos.x + rw / 2 - bw / 2, 12, v.w - bw - 12);
      var up = robotPos.y - bh - 12;
      var down = robotPos.y + rh + 12;
      if (up >= 12) { y = up; above = true; }
      else if (down + bh <= v.h - 12) { y = down; above = false; }
      else { y = clamp(v.h - bh - 12, 12, v.h); above = true; }
      /* keep the target clear: if the bubble covers it, flip side */
      if (targetEl) {
        var t = targetEl.getBoundingClientRect();
        var overlaps = !(x + bw < t.left || x > t.right || y + bh < t.top || y > t.bottom);
        if (overlaps) {
          if (above && down + bh <= v.h - 12) { y = down; above = false; }
          else if (!above && up >= 12) { y = up; above = true; }
        }
      }
    }
    bubble.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';

    /* tail points at the robot */
    var rw2 = robotW(), rh2 = robotH();
    var cx = clamp(robotPos.x + rw2 / 2 - x, 16, bw - 16);
    var robotCy = robotPos.y + rh2 * 0.45;
    var bubbleCy = y + bh / 2;
    var near = (robotPos.y + rh2 > y - 46) && (robotPos.y < y + bh + 46);
    tail.classList.toggle('is-on', near);
    tail.style.left = (cx - 6) + 'px';
    if (robotCy < bubbleCy) {
      /* robot above the bubble: tail on the top edge */
      tail.style.top = '-7px'; tail.style.bottom = 'auto';
      tail.style.borderTop = '1px solid rgba(34,211,238,.42)';
      tail.style.borderLeft = '1px solid rgba(34,211,238,.42)';
      tail.style.borderRight = 'none'; tail.style.borderBottom = 'none';
    } else {
      tail.style.bottom = '-7px'; tail.style.top = 'auto';
      tail.style.borderBottom = '1px solid rgba(34,211,238,.42)';
      tail.style.borderRight = '1px solid rgba(34,211,238,.42)';
      tail.style.borderTop = 'none'; tail.style.borderLeft = 'none';
    }
  }

  function placeDockedBubble() {
    setBubbleWidth();
    bubble.classList.add('is-on');
    var bh = bubble.offsetHeight || 160;
    var v = viewport();
    var y = clamp(v.h - bh - 12 - robotH() + 10, 56, v.h - robotH() - 12);
    flyTo(14, y, 520);
    placeBubble(state.pos, null);
  }

  function hideBubble() {
    bubble.classList.remove('is-on');
    tail.classList.remove('is-on');
  }

  /* ---------------- spotlight ---------------- */
  function showSpot(targetEl) {
    if (!targetEl) { spot.classList.remove('is-on'); return; }
    var r = targetEl.getBoundingClientRect();
    var pad = 10;
    spot.style.width = Math.max(24, r.width + pad * 2) + 'px';
    spot.style.height = Math.max(24, r.height + pad * 2) + 'px';
    spot.style.transform = 'translate3d(' + (r.left - pad) + 'px,' + (r.top - pad) + 'px,0)';
    spot.classList.add('is-on');
  }
  function syncSpot() {
    if (!state.targetEl || !spot.classList.contains('is-on')) return;
    var r = state.targetEl.getBoundingClientRect();
    var pad = 10;
    spot.style.transform = 'translate3d(' + (r.left - pad) + 'px,' + (r.top - pad) + 'px,0)';
  }
  window.addEventListener('scroll', syncSpot, { passive: true });
  window.addEventListener('resize', function () {
    syncSpot();
    if (state.mode === 'idle' || state.mode === 'done') {
      var d = dockPos();
      setPos(d.x, d.y);
      if (menu.classList.contains('is-on')) positionMenu();
      if (bubble.classList.contains('is-on')) placeBubble(state.pos, state.targetEl);
    }
  }, { passive: true });

  /* ---------------- stations ---------------- */
  function buildStations() {
    var list = [];
    var hero = document.querySelector('header.hero');
    if (hero) list.push({ key: 'home', title: 'الرئيسية', text: TEXT.home, el: hero });
    var cards = document.querySelectorAll('#cards .card');
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      var href = c.getAttribute('href') || '';
      var m = /[?&]id=([^&]+)/.exec(href);
      var key = m ? decodeURIComponent(m[1]) : ('c' + i);
      var lbl = c.querySelector('.lbl');
      var title = lbl ? lbl.textContent.trim() : c.textContent.trim();
      list.push({ key: key, title: title, text: TEXT[key] || ('قسم ' + title + '. تدوس عليه تشوف كل تفاصيله.'), el: c });
    }
    return list;
  }

  function loadSections(cb) {
    var cards = document.querySelectorAll('#cards .card');
    if (cards.length) {
      var arr = [];
      for (var i = 0; i < cards.length; i++) {
        var c = cards[i];
        var href = c.getAttribute('href') || '';
        var m = /[?&]id=([^&]+)/.exec(href);
        var lbl = c.querySelector('.lbl');
        arr.push({
          id: m ? decodeURIComponent(m[1]) : ('c' + i),
          title: lbl ? lbl.textContent.trim() : c.textContent.trim(),
          href: href,
          index: i + 1
        });
      }
      cb(arr);
      return;
    }
    fetch('content.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      var arr = ((d && d.sections) || []).map(function (s) {
        return { id: s.id, title: s.title || s.id, href: 'section.html?id=' + encodeURIComponent(s.id), index: -1 };
      });
      cb(arr);
    }).catch(function () {
      cb(FALLBACK_SECTIONS.map(function (p) {
        return { id: p[0], title: p[1], href: 'section.html?id=' + encodeURIComponent(p[0]), index: -1 };
      }));
    });
  }

  /* ---------------- scrolling ---------------- */
  function scrollToEl(targetEl, bubbleH, cb) {
    var v = viewport();
    var r = targetEl.getBoundingClientRect();
    var desired = Math.round(v.h * (v.w < 680 ? 0.14 : 0.3));
    if (v.w < 680 && bubbleH) {
      var room = v.h - bubbleH - 18;
      if (desired + r.height > room) desired = Math.max(8, room - r.height);
    }
    var top = Math.round(window.pageYOffset + r.top - desired);
    var max = Math.max(0, (document.documentElement.scrollHeight || 0) - v.h);
    top = clamp(top, 0, max);
    if (Math.abs(top - window.pageYOffset) < 8 || reduce) {
      window.scrollTo(0, top);
      cb();
      return;
    }
    window.scrollTo({ top: top, behavior: 'smooth' });
    var prev = window.pageYOffset, stable = 0, ticks = 0;
    var iv = setInterval(function () {
      ticks++;
      var y = window.pageYOffset;
      if (Math.abs(y - prev) < 1) stable++; else stable = 0;
      prev = y;
      if (stable >= 2 || ticks > 26) {
        clearInterval(iv);
        setTimeout(cb, 60);
      }
    }, 50);
  }

  /* ---------------- tour ---------------- */
  function saveSeen() { store(LS_SEEN, '1'); }

  function setProgress(i, n) {
    if (n > 1) {
      prog.style.display = '';
      count.textContent = (i + 1) + ' من ' + n;
      barFill.style.width = Math.round(((i + 1) / n) * 100) + '%';
    } else {
      prog.style.display = 'none';
    }
  }

  function group(parent, cls) {
    var g = el('div', 'rb-group' + (cls ? ' ' + cls : ''));
    parent.appendChild(g);
    return g;
  }
  function buildTourBubble(st, i, n) {
    head.textContent = st.title;
    clearRows();
    addBtn(rowMain, 'التالي', 'rb-btn--pri', function () { next(); });
    var back = addBtn(rowMain, 'اللي قبله', '', function () { prev(); });
    if (i === 0) { back.disabled = true; back.style.opacity = '.45'; back.style.cursor = 'default'; }
    addBtn(rowTools, 'تخطي الجولة', 'rb-btn--sm', function () { finish('skip'); });
    addBtn(rowTools, 'إنهاء', 'rb-btn--sm', function () { finish('end'); });
    rowTools.appendChild(el('span', 'rb-sp'));
    addIconBtn(rowTools, muteIcon(), muted ? 'تشغيل الصوت' : 'كتم الصوت', toggleMute, muted);
    addIconBtn(rowTools, '<path d="M7 7h10v10H7z"/>', 'إيقاف الكلام', function () { stopSpeech(); });
    addIconBtn(rowTools, '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>', 'إعادة الجملة', function () {
      narrate(st.key, st.text, 'ar-EG');
      typeText(st.text);
    });
    setProgress(i, n);
  }

  function muteIcon() {
    return muted
      ? '<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l4 6M21 9l-4 6"/>'
      : '<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 8.5a5 5 0 0 1 0 7"/><path d="M19 6a9 9 0 0 1 0 12"/>';
  }
  function toggleMute() {
    muted = !muted;
    store(LS_MUTE, muted ? '1' : '0');
    if (muted) stopSpeech();
    var btn = rowTools.querySelector('[aria-label="كتم الصوت"],[aria-label="تشغيل الصوت"]');
    if (btn) {
      btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
      btn.setAttribute('aria-label', muted ? 'تشغيل الصوت' : 'كتم الصوت');
      btn.innerHTML = '';
      btn.appendChild(svg(muteIcon()));
    }
    if (!muted && state.mode === 'tour' && stations[state.i]) narrate(stations[state.i].key, stations[state.i].text, 'ar-EG');
  }

  var stations = [];

  function robotSpotFor(targetEl, bubbleH) {
    var v = viewport();
    var rw = robotW(), rh = robotH();
    var t = targetEl.getBoundingClientRect();
    var x, y;
    if (v.w < 680) {
      var floor = v.h - (bubbleH || 0) - 20 - rh;
      y = Math.min(t.bottom + 8, floor);
      y = clamp(y, 64, v.h - rh - 8);
      x = clamp(t.left + 6, 10, v.w - rw - 10);
    } else {
      var gap = 18;
      if (t.left - rw - gap > 12) x = t.left - rw - gap;
      else x = clamp(t.right + gap, 12, v.w - rw - 12);
      y = clamp(t.top + t.height / 2 - rh / 2, 76, v.h - rh - 12);
    }
    return { x: x, y: y };
  }

  function goTo(i, deferSpeak) {
    if (!stations.length) return;
    i = clamp(i, 0, stations.length - 1);
    state.mode = 'tour';
    state.i = i;
    var st = stations[i];
    state.targetEl = st.el;
    pill.classList.add('is-hide');
    menu.classList.remove('is-on');
    clearInterval(state.timer);

    buildTourBubble(st, i, stations.length);
    setBubbleWidth();
    var bh = bubble.offsetHeight || 160;
    scrollToEl(st.el, bh, function () {
      var pos = robotSpotFor(st.el, bh);
      setScale(1.02);
      flyTo(pos.x, pos.y, state.i === 0 ? 760 : 940);
      showSpot(st.el);
      tiltToward(st.el);
      clearInterval(state.timer);
      state.timer = setTimeout(function () {
        bubble.classList.add('is-on');
        placeBubble(state.pos, st.el);
        typeText(st.text);
        preloadVoice(stations[i + 1] ? stations[i + 1].key : 'outro');
        if (deferSpeak) state.pending = st;
        else if (!state.silent) narrate(st.key, st.text, 'ar-EG');
        state.silent = false;
      }, reduce ? 80 : 800);
    });
  }

  function tiltToward(targetEl) {
    var r = targetEl.getBoundingClientRect();
    var robotCx = state.pos.x + robotW() / 2;
    var targetCx = r.left + r.width / 2;
    setTilt(targetCx >= robotCx ? 7 : -7);
  }

  function next() {
    if (state.mode !== 'tour') return;
    if (state.i >= stations.length - 1) finish('done');
    else goTo(state.i + 1);
  }
  function prev() {
    if (state.mode !== 'tour') return;
    if (state.i > 0) goTo(state.i - 1);
  }

  function startTour(from, silent) {
    from = from || 0;
    state.silent = !!silent;
    saveSeen();
    stations = buildStations();
    state.mode = 'tour';
    state.i = -1;
    stopSpeech();
    clearInterval(state.typer);
    menu.classList.remove('is-on');
    hideBubble();
    if (!stations.length) return;
    if (from === 0) {
      state.pending = null;
      if (!state.silent) narrate('welcome', WELCOME_VOICE, 'en-US', function () {
        if (state.pending) {
          var t = state.pending;
          state.pending = null;
          narrate(t.key, t.text, 'ar-EG');
        }
      });
      goTo(0, true);
    } else {
      goTo(from, false);
    }
  }

  function finish(kind) {
    clearInterval(state.timer);
    clearInterval(state.typer);
    stopSpeech();
    spot.classList.remove('is-on');
    state.targetEl = null;
    state.mode = kind === 'end' ? 'idle' : 'done';
    saveSeen();
    var d = dockPos();
    setScale(0.84);
    setTilt(0);
    flyTo(d.x, d.y, 820);
    hideBubble();
    if (kind === 'end') {
      pill.classList.remove('is-hide');
      return;
    }
    clearInterval(state.timer);
    state.timer = setTimeout(function () {
      head.textContent = '';
      clearRows();
      setProgress(0, 0);
      textNode.textContent = '';
      typeText(CLOSING_TEXT);
      placeDockedBubble();
      narrate('outro', CLOSING_TEXT, 'ar-EG');
      sparkle();
      state.timer = setTimeout(function () {
        if (state.mode === 'done') {
          hideBubble();
          pill.classList.remove('is-hide');
        }
      }, 8000);
    }, reduce ? 120 : 820);
  }

  function sparkle() {
    var v = viewport();
    var cx = state.pos.x + robotW() / 2;
    var cy = state.pos.y + robotH() * 0.3;
    for (var i = 0; i < 7; i++) {
      (function (i) {
        var s = el('div', 'rb-spark');
        var a = (Math.PI * 2 * i) / 7 + Math.random() * 0.5;
        var rad = 34 + Math.random() * 26;
        s.style.left = (cx + Math.cos(a) * rad) + 'px';
        s.style.top = (cy + Math.sin(a) * rad) + 'px';
        s.style.animationDelay = (i * 70) + 'ms';
        document.body.appendChild(s);
        setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 1600 + i * 70);
      })(i);
    }
  }

  /* ---------------- welcome ---------------- */
  function welcome() {
    state.mode = 'welcome';
    head.textContent = '';
    clearRows();
    setProgress(0, 0);
    textNode.textContent = WELCOME_TEXT;
    addBtn(rowMain, 'يلا بينا', 'rb-btn--pri', function () { startTour(0); });
    addBtn(rowMain, 'مش دلوقتي', '', function () {
      saveSeen();
      state.mode = 'idle';
      hideBubble();
      pill.classList.remove('is-hide');
      setScale(0.84);
      var d = dockPos();
      flyTo(d.x, d.y, 700);
    });
    addIconBtn(rowMain, '<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 8.5a5 5 0 0 1 0 7"/>', 'اسمع الترحيب', function () {
      narrate('welcome', WELCOME_VOICE, 'en-US');
    }, false);
    placeDockedBubble();
  }

  /* ---------------- menu ---------------- */
  function positionMenu() {
    var v = viewport();
    setBubbleWidth();
    menu.style.width = Math.min(320, v.w - 24) + 'px';
    var mh = menu.offsetHeight || 220;
    var x = clamp(state.pos.x, 12, v.w - menu.offsetWidth - 12);
    var y = state.pos.y - mh - 10;
    if (y < 12) y = clamp(state.pos.y + robotH() + 10, 12, v.h - mh - 12);
    menu.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
  }

  function openMenu() {
    if (state.mode === 'tour') return;
    state.mode = 'menu';
    hideBubble();
    menu.innerHTML = '';
    var c = el('div', 'rb-card');
    var h = el('div', 'rb-head', MENU_TITLE);
    c.appendChild(h);
    var grid = el('div', 'rb-grid');
    state.sections.forEach(function (s) {
      var b = el('button', 'rb-btn rb-btn--sec', s.title);
      b.type = 'button';
      b.addEventListener('click', function () {
        menu.classList.remove('is-on');
        if (s.index >= 0) {
          stations = buildStations();
          goTo(s.index, false);
        } else {
          window.location.href = s.href;
        }
      });
      grid.appendChild(b);
    });
    c.appendChild(grid);
    var row = el('div', 'rb-row');
    var st = el('button', 'rb-btn rb-btn--pri', 'ابدأ الجولة');
    st.type = 'button';
    st.addEventListener('click', function () {
      menu.classList.remove('is-on');
      if (isHome) startTour(0);
      else window.location.href = 'index.html?tour=1';
    });
    row.appendChild(st);
    c.appendChild(row);
    menu.appendChild(c);
    positionMenu();
    menu.classList.add('is-on');
  }

  function closeMenu() {
    menu.classList.remove('is-on');
    if (state.mode === 'menu') state.mode = 'idle';
  }

  document.addEventListener('click', function (e) {
    if (!menu.classList.contains('is-on')) return;
    if (menu.contains(e.target) || root.contains(e.target)) return;
    closeMenu();
  }, true);

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (menu.classList.contains('is-on')) { closeMenu(); return; }
    if (state.mode === 'tour' || state.mode === 'welcome') finish('end');
  });

  img.addEventListener('click', function () {
    if (state.mode === 'tour') return;
    if (menu.classList.contains('is-on')) closeMenu();
    else openMenu();
  });
  img.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (state.mode !== 'tour') openMenu();
    }
  });

  pill.addEventListener('click', function () {
    if (isHome) startTour(0);
    else window.location.href = 'index.html?tour=1';
  });

  /* hero «ابدأ الجولة» starts the guide tour instead of a plain jump */
  if (isHome) {
    var heroBtn = document.querySelector('.hero .btn');
    if (heroBtn) {
      heroBtn.addEventListener('click', function (e) {
        e.preventDefault();
        startTour(0);
      });
    }
  }

  /* ---------------- boot ---------------- */
  function boot() {
    document.body.classList.add('rb-on');
    var v = viewport();
    setScale(0.84);
    /* fly in from below the screen */
    setPos(14, v.h + 24);
    var d = dockPos();
    flyTo(d.x, d.y, reduce ? 0 : 1050);
    setScale(0.9);

    var seen = read(LS_SEEN) === '1';
    var wantTour = /[?&]tour=1/.test(location.search);
    if (!isHome) {
      setScale(0.88);
      pill.classList.remove('is-hide');
      return;
    }
    if (wantTour) {
      setTimeout(function () { startTour(0, true); }, 700);
      return;
    }
    if (!seen) {
      setTimeout(function () {
        setScale(0.94);
        welcome();
      }, reduce ? 200 : 1150);
    } else {
      pill.classList.remove('is-hide');
    }
    loadSections(function (arr) { state.sections = arr; });
  }

  loadSections(function (arr) { state.sections = arr; });
  setTimeout(boot, 60);
})();
