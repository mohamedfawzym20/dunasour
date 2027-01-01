(function () {
  'use strict';

  var LAND = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAf4AP/AAAAAAAAAAAAAAAAAAAAAAAAX/z///+AAAAAAAABAAAAAAAAAAAAAYd8P///wAA+AAAAAA8AAAAAAAAAAAwAnw////4AAIAAAAAAGAAAAAAAAAAADivwAf//wAAAAADAAf/wAHYAAAAAADoi3sAP//gAAAAAMAD///sAAAAgBgACfwz/AD/+gAAAwAEHf///+/8gBAP/7/nJdjwD/+AAAH/AA7f///////f4P//////h8H/gAAAf/6//f////////Mf/////9H4D8AeAA+ev///////////AP/////4A0B4AAAD5/////////////Af3////gHgA4AAAH5///////////LwAHgH///gHkAAAAAH4/////////+CIAABAB///4D+AAAAGCx/////////4A8AAIAAf///n/gAAAOCD/////////wA4AAAAAf///n/wAAAbP///////////AgAAAAAP/////wAAADf//////////9AAAAAAAF////0YAAAB///////////9AAAAAAAD////8EAAAB///////////5AAAAAAAD////2AAAAB/f5fP//////wAAAAAAAD////gAAAAfxnwPP//////jAAAAAAAD////AAAAAPCb3/n/////+CAAAAAAAD///8AAAAAfALf/n////+ECAAAAAAAB///8AAAAAGHQP/n/////mMAAAAAAAA///8AAAAAH+Ai///////E8AAAAAAAAf//wAAAAAP/AA///////BgAAAAAAAAP//gAAAAAf/73///////gAAAAAAAAAD/AQAAAAAf////f/////gAAAAAAAAAF+AQAAAAB///+/n/////AAAAAAAAAAC+AAAAAAB///+f0H////AAAAAAAAAAAeAwAAAAD////f/B///8gAAAAAAAAAAeGEAAAAH////v+B/z/AAAAAAAAAAAAPMAgAAAD////n+A/B+gAAAAAAAAAAAD8AAAAAD////n4AeB/AgAAAAAAAAAAAPAAAAAH////3gAcAfAgAAAAAAAAAAADAAAAAD////6AAcAfggAAAAAAAAAAABDwAAAD////8wAMATAIAAAAAAAAAAAAr/AAAB/////gAKASAAAAAAAAAAAAAAH/gAAA/////gACAAAIAAAAAAAAAAAAH/8AAAaH///AAAAsGAAAAAAAAAAAAAH/+AAAAB//+AAAAUOAAAAAAAAAAAAAP/+AAAAB//8AAAAYegAAAAAAAAAAAAP//gAAAD//4AAAAMeBgAAAAAAAAAAAP//8AAAB//wAAAAGdiuAAAAAAAAAAAf///AAAA//wAAAACAQHgAAAAAAAAAAP///gAAA//wAAAABwAHwgAAAAAAAAAH///AAAA//wAAAAACIDQIAAAAAAAAAH//+AAAAf/wAAAAAAAAAAAAAAAAAAAD//+AAAA//wgAAAAABxAAAAAAAAAAAD//+AAAA//wgAAAAAPxgBAAAAAAAAAA//8AAAA//jgAAAAAf5gAAAAAAAAAAAf/8AAAA//DgAAAAAf/gAAAAAAAAAAAf/8AAAAf/DAAAAAD//4CAAAAAAAAAAf/wAAAAf/DAAAAAH//4AAAAAAAAAAAf/AAAAAf+CAAAAAH//8AAAAAAAAAAAf/AAAAAP8AAAAAAH//+AAAAAAAAAAA/+AAAAAP8AAAAAAH//+AAAAAAAAAAA/+AAAAAH4AAAAAAD//+AAAAAAAAAAA/8AAAAAHwAAAAAADwf8AAAAAAAAAAA/gAAAAAAAAAAAAACAH4AIAAAAAAAAB/wAAAAAAAAAAAAAAAD4AEAAAAAAAAB+AAAAAAAAAAAAAAAAAAAGAAAAAAAAB6AAAAAAAAAAAAAAAAAwAMAAAAAAAAA8AAAAAAAAAAAAAAAAAQAYAAAAAAAAB4AAAAAAAAAAAAAAAAAAAwAAAAAAAAB4AAAAAAAAAAAAAAAAAAAAAAAAAAAADwAAAAAAAAAACAAAAAAAAAAAAAAAAADgAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAAAeAAIP+f/gAAAAAAAAAAAMAAAAAAABP/+H//////AAAAAAAAAAA+AAAAAf////8////////AAAAAAAOEAPAAAB///////////////gAAAP//T//8AAAH//////////////+AAAH/////4AAAH///////////////8AAE//////4ABw////////////////8AAAD//////gCA////////////////wAAAf/////////////////////////+A/4A///////////////////////////////////////////////////////////////////////////////////////';
  var COLS = 180;
  var ROWS = 90;
  var MAP_W = 720;
  var MAP_H = 360;

  var totalNode = document.getElementById('total-count');
  var todayNode = document.getElementById('today-count');
  var countryNode = document.getElementById('country-count');
  var cityNode = document.getElementById('city-count');
  var avgNode = document.getElementById('avg-stay');
  var messageNode = document.getElementById('message-count');
  var phoneNode = document.getElementById('phone-count');
  var computerNode = document.getElementById('computer-count');
  var cityListNode = document.getElementById('city-list');
  var visitorListNode = document.getElementById('visitor-list');
  var sinceNote = document.getElementById('since-note');
  var statusNode = document.getElementById('status');
  var refreshButton = document.getElementById('refresh-button');

  var numberFormat = new Intl.NumberFormat('en-US');
  var timeFormat = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    timeZone: 'Africa/Cairo',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
  var fullTimeFormat = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    timeZone: 'Africa/Cairo',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
  var dateFormat = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    timeZone: 'Africa/Cairo',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  var regionNames = null;
  try {
    regionNames = new Intl.DisplayNames(['ar'], { type: 'region' });
  } catch (_) {
    regionNames = null;
  }

  var cityNames = {
    'cairo': 'القاهرة',
    'giza': 'الجيزة',
    'alexandria': 'الإسكندرية',
    'shibin al kawm': 'شبين الكوم',
    'shebin el kom': 'شبين الكوم',
    'shibin el kom': 'شبين الكوم',
    'tanta': 'طنطا',
    'mansoura': 'المنصورة',
    'el mansura': 'المنصورة',
    'dinshaway': 'دنشواي',
    'denshway': 'دنشواي',
    'menouf': 'منوف',
    'munuf': 'منوف',
    'ashmoun': 'أشمون',
    'ashmun': 'أشمون',
    'quesna': 'قويسنا',
    'quwaysina': 'قويسنا',
    'bagour': 'الباجور',
    'el bagour': 'الباجور',
    'sadat': 'السادات',
    'zagazig': 'الزقازيق',
    'banha': 'بنها',
    'port said': 'بورسعيد',
    'suez': 'السويس',
    'ismailia': 'الإسماعيلية',
    'damietta': 'دمياط',
    'riyadh': 'الرياض',
    'jeddah': 'جدة',
    'dubai': 'دبي',
    'kuwait city': 'الكويت',
    'doha': 'الدوحة',
    'amman': 'عمّان'
  };

  var sectionNames = {
    stages: 'مراحل المعالجة',
    security: 'مبنى الأمن والاستعلامات',
    admin: 'المبنى الإداري والمعمل',
    store: 'المخزن',
    workshop: 'الورشة',
    power: 'عنبر الكهرباء',
    diesel: 'عنبر الديزل',
    blowers: 'عنبر البلاورات',
    chlorine: 'عنبر الكلور',
    tsm: 'شهادات TSM'
  };

  var landCache = null;

  function count(value) {
    var parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? numberFormat.format(parsed) : '—';
  }

  function share(part, whole) {
    if (!whole) return '';
    return Math.round((part / whole) * 100) + '٪';
  }

  function countryName(code) {
    if (!code) return 'غير معروف';
    try {
      var name = regionNames ? regionNames.of(code) : null;
      return name || code;
    } catch (_) {
      return code;
    }
  }

  function timeText(value) {
    var date = new Date(value);
    if (!value || isNaN(date.getTime())) return '—';
    return timeFormat.format(date);
  }

  function fullTimeText(value) {
    var date = new Date(value);
    if (!value || isNaN(date.getTime())) return '—';
    return fullTimeFormat.format(date);
  }

  function dateText(value) {
    var date = new Date(value);
    if (!value || isNaN(date.getTime())) return '';
    return dateFormat.format(date);
  }

  function cityLabel(city) {
    if (!city) return 'غير معروفة';
    var key = String(city).trim().toLowerCase();
    return cityNames[key] || city;
  }

  function pageLabel(page) {
    if (!page) return 'غير معروفة';
    var path = String(page);
    if (path === '/' || path.indexOf('/index.html') === 0) return 'الصفحة الرئيسية';
    if (path.indexOf('/station.html') === 0) return 'معلومات المحطة';
    if (path.indexOf('/calcs.html') === 0) return 'حاسبات المشغل';
    if (path.indexOf('/section.html') === 0) {
      var match = /[?&]id=([^&]+)/.exec(path);
      var id = match ? decodeURIComponent(match[1]) : '';
      if (id && sectionNames[id]) return 'قسم ' + sectionNames[id];
      return id ? 'قسم ' + id : 'قسم';
    }
    return path;
  }

  function durationText(seconds) {
    if (seconds === null || seconds === undefined) return '—';
    var total = Number(seconds);
    if (!Number.isFinite(total) || total < 0) return '—';
    if (total < 60) return 'أقل من دقيقة';
    var minutes = Math.round(total / 60);
    if (minutes < 60) {
      if (minutes === 1) return 'دقيقة';
      if (minutes === 2) return 'دقيقتين';
      if (minutes <= 10) return minutes + ' دقايق';
      return minutes + ' دقيقة';
    }
    var hours = Math.floor(minutes / 60);
    var rest = minutes % 60;
    var hourText = hours === 1 ? 'ساعة' : hours === 2 ? 'ساعتين' : hours + ' ساعات';
    if (!rest) return hourText;
    return hourText + ' و' + (rest === 1 ? 'دقيقة' : rest === 2 ? 'دقيقتين' : rest + ' دقيقة');
  }

  function landBytes() {
    if (landCache) return landCache;
    var binary = atob(LAND);
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    landCache = bytes;
    return bytes;
  }

  function drawMap(cities) {
    var canvas = document.getElementById('visit-map');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(MAP_W * ratio);
    canvas.height = Math.round(MAP_H * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, MAP_W, MAP_H);

    ctx.fillStyle = '#08203a';
    ctx.fillRect(0, 0, MAP_W, MAP_H);

    ctx.strokeStyle = 'rgba(129, 214, 245, 0.09)';
    ctx.lineWidth = 1;
    for (var lon = -180; lon <= 180; lon += 30) {
      var gx = ((lon + 180) / 360) * MAP_W;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, MAP_H);
      ctx.stroke();
    }
    for (var lat = -60; lat <= 60; lat += 30) {
      var gy = ((90 - lat) / 180) * MAP_H;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(MAP_W, gy);
      ctx.stroke();
    }

    var bytes = landBytes();
    var cellW = MAP_W / COLS;
    var cellH = MAP_H / ROWS;
    ctx.fillStyle = 'rgba(129, 214, 245, 0.42)';
    ctx.beginPath();
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var index = r * COLS + c;
        if (!((bytes[index >> 3] >> (7 - (index & 7))) & 1)) continue;
        var cx = (c + 0.5) * cellW;
        var cy = (r + 0.5) * cellH;
        ctx.moveTo(cx + 1.3, cy);
        ctx.arc(cx, cy, 1.3, 0, Math.PI * 2);
      }
    }
    ctx.fill();

    var plotted = [];
    (cities || []).forEach(function (city) {
      if (city.lat === null || city.lon === null) return;
      if (Math.abs(city.lat) > 85) return;
      plotted.push({
        x: ((city.lon + 180) / 360) * MAP_W,
        y: ((90 - city.lat) / 180) * MAP_H,
        radius: 3.2 + Math.min(6.5, Math.log(city.visits + 1) / Math.LN2 * 1.5),
        city: city
      });
    });

    plotted.forEach(function (point) {
      var glow = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, point.radius * 3.2);
      glow.addColorStop(0, 'rgba(255, 209, 102, 0.42)');
      glow.addColorStop(1, 'rgba(255, 209, 102, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(point.x, point.y, point.radius * 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(point.x, point.y, point.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#08203a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    var labelled = plotted.slice().sort(function (a, b) {
      return b.city.visits - a.city.visits;
    }).slice(0, 5);

    ctx.font = '600 11px system-ui, Tahoma, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    var boxes = [];
    function free(box) {
      return boxes.every(function (other) {
        return box.x2 < other.x1 || other.x2 < box.x1 || box.y2 < other.y1 || other.y2 < box.y1;
      });
    }

    labelled.forEach(function (point) {
      var label = cityLabel(point.city.city) || countryName(point.city.country);
      if (!label) return;
      var width = ctx.measureText(label).width + 10;
      var x = Math.min(Math.max(point.x, width / 2 + 4), MAP_W - width / 2 - 4);
      var offsets = [-1, 1, -2, 2];
      for (var i = 0; i < offsets.length; i++) {
        var y = point.y + offsets[i] * (point.radius + 11);
        if (y < 10 || y > MAP_H - 10) continue;
        var box = { x1: x - width / 2, x2: x + width / 2, y1: y - 8, y2: y + 8 };
        if (!free(box)) continue;
        boxes.push(box);
        ctx.fillStyle = 'rgba(7, 26, 47, 0.78)';
        ctx.fillRect(box.x1, box.y1, width, 16);
        ctx.fillStyle = '#eaf6ff';
        ctx.fillText(label, x, y);
        break;
      }
    });
  }

  function renderCities(cities) {
    cityListNode.textContent = '';
    if (!cities.length) {
      var empty = document.createElement('li');
      empty.className = 'muted';
      empty.textContent = 'لسه مفيش مدن متسجلة';
      cityListNode.appendChild(empty);
      return;
    }

    var shown = cities.slice(0, 8);
    shown.forEach(function (city) {
      var item = document.createElement('li');
      var dot = document.createElement('span');
      dot.className = 'dot';
      var name = document.createElement('span');
      name.textContent = cityLabel(city.city) + ' · ' + countryName(city.country);
      var value = document.createElement('b');
      value.textContent = count(city.visits);
      item.appendChild(dot);
      item.appendChild(name);
      item.appendChild(value);
      cityListNode.appendChild(item);
    });

    if (cities.length > shown.length) {
      var more = document.createElement('li');
      more.className = 'muted';
      more.textContent = 'و' + numberFormat.format(cities.length - shown.length) + ' مدن تانية';
      cityListNode.appendChild(more);
    }
  }

  function addVisitorDetail(list, label, value) {
    var item = document.createElement('li');
    item.textContent = label + ': ' + (value || 'غير متاح');
    list.appendChild(item);
  }

  function visitorCard(record, entries, legacy) {
    var item = document.createElement('li');
    item.className = 'guest-card';

    var names = entries.map(function (entry) { return entry.name; }).filter(Boolean);
    names = names.filter(function (value, index) { return names.indexOf(value) === index; });
    /* اسم الزائر اللي كتبه في شاشة الدخول بيتعرض هنا لو مفيش اسم في خانة الزوار */
    var visitName = record && record.name ? String(record.name) : '';
    var head = document.createElement('div');
    head.className = 'guest-head';
    var name = document.createElement('span');
    name.className = 'guest-name';
    name.textContent = names.length ? names.join('، ') : (visitName || 'زائر');
    var when = document.createElement('span');
    when.className = 'guest-when';
    when.textContent = fullTimeText((record && record.at) || (entries[0] && entries[0].at));
    head.appendChild(name);
    head.appendChild(when);
    item.appendChild(head);

    entries.forEach(function (entry) {
      if (entry.note) {
        var note = document.createElement('p');
        note.className = 'guest-note';
        note.textContent = entry.note;
        item.appendChild(note);
      }
    });

    if (legacy) {
      var legacyNote = document.createElement('p');
      legacyNote.className = 'guest-meta visitor-legacy';
      legacyNote.textContent = 'سجل غير مرتبط بزيارة محددة، لذلك تفاصيل المتصفح والنظام واللغة ومدة الزيارة غير متاحة.';
      item.appendChild(legacyNote);
    }

    var details = document.createElement('ul');
    details.className = 'visitor-details';
    var pageValues = entries.map(function (entry) { return pageLabel(entry.page); }).filter(Boolean);
    var firstEntry = entries[0] || {};
    var city = (record && record.city) || firstEntry.city;
    var country = (record && record.country) || firstEntry.country;
    var device = (record && record.device) || firstEntry.device;

    /* لو الكارت بيعرض اسم من خانة الزوار، بنضيف اسم شاشة الدخول كسطر تفاصيل كمان */
    if (visitName && names.length && names.indexOf(visitName) === -1) addVisitorDetail(details, 'اسم الزائر', visitName);
    addVisitorDetail(details, 'الصفحة', pageValues.length ? pageValues.join('، ') : 'غير متاحة');
    var locationText = city || country ? (city ? cityLabel(city) : '') + (city && country ? ' · ' : '') + (country ? countryName(country) : '') : 'غير متاح';
    addVisitorDetail(details, 'المدينة والبلد', locationText);
    addVisitorDetail(details, 'الجهاز', device === 'phone' ? 'موبايل' : device ? 'كمبيوتر' : 'غير متاح');
    addVisitorDetail(details, 'المتصفح', record && record.browser);
    addVisitorDetail(details, 'النظام', record && record.os);
    addVisitorDetail(details, 'لغة الجهاز', record && record.language);
    addVisitorDetail(details, 'مدة الزيارة', record ? durationText(record.seconds) : 'غير متاحة');
    item.appendChild(details);
    return item;
  }

  function renderVisitors(recent, entries) {
    visitorListNode.textContent = '';
    var visitById = new Map();
    var rows = [];
    (recent || []).forEach(function (visit) {
      var id = visit.id ? String(visit.id) : '';
      var record = { visit: visit, entries: [], legacy: false };
      rows.push(record);
      if (id) visitById.set(id, record);
    });

    (entries || []).forEach(function (entry) {
      var id = entry.visitId ? String(entry.visitId) : '';
      var linked = id ? visitById.get(id) : null;
      if (linked) {
        linked.entries.push(entry);
      } else if (entry.visit) {
        var older = rows.find(function (row) { return row.visit && row.visit.id === entry.visit.id; });
        if (older) older.entries.push(entry);
        else rows.push({ visit: entry.visit, entries: [entry], legacy: false });
      } else {
        rows.push({ visit: null, entries: [entry], legacy: true });
      }
    });

    rows.sort(function (a, b) {
      var aTime = new Date((a.visit && a.visit.at) || (a.entries[0] && a.entries[0].at) || 0).getTime();
      var bTime = new Date((b.visit && b.visit.at) || (b.entries[0] && b.entries[0].at) || 0).getTime();
      return bTime - aTime;
    });

    if (!rows.length) {
      var empty = document.createElement('li');
      empty.className = 'guest-empty';
      empty.textContent = 'لسه مفيش زيارات متسجلة بالتفاصيل';
      visitorListNode.appendChild(empty);
      return;
    }

    rows.forEach(function (row) {
      visitorListNode.appendChild(visitorCard(row.visit, row.entries, row.legacy));
    });
  }

  function renderNote(stats) {
    if (!stats.visits || !stats.since) {
      sinceNote.textContent = 'التسجيل بالتفاصيل (البلد والمدينة والجهاز والمتصفح والنظام ولغة الجهاز) بدأ من دلوقتي. أول ما حد يدخل الموقع هيتسجل هنا، والزيارات القديمة محسوبة في الإجمالي بس.';
      return;
    }
    sinceNote.textContent = 'التفاصيل بتتسجل من ' + dateText(stats.since) + '. الزيارات اللي قبل التاريخ ده داخلة في الإجمالي بس من غير تفاصيل.';
  }

  function render(stats) {
    totalNode.textContent = count(stats.total);
    todayNode.textContent = count(stats.today);
    countryNode.textContent = count(stats.countries ? stats.countries.length : 0);
    cityNode.textContent = count(stats.cities ? stats.cities.length : 0);
    avgNode.textContent = stats.avgSeconds ? durationText(stats.avgSeconds) : '—';
    avgNode.className = stats.avgSeconds ? 'is-text' : '';
    messageNode.textContent = count(stats.messages || 0);

    var phone = stats.devices && stats.devices.phone ? stats.devices.phone : 0;
    var computer = stats.devices && stats.devices.computer ? stats.devices.computer : 0;
    var deviceTotal = phone + computer;
    phoneNode.textContent = deviceTotal ? count(phone) + ' (' + share(phone, deviceTotal) + ')' : count(phone);
    computerNode.textContent = deviceTotal ? count(computer) + ' (' + share(computer, deviceTotal) + ')' : count(computer);

    var cities = stats.cities || [];
    drawMap(cities);
    renderCities(cities);
    renderVisitors(stats.recent || [], stats.guestbook || []);
    renderNote(stats);
  }

  async function refreshStats() {
    refreshButton.disabled = true;
    statusNode.textContent = 'جارٍ تحديث الأعداد…';
    try {
      var response = await fetch('/api/stats', {
        method: 'GET',
        cache: 'no-store',
        headers: { Accept: 'application/json' }
      });
      if (!response.ok) throw new Error('Could not load stats');
      var stats = await response.json();
      render(stats);
      statusNode.textContent = 'آخر تحديث: ' + new Intl.DateTimeFormat('ar-EG', {
        timeZone: 'Africa/Cairo',
        hour: '2-digit',
        minute: '2-digit'
      }).format(new Date());
    } catch (_) {
      statusNode.textContent = 'تعذر تحميل الأعداد. جرّب التحديث مرة أخرى.';
    } finally {
      refreshButton.disabled = false;
    }
  }

  refreshButton.addEventListener('click', refreshStats);
  refreshStats();
})();
