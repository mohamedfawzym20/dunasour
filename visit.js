(function () {
  'use strict';
  var key = 'dunasour-visit-session-v1';
  var storage;

  try {
    storage = window.sessionStorage;
    var saved = storage.getItem(key);
    if (saved) {
      var state = JSON.parse(saved);
      if (state.done || (state.pendingAt && Date.now() - state.pendingAt < 15000)) return;
    }
    storage.setItem(key, JSON.stringify({ pendingAt: Date.now() }));
  } catch (_) {
    storage = null;
  }

  fetch('/api/visit', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
    keepalive: true
  }).then(function (response) {
    if (!response.ok) throw new Error('visit count failed');
    if (storage) storage.setItem(key, JSON.stringify({ done: true }));
  }).catch(function () {
    if (storage) {
      try { storage.removeItem(key); } catch (_) {}
    }
  });
})();
