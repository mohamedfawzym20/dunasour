const ADD_VISITOR_NAME = 'ALTER TABLE visit_events ADD COLUMN visitor_name TEXT';
const UPDATE_NAME = 'UPDATE visit_events SET visitor_name = ? WHERE id = ?';

let schemaReady = null;

function ensureSchema(env) {
  if (!schemaReady) {
    schemaReady = (async () => {
      // Older installs were created before the visitor-name column existed.
      await env.VISITS_DB.prepare(ADD_VISITOR_NAME).run().catch(() => {});
    })().catch(() => {
      schemaReady = null;
    });
  }
  return schemaReady;
}

function cleanName(value) {
  if (typeof value !== 'string') return null;
  const text = value.replace(/\s+/g, ' ').trim();
  return text ? text.slice(0, 60) : null;
}

function cleanId(value) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

export async function onRequestPost({ request, env }) {
  const headers = {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff'
  };
  const url = new URL(request.url);
  if (request.headers.get('Origin') !== url.origin) {
    return new Response('Forbidden', { status: 403, headers: { 'Cache-Control': 'no-store' } });
  }

  const contentType = request.headers.get('Content-Type') || '';
  if (!contentType.toLowerCase().startsWith('application/json')) {
    return new Response('Unsupported Media Type', {
      status: 415,
      headers: { 'Cache-Control': 'no-store' }
    });
  }

  let body = {};
  try { body = await request.json(); } catch {}
  const payload = body && typeof body === 'object' && !Array.isArray(body) ? body : {};

  const id = cleanId(payload.id);
  const name = cleanName(payload.name);
  if (!id || !name) {
    return new Response(JSON.stringify({ ok: false, error: 'bad-request' }), { status: 400, headers });
  }

  try {
    await ensureSchema(env);
    const result = await env.VISITS_DB.prepare(UPDATE_NAME).bind(name, id).run();
    const changed = result && result.meta ? Number(result.meta.changes) : 0;
    if (!changed) {
      return new Response(JSON.stringify({ ok: false, error: 'unknown-visit' }), { status: 404, headers });
    }
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'unavailable' }), { status: 503, headers });
  }

  return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
}

export async function onRequestGet() {
  return new Response('Method not allowed', {
    status: 405,
    headers: { Allow: 'POST', 'Cache-Control': 'no-store' }
  });
}
