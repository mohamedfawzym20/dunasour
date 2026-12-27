/* ============================================================
   رحلة نقطة المياه — journey.js
   جولة تفاعلية: نقطة مياه + الروبوت بيتحركوا بين مراحل المحطة.
   المحتوى كله في journey.json. من غير أي صوت.
   ============================================================ */
(function () {
  'use strict';
  var host = document.getElementById('journey');
  if (!host || window.__dunaJourney) return;
  window.__dunaJourney = true;

  var lead = document.getElementById('j-lead');
  var card = document.getElementById('j-card');
  var progress = document.getElementById('j-progress');
  var count = document.getElementById('j-count');
  var bars = document.getElementById('j-bars');
  var scene = document.getElementById('j-scene');
  var img = document.getElementById('j-img');
  var svgBox = document.getElementById('j-svg');
  var drop = document.getElementById('j-drop');
  var robot = document.getElementById('j-robot');
  var say = document.getElementById('j-say');
  var bubbles = document.getElementById('j-bubbles');
  var nameEl = document.getElementById('j-name');
  var textEl = document.getElementById('j-text');
  var startBtn = document.getElementById('j-start');
  var prevBtn = document.getElementById('j-prev');
  var nextBtn = document.getElementById('j-next');

  var data = null, stages = [], i = 0, started = false;

  /* ---------- صوت الشرح ---------- */
  var audio = new Audio();
  audio.preload = 'none';
  var muted = false;
  try { muted = localStorage.getItem('dunaJourneyMute') === '1'; } catch (e) {}

  var actions = document.querySelector('.j-actions');
  var muteBtn = document.createElement('button');
  muteBtn.type = 'button';
  muteBtn.className = 'j-mute';
  muteBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M4 10v4h3l4 3V7L7 10H4z"/>' +
    '<path class="j-mute__on" d="M15.5 9.2a4 4 0 0 1 0 5.6"/><path class="j-mute__on" d="M17.8 6.9a7 7 0 0 1 0 10.2"/>' +
    '<path class="j-mute__off" d="M15.5 9.5l5 5"/><path class="j-mute__off" d="M20.5 9.5l-5 5"/>' +
    '</svg>';
  if (actions) actions.appendChild(muteBtn);

  function paintMute() {
    muteBtn.classList.toggle('is-off', muted);
    muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    muteBtn.setAttribute('aria-label', muted ? 'تشغيل صوت الشرح' : 'كتم صوت الشرح');
  }
  function playStage(k) {
    var st = stages[k];
    if (!st || !st.audio || muted) return;
    try {
      audio.pause();
      audio.src = st.audio;
      audio.load();
      var pr = audio.play();
      if (pr && pr.catch) pr.catch(function () {});
    } catch (e) {}
  }
  paintMute();
  muteBtn.addEventListener('click', function () {
    muted = !muted;
    try { localStorage.setItem('dunaJourneyMute', muted ? '1' : '0'); } catch (e) {}
    paintMute();
    if (muted) { try { audio.pause(); } catch (e) {} } else { playStage(i); }
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { try { audio.pause(); } catch (e) {} }
  });

  var CLEAN_SVG =
    '<defs><linearGradient id="jSky" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#0b2745"/><stop offset="1" stop-color="#061726"/></linearGradient>' +
    '<linearGradient id="jWater" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#7fe3ff"/><stop offset="1" stop-color="#1f8fd4"/></linearGradient></defs>' +
    '<rect width="400" height="240" fill="url(#jSky)"/>' +
    '<circle cx="330" cy="46" r="20" fill="#ffe9a8" opacity=".85"/>' +
    '<path d="M0 150c40-16 70 14 110 0s70-18 110-2 80 12 120-4 60 0 60 0v96H0z" fill="url(#jWater)" opacity=".9"/>' +
    '<path d="M0 170c46-14 76 12 118 0s74-16 116 0 78 10 118-4 48-2 48-2v76H0z" fill="#0d3f63" opacity=".55"/>' +
    '<g fill="#bff3ff"><circle cx="60" cy="150" r="3"/><circle cx="132" cy="140" r="2.4"/><circle cx="212" cy="148" r="3"/><circle cx="290" cy="138" r="2.2"/></g>' +
    '<g stroke="#8ef0ff" stroke-width="2" stroke-linecap="round" opacity=".7">' +
    '<path d="M96 196c14-6 28-6 42 0"/><path d="M180 206c16-7 32-7 48 0"/><path d="M268 198c12-5 24-5 36 0"/></g>';

  function setBubbles(on) {
    if (on && !bubbles.childNodes.length) {
      for (var k = 0; k < 12; k++) {
        var b = document.createElement('i');
        b.style.left = (8 + Math.random() * 84) + '%';
        b.style.animationDelay = (Math.random() * 3).toFixed(2) + 's';
        b.style.animationDuration = (2.6 + Math.random() * 1.8).toFixed(2) + 's';
        b.style.width = b.style.height = (6 + Math.random() * 7).toFixed(0) + 'px';
        bubbles.appendChild(b);
      }
    }
    bubbles.classList.toggle('is-on', !!on);
  }

  function showImage(st) {
    if (st.svg === 'clean') {
      if (!svgBox.innerHTML) svgBox.innerHTML = CLEAN_SVG;
      svgBox.hidden = false;
      img.classList.remove('is-in');
      return;
    }
    svgBox.hidden = true;
    if (st.img && img.getAttribute('src') !== st.img) {
      img.classList.remove('is-in');
      img.src = st.img;
      img.alt = st.title;
      if (img.complete) { img.classList.add('is-in'); }
      else { img.onload = function () { img.classList.add('is-in'); }; }
    } else {
      img.classList.add('is-in');
    }
  }

  function render(k, animate) {
    var st = stages[k];
    if (!st) return;
    i = k;
    drop.style.setProperty('--w', st.water);
    drop.style.left = st.x + '%';
    drop.style.top = st.y + '%';
    robot.style.left = 'calc(' + st.x + '% - 62px)';
    if (window.innerWidth >= 680) robot.style.left = 'calc(' + st.x + '% - 84px)';
    showImage(st);
    setBubbles(!!st.bubbles);
    nameEl.textContent = st.title;
    textEl.textContent = st.text;
    if (st.say) { say.textContent = st.say; say.classList.add('is-on'); }
    else { say.classList.remove('is-on'); }
    count.textContent = 'المرحلة ' + (k + 1) + ' من ' + stages.length;
    Array.prototype.forEach.call(bars.children, function (b, idx) {
      b.classList.toggle('is-on', idx <= k);
    });
    prevBtn.disabled = k === 0;
    nextBtn.textContent = k === stages.length - 1 ? 'خلصت الرحلة' : 'التالي';
    if (started) playStage(k);
    if (animate) {
      robot.classList.remove('is-happy');
      void robot.offsetWidth;
      if (k === stages.length - 1) robot.classList.add('is-happy');
    }
  }

  progress.style.display = 'none';

  function start() {
    started = true;
    progress.style.display = '';
    startBtn.hidden = true;
    progress.hidden = false;
    prevBtn.hidden = false;
    nextBtn.hidden = false;
    card.classList.add('is-started');
    render(0, true);
  }

  function go(step) {
    var k = i + step;
    if (k < 0) k = 0;
    if (k > stages.length - 1) k = stages.length - 1;
    render(k, true);
  }

  startBtn.addEventListener('click', start);
  prevBtn.addEventListener('click', function () { go(-1); });
  nextBtn.addEventListener('click', function () { go(1); });
  document.addEventListener('keydown', function (e) {
    if (!started) return;
    if (e.key === 'ArrowLeft') go(1);
    if (e.key === 'ArrowRight') go(-1);
  });
  window.addEventListener('resize', function () {
    if (started) render(i, false);
  }, { passive: true });

  fetch('journey.json?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      data = d || {};
      stages = data.stages || [];
      if (lead && data.lead) lead.textContent = data.lead;
      if (startBtn && data.startLabel) startBtn.textContent = data.startLabel;
      if (!stages.length) { host.hidden = true; return; }
      bars.innerHTML = '';
      stages.forEach(function () { bars.appendChild(document.createElement('span')).className = 'j-bar'; });
      /* الحالة الأولى قبل البدء: أول مرحلة ظاهرة بدون شريط تقدم */
      drop.style.setProperty('--w', stages[0].water);
      showImage(stages[0]);
      nameEl.textContent = data.title || 'رحلة نقطة المياه';
      textEl.textContent = 'دوس «' + (data.startLabel || 'ابدأ الرحلة') + '» وامشي مع الروبوت خطوة بخطوة.';
    })
    .catch(function () { host.hidden = true; });
})();
