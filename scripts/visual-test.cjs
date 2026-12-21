// Visual + URL + bytes parity check: old site (git worktree of BASELINE_REF) vs dist/.
// Usage: npm run test:visual   (needs `npm run build` first; the npm script does it)
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, '.visual');
const BASE_DIR = path.join(OUT, 'baseline');
const NEW_DIR = path.join(ROOT, 'dist');
const BASELINE_REF = process.env.BASELINE_REF || '4662d08'; // last pre-migration commit (local/origin main are stale here);
const LAYOUT_MAX = Number(process.env.LAYOUT_MAX ?? 0.1); // % of pixels
const IMAGE_MAX = Number(process.env.IMAGE_MAX ?? 1); // % of pixels
const CHANNEL_DELTA = Number(process.env.CHANNEL_DELTA ?? 48);

// Old URLs that are allowed to disappear because the image moves to src/assets (served as /_astro/...).
const MOVED_IMAGES = [
  ...['0379', '0643', '1360', '1432', '2198', '3138', '3199', '4050'].map((n) => `img/photography/jorge-frias-${n}.jpeg`),
  'img/film-sims-banner.jpg',
  'img/portfolio-trm-web.webp',
  'img/portfolio-pmf-web.webp',
  'img/portfolio-ppm-heading.png',
  'img/reliby-icon.png',
  'img/pocket-pass-manager-icon.png',
  'img/pimpmyfuji-wordmark.png',
  ...['reliby-team.jpeg', 'raw-discovery.png', 'tailored-discovery.png', 'direct-to-try-on.png', 'product-page.png',
    'ar-experience.png', 'pressure-banner.png', 'sharing.png', 'try-on-button.jpg', 'quick-info.jpg', 'photography-sample.jpg',
  ].map((f) => `pages/reliby-case-study/img/${f}`),
];
const PAGES = [
  ['home', '/'],
  ['404', '/404.html'],
  ['reliby', '/pages/reliby-case-study/'],
  ['resume-monster', '/pages/resume-monster-case-study/'],
  ['film', '/photo/film-simulations-layered/'],
  ['film-releases', '/photo/film-simulations-layered/releases.html'],
];
const WIDTHS = [1440, 390];
// Owner-approved copy change: the readout no longer wraps at 390, so these pages are 15px shorter.
// Compared top-aligned up to the first differing row, then bottom-aligned, same thresholds.
const EXPECTED_REFLOW = new Set(['film@390', 'film-releases@390']);
// Visible text that is intentionally different (removed from the new pages), per page name.
const EXPECTED_TEXT_REMOVED = { film: [' · No cookies, no tracking on this page'], 'film-releases': [' · No cookies, no tracking on this page'] };
// analytics.js is an intentional addition on the new site, so it is excluded from the script-bytes check.
const SCRIPT_BYTES_IGNORE = /\/assets\/analytics\.js$/;

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.m4v': 'video/mp4',
  '.xml': 'application/xml', '.txt': 'text/plain' };

function serve(root) {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = path.join(root, p);
    if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    let status = 200;
    if (!fs.existsSync(file)) { file = path.join(root, '404.html'); status = 404; }
    if (!fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    const body = fs.readFileSync(file);
    res.writeHead(status, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'content-length': body.length });
    res.end(req.method === 'HEAD' ? undefined : body);
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok({ server, url: `http://127.0.0.1:${server.address().port}` })));
}

function walk(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name === '.git') return [];
    const full = path.join(dir, e.name);
    return e.isDirectory() ? walk(full, base) : [path.relative(base, full).split(path.sep).join('/')];
  });
}

function ensureBaseline() {
  const rev = (cwd, ref) => execFileSync('git', ['rev-parse', ref], { cwd }).toString().trim();
  if (fs.existsSync(path.join(BASE_DIR, 'index.html'))) {
    if (rev(BASE_DIR, 'HEAD') === rev(ROOT, BASELINE_REF + '^{commit}')) return;
    execFileSync('git', ['checkout', '--detach', BASELINE_REF], { cwd: BASE_DIR, stdio: 'inherit' });
    return;
  }
  fs.mkdirSync(OUT, { recursive: true });
  execFileSync('git', ['worktree', 'prune'], { cwd: ROOT });
  execFileSync('git', ['worktree', 'add', '--detach', BASE_DIR, BASELINE_REF], { cwd: ROOT, stdio: 'inherit' });
}

// Runs in the browser: compares two PNGs, returns pixel stats and a red-overlay diff PNG (data URL).
async function compareInBrowser([aUrl, bUrl, delta, reflow]) {
  const load = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
  const [a, b] = await Promise.all([load(aUrl), load(bUrl)]);
  if (a.width !== b.width) return { sizeMismatch: [`${a.width}x${a.height}`, `${b.width}x${b.height}`] };
  if (a.height !== b.height && !reflow) return { sizeMismatch: [`${a.width}x${a.height}`, `${b.width}x${b.height}`] };
  const draw = (img) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0); return [c, x, x.getImageData(0, 0, c.width, c.height)]; };
  const [, , da] = draw(a); const [oc, ox, db] = draw(b);
  const W = a.width, ha = a.height, hb = b.height, H = Math.min(ha, hb);
  const rowDiffers = (ya, yb) => { for (let x = 0; x < W * 4; x += 4) { const i = ya * W * 4 + x, j = yb * W * 4 + x;
    if (da.data[i] !== db.data[j] || da.data[i + 1] !== db.data[j + 1] || da.data[i + 2] !== db.data[j + 2]) return true; } return false; };
  // Top-aligned until the first differing row (the reflow point), bottom-aligned after it.
  let split = H;
  if (reflow) { split = 0; while (split < H && !rowDiffers(split, split)) split++; }
  const out = ox.createImageData(W, hb);
  let any = 0, over = 0;
  for (let y = 0; y < hb; y++) {
    const ya = y < split ? y : y - (hb - ha);
    for (let x = 0; x < W * 4; x += 4) {
      const j = y * W * 4 + x, i = ya * W * 4 + x;
      const d = ya < 0 || ya >= ha ? 255 : Math.max(Math.abs(da.data[i] - db.data[j]), Math.abs(da.data[i + 1] - db.data[j + 1]), Math.abs(da.data[i + 2] - db.data[j + 2]));
      if (d > (reflow ? 2 : 0)) any++; // reflow: gradients dither by absolute position, so a 15px shift moves values by up to 2
      const bad = d > delta; if (bad) over++;
      out.data[j] = bad ? 255 : db.data[j] >> 1; out.data[j + 1] = bad ? 0 : db.data[j + 1] >> 1;
      out.data[j + 2] = bad ? 0 : db.data[j + 2] >> 1; out.data[j + 3] = 255;
    }
  }
  ox.putImageData(out, 0, 0);
  const total = W * hb;
  return { total, split, heights: [ha, hb], anyPct: (any / total) * 100, overPct: (over / total) * 100, diff: oc.toDataURL('image/png') };
}

// Short diff: first differing word index with a few words of context from each side.
function wordDiff(a, b) {
  const x = a.split(' '), y = b.split(' ');
  let i = 0; while (i < x.length && i < y.length && x[i] === y[i]) i++;
  return `at word ${i}: old "${x.slice(Math.max(0, i - 3), i + 4).join(' ')}" vs new "${y.slice(Math.max(0, i - 3), i + 4).join(' ')}"`;
}

async function shoot(browser, baseUrl, pagePath, width) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => { let s = 42; Math.random = () => ((s = (s * 16807) % 2147483647) / 2147483647); });
  const bytes = { image: 0, script: 0 };
  // Only localhost is reachable: external hosts (GitHub API, gtag, fonts) would make results flaky.
  await ctx.route('**/*', (r) => (new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort()));
  const pg = await ctx.newPage();
  pg.on('response', (r) => {
    const u = new URL(r.url()); if (u.hostname !== '127.0.0.1') return;
    const len = Number(r.headers()['content-length'] || 0);
    const t = r.request().resourceType();
    if (t === 'image') bytes.image += len;
    else if (t === 'script' && !SCRIPT_BYTES_IGNORE.test(u.pathname)) bytes.script += len;
  });
  await pg.addInitScript(() => { try { localStorage.setItem('consent-analytics', 'denied'); } catch (e) {} });
  await pg.goto(baseUrl + pagePath, { waitUntil: 'networkidle' });
  // Post-migration UI (consent banner, footer privacy link) is hidden so the parity check still compares like with like.
  await pg.addStyleTag({ content: '[data-new-ui]{display:none !important}' });
  const h = await pg.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 500) { await pg.evaluate((v) => window.scrollTo(0, v), y); await pg.waitForTimeout(40); }
  await pg.evaluate(() => window.scrollTo(0, 0));
  // Force every image to load and decode; networkidle alone does not wait for lazy images.
  await pg.evaluate(async () => {
    document.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; });
    await Promise.all([...document.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
    await document.fonts.ready;
  });
  await pg.waitForFunction(() => [...document.images].every((i) => i.complete));
  await pg.evaluate(() => window.scrollTo(0, 0));
  const text = await pg.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').trim());
  const opts = { fullPage: true, animations: 'disabled' };
  const image = await pg.screenshot(opts);
  await pg.addStyleTag({ content: 'img,video{visibility:hidden !important}' });
  const layout = await pg.screenshot(opts);
  await ctx.close();
  return { image, layout, bytes, text };
}

(async () => {
  ensureBaseline();
  fs.mkdirSync(OUT, { recursive: true });
  const failures = [];
  const report = { baselineRef: BASELINE_REF, urlCheck: {}, pages: [] };
  const [oldS, newS] = await Promise.all([serve(BASE_DIR), serve(NEW_DIR)]);

  // 1. URL presence
  const skip = new Set(['README.md', 'tsconfig.json', 'package.json', 'package-lock.json', 'netlify.toml', 'astro.config.mjs', '.gitignore']);
  const files = walk(BASE_DIR).filter((f) => !skip.has(f));
  const missing = [], movedGone = [], movedStillThere = [];
  for (const f of files) {
    const ok = (await fetch(`${newS.url}/${f.split('/').map(encodeURIComponent).join('/')}`)).status === 200;
    const moved = MOVED_IMAGES.includes(f);
    if (!ok && moved) movedGone.push(f); else if (!ok) missing.push(f); else if (moved) movedStillThere.push(f);
  }
  report.urlCheck = { checked: files.length, missing, movedAllowedGone: movedGone.length, movedStillServed: movedStillThere.length };
  if (missing.length) failures.push(`${missing.length} old URL(s) missing:\n  ${missing.join('\n  ')}`);
  console.log(`URL check: ${files.length} old files, ${missing.length} missing, ${movedGone.length}/${MOVED_IMAGES.length} allow-listed moves gone`);

  // 2. Screenshots + compare
  const browser = await chromium.launch();
  const cmp = await browser.newPage();
  await cmp.goto('about:blank');
  for (const [name, p] of PAGES) {
    for (const w of WIDTHS) {
      const [o, n] = [await shoot(browser, oldS.url, p, w), await shoot(browser, newS.url, p, w)];
      const row = { page: name, width: w, checks: {} };
      const reflow = EXPECTED_REFLOW.has(`${name}@${w}`);
      for (const pass of ['layout', 'image']) {
        const tag = `${name}-${w}-${pass}`;
        fs.writeFileSync(path.join(OUT, `${tag}-old.png`), o[pass]);
        fs.writeFileSync(path.join(OUT, `${tag}-new.png`), n[pass]);
        const r = await cmp.evaluate(compareInBrowser, ['data:image/png;base64,' + o[pass].toString('base64'), 'data:image/png;base64,' + n[pass].toString('base64'), CHANNEL_DELTA, reflow]);
        if (r.diff) fs.writeFileSync(path.join(OUT, `${tag}-diff.png`), Buffer.from(r.diff.split(',')[1], 'base64'));
        delete r.diff;
        // layout pass: any differing pixel counts; image pass: only channel deltas above CHANNEL_DELTA count.
        const pct = r.sizeMismatch ? null : pass === 'layout' ? r.anyPct : r.overPct;
        const max = pass === 'layout' ? LAYOUT_MAX : IMAGE_MAX;
        const ok = pct !== null && pct <= max;
        if (reflow && ok) row.expectedReflow = r.heights;
        row.checks[pass] = { ...r, pct, max, ok };
        if (!ok) failures.push(`${name} @${w} ${pass}: ${r.sizeMismatch ? 'size mismatch ' + r.sizeMismatch.join(' vs ') : pct.toFixed(4) + '% > ' + max + '%'}`);
      }
      // Visible text: whitespace-collapsed innerText must match, minus listed intentional removals.
      let oldText = o.text;
      for (const t of EXPECTED_TEXT_REMOVED[name] || []) oldText = oldText.replace(t, '').replace(/\s+/g, ' ').trim();
      row.textOk = oldText === n.text;
      if (!row.textOk) failures.push(`${name} @${w} visible text differs: ${wordDiff(oldText, n.text)}`);
      row.bytes = { old: o.bytes, new: n.bytes };
      for (const k of ['image', 'script']) {
        if (n.bytes[k] > o.bytes[k]) failures.push(`${name} @${w}: same-origin ${k} bytes grew ${o.bytes[k]} -> ${n.bytes[k]}`);
      }
      report.pages.push(row);
      const c = row.checks;
      console.log(`${name.padEnd(14)} ${String(w).padStart(4)}${reflow ? ' expected-reflow' : ''}  text ${row.textOk ? 'ok' : 'DIFF'}  layout ${c.layout.pct?.toFixed(4)}%  image ${c.image.pct?.toFixed(4)}%  img-bytes ${o.bytes.image}->${n.bytes.image}  js-bytes ${o.bytes.script}->${n.bytes.script}`);
    }
  }
  await browser.close();
  oldS.server.close(); newS.server.close();
  report.failures = failures;
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
  if (failures.length) { console.error('\nFAILED:\n' + failures.join('\n')); process.exit(1); }
  console.log(`\nPASS: ${report.pages.length} page/width combos, all URLs present. Report: .visual/report.json`);
})().catch((e) => { console.error(e); process.exit(1); });
