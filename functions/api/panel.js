// نقطة الحفظ للوحة التحكم — الباسورد والتحقق هنا على السيرفر، والتوكن مش بيوصل للمتصفح.
const OWNER = 'mohamedfawzym20';
const REPO = 'dunasour';
const PATH = 'content.json';
const BRANCH = 'main';

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });
}

async function sha256hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function toBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

export async function onRequestPost(context) {
  const { request, env } = context;

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ ok: false, error: 'bad-request' }, 400);
  }

  if (!env.PANEL_PASS_HASH || !env.PANEL_SALT) return json({ ok: false, error: 'not-configured' }, 500);

  const password = String(body.password || '');
  const hash = await sha256hex(env.PANEL_SALT + ':' + password);
  if (hash !== env.PANEL_PASS_HASH) return json({ ok: false, error: 'auth' }, 401);

  if (body.action === 'check') return json({ ok: true });
  if (body.action !== 'save') return json({ ok: false, error: 'bad-action' }, 400);

  const content = body.content;
  if (!content || typeof content !== 'object' || Array.isArray(content)) {
    return json({ ok: false, error: 'bad-content' }, 400);
  }
  if (!env.GITHUB_TOKEN) return json({ ok: false, error: 'not-configured' }, 500);

  const api = 'https://api.github.com/repos/' + OWNER + '/' + REPO + '/contents/' + PATH;
  const headers = {
    Authorization: 'Bearer ' + env.GITHUB_TOKEN,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'dunasour-panel',
    'content-type': 'application/json'
  };

  const cur = await fetch(api + '?ref=' + BRANCH + '&t=' + Date.now(), { headers });
  let sha = null;
  if (cur.ok) {
    const info = await cur.json();
    sha = info.sha;
  } else if (cur.status !== 404) {
    return json({ ok: false, error: 'github-read-' + cur.status }, 502);
  }

  const payload = {
    message: 'تحديث المحتوى من لوحة التحكم',
    content: toBase64(JSON.stringify(content, null, 2) + '\n'),
    branch: BRANCH
  };
  if (sha) payload.sha = sha;

  let res = await fetch(api, { method: 'PUT', headers, body: JSON.stringify(payload) });
  if ((res.status === 409 || res.status === 422) && sha) {
    const again = await fetch(api + '?ref=' + BRANCH + '&t=' + Date.now(), { headers });
    if (again.ok) {
      const info = await again.json();
      payload.sha = info.sha;
      res = await fetch(api, { method: 'PUT', headers, body: JSON.stringify(payload) });
    }
  }

  if (!res.ok) {
    const t = await res.text();
    return json({ ok: false, error: 'github-write-' + res.status + ' ' + t.slice(0, 120) }, 502);
  }

  const out = await res.json();
  return json({ ok: true, commit: (out.commit && out.commit.sha) || '' });
}
