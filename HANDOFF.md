# HANDOFF — dunasour plant site

Owner: Mohamed Fawzy El-Sisi. His name (محمد فوزي السيسي) is the only name on the site, in the footer as «تصميم: محمد فوزي السيسي». No other branding.

- Live: https://mohamedfawzym20.github.io/dunasour/
- Panel: https://mohamedfawzym20.github.io/dunasour/control.html (not linked from public pages, noindex)
- Repo: mohamedfawzym20/dunasour, branch `main`
- Arabic RTL, phone-first, dark blue / white / cyan, soft click sounds with a toggle.

Ground rules: real plant values only, never invent a figure; missing facts show placeholders («يُضاف لاحقًا»). The construction cost is published as «تُطلب من الإدارة المختصة», never as a number.

## File map
- `content.json` — single source of every text and value on the site. The panel writes only this file.
- `index.html` — home: hero, QR, the nine section cards, quick facts, plant stats.
- `section.html?id=<id>` — one template for every section page, rendered from content.json.
- `station.html` — plant data tables.
- `app.js` — renders content.json into the three pages above, plus the sound toggle and the collapsible stages list.
- `style.css` — all styling.
- `control.html` + `control.js` — the admin panel he uses himself.
- `stages.html`, `security.html`, `admin.html`, `store.html`, `workshop.html`, `power.html`, `diesel.html`, `blowers.html`, `chlorine.html` — small redirect stubs to `section.html?id=…`, kept for old links and the QR.
- `hero.jpg`, `qr.svg`, `robots.txt`, `images/` (panel photo uploads).

Sections and their ids: stages (مراحل المعالجة), security, admin, store, workshop, power, diesel, blowers, chlorine.

Block types inside a section: `table`, `stages` (collapsible list, one button per stage), `steps`, `text`, placeholder.

## How the panel saves
The panel reads `content.json` through the GitHub contents API and writes it back as a commit on `main`. The write token lives only in his browser localStorage; it is not in this repo and must never be committed, written to a file, or sent in a message. Our record of it is the vault entry named «GitHub token (dunasour admin panel)»; it is a fine-grained token limited to this repo, currently without an expiry (rotation was reviewed and deferred).

The panel validates before saving, shows a plain-Arabic summary of changes, and can restore an earlier version from commit history.

## Deploy
Commit to `main`; GitHub Pages rebuilds in about 30 seconds. Pages serves `cache-control: max-age=600`, so after a change verify with a cache-buster query (`?t=…`). `app.js` already fetches `content.json?t=Date.now()` with `no-store`, so content edits appear at once; code and CSS edits can take up to 10 minutes to reach a device that already has them cached.

## Security rules that must not be broken
- Nothing from `content.json` is ever parsed as HTML. Site text goes through `textContent`; the panel's HTML strings pass every content value through `h()`; image URLs pass through `safeUrl()` (site) or `safeSrc()` (panel), which allow only relative paths, http(s), and `data:image/`.
- `index.html`, `section.html`, `station.html`, `control.html` carry a CSP meta with `script-src 'self'`. Do not add an inline `<script>`, an inline handler (`onclick=`, `onload=`, `onerror=`), or a third-party script to those pages: it will be blocked. The Google Fonts link is a plain stylesheet for the same reason.
- The panel's token sits in localStorage, so no injected script may ever run on `control.html`. Keep the escaping rules above intact when adding features.
- `connect-src` is `'self'` on the public pages and adds `https://api.github.com` on the panel only.

## Pending from him
- Text and a photo for each of the 8 stages in «مراحل المعالجة». The fields already exist in the panel (اسم / شرح / صورة per stage, add, remove, reorder); until he fills them the page shows «الشرح يُضاف لاحقًا».
- Descriptions and photos for the other eight sections.
- A map of the plant and a guided-tour idea he mentioned but has not approved: do not build either until he approves.
