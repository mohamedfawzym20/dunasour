/* ============================================================
   مشهد ترحيب الروبوت — welcome.js
   يظهر مرة واحدة لكل زائر (localStorage) قبل افتتاحية البوابة:
   الروبوت يطلع من تحت ويكبر في نص الشاشة مع مربع ترحيب، وبعد
   ثواني (أو لما الزائر يدوس «تخطي») بيطير لتحت ويختفي المشهد،
   وبعدها تبدأ افتتاحية البوابة عادي.
   من غير أي صوت.
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'duna_welcome_v1';
  var docEl = document.documentElement;

  var seen = false;
  try { seen = localStorage.getItem(KEY) === '1'; } catch (e) { seen = false; }
  if (seen) return;                      /* شافه قبل كده: البوابة بتشتغل عادي */

  /* البوابة بتقرأ العلم ده عشان تستنى المشهد يخلص */
  window.__dunaWelcome = true;
  /* وبنسيب بوابة الدخول مخفية لحد ما المشهد يخلص */
  docEl.className = (docEl.className + ' wc-active').replace(/\s+/g, ' ').trim();

  var reduce = false;
  try {
    reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (e) { reduce = false; }

  var root = null, done = false, tFly = 0, tEnd = 0;

  function finish() {
    if (done) return;
    done = true;
    clearTimeout(tFly);
    clearTimeout(tEnd);
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
    document.removeEventListener('keydown', onKey, true);
    window.__dunaWelcome = false;
    docEl.className = docEl.className.replace(/\s*wc-active\b/g, '').replace(/\s+/g, ' ').trim();
    var r = root;
    if (r) {
      r.className += ' wc-out';
      setTimeout(function () {
        if (r && r.parentNode) r.parentNode.removeChild(r);
      }, 460);
    }
    try {
      document.dispatchEvent(new CustomEvent('duna:welcome-done'));
    } catch (e) {
      var ev = document.createEvent('Event');
      ev.initEvent('duna:welcome-done', true, true);
      document.dispatchEvent(ev);
    }
  }

  function skip(e) {
    if (e && e.preventDefault) e.preventDefault();
    finish();
  }

  function onKey(e) {
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') skip();
  }

  function build() {
    root = document.createElement('div');
    root.id = 'wc-intro';
    root.className = reduce ? 'wc-on wc-static' : 'wc-on';
    root.setAttribute('role', 'presentation');

    var stage = document.createElement('div');
    stage.className = 'wc-stage';

    var bubble = document.createElement('p');
    bubble.className = 'wc-bubble';
    bubble.textContent = 'مرحبًا بكم في محطة معالجة دناصور';

    var bot = document.createElement('div');
    bot.className = 'wc-bot';
    var img = document.createElement('img');
    img.src = 'images/robot-intro%20(2).webp';
    img.alt = '';
    img.width = 300;
    img.height = 399;
    img.decoding = 'async';
    bot.appendChild(img);

    stage.appendChild(bubble);
    stage.appendChild(bot);

    var skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'wc-skip';
    skipBtn.textContent = 'تخطي';

    root.appendChild(stage);
    root.appendChild(skipBtn);
    document.body.appendChild(root);

    skipBtn.addEventListener('click', skip);
    root.addEventListener('click', skip);
    document.addEventListener('keydown', onKey, true);

    if (reduce) {
      tEnd = setTimeout(finish, 1900);
      return;
    }
    tFly = setTimeout(function () {
      if (bot) bot.className = 'wc-bot wc-fly';
    }, 2500);
    tEnd = setTimeout(finish, 3250);
  }

  /* شبكة أمان: مهما حصل المشهد بيتشال */
  setTimeout(function () { if (!done && root) finish(); }, 7000);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }
})();
