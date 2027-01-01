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

export async function onRequestGet({ request, env }) {
  const headers = {
    'Cache-Control': 'no-store, max-age=0',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff'
  };
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) {
    return new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403, headers });
  }

  try {
    const today = cairoDate();
    const row = await env.VISITS_DB.prepare(
      'SELECT total, day_key, day_count FROM visit_summary WHERE id = 1'
    ).first();
    return new Response(JSON.stringify({
      total: row ? Number(row.total) : 0,
      today: row && row.day_key === today ? Number(row.day_count) : 0
    }), { status: 200, headers });
  } catch {
    return new Response(JSON.stringify({ error: 'Counter unavailable' }), { status: 503, headers });
  }
}

export async function onRequestPost() {
  return new Response('Method not allowed', {
    status: 405,
    headers: { Allow: 'GET', 'Cache-Control': 'no-store' }
  });
}
