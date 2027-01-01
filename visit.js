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
  if (!storage) return;

  async function countIfNewVisit() {
    var now = Date.now();
    var state = null;
    try {
      state = JSON.parse(storage.getItem(key) || 'null');
    } catch (_) {
      state = null;
    }

    if (state && Number.isFinite(state.lastSeenAt) && now - state.lastSeenAt < windowMs) {
      storage.setItem(key, JSON.stringify({ lastSeenAt: now }));
      return;
    }

    var response = await fetch('/api/visit', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
      keepalive: true
    });
    if (!response.ok) throw new Error('visit count failed');
    storage.setItem(key, JSON.stringify({ lastSeenAt: Date.now() }));
  }

  if (navigator.locks && typeof navigator.locks.request === 'function') {
    navigator.locks.request(key, countIfNewVisit).catch(function () {});
  } else {
    countIfNewVisit().catch(function () {});
  }
})();
