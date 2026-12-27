/* ============================================================
   انقذ المحطة — rescue.js
   لعبة: الزائر مشغل المحطة، والروبوت بيسأله 10 أسئلة.
   كل الأسئلة بتيجي من questions.json (بنك قابل للزيادة).
   من غير أي صوت.
   ============================================================ */
(function () {
  'use strict';
  var host = document.getElementById('rescue');
  if (!host || window.__dunaRescue) return;
  window.__dunaRescue = true;

  var $ = function (id) { return document.getElementById(id); };
  var lead = $('r-lead');
  var robot = $('r-robot');
  var startScreen = $('r-start-screen');
  var quiz = $('r-quiz');
  var endScreen = $('r-end');
  var startBtn = $('r-start');
  var startSub = $('r-start-sub');
  var catEl = $('r-cat');
  var countEl = $('r-count');
  var fillEl = $('r-status-fill');
  var statusNum = $('r-status-num');
  var qEl = $('r-q');
  var optsEl = $('r-opts');
  var explainEl = $('r-explain');
  var nextBtn = $('r-next');
  var scoreEl = $('r-score');
  var endMsg = $('r-endmsg');
  var endState = $('r-endstate');
  var againBtn = $('r-again');

  var bank = [];
  var cfg = { questionsPerRound: 10, startStatus: 100, wrongPenalty: 12, greenAt: 70, yellowAt: 40, distribution: {} };
  var cats = {};
  var round = [], idx = 0, score = 0, status = 100, answered = false;

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function catLabel(q) {
    if (!q.cat) return '';
    return cats[q.cat] || q.cat;
  }
  function paintStatus() {
    var pct = Math.max(0, Math.min(100, status));
    fillEl.style.width = pct + '%';
    statusNum.textContent = pct + '%';
    fillEl.classList.toggle('is-warn', pct < cfg.greenAt && pct >= cfg.yellowAt);
    fillEl.classList.toggle('is-bad', pct < cfg.yellowAt);
  }
  function show(which) {
    startScreen.hidden = which !== 'start';
    quiz.hidden = which !== 'quiz';
    endScreen.hidden = which !== 'end';
  }

  /* ---------- بناء الجولة ---------- */
  function buildRound() {
    var per = Math.min(cfg.questionsPerRound, bank.length);
    var picked = [], used = [];
    var dist = cfg.distribution || {};
    Object.keys(dist).forEach(function (cat) {
      var need = parseInt(dist[cat], 10) || 0;
      if (need <= 0) return;
      var pool = shuffle(bank.filter(function (q) {
        return q.cat === cat && used.indexOf(q) === -1;
      }));
      pool.slice(0, need).forEach(function (q) { picked.push(q); used.push(q); });
    });
    if (picked.length < per) {
      var rest = shuffle(bank.filter(function (q) { return used.indexOf(q) === -1; }));
      picked = picked.concat(rest.slice(0, per - picked.length));
    }
    picked = shuffle(picked).slice(0, per);
    return picked.map(function (q) {
      var opts = (q.options || []).slice(0, 3);
      var correctIdx = typeof q.correct === 'number' ? q.correct : opts.indexOf(q.correct);
      if (correctIdx < 0 || correctIdx >= opts.length) correctIdx = 0;
      var pairs = opts.map(function (t, i) { return { t: t, ok: i === correctIdx }; });
      return { q: q, cat: catLabel(q), opts: shuffle(pairs), explain: q.explain || '' };
    });
  }

  function renderQuestion() {
    answered = false;
    var item = round[idx];
    catEl.textContent = item.cat;
    countEl.textContent = 'السؤال ' + (idx + 1) + ' من ' + round.length;
    qEl.textContent = item.q.q || item.q.question || '';
    explainEl.hidden = true;
    explainEl.textContent = '';
    nextBtn.hidden = true;
    optsEl.innerHTML = '';
    item.opts.forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'r-opt';
      b.textContent = o.t;
      b.addEventListener('click', function () { answer(b, o); });
      optsEl.appendChild(b);
    });
    paintStatus();
    quiz.classList.remove('r-screen');
    void quiz.offsetWidth;
    quiz.classList.add('r-screen');
  }

  function answer(btn, opt) {
    if (answered) return;
    answered = true;
    var item = round[idx];
    Array.prototype.forEach.call(optsEl.children, function (b, i) {
      b.disabled = true;
      var o = item.opts[i];
      if (o.ok) b.classList.add('is-correct');
      else if (b === btn) b.classList.add('is-wrong');
      else b.classList.add('is-dim');
    });
    if (opt.ok) {
      score++;
    } else {
      status = Math.max(0, status - cfg.wrongPenalty);
    }
    paintStatus();
    if (item.explain) {
      explainEl.textContent = item.explain;
      explainEl.hidden = false;
    }
    nextBtn.textContent = idx === round.length - 1 ? 'شوف النتيجة' : 'السؤال التالي';
    nextBtn.hidden = false;
  }

  function next() {
    if (idx < round.length - 1) {
      idx++;
      renderQuestion();
    } else {
      finish();
    }
  }

  function finish() {
    var msg;
    var pct = score / round.length;
    if (pct >= 0.9) msg = 'أنت خبير محطات، المحطة في أمان معاك.';
    else if (pct >= 0.7) msg = 'مشغل شاطر، المحطة نجت بس خلي بالك.';
    else if (pct >= 0.5) msg = 'المحطة تعبت معاك شوية، راجع وحاول تاني.';
    else msg = 'المحطة وقعت، بس متقلقش، العب تاني واتعلم.';
    scoreEl.textContent = score + ' من ' + round.length;
    endMsg.textContent = msg;
    endState.textContent = 'حالة المحطة النهائية: ' + Math.max(0, Math.min(100, status)) + '%';
    show('end');
    robot.classList.remove('is-happy');
    void robot.offsetWidth;
    robot.classList.add('is-happy');
  }

  function start() {
    round = buildRound();
    idx = 0; score = 0; status = cfg.startStatus;
    robot.classList.remove('is-happy');
    show('quiz');
    renderQuestion();
  }

  startBtn.addEventListener('click', start);
  nextBtn.addEventListener('click', next);
  againBtn.addEventListener('click', function () {
    robot.classList.remove('is-happy');
    show('start');
  });

  /* ---------- تحميل البنك ---------- */
  function closed(reason) {
    show('start');
    startScreen.innerHTML = '';
    var box = document.createElement('div');
    box.className = 'r-locked';
    var t = document.createElement('p');
    t.textContent = 'الأسئلة جاية قريب.';
    var s = document.createElement('p');
    s.textContent = reason || 'البنك لسه بيتجهّز، واللعبة هتفتح أول ما الأسئلة توصل.';
    box.appendChild(t); box.appendChild(s);
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'r-btn';
    b.disabled = true;
    b.textContent = 'ابدأ الطوارئ';
    box.appendChild(b);
    startScreen.appendChild(box);
  }

  fetch('questions.json?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      d = d || {};
      var s = d.settings || {};
      ['questionsPerRound', 'startStatus', 'wrongPenalty', 'greenAt', 'yellowAt'].forEach(function (k) {
        if (typeof s[k] === 'number') cfg[k] = s[k];
      });
      cats = d.categories || {};
      if (s.distribution && typeof s.distribution === 'object') cfg.distribution = s.distribution;
      bank = (d.questions || []).filter(function (q) {
        return q && (q.q || q.question) && (q.options || []).length >= 3;
      });
      if (lead && d.lead) lead.textContent = d.lead;
      if (!bank.length) { closed(d.emptyNote); return; }
      status = cfg.startStatus;
      paintStatus();
      if (startSub) startSub.textContent = 'الروبوت هيحطك في ' + Math.min(cfg.questionsPerRound, bank.length) + ' مواقف من المحطة، وانت تختار الصح.';
      show('start');
    })
    .catch(function () { closed('معلش، البنك مش متاح دلوقتي.'); });
})();
