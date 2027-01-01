const UPDATE_SEEN = 'UPDATE visit_events SET last_seen_at = ? WHERE id = ?';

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

  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(null, { status: 204, headers });
  }

  const id = Number(body && body.id);
  if (!Number.isInteger(id) || id <= 0) {
    return new Response(null, { status: 204, headers });
  }

  try {
    await env.VISITS_DB.prepare(UPDATE_SEEN).bind(new Date().toISOString(), id).run();
  } catch {
    // Stay time is a nice-to-have; never fail the page over it.
  }

  return new Response(null, { status: 204, headers });
}

export async function onRequestGet() {
  return new Response('Method not allowed', {
    status: 405,
    headers: { Allow: 'POST', 'Cache-Control': 'no-store' }
  });
}
