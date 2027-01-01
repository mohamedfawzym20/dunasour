// Temporary one-off: removes the two test guestbook rows and the test visit.
const TOKEN = 'k7q2m9v4x1';

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  if (url.searchParams.get('t') !== TOKEN) {
    return new Response('Not found', { status: 404 });
  }

  const out = {};

  try {
    const book = await env.VISITS_DB.prepare(
      "DELETE FROM guestbook WHERE name IN ('تجربة إضافة الزوار', 'فحص تقني') OR note = 'اختبار إدخال مباشر'"
    ).run();
    out.guestbookDeleted = book && book.meta ? book.meta.changes : null;
  } catch (error) {
    out.guestbookError = String(error).slice(0, 140);
  }

  try {
    const visit = await env.VISITS_DB.prepare('DELETE FROM visit_events WHERE id = 1').run();
    const removed = visit && visit.meta ? visit.meta.changes : 0;
    out.visitsDeleted = removed;
    if (removed > 0) {
      const today = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Africa/Cairo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).formatToParts(new Date());
      const fields = Object.fromEntries(today.map(({ type, value }) => [type, value]));
      const dayKey = `${fields.year}-${fields.month}-${fields.day}`;
      await env.VISITS_DB.prepare(
        `UPDATE visit_summary
         SET total = CASE WHEN total > 0 THEN total - 1 ELSE 0 END,
             day_count = CASE WHEN day_key = ? AND day_count > 0 THEN day_count - 1 ELSE day_count END
         WHERE id = 1`
      ).bind(dayKey).run();
      out.summaryAdjusted = true;
    }
  } catch (error) {
    out.visitError = String(error).slice(0, 140);
  }

  return new Response(JSON.stringify(out), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}
