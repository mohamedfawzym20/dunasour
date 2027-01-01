/* إنترو الروبوت على الصفحة الترحيبية (ملف مستقل تمامًا).
   وقت الإنترو: الرسالة القديمة وصورة البوابة يختفوا بنعومة، الروبوت يطير
   ويكبر، فقاعة الترحيب تظهر تحته، وبعدين كل حاجة ترجع زي الأصل.
   من غير أي صوت. لو الملف ده اتشال من index.html (سطر CSS وسطر JS)
   الشاشة بترجع زي ما كانت بالظبط. */
(function () {
  'use strict';
  var root = document.getElementById('splash');
  if (!root) return;
  var robot = root.querySelector('.splash__robot');
  var btn = document.getElementById('splash-enter');
  if (!robot) return;

  var TEXT = 'مرحبا، انا الروبوت المساعد، هكون معاك خطوه بخطوه في كل قسم ومرحله في الموقع، ولو احتاجت اي حاجه اضغط عليا وانا هساعدك';

  var timers = [];
  var bubble = null;
  var stopped = false;
  var faded = [];

  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function later(fn, ms) {
    var t = setTimeout(function () { if (!stopped) fn(); }, ms);
    timers.push(t);
    return t;
  }

  function fadeOut(el) {
    if (!el) return;
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.transition = 'opacity ' + (reduce ? '.25s' : '.5s') + ' ease';
    el.style.opacity = '0';
    faded.push(el);
  }

  function fadeIn(el) {
    if (!el) return;
    el.style.opacity = '1';
  }

  function cleanup() {
    stopped = true;
    for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
    timers.length = 0;
    root.classList.remove('si-big');
    root.classList.remove('si-armed');
    if (bubble && bubble.parentNode) bubble.parentNode.removeChild(bubble);
    bubble = null;
    for (var j = 0; j < faded.length; j++) {
      faded[j].style.opacity = '1';
      faded[j].style.transition = '';
    }
    faded.length = 0;
    robot.style.removeProperty('--si-scale');
    robot.style.removeProperty('--si-lift');
  }

  /* الدوس على «ادخل» في أي لحظة بيلغي الإنترو ويرجّع كل حاجة زي الأصل */
  if (btn) btn.addEventListener('click', function () { if (!stopped) cleanup(); }, true);
  document.addEventListener('keydown', function () { if (!stopped) cleanup(); }, true);

  function makeBubble() {
    var b = document.createElement('div');
    b.className = 'si-say';
    b.setAttribute('role', 'status');
    b.setAttribute('aria-live', 'polite');
    b.textContent = TEXT;
    root.appendChild(b);
    return b;
  }

  function start() {
    if (stopped) return;
    var r = robot.getBoundingClientRect();
    if (!r.width || !r.height) return;

    var vw = window.innerWidth;
    var vh = window.innerHeight;
    /* لو فيه خانة اسم الزائر، الفقاعة تفضل فوقها مش فوقها — عشان الخانة تبان */
    var limitEl = root.querySelector('.splash__name') || btn;
    var btnRect = limitEl ? limitEl.getBoundingClientRect() : null;
    var limitBottom = btnRect && btnRect.top > 0 ? btnRect.top - 12 : vh - 130;

    bubble = makeBubble();
    var bh = bubble.getBoundingClientRect().height || 130;
    var bubbleTop = Math.max(vh * 0.42, limitBottom - bh);
    bubble.style.top = Math.round(bubbleTop) + 'px';

    /* التكبير معقول: أقصى عرض للروبوت ٣٠٠px (أو ٧٤٪ من عرض الشاشة)
       عشان الصورة تفضل حادة على الموبايل ومتتكسرش */
    var target = Math.min(vw * 0.74, 300);
    var scale = Math.max(1.05, Math.min(2.1, target / r.width));
    var h2 = r.height * scale;
    var origin = r.top + r.height * 0.96;
    var bottomNow = origin + 0.04 * h2;
    var wantBottom = bubbleTop - 12;
    var lift = bottomNow - wantBottom;
    var maxLift = (origin - 0.96 * h2) - 10;
    if (lift > maxLift) lift = Math.max(0, maxLift);

    robot.style.setProperty('--si-scale', scale.toFixed(3));
    robot.style.setProperty('--si-lift', (-lift).toFixed(1) + 'px');

    root.classList.add('si-armed');

    /* الرسالة القديمة وصورة البوابة يختفوا عشان الشاشة تبقى للروبوت ورسالته */
    fadeOut(root.querySelector('.splash__eyebrow'));
    fadeOut(root.querySelector('.splash__msg'));
    fadeOut(root.querySelector('.splash__photo'));

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (!stopped) root.classList.add('si-big');
      });
    });

    later(function () { if (bubble) bubble.classList.add('is-on'); }, reduce ? 300 : 820);
    later(function () { if (bubble) bubble.classList.remove('is-on'); }, 5750);
    later(function () { root.classList.remove('si-big'); }, 6200);
    later(function () {
      /* الروبوت رجع مكانه: الرسالة القديمة والصورة يرجعوا زي الأصل */
      fadeIn(root.querySelector('.splash__eyebrow'));
      fadeIn(root.querySelector('.splash__msg'));
      fadeIn(root.querySelector('.splash__photo'));
    }, 6400);
    later(function () {
      if (bubble && bubble.parentNode) bubble.parentNode.removeChild(bubble);
      bubble = null;
    }, 6800);
    later(function () {
      root.classList.remove('si-armed');
      robot.style.removeProperty('--si-scale');
      robot.style.removeProperty('--si-lift');
    }, 7350);
    later(function () {
      for (var j = 0; j < faded.length; j++) faded[j].style.transition = '';
      faded.length = 0;
    }, 7900);
  }

  /* بعد ما عناصر الشاشة تطلع (fade + rise) نبدأ */
  later(start, reduce ? 700 : 1150);
})();
