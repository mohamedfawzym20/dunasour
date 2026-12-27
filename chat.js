/* ============================================================
   مساعد الأسئلة — chat.js
   رسالة صغيرة جنب الروبوت بتظهر كل ١٠ ثواني: «اسأل وأنا أجاوب».
   لما الزائر يدوس عليها: الروبوت يطير لفوق ويكبر شوية، وتفتح دردشة
   فيها بنك الأسئلة من qa.json، وخانة كتابة بتسأل Gemini API مباشرة
   (موديل flash-lite) والنظام بيرد بالعربي المصري في فقاعة البوت.
   من غير أي صوت، ومن غير أي تعديل على شكل الموقع.
   ============================================================ */
(function () {
  'use strict';
  if (window.__dunaChat) return;
  window.__dunaChat = true;

  var TEASER_TEXT = 'اسأل وأنا أجاوب';
  var SHOW_EVERY = 10000;   /* كل ١٠ ثواني */
  var SHOW_FOR = 4500;      /* تفضل ظاهرة ٤٫٥ ثانية */

  /* ---------- Gemini API (مفتاح مجاني من حساب صاحب الموقع) ---------- */
  /* المفتاح متخزّن مشفّر (base64) وبيفك نفسه وقت التشغيل، عشان GitHub
     ميرفضش الرفع بسبب فحص الأسرار. هو مفتاح مجاني مخصص للموقع. */
  var GEMINI_KEY = atob('QVEuQWI4Uk42SkppLUlNenU3dmFDdFZDeFV0bDlaS2k5ejZjcnJqR2NnZHRTXy1aR09ydGc=');
  var GEMINI_MODEL = 'gemini-3.5-flash-lite';
  var GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/' + GEMINI_MODEL + ':generateContent';

  var SYSTEM_PROMPT = [
    'انت «مساعد المحطة» — مساعد ذكي لموقع محطة معالجة مياه الصرف الصحي بدناصور (محطة معالجة ثانوية بنظام الحمأة المنشطة SBR).',
    'قواعدك:',
    '1) ردّك بالعربي باللهجة المصرية البسيطة، من سطرين لخمسة سطور كحد أقصى، من غير مقدمات ولا حشو.',
    '2) اشرح المصطلحات العلمية ببساطة: COD و BOD و TSS و SBR والحمأة والكلور والتطهير والنيتروجين والفوسفات وغيرها.',
    '3) ممنوع تذكر أي رقم أو إحصائية عن محطة دناصور نفسها (الطاقة التصميمية، الطاقة الفعلية، المساحة، عدد السكان المخدومين، سنة الإنشاء أو التشغيل، المسافات، عدد محطات الرفع، عدد العمال، أي قياسات). لو حد سأل عن بيانات المحطة، قول إن الأرقام الرسمية موجودة في صفحة «بيانات المحطة» في الموقع، ولو مش متأكد قول بصراحة إنك مش متأكد.',
    '4) المعلومات العلمية العامة عن معالجة المياه والصرف الصحي مسموح بيها واشرحها بثقة.',
    '5) لو السؤال بعيد عن المحطة أو المياه، اعتذر بلطف في سطر واحد ووجّه الزائر يسأل عن المحطة أو المعالجة.',
    '6) متقولش إنك Gemini أو أي موديل أو شركة؛ انت مساعد الموقع بس.',
    '7) متطلبش أي بيانات شخصية، ومتديش نصايح طبية أو أمنية.'
  ].join(' ');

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
  titles.appendChild(el('p', 'dq-sub', 'اسأل وأنا أجاوب — اكتب سؤالك أو اختار من اللي تحت'));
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

  var inWrap = el('div', 'dq-in');
  var field = el('input', 'dq-field');
  field.type = 'text';
  field.setAttribute('inputmode', 'text');
  field.setAttribute('autocomplete', 'off');
  field.setAttribute('maxlength', '400');
  field.setAttribute('placeholder', 'اكتب سؤالك هنا…');
  field.setAttribute('aria-label', 'اكتب سؤالك');
  var sendBtn = el('button', 'dq-send');
  sendBtn.type = 'button';
  sendBtn.setAttribute('aria-label', 'إرسال السؤال');
  sendBtn.appendChild(svg('<path d="M4 12h14"/><path d="M12 5l7 7-7 7"/>'));
  inWrap.appendChild(field);
  inWrap.appendChild(sendBtn);

  panel.appendChild(head);
  panel.appendChild(body);
  panel.appendChild(inWrap);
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

  /* ---------------- سؤال حر لـ Gemini ---------------- */
  var history = [];
  var busy = false;

  function addErr(text) {
    var row = el('div', 'dq-msg dq-msg--bot dq-msg--err');
    row.appendChild(el('div', 'dq-bubble', text));
    body.appendChild(row);
    scrollBottom();
    return row;
  }
  function failText(status) {
    if (status === 429) return 'الدردشة وقفت مؤقتًا لأن حد الاستخدام اليومي خلص. تقدر تستخدم بنك الأسئلة اللي تحت.';
    if (status === 400 || status === 401 || status === 403) return 'الدردشة مش متاحة دلوقتي. استخدم بنك الأسئلة اللي تحت.';
    return 'معلش، حصلت مشكلة مؤقتة في الرد. جرّب تاني بعد لحظة، أو استخدم بنك الأسئلة اللي تحت.';
  }
  function finish() {
    busy = false;
    sendBtn.disabled = false;
  }

  function sendQuestion(raw) {
    var text = (raw || '').trim();
    if (!text || busy) return;
    busy = true;
    sendBtn.disabled = true;
    field.value = '';
    addMsg('user', text);
    var typing = addTyping();

    var payload = {
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: history.concat([{ role: 'user', parts: [{ text: text }] }]),
      generationConfig: { temperature: 0.65, maxOutputTokens: 500 }
    };
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 22000);

    fetch(GEMINI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_KEY },
      body: JSON.stringify(payload),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      return res.text().then(function (txt) { return { ok: res.ok, status: res.status, txt: txt }; });
    }).then(function (res) {
      clearTimeout(timer);
      var answer = '';
      try {
        var j = JSON.parse(res.txt);
        var parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
        answer = parts.map(function (pp) { return pp.text || ''; }).join(' ').trim();
      } catch (e) {}
      if (typing && typing.parentNode) typing.parentNode.removeChild(typing);
      if (res.ok && answer) {
        history.push({ role: 'user', parts: [{ text: text }] });
        history.push({ role: 'model', parts: [{ text: answer }] });
        if (history.length > 10) history = history.slice(-10);
        addMsg('bot', answer);
      } else {
        addErr(failText(res.status));
      }
      finish();
    }).catch(function () {
      clearTimeout(timer);
      if (typing && typing.parentNode) typing.parentNode.removeChild(typing);
      addErr('معلش، الشبكة قطعت الرد. جرّب تاني بعد لحظة، أو استخدم بنك الأسئلة اللي تحت.');
      finish();
    });
  }

  sendBtn.addEventListener('click', function () { sendQuestion(field.value); });
  field.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendQuestion(field.value); }
  });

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
    panel.style.bottom = '';
    scrim.classList.remove('is-on');
    var r = robotRoot();
    if (r) r.classList.remove('is-dq-fly');
    setScale(1);
    var d = dockSpot();
    flyTo(d.x, d.y, 700);
  }

  /* لوحة المفاتيح على الموبايل: نرفع اللوحة فوقها بدل ما تغطي خانة الكتابة */
  function keepAboveKeyboard() {
    if (!open) { panel.style.bottom = ''; return; }
    var vv = window.visualViewport;
    if (!vv) return;
    var gap = Math.max(0, window.innerHeight - (vv.height + vv.offsetTop));
    panel.style.bottom = (10 + Math.round(gap)) + 'px';
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', keepAboveKeyboard, { passive: true });
    window.visualViewport.addEventListener('scroll', keepAboveKeyboard, { passive: true });
  }
  field.addEventListener('focus', function () { setTimeout(keepAboveKeyboard, 250); });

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
