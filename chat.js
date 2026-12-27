/* ============================================================
   مساعد الأسئلة — chat.js
   رسالة صغيرة جنب الروبوت بتظهر كل ١٠ ثواني: «اسأل وأنا أجاوب».
   لما الزائر يدوس عليها: الروبوت يطير لفوق ويكبر شوية، وتفتح دردشة
   فيها بنك الأسئلة من qa.json، وكل سؤال بيجاوب عليه البوت كفقاعة.
   من غير أي صوت، ومن غير أي تعديل على شكل الموقع.
   ============================================================ */
(function () {
  'use strict';
  if (window.__dunaChat) return;
  window.__dunaChat = true;

  var TEASER_TEXT = 'اسأل وأنا أجاوب';
  var SHOW_EVERY = 10000;   /* كل ١٠ ثواني */
  var SHOW_FOR = 4500;      /* تفضل ظاهرة ٤٫٥ ثانية */

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function svg(path, cls) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    if (cls) s.setAttribute('class', cls);
    s.innerHTML = path;
    return s;
  }
  function reduceMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  var robot = null;
  function robotRoot() {
    if (!robot || !robot.parentNode) robot = document.querySelector('.rb-root');
    return robot;
  }
  function robotStage() {
    var r = robotRoot();
    return r ? r.querySelector('.rb-stage') : null;
  }
  function robotSize() {
    var r = robotRoot();
    return { w: (r && r.offsetWidth) || 96, h: (r && r.offsetHeight) || 128 };
  }
  function dockSpot() {
    var s = robotSize();
    return { x: 14, y: Math.max(10, window.innerHeight - s.h - 14) };
  }
  function topSpot() {
    var s = robotSize();
    return { x: Math.round((window.innerWidth - s.w) / 2), y: 46 };
  }
  function currentXY() {
    var r = robotRoot();
    if (!r) return { x: 14, y: 0 };
    var t = getComputedStyle(r).transform;
    if (t && t !== 'none' && window.DOMMatrixReadOnly) {
      try { var m = new DOMMatrixReadOnly(t); return { x: m.m41 || 0, y: m.m42 || 0 }; } catch (e) {}
    }
    return dockSpot();
  }
  function setScale(v) {
    var st = robotStage();
    if (st) st.style.setProperty('--rb-scale', String(v));
  }
  function flyTo(x, y, dur) {
    var r = robotRoot();
    if (!r) return;
    var from = currentXY();
    r.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    if (reduceMotion() || !r.animate) return;
    try {
      r.animate([
        { transform: 'translate3d(' + from.x + 'px,' + from.y + 'px,0)' },
        { transform: 'translate3d(' + ((from.x + x) / 2) + 'px,' + (Math.min(from.y, y) - 34) + 'px,0)', offset: .52 },
        { transform: 'translate3d(' + x + 'px,' + y + 'px,0)' }
      ], { duration: dur || 780, easing: 'cubic-bezier(.34,.02,.2,1)' });
    } catch (e) {}
  }

  /* ---------------- teaser ---------------- */
  var teaser = el('button', 'dq-teaser');
  teaser.type = 'button';
  teaser.setAttribute('aria-label', TEASER_TEXT);
  teaser.appendChild(el('span', 'dq-teaser__dot'));
  teaser.appendChild(el('span', null, TEASER_TEXT));
  document.body.appendChild(teaser);

  var tick = 0, hideTimer = 0, open = false;

  function placeTeaser() {
    var s = robotSize();
    var p = currentXY();
    var left = Math.round(p.x + s.w - 6);
    var maxLeft = window.innerWidth - Math.min(window.innerWidth * 0.6, 230) - 10;
    teaser.style.left = Math.max(8, Math.min(left, maxLeft)) + 'px';
    teaser.style.top = Math.round(p.y + s.h * 0.34) + 'px';
  }

  function canTease() {
    if (open) return false;
    var de = document.documentElement;
    if (de.classList.contains('splash-on')) return false;
    if (document.body.getAttribute('data-page') === 'section' && window.innerHeight < 520) return false;
    var b = document.querySelector('.rb-bubble.is-on');
    if (b) return false;
    return true;
  }
  function showTeaser() {
    if (!canTease()) return;
    placeTeaser();
    teaser.classList.add('is-on');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () { teaser.classList.remove('is-on'); }, SHOW_FOR);
  }
  function startLoop() {
    clearInterval(tick);
    tick = setInterval(showTeaser, SHOW_EVERY);
    setTimeout(showTeaser, 2200);
  }

  /* ---------------- panel ---------------- */
  var scrim = el('div', 'dq-scrim');
  document.body.appendChild(scrim);

  var panel = el('div', 'dq-panel');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'مساعد المحطة');
  var head = el('div', 'dq-head');
  var avatar = el('div', 'dq-avatar');
  avatar.appendChild(svg('<rect x="4" y="7" width="16" height="12" rx="4"/><path d="M12 3v4"/><circle cx="9" cy="13" r="1.2"/><circle cx="15" cy="13" r="1.2"/>'));
  var titles = el('div', 'dq-titles');
  titles.appendChild(el('p', 'dq-title', 'مساعد المحطة'));
  titles.appendChild(el('p', 'dq-sub', 'اسأل وأنا أجاوب — بنك أسئلة المحطة'));
  var closeBtn = el('button', 'dq-close');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'إغلاق الدردشة');
  closeBtn.appendChild(svg('<path d="M6 6l12 12"/><path d="M18 6L6 18"/>'));
  head.appendChild(avatar);
  head.appendChild(titles);
  head.appendChild(closeBtn);

  var body = el('div', 'dq-body');
  body.setAttribute('aria-live', 'polite');
  var foot = el('div', 'dq-foot');
  var moreBtn = el('button', 'dq-more', 'أسئلة تانية');
  moreBtn.type = 'button';
  foot.appendChild(moreBtn);

  panel.appendChild(head);
  panel.appendChild(body);
  panel.appendChild(foot);
  document.body.appendChild(panel);

  var data = null;
  function loadQA(cb) {
    if (data) { cb(data); return; }
    fetch('qa.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) { data = d || {}; cb(data); })
      .catch(function () { data = { intro: 'معلش، الأسئلة مش متاحة دلوقتي.', questions: [] }; cb(data); });
  }

  function scrollBottom() {
    body.scrollTop = body.scrollHeight + 400;
  }
  function addMsg(kind, text) {
    var row = el('div', 'dq-msg dq-msg--' + kind);
    var b = el('div', 'dq-bubble', text);
    row.appendChild(b);
    body.appendChild(row);
    scrollBottom();
    return row;
  }
  function addTyping() {
    var row = el('div', 'dq-msg dq-msg--bot');
    var b = el('div', 'dq-bubble dq-typing');
    b.appendChild(el('i')); b.appendChild(el('i')); b.appendChild(el('i'));
    row.appendChild(b);
    body.appendChild(row);
    scrollBottom();
    return row;
  }

  var chipWrap = null;
  function renderChips() {
    if (!data) return;
    if (chipWrap && chipWrap.parentNode) chipWrap.parentNode.removeChild(chipWrap);
    chipWrap = el('div', 'dq-chips');
    (data.questions || []).forEach(function (item) {
      var c = el('button', 'dq-chip', item.q);
      c.type = 'button';
      c.addEventListener('click', function () { ask(item, c); });
      chipWrap.appendChild(c);
    });
    body.appendChild(chipWrap);
    scrollBottom();
  }

  function ask(item, chip) {
    if (chip) chip.classList.add('is-used');
    addMsg('user', item.q);
    var t = addTyping();
    setTimeout(function () {
      if (t && t.parentNode) t.parentNode.removeChild(t);
      addMsg('bot', item.a);
    }, reduceMotion() ? 120 : 620);
  }

  function openChat() {
    if (open) return;
    open = true;
    teaser.classList.remove('is-on');
    clearTimeout(hideTimer);
    var r = robotRoot();
    if (r) r.classList.add('is-dq-fly');
    var top = topSpot();
    setScale(1.25);
    flyTo(top.x, top.y, 820);
    panel.classList.add('is-on');
    scrim.classList.add('is-on');
    if (!body.childNodes.length) {
      loadQA(function (d) {
        addMsg('bot', d.intro || 'اختر سؤال.');
        renderChips();
      });
    }
    setTimeout(function () { if (open) body.focus && body.focus(); }, 300);
  }

  function closeChat() {
    if (!open) return;
    open = false;
    panel.classList.remove('is-on');
    scrim.classList.remove('is-on');
    var r = robotRoot();
    if (r) r.classList.remove('is-dq-fly');
    setScale(1);
    var d = dockSpot();
    flyTo(d.x, d.y, 700);
  }

  teaser.addEventListener('click', openChat);
  closeBtn.addEventListener('click', closeChat);
  moreBtn.addEventListener('click', function () {
    renderChips();
    scrollBottom();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && open) closeChat();
  }, true);

  window.addEventListener('resize', function () {
    if (open) {
      var t = topSpot();
      var r = robotRoot();
      if (r) r.style.transform = 'translate3d(' + t.x + 'px,' + t.y + 'px,0)';
    } else if (teaser.classList.contains('is-on')) {
      placeTeaser();
    }
  }, { passive: true });

  /* نبدأ بعد ما الروبوت يخلص ترحيبه أو بعد لحظة، لو الصفحة فيها شاشة افتتاح */
  function boot() {
    if (!robotRoot()) { setTimeout(boot, 600); return; }
    if (document.documentElement.classList.contains('splash-on')) {
      document.addEventListener('duna:splash-done', function () { setTimeout(startLoop, 1200); }, { once: true });
      setTimeout(function () { if (!tick) startLoop(); }, 12000);
      return;
    }
    startLoop();
  }
  boot();
})();
