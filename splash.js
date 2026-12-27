/* شاشة الترحيب: بتختفي بفيد ناعم لما الزائر يدوس «ادخل».
   من غير أي صوت، ومن غير أي حركة على صورة البوابة. */
(function () {
  'use strict';
  var root = document.getElementById('splash');
  if (!root) return;
  var docEl = document.documentElement;
  var btn = document.getElementById('splash-enter');
  var done = false;
  var KEY = 'dunaSplash';

  function seen() {
    try { return sessionStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }

  function remember() {
    try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
  }

  function fireDone() {
    try {
      document.dispatchEvent(new CustomEvent('duna:splash-done'));
    } catch (e) {
      var ev = document.createEvent('Event');
      ev.initEvent('duna:splash-done', true, true);
      document.dispatchEvent(ev);
    }
  }

  /* الزائر شاف الشاشة قبل كده في نفس الجلسة: تتشال فورًا والصفحة تفتح */
  function skip() {
    done = true;
    if (root && root.parentNode) root.parentNode.removeChild(root);
    unlock();
    setTimeout(fireDone, 0);
  }

  if (!root || seen()) { skip(); return; }

  function unlock() {
    docEl.className = docEl.className.replace(/\s*splash-on\b/g, '').replace(/\s+/g, ' ').trim();
  }

  function enter() {
    if (done) return;
    done = true;
    remember();
    /* ١) الروبوت يطير لفوق ويصغر  ٢) الشاشة تفيد والصفحة تدخل معاها */
    root.className += ' is-leaving';
    setTimeout(function () {
      root.className += ' is-out';
      unlock();
    }, 560);
    setTimeout(function () {
      if (root && root.parentNode) root.parentNode.removeChild(root);
    }, 960);
    fireDone();
    if (btn && btn.blur) btn.blur();
  }

  if (btn) {
    btn.addEventListener('click', enter);
    try { btn.focus({ preventScroll: true }); } catch (e) { try { btn.focus(); } catch (e2) {} }
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar' || e.key === 'Escape') enter();
  }, true);
})();
