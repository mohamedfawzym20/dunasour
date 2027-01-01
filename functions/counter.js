const PAGE = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#071a2f">
  <meta name="robots" content="noindex, nofollow">
  <meta name="referrer" content="no-referrer">
  <title>عداد زيارات الموقع | محطة دناصور</title>
  <link rel="stylesheet" href="/counter.css?v=3">
  <script src="/counter.js?v=3" defer></script>
</head>
<body>
  <main class="panel" aria-labelledby="page-title">
    <p class="eyebrow">محطة معالجة دناصور</p>
    <h1 id="page-title">عداد زيارات الموقع</h1>
    <p class="intro">إحصائيات الزيارات</p>

    <section class="stats" aria-label="إحصائيات الزيارات">
      <article class="stat-card">
        <p>إجمالي الزيارات</p>
        <output id="total-count" aria-live="polite">—</output>
      </article>
      <article class="stat-card">
        <p>زيارات اليوم</p>
        <output id="today-count" aria-live="polite">—</output>
      </article>
      <article class="stat-card">
        <p>بلدان</p>
        <output id="country-count">—</output>
      </article>
      <article class="stat-card">
        <p>مدن</p>
        <output id="city-count">—</output>
      </article>
      <article class="stat-card">
        <p>متوسط مدة الزيارة</p>
        <output id="avg-stay">—</output>
      </article>
      <article class="stat-card">
        <p>رسائل الزوار</p>
        <output id="message-count">—</output>
      </article>
    </section>

    <section class="block" aria-labelledby="devices-title">
      <h2 id="devices-title">نوع الجهاز</h2>
      <div class="devices">
        <div class="device-row">
          <span class="device-name">موبايل</span>
          <span class="device-num" id="phone-count">—</span>
        </div>
        <div class="device-row">
          <span class="device-name">كمبيوتر</span>
          <span class="device-num" id="computer-count">—</span>
        </div>
      </div>
    </section>

    <section class="block" aria-labelledby="map-title">
      <h2 id="map-title">المدن اللي جت منها الزيارات</h2>
      <div class="map-wrap">
        <canvas id="visit-map" width="720" height="360" role="img" aria-label="خريطة بتوضح المدن اللي جت منها الزيارات"></canvas>
      </div>
      <ul class="city-list" id="city-list"></ul>
    </section>

    <section class="block" aria-labelledby="guestbook-title">
      <h2 id="guestbook-title">شرفتنا بزيارتك</h2>
      <ul class="guest-list" id="guest-list"></ul>
    </section>

    <section class="block" aria-labelledby="recent-title">
      <h2 id="recent-title">آخر الزيارات</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>الوقت</th><th>المدينة</th><th>البلد</th><th>الجهاز</th><th>المدة</th></tr>
          </thead>
          <tbody id="recent-body">
            <tr><td colspan="5" class="empty">جارٍ التحميل…</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <p class="note" id="since-note"></p>
    <p class="note">البلد والمدينة ونوع الجهاز بيتسجلوا من شبكة الزائر وعلى مستوى المدينة بس: مفيش تخزين IP، ولا تحديد مكان دقيق، ولا أي حاجة تعرّف الزائر.</p>
    <p class="note">مدة الزيارة بتتحسب من أول ما الصفحة تفتح لحد آخر نشاط على الموقع.</p>

    <div class="actions">
      <p id="status" role="status" aria-live="polite">جارٍ تحميل الأعداد…</p>
      <button id="refresh-button" type="button">تحديث</button>
    </div>
  </main>
</body>
</html>`;

export async function onRequestGet() {
  return new Response(PAGE, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, nofollow',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'none'"
    }
  });
}

export async function onRequestPost() {
  return new Response('Method not allowed', {
    status: 405,
    headers: { Allow: 'GET', 'Cache-Control': 'no-store' }
  });
}
