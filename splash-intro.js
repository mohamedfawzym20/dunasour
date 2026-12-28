/* إنترو الروبوت على الصفحة الترحيبية (ملف مستقل تمامًا).
   الروبوت بيطير ويبقى كبير، رسالة الترحيب تظهر تحته، تستنى شوية،
   وبعدين يرجع يطير وينزل يقف قدام البوابة تاني. من غير أي صوت.
   لو الملف ده اتشال من index.html (سطر الـ CSS وسطر الـ JS) الشاشة
   بترجع زي ما كانت بالظبط. */
(function () {
  'use strict';
  var root = document.getElementById('splash');
  if (!root) return;
  var robot = root.querySelector('.splash__robot');
  if (!robot) return;

  var TEXT = 'مرحبا، انا الروبوت المساعد، هكون معاك خطوه بخطوه في كل قسم ومرحله في الموقع، ولو احتاجت اي حاجه اضغط عليا وانا هساعدك';

  var timers = [];
  var bubble = null;
  var stopped = false;
  var armed = false;

  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function later(fn, ms) {
    var t = setTimeout(function () { if (!stopped) fn(); }, ms);
    timers.push(t);
    return t;
  }

  function stop() {
    if (stopped) return;
    stopped = true;
    for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
    timers.length = 0;
    root.classList.remove('si-big');
    root.classList.remove('si-armed');
    if (bubble && bubble.parentNode) bubble.parentNode.removeChild(bubble);
    bubble = null;
  }

  /* الدوس على «ادخل» في أي لحظة بيلغي الإنترو ويسيب الشاشة تخرج زي ما هي */
  var btn = document.getElementById('splash-enter');
  if (btn) btn.addEventListener('click', stop, true);
  document.addEventListener('keydown', stop, true);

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

    /* التكبير معقول: أقصى عرض للروبوت ٣٠٠px (أو ٧٤٪ من عرض الشاشة)
       عشان الصورة تفضل حادة على الموبايل ومتتكسرش */
    var target = Math.min(vw * 0.74, 300);
    var scale = target / r.width;
    scale = Math.max(1.05, Math.min(2.1, scale));

    var origin = r.top + r.height * 0.96;      /* نقطة التثبيت (تحت الروبوت) */
    var h2 = r.height * scale;
    var centerY = vh * 0.42;                    /* مكان نص الروبوت الكبير */
    var lift = (origin - h2 / 2) - centerY;     /* موجب = يطلع لفوق */

    robot.style.setProperty('--si-scale', scale.toFixed(3));
    robot.style.setProperty('--si-lift', (-lift).toFixed(1) + 'px');

    armed = true;
    root.classList.add('si-armed');

    /* أول فريم بعد ما الـ transition يتقري، بعدها نكبر */
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (stopped) return;
        root.classList.add('si-big');
      });
    });

    var bottomAfter = origin + 0.04 * h2 - lift;   /* حد الروبوت الكبير من تحت */
    bubble = makeBubble();
    var top = bottomAfter + 14;
    var maxTop = vh - 24 - 170;
    if (top > maxTop) top = Math.max(vh * 0.5, maxTop);
    bubble.style.top = top.toFixed(0) + 'px';

    later(function () { if (bubble) bubble.classList.add('is-on'); }, reduce ? 260 : 820);
    later(function () { if (bubble) bubble.classList.remove('is-on'); }, 5700);
    later(function () {
      root.classList.remove('si-big');
      robot.style.removeProperty('--si-lift');
    }, 6150);
    later(function () {
      if (bubble && bubble.parentNode) bubble.parentNode.removeChild(bubble);
      bubble = null;
    }, 6750);
    later(function () {
      root.classList.remove('si-armed');
      robot.style.removeProperty('--si-scale');
      armed = false;
    }, 7300);
  }

  /* بعد ما عناصر الشاشة تطلع (fade + rise) نبدأ */
  later(start, reduce ? 700 : 1150);
})();
