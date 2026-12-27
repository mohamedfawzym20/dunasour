/* ============================================================
   افتتاحية بوابة المحطة — gate.js
   تتشغّل مرة واحدة لكل زائر (localStorage). لو الزائر شافها قبل
   كده، ما بتظهرش خالص والموقع بيفتح عادي.
   لو المتصفح طالب تقليل الحركة، بتظهر نسخة ساكنة بسيطة (البوابة
   مقفولة والروبوت واقف) وبتتلاشى بعد ثانية ونص — من غير أي 3D.
   الحركة كلها في gate.css — الملف ده بس بيشغّلها وبيشيلها.
   بدون أي صوت.
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'duna_gate_v2';
  var docEl = document.documentElement;

  var seen = false;
  try { seen = localStorage.getItem(KEY) === '1'; } catch (e) { seen = false; }

  var reduce = false;
  try {
    reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (e) { reduce = false; }

  if (seen) {
    docEl.className += ' gate-off';
    return;
  }

  docEl.className += reduce ? ' gate-on gi-static' : ' gate-on';

  var root = null;
  var started = false;
  var done = false;
  var endTimer = 0;
  var goTimer = 0;
  var goOnce = false;
  var staticMode = reduce;

  function unlock() {
    docEl.className = docEl.className
      .replace(/\s*gate-on\b/g, '')
      .replace(/\s*gi-go\b/g, '')
      .replace(/\s*gi-skip\b/g, '')
      .replace(/\s*gi-static\b/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function finish() {
    if (done) return;
    done = true;
    clearTimeout(endTimer);
    clearTimeout(goTimer);
    unlock();
    if (root && root.parentNode) root.parentNode.removeChild(root);
    document.removeEventListener('pointerdown', skip, true);
    document.removeEventListener('keydown', onKey, true);
    /* العلامة بتتسجّل بعد ما الافتتاحية تخلص أو الزائر يتخطاها،
       مش أول ما الصفحة تفتح — كده أي خطأ في التحميل ما بيحرقش الفرصة. */
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
  }

  function skip() {
    if (done) return;
    if (!started) { finish(); return; }
    docEl.className += ' gi-skip';
    setTimeout(finish, 260);
  }

  function onKey(e) {
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') skip();
  }

  function go() {
    if (done || goOnce) return;
    goOnce = true;
    clearTimeout(goTimer);
    docEl.className += ' gi-go';
    endTimer = setTimeout(finish, staticMode ? 2100 : 3100);
  }

  function start() {
    root = document.getElementById('gate-intro');
    if (!root) { finish(); return; }
    started = true;

    if (staticMode) {
      /* نسخة ساكنة: مفيش انتظار لتحميل الصورة ولا حركة */
      go();
    } else {
      var img = new Image();
      img.onload = go;
      img.onerror = go;          /* لو الصورة فشلت، بنكمل بالخلفية الكحلي */
      img.src = 'images/gate%20(3).webp';
      if (img.complete) go();
      goTimer = setTimeout(go, 900);
    }

    root.addEventListener('click', function (e) {
      e.preventDefault();
      skip();
    }, false);
    document.addEventListener('pointerdown', skip, true);
    document.addEventListener('keydown', onKey, true);
  }

  function begin() {
    /* شبكة أمان: مهما حصل، الصفحة بترجع تفتح بعد 5 ثواني كحد أقصى */
    setTimeout(finish, 5200);
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', start);
    } else {
      start();
    }
  }

  /* لو مشهد ترحيب الروبوت شغال، البوابة بتستنى لما يخلص */
  if (window.__dunaWelcome) {
    var began = false;
    var kick = function () {
      if (began) return;
      began = true;
      begin();
    };
    document.addEventListener('duna:welcome-done', kick);
    setTimeout(kick, 6000);
  } else {
    begin();
  }
})();
