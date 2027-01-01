const UPSERT_VISIT = `
INSERT INTO visit_summary (id, total, day_key, day_count)
VALUES (1, 1, ?, 1)
ON CONFLICT(id) DO UPDATE SET
  total = visit_summary.total + 1,
  day_count = CASE
    WHEN visit_summary.day_key = excluded.day_key THEN visit_summary.day_count + 1
    ELSE 1
  END,
  day_key = excluded.day_key
`;

function cairoDate(value = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(value);
  const fields = Object.fromEntries(parts.map(({ type, value: part }) => [type, part]));
  return `${fields.year}-${fields.month}-${fields.day}`;
}

export async function onRequestPost({ request, env }) {
  const headers = { 'Cache-Control': 'no-store' };
  const url = new URL(request.url);
  if (request.headers.get('Origin') !== url.origin) {
    return new Response('Forbidden', { status: 403, headers });
  }

  const contentType = request.headers.get('Content-Type') || '';
  if (!contentType.toLowerCase().startsWith('application/json')) {
    return new Response('Unsupported Media Type', { status: 415, headers });
  }

  try {
    await env.VISITS_DB.prepare(UPSERT_VISIT).bind(cairoDate()).run();
    return new Response(null, { status: 204, headers });
  } catch {
    return new Response('Counter unavailable', { status: 503, headers });
  }
}

export async function onRequestGet() {
  return new Response('Method not allowed', {
    status: 405,
    headers: { Allow: 'POST', 'Cache-Control': 'no-store' }
  });
}
