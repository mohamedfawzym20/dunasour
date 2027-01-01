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
  browser_name TEXT,
  operating_system TEXT,
  device_language TEXT,
  lat REAL,
  lon REAL,
  last_seen_at TEXT
)
`;

const CREATE_EVENTS_INDEX = 'CREATE INDEX IF NOT EXISTS visit_events_time ON visit_events(visited_at)';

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

const ADD_LAST_SEEN = 'ALTER TABLE visit_events ADD COLUMN last_seen_at TEXT';
const ADD_BROWSER_NAME = 'ALTER TABLE visit_events ADD COLUMN browser_name TEXT';
const ADD_OPERATING_SYSTEM = 'ALTER TABLE visit_events ADD COLUMN operating_system TEXT';
const ADD_DEVICE_LANGUAGE = 'ALTER TABLE visit_events ADD COLUMN device_language TEXT';
const ADD_GUESTBOOK_VISIT_ID = 'ALTER TABLE guestbook ADD COLUMN visit_id INTEGER';

const INSERT_EVENT = `
INSERT INTO visit_events (visited_at, day_key, country, city, device, browser_name, operating_system, device_language, lat, lon, last_seen_at)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`;

const PRUNE_EVENTS = 'DELETE FROM visit_events WHERE visited_at < ?';

let schemaReady = null;

function ensureSchema(env) {
  if (!schemaReady) {
    schemaReady = (async () => {
      await env.VISITS_DB.batch([
        env.VISITS_DB.prepare(CREATE_EVENTS),
        env.VISITS_DB.prepare(CREATE_EVENTS_INDEX),
        env.VISITS_DB.prepare(CREATE_GUESTBOOK),
        env.VISITS_DB.prepare(CREATE_GUESTBOOK_INDEX)
      ]);
      // Older installs were created before the stay-time and visitor-metadata columns existed.
      await env.VISITS_DB.prepare(ADD_LAST_SEEN).run().catch(() => {});
      await env.VISITS_DB.prepare(ADD_BROWSER_NAME).run().catch(() => {});
      await env.VISITS_DB.prepare(ADD_OPERATING_SYSTEM).run().catch(() => {});
      await env.VISITS_DB.prepare(ADD_DEVICE_LANGUAGE).run().catch(() => {});
      await env.VISITS_DB.prepare(ADD_GUESTBOOK_VISIT_ID).run().catch(() => {});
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

function browserName(request) {
  const agent = request.headers.get('User-Agent') || '';
  if (/Edg(?:e|A|iOS)?\//i.test(agent)) return 'Microsoft Edge';
  if (/SamsungBrowser\//i.test(agent)) return 'Samsung Internet';
  if (/OPR\//i.test(agent) || /Opera\//i.test(agent)) return 'Opera';
  if (/Vivaldi\//i.test(agent)) return 'Vivaldi';
  if (/YaBrowser\//i.test(agent)) return 'Yandex Browser';
  if (/UCBrowser\//i.test(agent) || /UCWEB\//i.test(agent)) return 'UC Browser';
  if (/FxiOS\//i.test(agent) || /Firefox\//i.test(agent)) return 'Firefox';
  if (/CriOS\//i.test(agent) || /Chrome\//i.test(agent)) return 'Google Chrome';
  if (/Chromium\//i.test(agent)) return 'Chromium';
  if (/Safari\//i.test(agent)) return 'Safari';
  return null;
}

function cleanOperatingSystem(value) {
  const allowed = ['Android', 'iOS', 'iPadOS', 'Windows', 'ChromeOS', 'macOS', 'Linux'];
  return typeof value === 'string' && allowed.includes(value) ? value : null;
}

function cleanLanguage(value) {
  if (typeof value !== 'string') return null;
  const language = value.trim();
  return /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8}){0,3}$/.test(language) ? language.slice(0, 35) : null;
}

async function recordDetail(env, request, dayKey, payload) {
  const cf = request.cf || {};
  const country = cleanText(cf.country, 2);
  const city = cleanText(cf.city, 80);
  const now = new Date();
  const stamp = now.toISOString();

  const result = await env.VISITS_DB.prepare(INSERT_EVENT)
    .bind(
      stamp,
      dayKey,
      country ? country.toUpperCase() : null,
      city,
      deviceType(request),
      browserName(request),
      cleanOperatingSystem(payload.operatingSystem),
      cleanLanguage(payload.language),
      cityCoordinate(cf.latitude),
      cityCoordinate(cf.longitude),
      stamp
    )
    .run();

  if (Math.random() < 0.02) {
    const cutoff = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000).toISOString();
    await env.VISITS_DB.prepare(PRUNE_EVENTS).bind(cutoff).run();
  }

  const meta = result && result.meta ? result.meta : null;
  return meta && meta.last_row_id ? Number(meta.last_row_id) : null;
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
  const dayKey = cairoDate();

  try {
    await env.VISITS_DB.prepare(UPSERT_VISIT).bind(dayKey).run();
  } catch {
    return new Response(JSON.stringify({ error: 'Counter unavailable' }), { status: 503, headers });
  }

  let id = null;
  try {
    await ensureSchema(env);
    id = await recordDetail(env, request, dayKey, payload);
  } catch {
    // A detail row failing must never lose the visit itself.
  }

  return new Response(JSON.stringify({ id }), { status: 200, headers });
}

export async function onRequestGet() {
  return new Response('Method not allowed', {
    status: 405,
    headers: { Allow: 'POST', 'Cache-Control': 'no-store' }
  });
}
