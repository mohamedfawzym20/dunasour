(function () {
  'use strict';

  var key = 'dunasour-visit-window-v2';
  var windowMs = 30 * 60 * 1000;
  var storage = null;

  function usable(candidate) {
    if (!candidate) return null;
    try {
      var probe = key + '-probe';
      candidate.setItem(probe, '1');
      candidate.removeItem(probe);
      return candidate;
    } catch (_) {
      return null;
    }
  }

  try {
    storage = usable(window.localStorage);
  } catch (_) {
    storage = null;
  }
  if (!storage) {
    try {
      storage = usable(window.sessionStorage);
    } catch (_) {
      storage = null;
    }
  }

  function readState() {
    if (!storage) return null;
    try {
      return JSON.parse(storage.getItem(key) || 'null');
    } catch (_) {
      return null;
    }
  }

  function writeState(state) {
    if (!storage) return;
    try {
      storage.setItem(key, JSON.stringify(state));
    } catch (_) {}
  }

  function ping(id) {
    if (!id) return;
    try {
      fetch('/api/dwell', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id }),
        keepalive: true
      }).catch(function () {});
    } catch (_) {}
  }

  /* ---------- اسم الزائر (اختياري) ----------
     بيتحفظ من شاشة الدخول، وبيتبعت مرة واحدة مع رقم الزيارة،
     فبيظهر في صفحة الزيارات جنب الوقت والتاريخ وباقي التفاصيل. */
  var NAME_KEY = 'duna-visitor-name-pending';

  function pendingName() {
    try {
      return String(sessionStorage.getItem(NAME_KEY) || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    } catch (_) {
      return '';
    }
  }

  function setPendingName(name) {
    try { sessionStorage.setItem(NAME_KEY, name); } catch (_) {}
  }

  function clearPendingName(name) {
    try {
      if (sessionStorage.getItem(NAME_KEY) === name) sessionStorage.removeItem(NAME_KEY);
    } catch (_) {}
  }

  function sendName(id, attempt) {
    if (!id) return;
    var name = pendingName();
    if (!name) return;
    var tries = Number(attempt) || 0;
    try {
      fetch('/api/name', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id, name: name }),
        keepalive: true
      }).then(function (response) {
        if (response.ok) {
          clearPendingName(name);
          return;
        }
        if (tries < 3) setTimeout(function () { sendName(id, tries + 1); }, 1200 * (tries + 1));
      }).catch(function () {
        if (tries < 3) setTimeout(function () { sendName(id, tries + 1); }, 1200 * (tries + 1));
      });
    } catch (_) {}
  }

  /* بترجع تنادى من شاشة الدخول لما الزائر يكتب اسمه ويضغط «ادخل» */
  function setVisitorName(raw) {
    var name = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!name) return;
    setPendingName(name);

    var state = readState();
    if (state && state.visitId) {
      sendName(state.visitId);
      return;
    }

    /* الزيارة لسه بتتسجل: بنستنى رقمها شوية وبعدين بنبعت الاسم */
    var tries = 0;
    var timer = setInterval(function () {
      tries += 1;
      var current = readState();
      if (current && current.visitId) {
        clearInterval(timer);
        sendName(current.visitId);
      } else if (tries >= 24) {
        clearInterval(timer);
      }
    }, 500);
  }

  window.__dunaSetVisitorName = setVisitorName;

  function operatingSystem() {
    var ua = String(navigator.userAgent || '');
    var platform = String((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '');
    var combined = platform + ' ' + ua;
    if (/Android/i.test(combined)) return 'Android';
    if (/iPhone|iPad|iPod/i.test(combined)) return 'iOS';
    if (/Macintosh/i.test(ua) && Number(navigator.maxTouchPoints) > 1) return 'iPadOS';
    if (/Windows/i.test(combined)) return 'Windows';
    if (/Chrome OS|CrOS/i.test(combined)) return 'ChromeOS';
    if (/Mac OS X|Macintosh/i.test(combined) || /^Mac/i.test(platform)) return 'macOS';
    if (/Linux/i.test(combined)) return 'Linux';
    return null;
  }

  async function countIfNewVisit() {
    if (!storage) return;
    var now = Date.now();
    var state = readState();

    /* لو الزيارة المسجلة ملهاش رقم (اتسجلت من غير ما يرجع لنا الـ id)،
       بنعتبرها زيارة جديدة عشان ناخد رقم صالح — من غيره الاسم ميقدرش يتسجل. */
    if (state && state.visitId && Number.isFinite(state.lastSeenAt) && now - state.lastSeenAt < windowMs) {
      writeState({ lastSeenAt: now, visitId: state.visitId || null });
      ping(state.visitId);
      sendName(state.visitId);
      return;
    }

    try {
      var response = await fetch('/api/visit', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operatingSystem: operatingSystem(), language: navigator.language || '' }),
        keepalive: true
      });
      if (!response.ok) throw new Error('visit count failed');
      var data = await response.json().catch(function () {
        return {};
      });
      var id = data && data.id ? data.id : null;
      writeState({ lastSeenAt: Date.now(), visitId: id });
      ping(id);
      sendName(id);
    } catch (_) {
      // Try again on the next page view.
    }
  }

  if (storage) {
    if (navigator.locks && typeof navigator.locks.request === 'function') {
      navigator.locks.request(key, countIfNewVisit).catch(function () {});
    } else {
      countIfNewVisit().catch(function () {});
    }

    setInterval(function () {
      if (document.visibilityState === 'hidden') return;
      var state = readState();
      if (state && state.visitId) ping(state.visitId);
    }, 60000);

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'hidden') return;
      var state = readState();
      if (state && state.visitId) ping(state.visitId);
    });

    window.addEventListener('pagehide', function () {
      var state = readState();
      if (state && state.visitId) ping(state.visitId);
    });
  }

  function mountGuestbook() {
    var homePath = window.location.pathname.replace(/\/+$/, '') || '/';
    if (homePath !== '/' && homePath !== '/index.html') return;
    if (document.getElementById('gb')) return;
    if (!document.head) return;

    if (!document.head.querySelector('link[data-gb]')) {
      var link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = '/guestbook.css?v=3';
      link.setAttribute('data-gb', '1');
      document.head.appendChild(link);
    }

    var section = document.createElement('section');
    section.className = 'gb';
    section.id = 'gb';
    section.setAttribute('aria-labelledby', 'gb-title');
    section.innerHTML = [
      '<h2 id="gb-title">شرفتنا بزيارتك</h2>',
      '<p class="gb-sub">يسعدنا أن نُدرج اسمكم ضمن الشخصيات التي تشرفت بزيارة المحطة.</p>',
      '<form class="gb-form" novalidate>',
      '  <input class="gb-name" type="text" maxlength="60" placeholder="اكتب اسمك" aria-label="اكتب اسمك" autocomplete="off">',
      '  <label class="gb-note-label" for="gb-note" style="display:block;margin-bottom:-8px;font-size:.78rem;color:var(--muted, #a9c3dc)">شاركنا ملاحظتك.</label>',
      '  <textarea id="gb-note" class="gb-note" maxlength="300" rows="2" placeholder="اكتب ملاحظاتك" aria-label="اكتب ملاحظاتك"></textarea>',
      '  <input class="gb-hp" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">',
      '  <div class="gb-actions">',
      '    <button class="gb-send" type="submit">تم</button>',
      '    <p class="gb-status" role="status" aria-live="polite"></p>',
      '  </div>',
      '</form>'
    ].join('');

    var footer = document.querySelector('footer');
    if (footer && footer.parentNode) {
      footer.parentNode.insertBefore(section, footer);
    } else {
      document.body.appendChild(section);
    }

    var form = section.querySelector('.gb-form');
    var nameInput = section.querySelector('.gb-name');
    var noteInput = section.querySelector('.gb-note');
    var honey = section.querySelector('.gb-hp');
    var button = section.querySelector('.gb-send');
    var status = section.querySelector('.gb-status');

    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      if (button.disabled) return;

      var name = nameInput.value.trim();
      var note = noteInput.value.trim();

      if (!name && !note) {
        status.className = 'gb-status gb-err';
        status.textContent = 'اكتب اسمك أو ملاحظتك الأول.';
        return;
      }

      if (honey && honey.value) {
        status.className = 'gb-status gb-ok';
        status.textContent = 'شكراً! وصلتنا زيارتك.';
        button.disabled = true;
        return;
      }

      button.disabled = true;
      status.className = 'gb-status';
      status.textContent = 'بيتبعت…';

      try {
        var response = await fetch('/api/guestbook', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name,
            note: note,
            page: location.pathname + location.search,
            visitId: (readState() || {}).visitId || null
          })
        });
        if (!response.ok) throw new Error('failed');
        nameInput.value = '';
        noteInput.value = '';
        status.className = 'gb-status gb-ok';
        status.textContent = 'شكراً! وصلتنا زيارتك.';
      } catch (_) {
        status.className = 'gb-status gb-err';
        status.textContent = 'مقدرناش نرسل. جرّب تاني.';
        button.disabled = false;
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountGuestbook);
  } else {
    mountGuestbook();
  }
})();
