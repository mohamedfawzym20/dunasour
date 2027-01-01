const SUMMARY = 'SELECT total, day_key, day_count FROM visit_summary WHERE id = 1';
const GEO_TOTALS = 'SELECT COUNT(*) AS visits, MIN(visited_at) AS first_at FROM visit_events';
const BY_CITY = `
SELECT country, city, lat, lon, COUNT(*) AS visits, MAX(visited_at) AS last_at
FROM visit_events
GROUP BY country, city
ORDER BY visits DESC, last_at DESC
LIMIT 200
`;
const BY_DEVICE = 'SELECT device, COUNT(*) AS visits FROM visit_events GROUP BY device';
const AVG_STAY = `
SELECT AVG((julianday(last_seen_at) - julianday(visited_at)) * 86400) AS seconds
FROM visit_events
WHERE last_seen_at IS NOT NULL
`;
const RECENT = `
SELECT id, visited_at, country, city, device, browser_name, operating_system, device_language, visitor_name, last_seen_at
FROM visit_events
ORDER BY id DESC
LIMIT 40
`;
const GUESTBOOK = `
SELECT g.visit_id, g.created_at, g.name, g.note, g.page, g.country, g.city, g.device,
       v.id AS visit_event_id, v.visited_at AS visit_visited_at, v.country AS visit_country,
       v.city AS visit_city, v.device AS visit_device, v.browser_name AS visit_browser,
       v.operating_system AS visit_os, v.device_language AS visit_language,
       v.last_seen_at AS visit_last_seen_at
FROM guestbook g
LEFT JOIN visit_events v ON v.id = g.visit_id
ORDER BY g.id DESC
LIMIT 30
`;
const GUESTBOOK_COUNT = 'SELECT COUNT(*) AS entries FROM guestbook';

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
const ADD_LAST_SEEN = 'ALTER TABLE visit_events ADD COLUMN last_seen_at TEXT';
const ADD_BROWSER_NAME = 'ALTER TABLE visit_events ADD COLUMN browser_name TEXT';
const ADD_OPERATING_SYSTEM = 'ALTER TABLE visit_events ADD COLUMN operating_system TEXT';
const ADD_DEVICE_LANGUAGE = 'ALTER TABLE visit_events ADD COLUMN device_language TEXT';
const ADD_VISITOR_NAME = 'ALTER TABLE visit_events ADD COLUMN visitor_name TEXT';
const ADD_GUESTBOOK_VISIT_ID = 'ALTER TABLE guestbook ADD COLUMN visit_id INTEGER';

let schemaReady = null;

function ensureSchema(env) {
  if (!schemaReady) {
    schemaReady = (async () => {
      await env.VISITS_DB.prepare(CREATE_GUESTBOOK).run();
      await env.VISITS_DB.prepare(ADD_LAST_SEEN).run().catch(() => {});
      await env.VISITS_DB.prepare(ADD_BROWSER_NAME).run().catch(() => {});
      await env.VISITS_DB.prepare(ADD_OPERATING_SYSTEM).run().catch(() => {});
      await env.VISITS_DB.prepare(ADD_DEVICE_LANGUAGE).run().catch(() => {});
      await env.VISITS_DB.prepare(ADD_VISITOR_NAME).run().catch(() => {});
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

function number(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function secondsBetween(from, to) {
  if (!from || !to) return null;
  const start = Date.parse(from);
  const end = Date.parse(to);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  const diff = Math.round((end - start) / 1000);
  return diff > 0 ? diff : 0;
}

function emptyStats(summary, today) {
  return {
    total: summary ? number(summary.total) : 0,
    today: summary && summary.day_key === today ? number(summary.day_count) : 0,
    since: null,
    visits: 0,
    devices: { phone: 0, computer: 0 },
    countries: [],
    cities: [],
    recent: [],
    avgSeconds: 0,
    messages: 0,
    guestbook: []
  };
}

function buildStats(summary, today, geo, cities, devices, avg, recent) {
  const stats = emptyStats(summary, today);
  stats.since = geo && geo.first_at ? String(geo.first_at) : null;
  stats.visits = geo ? number(geo.visits) : 0;
  stats.avgSeconds = avg ? Math.round(number(avg.seconds)) : 0;

  for (const row of devices || []) {
    const key = row.device === 'phone' ? 'phone' : 'computer';
    stats.devices[key] += number(row.visits);
  }

  const countryTotals = new Map();
  for (const row of cities || []) {
    if (!row.city && !row.country) continue;
    const code = row.country ? String(row.country).toUpperCase() : '';
    const count = number(row.visits);
    const lat = row.lat === null || row.lat === undefined ? null : Number(row.lat);
    const lon = row.lon === null || row.lon === undefined ? null : Number(row.lon);
    stats.cities.push({
      country: code || null,
      city: row.city ? String(row.city) : null,
      visits: count,
      lat: Number.isFinite(lat) ? lat : null,
      lon: Number.isFinite(lon) ? lon : null,
      last: row.last_at ? String(row.last_at) : null
    });
    if (code) countryTotals.set(code, (countryTotals.get(code) || 0) + count);
  }

  stats.countries = [...countryTotals.entries()]
    .map(([code, visits]) => ({ code, visits }))
    .sort((a, b) => b.visits - a.visits);

  stats.recent = (recent || []).map((row) => ({
    id: row.id ? Number(row.id) : null,
    at: row.visited_at ? String(row.visited_at) : null,
    country: row.country ? String(row.country).toUpperCase() : null,
    city: row.city ? String(row.city) : null,
    device: row.device === 'phone' ? 'phone' : 'computer',
    browser: row.browser_name ? String(row.browser_name) : null,
    os: row.operating_system ? String(row.operating_system) : null,
    language: row.device_language ? String(row.device_language) : null,
    name: row.visitor_name ? String(row.visitor_name) : null,
    seconds: secondsBetween(row.visited_at, row.last_seen_at)
  }));

  return stats;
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

  const today = cairoDate();

  try {
    await ensureSchema(env);
  } catch {
    // Fall through; the queries below report what they can.
  }

  try {
    const [summaryResult, geoResult, cityResult, deviceResult, avgResult, recentResult] = await env.VISITS_DB.batch([
      env.VISITS_DB.prepare(SUMMARY),
      env.VISITS_DB.prepare(GEO_TOTALS),
      env.VISITS_DB.prepare(BY_CITY),
      env.VISITS_DB.prepare(BY_DEVICE),
      env.VISITS_DB.prepare(AVG_STAY),
      env.VISITS_DB.prepare(RECENT)
    ]);
    const stats = buildStats(
      summaryResult.results[0] || null,
      today,
      geoResult.results[0] || null,
      cityResult.results,
      deviceResult.results,
      avgResult.results[0] || null,
      recentResult.results
    );

    try {
      const [entriesResult, countResult] = await env.VISITS_DB.batch([
        env.VISITS_DB.prepare(GUESTBOOK),
        env.VISITS_DB.prepare(GUESTBOOK_COUNT)
      ]);
      stats.messages = countResult.results[0] ? number(countResult.results[0].entries) : 0;
      stats.guestbook = (entriesResult.results || []).map((row) => ({
        at: row.created_at ? String(row.created_at) : null,
        visitId: row.visit_id ? Number(row.visit_id) : null,
        name: row.name ? String(row.name) : null,
        note: row.note ? String(row.note) : null,
        page: row.page ? String(row.page) : null,
        country: row.country ? String(row.country).toUpperCase() : null,
        city: row.city ? String(row.city) : null,
        device: row.device === 'phone' ? 'phone' : 'computer',
        visit: row.visit_event_id ? {
          id: Number(row.visit_event_id),
          at: row.visit_visited_at ? String(row.visit_visited_at) : null,
          country: row.visit_country ? String(row.visit_country).toUpperCase() : null,
          city: row.visit_city ? String(row.visit_city) : null,
          device: row.visit_device === 'phone' ? 'phone' : 'computer',
          browser: row.visit_browser ? String(row.visit_browser) : null,
          os: row.visit_os ? String(row.visit_os) : null,
          language: row.visit_language ? String(row.visit_language) : null,
          seconds: secondsBetween(row.visit_visited_at, row.visit_last_seen_at)
        } : null
      }));
    } catch {
      // Guestbook may not exist yet; the visit stats still stand.
    }

    return new Response(JSON.stringify(stats), { status: 200, headers });
  } catch {
    // The detail tables may not exist yet; keep the plain totals working.
    try {
      const row = await env.VISITS_DB.prepare(SUMMARY).first();
      return new Response(JSON.stringify(emptyStats(row, today)), { status: 200, headers });
    } catch {
      return new Response(JSON.stringify({ error: 'Counter unavailable' }), { status: 503, headers });
    }
  }
}

export async function onRequestPost() {
  return new Response('Method not allowed', {
    status: 405,
    headers: { Allow: 'GET', 'Cache-Control': 'no-store' }
  });
}
