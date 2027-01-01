const PAGE = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#071a2f">
  <meta name="robots" content="noindex, nofollow">
  <meta name="referrer" content="no-referrer">
  <title>عداد زيارات الموقع | محطة دناصور</title>
  <link rel="stylesheet" href="/counter.css?v=1">
  <script src="/counter.js?v=1" defer></script>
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
    </section>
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
