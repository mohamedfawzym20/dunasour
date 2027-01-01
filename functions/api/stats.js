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
const RECENT = `
SELECT visited_at, country, city, device
FROM visit_events
ORDER BY id DESC
LIMIT 40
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

function number(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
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
    recent: []
  };
}

function buildStats(summary, today, geo, cities, devices, recent) {
  const stats = emptyStats(summary, today);
  stats.since = geo && geo.first_at ? String(geo.first_at) : null;
  stats.visits = geo ? number(geo.visits) : 0;

  for (const row of devices || []) {
    const key = row.device === 'phone' ? 'phone' : 'computer';
    stats.devices[key] += number(row.visits);
  }

  const countryTotals = new Map();
  for (const row of cities || []) {
    if (!row.city && !row.country) continue;
    const code = row.country ? String(row.country).toUpperCase() : '';
    const count = number(row.visits);
    const lat = Number.isFinite(Number(row.lat)) && row.lat !== null ? Number(row.lat) : null;
    const lon = Number.isFinite(Number(row.lon)) && row.lon !== null ? Number(row.lon) : null;
    stats.cities.push({
      country: code || null,
      city: row.city ? String(row.city) : null,
      visits: count,
      lat,
      lon,
      last: row.last_at ? String(row.last_at) : null
    });
    if (code) countryTotals.set(code, (countryTotals.get(code) || 0) + count);
  }

  stats.countries = [...countryTotals.entries()]
    .map(([code, visits]) => ({ code, visits }))
    .sort((a, b) => b.visits - a.visits);

  stats.recent = (recent || []).map((row) => ({
    at: row.visited_at ? String(row.visited_at) : null,
    country: row.country ? String(row.country).toUpperCase() : null,
    city: row.city ? String(row.city) : null,
    device: row.device === 'phone' ? 'phone' : 'computer'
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
    const [summaryResult, geoResult, cityResult, deviceResult, recentResult] = await env.VISITS_DB.batch([
      env.VISITS_DB.prepare(SUMMARY),
      env.VISITS_DB.prepare(GEO_TOTALS),
      env.VISITS_DB.prepare(BY_CITY),
      env.VISITS_DB.prepare(BY_DEVICE),
      env.VISITS_DB.prepare(RECENT)
    ]);
    const summary = summaryResult.results[0] || null;
    const stats = buildStats(
      summary,
      today,
      geoResult.results[0] || null,
      cityResult.results,
      deviceResult.results,
      recentResult.results
    );
    return new Response(JSON.stringify(stats), { status: 200, headers });
  } catch {
    // The detail table may not exist yet; keep the plain totals working.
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
