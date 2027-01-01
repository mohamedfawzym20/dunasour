/* شاشة الترحيب: بتختفي بفيد ناعم لما الزائر يدوس «ادخل».
   من غير أي صوت، ومن غير أي حركة على صورة البوابة. */
(function () {
  'use strict';
  var root = document.getElementById('splash');
  if (!root) return;
  var docEl = document.documentElement;
  var btn = document.getElementById('splash-enter');
  var nameField = document.getElementById('splash-name');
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

  /* اسم الزائر اختياري: لو كتبه بنحفظه ونبعته مع الزيارة، ولو سيبه فاضي بيدخل عادي */
  function visitorName() {
    if (!nameField) return '';
    return String(nameField.value || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  }

  function keepVisitorName() {
    var name = visitorName();
    if (!name) return;
    try { localStorage.setItem('duna-visitor-name', name); } catch (e) {}
    if (typeof window.__dunaSetVisitorName === 'function') {
      try { window.__dunaSetVisitorName(name); } catch (e) {}
    }
  }

  function enter() {
    if (done) return;
    done = true;
    keepVisitorName();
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
    /* الكتابة في خانة الاسم ملهاش علاقة بالدخول — إلا Enter اللي بيدخل */
    var target = e.target;
    if (target && target.id === 'splash-name') {
      if (e.key === 'Enter') {
        e.preventDefault();
        enter();
      }
      return;
    }
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar' || e.key === 'Escape') enter();
  }, true);
})();
