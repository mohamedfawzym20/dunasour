/* ============================================================
   افتتاحية بوابة المحطة — gate.js
   تتشغّل مرة واحدة لكل زائر (localStorage). لو الزائر شافها قبل
   كده، أو طالب تقليل الحركة، ما بتظهرش خالص والموقع بيفتح عادي.
   الحركة كلها في gate.css — الملف ده بس بيشغّلها وبيشيلها.
   بدون أي صوت.
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'duna_gate_v1';
  var docEl = document.documentElement;

  var seen = false;
  try { seen = localStorage.getItem(KEY) === '1'; } catch (e) { seen = false; }

  var reduce = false;
  try {
    reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (e) { reduce = false; }

  if (seen || reduce) {
    docEl.className += ' gate-off';
    return;
  }

  /* بنسجّلها فورًا: لو الزائر عمل refresh في نص الافتتاحية ما تتكررش */
  try { localStorage.setItem(KEY, '1'); } catch (e) {}

  docEl.className += ' gate-on';

  var root = null;
  var started = false;
  var done = false;
  var endTimer = 0;
  var goTimer = 0;
  var goOnce = false;

  function finish() {
    if (done) return;
    done = true;
    clearTimeout(endTimer);
    clearTimeout(goTimer);
    docEl.className = docEl.className
      .replace(/\s*gate-on\b/g, '')
      .replace(/\s*gi-go\b/g, '')
      .replace(/\s*gi-skip\b/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (root && root.parentNode) root.parentNode.removeChild(root);
    document.removeEventListener('pointerdown', skip, true);
    document.removeEventListener('keydown', onKey, true);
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
    endTimer = setTimeout(finish, 3100);
  }

  function start() {
    root = document.getElementById('gate-intro');
    if (!root) { finish(); return; }
    started = true;

    var img = new Image();
    img.onload = go;
    img.onerror = go;
    img.src = 'images/gate%20(3).webp';
    if (img.complete) go();
    goTimer = setTimeout(go, 900);

    root.addEventListener('click', function (e) {
      e.preventDefault();
      skip();
    }, false);
    document.addEventListener('pointerdown', skip, true);
    document.addEventListener('keydown', onKey, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
