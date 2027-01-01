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

const CREATE_EVENTS = `
CREATE TABLE IF NOT EXISTS visit_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  visited_at TEXT NOT NULL,
  day_key TEXT NOT NULL,
  country TEXT,
  city TEXT,
  device TEXT,
  lat REAL,
  lon REAL
)
`;

const CREATE_INDEX = 'CREATE INDEX IF NOT EXISTS visit_events_time ON visit_events(visited_at)';

const INSERT_EVENT = `
INSERT INTO visit_events (visited_at, day_key, country, city, device, lat, lon)
VALUES (?, ?, ?, ?, ?, ?, ?)
`;

const PRUNE_EVENTS = 'DELETE FROM visit_events WHERE visited_at < ?';

let schemaReady = null;

function ensureSchema(env) {
  if (!schemaReady) {
    schemaReady = env.VISITS_DB.batch([
      env.VISITS_DB.prepare(CREATE_EVENTS),
      env.VISITS_DB.prepare(CREATE_INDEX)
    ]).catch(() => {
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

function cleanText(value, max) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text ? text.slice(0, max) : null;
}

function cityCoordinate(value) {
  const number = typeof value === 'number' ? value : parseFloat(value);
  if (!Number.isFinite(number)) return null;
  return Math.round(number * 10) / 10;
}

function deviceType(request) {
  const agent = request.headers.get('User-Agent') || '';
  return /Mobi|Android|iPhone|iPad|iPod|Windows Phone|IEMobile|Opera Mini/i.test(agent) ? 'phone' : 'computer';
}

async function recordDetail(env, request, dayKey) {
  const cf = request.cf || {};
  const country = cleanText(cf.country, 2);
  const city = cleanText(cf.city, 80);
  const now = new Date();
  await env.VISITS_DB.prepare(INSERT_EVENT)
    .bind(
      now.toISOString(),
      dayKey,
      country ? country.toUpperCase() : null,
      city,
      deviceType(request),
      cityCoordinate(cf.latitude),
      cityCoordinate(cf.longitude)
    )
    .run();

  if (Math.random() < 0.02) {
    const cutoff = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000).toISOString();
    await env.VISITS_DB.prepare(PRUNE_EVENTS).bind(cutoff).run();
  }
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

  const dayKey = cairoDate();

  try {
    await env.VISITS_DB.prepare(UPSERT_VISIT).bind(dayKey).run();
  } catch {
    return new Response('Counter unavailable', { status: 503, headers });
  }

  try {
    await ensureSchema(env);
    await recordDetail(env, request, dayKey);
  } catch {
    // A detail row failing must never lose the visit itself.
  }

  return new Response(null, { status: 204, headers });
}

export async function onRequestGet() {
  return new Response('Method not allowed', {
    status: 405,
    headers: { Allow: 'POST', 'Cache-Control': 'no-store' }
  });
}
