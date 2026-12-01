// Saves Moodle pages (intro + quiz overview) as standalone HTML with light styling.
// Usage: node scripts/save-pages.js <email> <password>
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PAGES = path.join(ROOT, 'pages');
const BASE = 'https://openstudies.vdu.lt';

const [email, password] = process.argv.slice(2);
if (!email || !password) {
  console.error('usage: node scripts/save-pages.js <email> <password>');
  process.exit(1);
}

let cookies = new Map();

function cookieHeader() {
  return [...cookies.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
}

function storeCookies(res) {
  const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  for (const c of raw) {
    const [pair] = c.split(';');
    const idx = pair.indexOf('=');
    if (idx > 0) cookies.set(pair.slice(0, idx), pair.slice(idx + 1));
  }
}

async function get(url) {
  const res = await fetch(url, { headers: { cookie: cookieHeader() }, redirect: 'manual' });
  storeCookies(res);
  return res;
}

async function post(url, form) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { cookie: cookieHeader(), 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(form),
    redirect: 'manual',
  });
  storeCookies(res);
  return res;
}

function wrap(title, inner) {
  return `<!doctype html>
<html lang="uk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
  body { margin: 0; background: #f4f5f7; color: #111827; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; line-height: 1.6; }
  .bar { background: #1f2937; color: #fff; padding: 10px 16px; font-size: 14px; }
  .bar a { color: #fff; opacity: .8; text-decoration: none; }
  main { max-width: 820px; margin: 24px auto 60px; background: #fff; border: 1px solid #e5e7eb; border-radius: 14px; padding: 28px 32px; }
  h1, h2, h3 { line-height: 1.25; }
  img { max-width: 100%; height: auto; }
  table { border-collapse: collapse; } td, th { padding: 4px 8px; }
  a { color: #6d28d9; }
</style>
</head>
<body>
<div class="bar"><a href="../index.html">← Назад к курсу</a></div>
<main>
${inner}
</main>
</body>
</html>`;
}

function extract(html, marker) {
  // keep the main content block, drop scripts
  const noScripts = html.replace(/<script[\s\S]*?<\/script>/gi, '');
  const start = noScripts.indexOf('<div role="main"');
  const regionStart = start >= 0 ? start : noScripts.indexOf('<main');
  let body = regionStart >= 0 ? noScripts.slice(regionStart) : noScripts;
  const endMarkers = ['<footer', '</main>'];
  for (const m of endMarkers) {
    const i = body.indexOf(m);
    if (i > 0) body = body.slice(0, i);
  }
  return `<!-- ${marker} -->\n` + body;
}

(async () => {
  fs.mkdirSync(PAGES, { recursive: true });

  const loginPage = await (await get(`${BASE}/login/index.php`)).text();
  const tokenMatch = loginPage.match(/name="logintoken" value="([^"]+)"/);
  if (!tokenMatch) throw new Error('logintoken not found');

  const loginRes = await post(`${BASE}/login/index.php`, {
    username: email,
    password,
    logintoken: tokenMatch[1],
  });
  const loc = loginRes.headers.get('location');
  console.log('login status', loginRes.status, '->', loc);
  if (loginRes.status !== 303) throw new Error('login failed');

  const pages = [
    ['apie-priemone.html', `${BASE}/mod/page/view.php?id=17842`, 'intro page'],
    ['baigiamasis-testas.html', `${BASE}/mod/quiz/view.php?id=17821`, 'final quiz overview'],
  ];

  for (const [file, url, marker] of pages) {
    const html = await (await get(url)).text();
    const inner = extract(html, marker);
    fs.writeFileSync(path.join(PAGES, file), wrap(marker, inner));
    console.log('saved', file, (inner.length / 1024).toFixed(1) + ' KB');
  }
})();
