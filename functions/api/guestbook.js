const CREATE_GUESTBOOK = `
CREATE TABLE IF NOT EXISTS guestbook (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  visit_id INTEGER,
  created_at TEXT NOT NULL,
  day_key TEXT NOT NULL,
  name TEXT,
  note TEXT,
  page TEXT,
  country TEXT,
  city TEXT,
  device TEXT
)
`;

const CREATE_GUESTBOOK_INDEX = 'CREATE INDEX IF NOT EXISTS guestbook_time ON guestbook(created_at)';
const ADD_VISIT_ID = 'ALTER TABLE guestbook ADD COLUMN visit_id INTEGER';

const INSERT_ENTRY = `
INSERT INTO guestbook (created_at, day_key, visit_id, name, note, page, country, city, device)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`;

let schemaReady = null;

function ensureSchema(env) {
  if (!schemaReady) {
    schemaReady = (async () => {
      await env.VISITS_DB.batch([
        env.VISITS_DB.prepare(CREATE_GUESTBOOK),
        env.VISITS_DB.prepare(CREATE_GUESTBOOK_INDEX)
      ]);
      await env.VISITS_DB.prepare(ADD_VISIT_ID).run().catch(() => {});
    })().catch(() => {
      schemaReady = null;
    });
  }
  return schemaReady;
}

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

function cleanLine(value, max) {
  if (typeof value !== 'string') return null;
  const text = value.replace(/\s+/g, ' ').trim();
  return text ? text.slice(0, max) : null;
}

function cleanText(value, max) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text ? text.slice(0, max) : null;
}

function cleanVisitId(value) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

function deviceType(request) {
  const agent = request.headers.get('User-Agent') || '';
  return /Mobi|Android|iPhone|iPad|iPod|Windows Phone|IEMobile|Opera Mini/i.test(agent) ? 'phone' : 'computer';
}

export async function onRequestPost({ request, env }) {
  const headers = {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff'
  };
  const url = new URL(request.url);
  if (request.headers.get('Origin') !== url.origin) {
    return new Response(JSON.stringify({ ok: false, error: 'forbidden' }), { status: 403, headers });
  }

  const contentType = request.headers.get('Content-Type') || '';
  if (!contentType.toLowerCase().startsWith('application/json')) {
    return new Response(JSON.stringify({ ok: false, error: 'unsupported' }), { status: 415, headers });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'bad-request' }), { status: 400, headers });
  }

  const name = cleanLine(body && body.name, 60);
  const note = cleanLine(body && body.note, 300);
  const page = cleanText(body && body.page, 120);
  const visitId = cleanVisitId(body && body.visitId);

  if (!name && !note) {
    return new Response(JSON.stringify({ ok: false, error: 'empty' }), { status: 400, headers });
  }

  const cf = request.cf || {};
  const country = cleanText(cf.country, 2);
  const city = cleanText(cf.city, 80);
  const now = new Date();

  try {
    await ensureSchema(env);
    await env.VISITS_DB.prepare(INSERT_ENTRY)
      .bind(
        now.toISOString(),
        cairoDate(now),
        visitId,
        name,
        note,
        page,
        country ? country.toUpperCase() : null,
        city,
        deviceType(request)
      )
      .run();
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
