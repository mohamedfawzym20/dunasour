/* ============================================================
   محاكي دورة SBR — sim.js
   حوض من الجنب بيمشي بالمراحل: ملء / تهوية / ترسيب / سحب / خمول
   الدورة الكاملة بتخلص في حوالي 30 ثانية مهما كانت الأزمنة
   ============================================================ */
(function () {
  'use strict';
  var root = document.getElementById('sim');
  if (!root || window.__dunaSim) return;
  window.__dunaSim = true;

  function $(s) { return root.querySelector(s); }
  var phaseEl = $('#sim-phase'), clockEl = $('#sim-clock'), stepsEl = $('#sim-steps');
  var water = $('#sim-water'), sludge = $('#sim-sludge'), mix = $('#sim-mix');
  var bubbles = $('#sim-bubbles'), dec = $('#sim-decanter');
  var pipeIn = $('#sim-in'), pipeOut = $('#sim-out');
  var sayEl = $('#sim-say');
  var aerIn = $('#sim-aer'), setIn = $('#sim-set'), spdIn = $('#sim-spd');
  var aerVal = $('#sim-aer-v'), setVal = $('#sim-set-v'), spdVal = $('#sim-spd-v');
  var runBtn = $('#sim-run'), resetBtn = $('#sim-reset'), result = $('#sim-result');
  var hint = $('#sim-hint');

  var PHASES = [
    { name: 'ملء', frac: 0.16, say: 'المياه داخلة والحوض بيتملى شوية بشوية' },
    { name: 'تهوية', frac: 0.34, say: 'الفقاعات شغالة والبكتيريا بتأكسد الأمونيا والمواد العضوية' },
    { name: 'ترسيب', frac: 0.24, say: 'الفقاعات وقفت، والحمأة بتنزل وتتجمع في القاع والمياه فوقها بتصفى' },
    { name: 'سحب', frac: 0.20, say: 'جهاز السحب بينزل على المياه الصافية والمياه الخارجة بتطلع' },
    { name: 'خمول', frac: 0.06, say: 'الحوض هادي ومستني الدورة اللي بعدها' }
  ];
  var DUR = 30000;
  var DEFAULTS = { aer: 120, set: 45, spd: 2 };
  var SPEEDS = { 1: 'بطيئة', 2: 'متوسطة', 3: 'سريعة' };

  var steps = [];
  PHASES.forEach(function (ph, i) {
    var li = document.createElement('li');
    li.textContent = ph.name;
    stepsEl.appendChild(li);
    steps.push(li);
  });

  /* فقاعات الديفيوزرات */
  for (var b = 0; b < 14; b++) {
    var s = document.createElement('span');
    s.style.left = (8 + Math.random() * 84) + '%';
    s.style.animationDelay = (Math.random() * 1.5).toFixed(2) + 's';
    s.style.animationDuration = (1.2 + Math.random() * 0.9).toFixed(2) + 's';
    bubbles.appendChild(s);
  }

  var vals = { aer: DEFAULTS.aer, set: DEFAULTS.set, spd: DEFAULTS.spd };
  var raf = 0, t0 = 0, running = false;

  /* ---------- أصوات مراحل المحاكي ---------- */
  var SND = {
    fill: 'audio/sbr2-fill.ogg',
    aeration: 'audio/sbr-aeration.ogg',
    outflow: 'audio/sbr2-outflow.ogg'
  };
  var sounds = {};
  var curSound = '';
  function soundFor(name) {
    if (name === 'ملء') return 'fill';
    if (name === 'تهوية') return 'aeration';
    if (name === 'سحب') return 'outflow';
    return '';
  }
  function stopSound() {
    for (var k in sounds) {
      if (!Object.prototype.hasOwnProperty.call(sounds, k)) continue;
      try { sounds[k].pause(); sounds[k].currentTime = 0; } catch (e) {}
    }
    curSound = '';
  }
  function getAudio(key) {
    var a = sounds[key];
    if (a) return a;
    try { a = new Audio(SND[key]); } catch (e) { return null; }
    a.loop = true;
    a.preload = 'auto';
    a.volume = 0.7;
    sounds[key] = a;
    return a;
  }
  /* نحمّل التلاتة بدري عشان الصوت يبدأ في أول لحظة في المرحلة بدون تأخير */
  function primeSounds() {
    getAudio('fill'); getAudio('aeration'); getAudio('outflow');
  }
  function playSound(key) {
    if (!key || curSound === key) return;
    stopSound();
    var a = getAudio(key);
    if (!a) return;
    curSound = key;
    try {
      a.currentTime = 0;
      var pr = a.play();
      if (pr && pr.catch) pr.catch(function () {});
    } catch (e) {}
  }
  function syncSound(name) {
    if (!running) { stopSound(); return; }
    var k = soundFor(name);
    /* المراحل اللي من غير صوت (ترسيب وخمول) لازم تسكت الصوت اللي قبلها فورًا */
    if (!k) { stopSound(); return; }
    playSound(k);
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function showClock(ms) {
    var sec = Math.min(DUR, Math.max(0, ms)) / 1000;
    clockEl.textContent = '00:' + pad(Math.floor(sec));
  }

  /* ---------- تلميح «انزل تحت» ---------- */
  var hintTimer = 0;
  var io = null;
  function hideHint() {
    if (!hint || hint.hidden) return;
    hint.classList.add('is-off');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(function () {
      hint.hidden = true;
      hint.classList.remove('is-off');
    }, 300);
  }
  function showHint() {
    if (!hint) return;
    clearTimeout(hintTimer);
    hint.classList.remove('is-off');
    hint.hidden = false;
  }
  if (hint && result && window.IntersectionObserver) {
    io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) hideHint();
      }
    }, { threshold: 0.15 });
    io.observe(result);
  }
  if (hint) {
    hint.addEventListener('click', function () {
      hideHint();
      if (result && result.scrollIntoView) {
        try { result.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        catch (e) { result.scrollIntoView(); }
      }
    });
  }

  function paint(pi, p) {
    var level = 0.18, sl = 0.06, mx = 0.55, bub = 0, din = 0, dout = 0, decTop = 0.18;
    var ph = PHASES[pi].name;
    syncSound(ph);

    if (ph === 'ملء') {
      level = 0.18 + 0.64 * p; sl = 0.05 + 0.09 * p; mx = 0.6; din = 1;
    } else if (ph === 'تهوية') {
      level = 0.82; sl = 0.14; mx = 0.92; bub = 1;
    } else if (ph === 'ترسيب') {
      level = 0.82; sl = 0.14 + 0.20 * p; mx = 0.92 * (1 - p); bub = p < 0.12 ? 1 - p / 0.12 : 0;
    } else if (ph === 'سحب') {
      level = 0.82 - 0.30 * p; sl = 0.34; mx = 0; dout = 1;
    } else {
      level = 0.52; sl = 0.34; mx = 0;
    }

    water.style.height = (level * 100).toFixed(2) + '%';
    mix.style.height = (level * 100).toFixed(2) + '%';
    sludge.style.height = (sl * 100).toFixed(2) + '%';
    mix.style.opacity = mx.toFixed(2);
    bubbles.style.opacity = bub ? '1' : '0';
    dec.style.bottom = (level * 100 + 1.2).toFixed(2) + '%';
    pipeIn.classList.toggle('is-on', !!din);
    pipeOut.classList.toggle('is-on', !!dout);

    var dirty = (vals.set < 25 || vals.spd === 3);
    pipeOut.classList.toggle('is-dirty', !!dout && dirty);

    if (phaseEl.textContent !== PHASES[pi].name) {
      phaseEl.textContent = PHASES[pi].name;
      sayEl.textContent = PHASES[pi].say;
    }
    for (var i = 0; i < steps.length; i++) {
      steps[i].classList.toggle('is-on', i === pi);
      steps[i].classList.toggle('is-done', i < pi);
    }
  }

  function tick(now) {
    if (!t0) t0 = now;
    var el = now - t0;
    var total = 0, pi = 0, p = 0;
    for (var i = 0; i < PHASES.length; i++) {
      var span = PHASES[i].frac * DUR;
      if (el < total + span || i === PHASES.length - 1) {
        pi = i;
        p = Math.min(1, (el - total) / span);
        break;
      }
      total += span;
    }
    paint(pi, p);
    showClock(el);
    if (el < DUR) {
      raf = requestAnimationFrame(tick);
    } else {
      finish();
    }
  }

  /* ---------- نتيجة الدورة ---------- */
  function verdict(aer, setMin, spd) {
    var rows = [], notes = [], warn = '';

    var clarity;
    if (setMin < 25) clarity = { tone: 'bad', v: 'صفاء وحش' };
    else if (setMin <= 60) clarity = { tone: 'good', v: 'صفاء جيد' };
    else { clarity = { tone: 'good', v: 'صفاء جيد' }; warn = 'ترسيب طويل بيضيع وقت الدورة وبيقلل تصرف المحطة'; }
    if (spd === 3) clarity = (clarity.tone === 'good') ? { tone: 'warn', v: 'الصفاء قل' } : clarity;

    var am;
    if (aer < 60) am = { tone: 'bad', v: 'أمونيا عالية' };
    else am = { tone: 'good', v: 'أمونيا جيدة' };
    if (aer > 180) warn = warn ? warn + ' — تهوية زيادة عن اللازم، هدر كهرباء وممكن تفتت الحمأة' : 'تهوية زيادة عن اللازم، هدر كهرباء وممكن تفتت الحمأة';

    var sl;
    if (setMin < 25 || spd === 3) sl = { tone: 'bad', v: 'حمأة بتطلع مع المياه' };
    else if (aer > 180) sl = { tone: 'warn', v: 'ممكن تفتت الحمأة' };
    else sl = { tone: 'good', v: 'حمأة مستقرة' };

    if (aer < 60) notes.push('التهوية قصيرة، البكتيريا ملحقتش تأكسد الأمونيا والمواد العضوية');
    if (setMin < 25) notes.push('الترسيب قصير، الحمأة ملحقتش تنزل');
    if (spd === 3) notes.push('السحب السريع عمل دوامات وسحب حمأة');
    if (aer > 180) notes.push('تهوية زيادة عن اللازم، هدر كهرباء وممكن تفتت الحمأة');
    if (setMin > 60) notes.push('ترسيب طويل بيضيع وقت الدورة وبيقلل تصرف المحطة');

    rows.push({ t: 'صفاء المياه الخارجة', tone: clarity.tone, v: clarity.v });
    rows.push({ t: 'الأمونيا', tone: am.tone, v: am.v });
    rows.push({ t: 'حالة الحمأة', tone: sl.tone, v: sl.v });

    return {
      rows: rows,
      warn: warn,
      verdict: notes.length ? notes.join(' — ') : 'دورة مظبوطة، مياه صافية وأمونيا منخفضة وحمأة مستقرة',
      allGood: !notes.length
    };
  }

  function finish() {
    running = false;
    stopSound();
    cancelAnimationFrame(raf);
    raf = 0;
    showClock(DUR);
    runBtn.disabled = false;
    runBtn.textContent = 'شغل الدورة تاني';

    var r = verdict(vals.aer, vals.set, vals.spd);
    var html = '<p class="sim-result__h">نتيجة الدورة</p>';
    r.rows.forEach(function (row) {
      html += '<div class="sim-row is-' + row.tone + '">' +
        '<p class="sim-row__t">' + row.t + '</p>' +
        '<p class="sim-row__v">' + row.v + '</p></div>';
    });
    html += '<p class="sim-verdict"><b>الروبوت بيقول:</b> ' + r.verdict + '</p>';
    if (r.warn) html += '<p class="sim-warnline">⚠ ' + r.warn + '</p>';
    html += '<p class="sim-warnbox">النتيجة دي تعليمية بأزمنة عامة، ومش حكم على تشغيل أي محطة حقيقية، لأن الحكم الصح بيتوقف على حجم الحوض وعمقه والحمل وحالة المياه الخام الداخلة للحوض.</p>';
    result.innerHTML = html;
    result.hidden = false;
    var inView = result.getBoundingClientRect().top < (window.innerHeight - 40);
    if (inView) hideHint(); else showHint();
    sayEl.textContent = r.allGood
      ? 'دورة مظبوطة، مياه صافية وأمونيا منخفضة وحمأة مستقرة'
      : 'شوف النتيجة تحت، في حاجة محتاجة تظبيط';
  }

  function run() {
    if (running) return;
    running = true;
    primeSounds();
    hideHint();
    result.hidden = true;
    result.innerHTML = '';
    runBtn.disabled = true;
    runBtn.textContent = 'الدورة شغالة…';
    t0 = 0;
    showClock(0);
    paint(0, 0);
    raf = requestAnimationFrame(tick);
  }

  function syncLabels() {
    vals.aer = +aerIn.value;
    vals.set = +setIn.value;
    vals.spd = +spdIn.value;
    aerVal.textContent = vals.aer + ' دقيقة';
    setVal.textContent = vals.set + ' دقيقة';
    spdVal.textContent = SPEEDS[vals.spd];
  }

  aerIn.addEventListener('input', syncLabels);
  setIn.addEventListener('input', syncLabels);
  spdIn.addEventListener('input', syncLabels);
  runBtn.addEventListener('click', run);
  resetBtn.addEventListener('click', function () {
    aerIn.value = DEFAULTS.aer;
    setIn.value = DEFAULTS.set;
    spdIn.value = DEFAULTS.spd;
    syncLabels();
    cancelAnimationFrame(raf);
    running = false;
    stopSound();
    raf = 0;
    runBtn.disabled = false;
    runBtn.textContent = 'شغل الدورة';
    hideHint();
    result.hidden = true;
    result.innerHTML = '';
    phaseEl.textContent = 'ملء';
    sayEl.textContent = PHASES[0].say;
    showClock(0);
    paint(0, 0);
  });

  syncLabels();
  showClock(0);
  paint(0, 0);
})();
