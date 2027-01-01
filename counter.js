(function () {
  'use strict';

  var totalNode = document.getElementById('total-count');
  var todayNode = document.getElementById('today-count');
  var statusNode = document.getElementById('status');
  var refreshButton = document.getElementById('refresh-button');
  var numberFormat = new Intl.NumberFormat('en-US');

  function displayCount(value) {
    var count = Number(value);
    return Number.isFinite(count) && count >= 0 ? numberFormat.format(count) : '—';
  }

  async function refreshCounts() {
    refreshButton.disabled = true;
    statusNode.textContent = 'جارٍ تحديث الأعداد…';
    try {
      var response = await fetch('/api/counts', {
        method: 'GET',
        cache: 'no-store',
        headers: { Accept: 'application/json' }
      });
      if (!response.ok) throw new Error('Could not load counts');
      var counts = await response.json();
      totalNode.textContent = displayCount(counts.total);
      todayNode.textContent = displayCount(counts.today);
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

  refreshButton.addEventListener('click', refreshCounts);
  refreshCounts();
})();
