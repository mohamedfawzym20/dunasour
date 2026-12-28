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
  var btn = document.getElementById('splash-enter');
  if (!robot) return;

  var TEXT = 'مرحبا، انا الروبوت المساعد، هكون معاك خطوه بخطوه في كل قسم ومرحله في الموقع، ولو احتاجت اي حاجه اضغط عليا وانا هساعدك';

  var timers = [];
  var bubble = null;
  var veil = null;
  var stopped = false;

  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function later(fn, ms) {
    var t = setTimeout(function () { if (!stopped) fn(); }, ms);
    timers.push(t);
    return t;
  }

  function clearIt() {
    stopped = true;
    for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
    timers.length = 0;
    root.classList.remove('si-big');
    root.classList.remove('si-armed');
    if (bubble && bubble.parentNode) bubble.parentNode.removeChild(bubble);
    if (veil && veil.parentNode) veil.parentNode.removeChild(veil);
    bubble = null;
    veil = null;
    robot.style.removeProperty('--si-scale');
    robot.style.removeProperty('--si-lift');
  }

  /* الدوس على «ادخل» في أي لحظة بيلغي الإنترو ويسيب الشاشة تخرج زي ما هي */
  if (btn) btn.addEventListener('click', function () { if (!stopped) clearIt(); }, true);
  document.addEventListener('keydown', function () { if (!stopped) clearIt(); }, true);

  function makeVeil() {
    var v = document.createElement('div');
    v.className = 'si-veil';
    v.setAttribute('aria-hidden', 'true');
    var holder = root.querySelector('.splash__in') || root;
    holder.appendChild(v);
    requestAnimationFrame(function () { v.classList.add('is-on'); });
    return v;
  }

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
    var btnRect = btn ? btn.getBoundingClientRect() : null;
    var limitBottom = btnRect && btnRect.top > 0 ? btnRect.top - 12 : vh - 130;

    bubble = makeBubble();
    var bh = bubble.getBoundingClientRect().height || 130;
    var gap = 12;
    var bubbleTop = Math.max(vh * 0.42, limitBottom - bh);
    bubble.style.top = Math.round(bubbleTop) + 'px';

    /* التكبير معقول: أقصى عرض للروبوت ٣٠٠px (أو ٧٤٪ من عرض الشاشة)
       عشان الصورة تفضل حادة على الموبايل ومتتكسرش */
    var target = Math.min(vw * 0.74, 300);
    var scale = Math.max(1.05, Math.min(2.1, target / r.width));
    var h2 = r.height * scale;
    var origin = r.top + r.height * 0.96;        /* نقطة التثبيت: تحت الروبوت */
    var bottomNow = origin + 0.04 * h2;          /* حد الروبوت من تحت بعد التكبير */
    var wantBottom = bubbleTop - gap;            /* نقف فوق الفقاعة */
    var lift = bottomNow - wantBottom;           /* موجب = يطلع لفوق */
    var maxLift = (origin - 0.96 * h2) - 10;     /* متطلعش برة الشاشة من فوق */
    if (lift > maxLift) lift = Math.max(0, maxLift);

    robot.style.setProperty('--si-scale', scale.toFixed(3));
    robot.style.setProperty('--si-lift', (-lift).toFixed(1) + 'px');

    root.classList.add('si-armed');
    veil = makeVeil();

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (!stopped) root.classList.add('si-big');
      });
    });

    later(function () { if (bubble) bubble.classList.add('is-on'); }, reduce ? 260 : 820);
    later(function () { if (bubble) bubble.classList.remove('is-on'); }, 5750);
    later(function () { root.classList.remove('si-big'); }, 6200);
    later(function () { if (veil) veil.classList.remove('is-on'); }, 6200);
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
      if (veil && veil.parentNode) veil.parentNode.removeChild(veil);
      veil = null;
    }, 7800);
  }

  /* بعد ما عناصر الشاشة تطلع (fade + rise) نبدأ */
  later(start, reduce ? 700 : 1150);
})();
