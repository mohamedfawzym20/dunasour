/* ============================================================
   زوّم جوه الحمأة — sludgezoom.js
   منزلق تكبير من 1 لـ 1000 مرة، خمس مستويات، انتقال زووم ناعم.
   كل الرسم SVG متولد جوه الكود. مفيش صور خارجية ومفيش أي صوت.
   ============================================================ */
(function () {
  'use strict';

  var sec = document.getElementById('sludgezoom');
  if (!sec || window.__dunaZoom) return;
  window.__dunaZoom = true;

  var STOPS = [
    {
      p: 0, z: 1, name: 'الحوض',
      say: 'ده الحوض اللي شايفه بعينك، بس الشغل الحقيقي بيحصل في اللي مش شايفه، زوّم وادخل جوه.'
    },
    {
      p: 250, z: 10, name: 'المخبار',
      say: 'الحمأة اللي استقرت تحت دي مش طين، دي مدينة كاملة عايشة، زوّم أكتر وشوف سكانها.'
    },
    {
      p: 500, z: 100, name: 'كتلة الحمأة',
      say: 'دي كتلة حمأة واحدة، ملايين البكتيريا لازقة في بعض، وكل ما الكتلة كانت متماسكة وتقيلة ترسيبها يبقى أحسن والمياه تخرج أصفي.'
    },
    {
      p: 750, z: 400, name: 'البكتيريا',
      say: 'دول العمال الحقيقيين في المحطة، بياكلوا الملوثات وبيحولوا الأمونيا، وشغلتنا احنا نأكلهم ونديهم هوا ونحافظ عليهم.'
    },
    {
      p: 1000, z: 1000, name: 'علامة الصحة',
      say: 'ودول علامة الصحة، لو شفناهم تحت الميكروسكوب نعرف إن الحمأة مستقرة والمياه هتخرج صافية.'
    }
  ];

  /* ---------------- الرسومات ---------------- */
  function svg(inner, extra) {
    return '<svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' +
      (extra || '') + inner + '</svg>';
  }

  var DEFS = '<defs>' +
    '<linearGradient id="zw1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9c7a54"/><stop offset="1" stop-color="#6b4c30"/></linearGradient>' +
    '<linearGradient id="zw2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dff1fa"/><stop offset="1" stop-color="#a8d3e8"/></linearGradient>' +
    '<radialGradient id="zfloc" cx="42%" cy="34%" r="72%"><stop offset="0" stop-color="#8a6340"/><stop offset=".62" stop-color="#5f4128"/><stop offset="1" stop-color="#3d2a1a"/></radialGradient>' +
    '<linearGradient id="zfluid" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#173c4e"/><stop offset="1" stop-color="#0c2230"/></linearGradient>' +
    '<linearGradient id="zclear" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaf9ff"/><stop offset="1" stop-color="#bfe6f4"/></linearGradient>' +
    '</defs>';

  /* 1) الحوض — منظر من فوق */
  var L1 = svg(
    '<rect width="1000" height="1000" fill="url(#zw1)"/>' +
    '<rect x="0" y="0" width="1000" height="1000" fill="none" stroke="#cfc9bd" stroke-width="70" opacity=".95"/>' +
    '<rect x="46" y="46" width="908" height="908" fill="none" stroke="#9d968a" stroke-width="12"/>' +
    '<ellipse cx="470" cy="360" rx="250" ry="110" fill="#ffffff" opacity=".07"/>' +
    '<g fill="#ffffff">' +
    '<circle class="zbub" cx="250" cy="620" r="15" style="animation-delay:0s"/>' +
    '<circle class="zbub" cx="330" cy="700" r="10" style="animation-delay:.7s"/>' +
    '<circle class="zbub" cx="420" cy="640" r="18" style="animation-delay:1.3s"/>' +
    '<circle class="zbub" cx="520" cy="710" r="12" style="animation-delay:.35s"/>' +
    '<circle class="zbub" cx="610" cy="620" r="16" style="animation-delay:1.8s"/>' +
    '<circle class="zbub" cx="700" cy="700" r="11" style="animation-delay:1.05s"/>' +
    '<circle class="zbub" cx="790" cy="640" r="14" style="animation-delay:2.4s"/>' +
    '<circle class="zbub" cx="300" cy="420" r="12" style="animation-delay:2.9s"/>' +
    '<circle class="zbub" cx="480" cy="430" r="9" style="animation-delay:1.6s"/>' +
    '<circle class="zbub" cx="660" cy="440" r="13" style="animation-delay:2.1s"/>' +
    '<circle class="zbub" cx="760" cy="470" r="8" style="animation-delay:.9s"/>' +
    '<circle class="zbub" cx="380" cy="520" r="10" style="animation-delay:3.2s"/>' +
    '</g>' +
    '<rect x="40" y="430" width="90" height="150" rx="10" fill="#7d858f" stroke="#5c646d" stroke-width="6"/>' +
    '<rect x="40" y="430" width="90" height="26" fill="#98a1ab"/>' +
    '<rect x="70" y="470" width="880" height="30" rx="8" fill="#8e959e" stroke="#636a73" stroke-width="5"/>' +
    '<g stroke="#c8d0d8" stroke-width="6"><path d="M120 430v40M300 430v40M480 430v40M660 430v40M840 430v40"/></g>' +
    '<g stroke="#7a828c" stroke-width="5" opacity=".85"><path d="M120 412h760"/></g>' +
    '<circle cx="880" cy="470" r="26" fill="#6f777f" opacity=".6"/>'
  );

  /* 2) المخبار المدرج */
  var L2 = svg(
    '<rect width="1000" height="1000" fill="#0e2a3b"/>' +
    '<g opacity=".16" fill="#7fb8d4">' +
    '<rect x="60" y="180" width="200" height="150" rx="14"/>' +
    '<rect x="740" y="230" width="190" height="130" rx="14"/>' +
    '<circle cx="180" cy="640" r="90"/><circle cx="820" cy="700" r="70"/>' +
    '<rect x="90" y="780" width="240" height="120" rx="14"/>' +
    '</g>' +
    '<rect x="330" y="90" width="340" height="820" rx="30" fill="#dff0f8" opacity=".16" stroke="#bfe0f0" stroke-width="8"/>' +
    '<path d="M352 470h296v392a24 24 0 0 1-24 24H376a24 24 0 0 1-24-24z" fill="url(#zw1)" opacity=".95"/>' +
    '<path d="M352 460c40-16 76 12 118-2s84 14 122 2 56 6 56 6v34H352z" fill="#7d5836"/>' +
    '<rect x="352" y="150" width="296" height="310" fill="#cfe9f6" opacity=".35"/>' +
    '<g stroke="#eaf7ff" stroke-width="5" opacity=".8">' +
    '<path d="M620 220h40M620 290h40M620 360h40M620 430h40M620 500h40M620 570h40M620 640h40M620 710h40M620 780h40"/>' +
    '<path d="M660 220h16M660 360h16M660 500h16M660 640h16M660 780h16"/>' +
    '</g>' +
    '<g fill="#e8d6b8" opacity=".9">' +
    '<circle class="zfall" cx="430" cy="330" r="7" style="animation-delay:0s"/>' +
    '<circle class="zfall" cx="500" cy="300" r="5" style="animation-delay:1.2s"/>' +
    '<circle class="zfall" cx="570" cy="360" r="6" style="animation-delay:2.3s"/>' +
    '<circle class="zfall" cx="460" cy="380" r="4" style="animation-delay:3.1s"/>' +
    '<circle class="zfall" cx="540" cy="420" r="7" style="animation-delay:4s"/>' +
    '</g>' +
    '<ellipse cx="500" cy="210" rx="140" ry="26" fill="#ffffff" opacity=".14"/>'
  );

  /* 3) كتلة الحمأة */
  var L3 = svg(
    '<rect width="1000" height="1000" fill="#0d2230"/>' +
    '<rect width="1000" height="1000" fill="url(#zfluid)" opacity=".65"/>' +
    '<g class="zspin">' +
    '<path d="M500 170c120-24 236 44 268 158 34 122-26 236-118 300-96 66-236 66-330-6C222 552 178 430 224 322 266 222 384 194 500 170z" fill="url(#zfloc)" stroke="#2f2013" stroke-width="10"/>' +
    '<g fill="#2f2013" opacity=".22">' +
    '<circle cx="400" cy="330" r="26"/><circle cx="470" cy="300" r="18"/><circle cx="560" cy="330" r="30"/>' +
    '<circle cx="620" cy="410" r="22"/><circle cx="380" cy="430" r="20"/><circle cx="450" cy="470" r="28"/>' +
    '<circle cx="540" cy="480" r="16"/><circle cx="610" cy="530" r="24"/><circle cx="420" cy="560" r="18"/>' +
    '<circle cx="500" cy="590" r="26"/><circle cx="340" cy="370" r="14"/><circle cx="650" cy="330" r="14"/>' +
    '</g>' +
    '<g fill="#8a6340" opacity=".3">' +
    '<circle cx="430" cy="390" r="12"/><circle cx="520" cy="360" r="10"/><circle cx="590" cy="450" r="12"/>' +
    '<circle cx="470" cy="520" r="11"/><circle cx="380" cy="500" r="9"/><circle cx="560" cy="560" r="10"/>' +
    '</g>' +
    '<g stroke="#6b4a2f" stroke-width="7" fill="none" opacity=".85">' +
    '<path d="M330 300c-40-26-70-52-96-96"/>' +
    '<path d="M690 350c46-18 78-46 104-88"/>' +
    '<path d="M700 560c44 16 84 12 122-10"/>' +
    '<path d="M320 570c-44 14-74 40-96 80"/>' +
    '</g>' +
    '</g>' +
    '<g fill="#5f4128" opacity=".9">' +
    '<circle class="zdrift" cx="210" cy="300" r="34" style="animation-delay:0s"/>' +
    '<circle class="zdrift" cx="810" cy="420" r="26" style="animation-delay:1.4s"/>' +
    '<circle class="zdrift" cx="250" cy="690" r="30" style="animation-delay:2.6s"/>' +
    '<circle class="zdrift" cx="790" cy="700" r="22" style="animation-delay:3.4s"/>' +
    '</g>' +
    '<g fill="#cfe9f6" opacity=".22"><circle cx="180" cy="480" r="6"/><circle cx="860" cy="540" r="5"/><circle cx="300" cy="180" r="5"/><circle cx="700" cy="820" r="6"/></g>'
  );

  /* 4) البكتيريا */
  var L4 = svg(
    '<rect width="1000" height="1000" fill="#0b2130"/>' +
    '<rect width="1000" height="1000" fill="url(#zfluid)" opacity=".55"/>' +
    '<g class="zswim1"><rect x="230" y="250" width="150" height="44" rx="22" fill="#8fe0b0" opacity=".92"/></g>' +
    '<g class="zswim2"><rect x="640" y="220" width="120" height="38" rx="19" fill="#7fd8e8" opacity=".92"/></g>' +
    '<g class="zswim3"><rect x="420" y="520" width="170" height="46" rx="23" fill="#a9e6c4" opacity=".9"/></g>' +
    '<g class="zswim2"><circle cx="760" cy="560" r="34" fill="#8fd0f0" opacity=".9"/></g>' +
    '<g class="zswim1"><circle cx="290" cy="620" r="28" fill="#9ee3d0" opacity=".9"/></g>' +
    '<g class="zswim3">' +
    '<circle cx="600" cy="700" r="24" fill="#b6ecc9" opacity=".92"/>' +
    '<circle cx="650" cy="726" r="24" fill="#b6ecc9" opacity=".92"/>' +
    '<circle cx="700" cy="700" r="24" fill="#b6ecc9" opacity=".92"/>' +
    '<circle cx="750" cy="726" r="24" fill="#b6ecc9" opacity=".92"/>' +
    '</g>' +
    '<g class="zswim2"><rect x="180" y="760" width="130" height="40" rx="20" fill="#7fd8e8" opacity=".85" transform="rotate(-12 245 780)"/></g>' +
    '<g class="zswim1"><rect x="330" y="640" width="110" height="34" rx="17" fill="#9ee3d0" opacity=".8" transform="rotate(18 385 657)"/></g>' +
    '<g class="zswim2"><circle cx="560" cy="250" r="20" fill="#b6ecc9" opacity=".85"/></g>' +
    '<g class="zswim3"><rect x="700" y="640" width="140" height="36" rx="18" fill="#a9e6c4" opacity=".8"/></g>' +
    '<g class="zswim1"><circle cx="180" cy="420" r="24" fill="#7fd8e8" opacity=".85"/></g>' +
    '<g class="zswim2"><rect x="820" y="430" width="96" height="32" rx="16" fill="#8fe0b0" opacity=".8" transform="rotate(-24 868 446)"/></g>' +
    '<g class="zswim3"><circle cx="430" cy="810" r="22" fill="#b6ecc9" opacity=".8"/></g>' +
    '<g fill="#f0c46a">' +
    '<circle class="ztwinkle" cx="360" cy="420" r="11" style="animation-delay:.2s"/>' +
    '<circle class="ztwinkle" cx="520" cy="330" r="9" style="animation-delay:.9s"/>' +
    '<circle class="ztwinkle" cx="660" cy="470" r="12" style="animation-delay:1.5s"/>' +
    '<circle class="ztwinkle" cx="430" cy="700" r="10" style="animation-delay:2.1s"/>' +
    '<circle class="ztwinkle" cx="820" cy="330" r="8" style="animation-delay:2.7s"/>' +
    '<circle class="ztwinkle" cx="240" cy="520" r="9" style="animation-delay:3.1s"/>' +
    '</g>' +
    '<g fill="#ffffff" opacity=".8">' +
    '<circle class="zbub" cx="480" cy="880" r="12" style="animation-delay:.4s"/>' +
    '<circle class="zbub" cx="600" cy="900" r="9" style="animation-delay:1.7s"/>' +
    '<circle class="zbub" cx="720" cy="880" r="11" style="animation-delay:2.9s"/>' +
    '<circle class="zbub" cx="380" cy="900" r="8" style="animation-delay:3.6s"/>' +
    '</g>'
  );

  /* 5) علامة الصحة — الهدبيات */
  var L5 = svg(
    '<rect width="1000" height="1000" fill="#0a2c3d"/>' +
    '<rect width="1000" height="1000" fill="url(#zclear)" opacity=".18"/>' +
    '<g class="zswim1">' +
    '<ellipse cx="470" cy="430" rx="170" ry="104" fill="#dff6ff" stroke="#5fc6e6" stroke-width="9"/>' +
    '<g stroke="#7fd8e8" stroke-width="6" opacity=".95" class="zcilia">' +
    '<path d="M320 400l-26-12M318 430l-28 2M324 460l-24 16"/>' +
    '<path d="M620 400l26-12M622 430l28 2M616 460l24 16"/>' +
    '<path d="M400 336l-10-26M470 330l0-28M540 336l10-26"/>' +
    '<path d="M400 524l-10 26M470 530l0 28M540 524l10 26"/>' +
    '</g>' +
    '<circle cx="430" cy="412" r="26" fill="#8fd0e8" opacity=".85"/>' +
    '<circle cx="520" cy="450" r="18" fill="#8fd0e8" opacity=".85"/>' +
    '<circle cx="470" cy="470" r="12" fill="#9fd3e6" opacity=".7"/>' +
    '</g>' +
    '<g class="zswim2">' +
    '<ellipse cx="760" cy="700" rx="104" ry="66" fill="#dff6ff" stroke="#5fc6e6" stroke-width="8"/>' +
    '<g stroke="#7fd8e8" stroke-width="5" opacity=".9" class="zcilia">' +
    '<path d="M666 686l-20-10M666 706l-22 2M672 726l-18 12"/>' +
    '<path d="M854 686l20-10M854 706l22 2M848 726l18 12"/>' +
    '</g>' +
    '<circle cx="724" cy="690" r="15" fill="#8fd0e8" opacity=".85"/>' +
    '</g>' +
    '<g class="zswim3">' +
    '<ellipse cx="300" cy="740" rx="78" ry="50" fill="#dff6ff" stroke="#5fc6e6" stroke-width="7"/>' +
    '<g stroke="#7fd8e8" stroke-width="5" opacity=".85" class="zcilia">' +
    '<path d="M230 726l-18-8M230 746l-20 2M238 764l-16 10"/>' +
    '<path d="M370 726l18-8M370 746l20 2M362 764l16 10"/>' +
    '</g>' +
    '</g>' +
    '<g fill="#ffffff">' +
    '<path class="ztwinkle" d="M200 260l8 20 20 8-20 8-8 20-8-20-20-8 20-8z" style="animation-delay:.3s"/>' +
    '<path class="ztwinkle" d="M640 220l7 17 17 7-17 7-7 17-7-17-17-7 17-7z" style="animation-delay:1.1s"/>' +
    '<path class="ztwinkle" d="M820 400l6 15 15 6-15 6-6 15-6-15-15-6 15-6z" style="animation-delay:2s"/>' +
    '<path class="ztwinkle" d="M520 830l6 15 15 6-15 6-6 15-6-15-15-6 15-6z" style="animation-delay:2.8s"/>' +
    '</g>' +
    '<g fill="#ffffff" opacity=".85">' +
    '<circle class="zbub" cx="380" cy="880" r="9" style="animation-delay:.6s"/>' +
    '<circle class="zbub" cx="700" cy="880" r="7" style="animation-delay:2.2s"/>' +
    '</g>'
  );

  var SCENES = [L1, L2, L3, L4, L5].map(function (markup) {
    var i = markup.indexOf('>');
    return markup.slice(0, i + 1) + DEFS + markup.slice(i + 1);
  });

  /* ---------------- بناء العدسة ---------------- */
  var inner = document.getElementById('z-inner');
  var lens = document.getElementById('z-lens');
  var zoomEl = document.getElementById('z-zoom');
  var levelEl = document.getElementById('z-level');
  var sayEl = document.getElementById('z-say');
  var range = document.getElementById('z-range');
  var dotsBox = document.getElementById('z-dots');
  var finalEl = document.getElementById('z-final');
  var backBtn = document.getElementById('z-back');
  if (!inner || !lens || !range) return;

  var layers = [];
  for (var i = 0; i < SCENES.length; i++) {
    var d = document.createElement('div');
    d.className = 'zlayer';
    d.setAttribute('data-lvl', String(i + 1));
    d.innerHTML = SCENES[i];
    inner.appendChild(d);
    layers.push(d);
  }
  var glass = document.createElement('div');
  glass.className = 'zlens__glass';
  lens.appendChild(glass);

  var dots = [];
  if (dotsBox) {
    for (var k = 0; k < STOPS.length; k++) {
      (function (idx) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'zdot';
        b.innerHTML = '<span class="zdot__dot" aria-hidden="true"></span><span>' + STOPS[idx].name + '</span>';
        b.addEventListener('click', function () { animateTo(STOPS[idx].p); });
        dotsBox.appendChild(b);
        dots.push(b);
      })(k);
    }
  }

  var curP = 0;          // موضع المنزلق
  var curLevel = -1;
  var targetP = null;
  var rafId = 0;

  // المستوى الجديد بيظهر قبل ما نوصل لرقم التكبير بتاعه شوية، عشان الإحساس إننا داخلين جواه
  var SWITCH = [0];
  for (var sw = 1; sw < STOPS.length; sw++) {
    SWITCH.push(STOPS[sw].p - (STOPS[sw].p - STOPS[sw - 1].p) * 0.25);
  }

  function zoomAt(p) {
    p = Math.max(0, Math.min(1000, p));
    for (var i = 0; i < STOPS.length - 1; i++) {
      var a = STOPS[i], b = STOPS[i + 1];
      if (p <= b.p) {
        var t = (p - a.p) / (b.p - a.p);
        var lvl = i;
        if (p >= SWITCH[i + 1]) lvl = i + 1;
        return { z: a.z * Math.pow(b.z / a.z, t), level: lvl, t: t };
      }
    }
    return { z: STOPS[STOPS.length - 1].z, level: STOPS.length - 1, t: 1 };
  }

  function fmtZoom(z) {
    if (z < 10) return String(Math.round(z * 10) / 10);
    return String(Math.round(z));
  }

  function setLayer(idx, dir) {
    for (var i = 0; i < layers.length; i++) {
      var l = layers[i];
      if (i === idx) {
        l.classList.remove('z-exit-up', 'z-exit-down');
        l.classList.add(dir > 0 ? 'z-enter-down' : 'z-enter-up');
        (function (node) {
          requestAnimationFrame(function () {
            requestAnimationFrame(function () {
              node.classList.remove('z-enter-down', 'z-enter-up');
              node.classList.add('is-on');
            });
          });
        })(l);
      } else if (l.classList.contains('is-on')) {
        l.classList.add(dir > 0 ? 'z-exit-up' : 'z-exit-down');
        l.classList.remove('is-on');
        (function (node) {
          setTimeout(function () { node.classList.remove('z-exit-up', 'z-exit-down'); }, 820);
        })(l);
      }
    }
  }

  function render(p) {
    var info = zoomAt(p);
    curP = p;
    if (zoomEl) zoomEl.textContent = fmtZoom(info.z);
    if (levelEl) levelEl.textContent = STOPS[info.level].name;
    // تكبير تدريجي جوه نفس المستوى كمان
    inner.style.setProperty('--zin', String(1 + info.t * 0.42));
    if (info.level !== curLevel) {
      var dir = curLevel === -1 ? 0 : (info.level > curLevel ? 1 : -1);
      setLayer(info.level, dir);
      curLevel = info.level;
      if (sayEl) sayEl.textContent = STOPS[info.level].say;
    }
    var last = info.level === STOPS.length - 1;
    if (finalEl) finalEl.classList.toggle('is-on', last);
    if (backBtn) backBtn.classList.toggle('is-on', last);
    if (dots.length) {
      for (var i = 0; i < dots.length; i++) dots[i].classList.toggle('is-on', i === info.level);
    }
  }

  function stopAnim() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    targetP = null;
  }

  function animateTo(p, ms) {
    stopAnim();
    var from = curP, to = Math.max(0, Math.min(1000, p));
    var dur = ms || 900, t0 = performance.now();
    targetP = to;
    function step(now) {
      var k = Math.min(1, (now - t0) / dur);
      var e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      var val = from + (to - from) * e;
      range.value = String(Math.round(val));
      render(val);
      if (k < 1) { rafId = requestAnimationFrame(step); }
      else { rafId = 0; targetP = null; }
    }
    rafId = requestAnimationFrame(step);
  }

  var touched = false;
  range.addEventListener('input', function () {
    touched = true;
    stopAnim();
    render(parseFloat(range.value));
  });

  if (backBtn) {
    backBtn.addEventListener('click', function () { animateTo(0, 1100); });
  }

  render(0);

  /* ---------------- حركة المنزلق التعريفية مرة واحدة ---------------- */
  var demoDone = false;
  function demo() {
    if (demoDone || touched) return;
    demoDone = true;
    animateTo(150, 900);
    setTimeout(function () { animateTo(0, 900); }, 1050);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { setTimeout(demo, 450); io.disconnect(); }
      });
    }, { threshold: 0.35 });
    io.observe(sec);
  } else {
    setTimeout(demo, 1200);
  }
})();
