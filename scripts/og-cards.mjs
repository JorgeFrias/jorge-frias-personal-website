// Renders the 1200x630 social share cards into public/img/og/. Run: node scripts/og-cards.mjs
import { chromium } from 'playwright';
import { readFileSync, mkdirSync } from 'node:fs';
import sharp from 'sharp';

const root = new URL('..', import.meta.url).pathname;
const dataUrl = async (p, w) => 'data:image/jpeg;base64,' + (await sharp(root + p).resize({ width: w }).jpeg({ quality: 88 }).toBuffer()).toString('base64');
const font = 'data:font/woff2;base64,' + readFileSync(root + 'public/assets/fonts/inter-tight-latin.woff2').toString('base64');
const logo = 'data:image/png;base64,' + readFileSync(root + 'public/img/logo-mark-96.png').toString('base64');

const cards = [
  { file: 'home', eyebrow: 'Product · Design · Code', h: 'Jorge Frías.', s: 'Product manager, digital product designer, and developer.', img: 'src/assets/home/jorge-frias-portrait.jpg', pos: '50% 30%' },
  { file: 'reliby', eyebrow: 'Case study · Reliby', h: 'Bringing the eyewear store online.', s: 'Research, AR try-on and an app.', img: 'src/assets/projects/portfolio-reliby-heading.png', pos: '50% 50%' },
  { file: 'resume-monster', eyebrow: 'Case study · The Resume Monster', h: 'My job bot was solving the wrong problem.', s: 'So I built this.' },
  { file: 'pocket-pass-manager', eyebrow: 'Case study · Pocket Pass Manager', h: 'A password manager with no server.', s: 'Security and design, offline.' },
  { file: 'signinghub', eyebrow: 'Case study · SigningHub', h: 'Redesigning SigningHub.', s: 'One thing at a time.' },
  { file: 'film-simulations', eyebrow: 'Free · Open source · Capture One', h: 'Film looks for Capture One.', s: '73 stocks, each on its own layer.', img: 'src/assets/home/film-sims-banner.jpg', pos: '50% 50%' },
];

const html = (c, img) => `<!doctype html><html><head><style>
@font-face{font-family:"Inter Tight";src:url(${font}) format("woff2");font-weight:400 600}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#000;color:#f2f2f2;font-family:"Inter Tight",sans-serif;position:relative;overflow:hidden}
.g,.g2{position:absolute;inset:0}
.g{background:radial-gradient(35% 55% at 14% 116%,#00d7ff,transparent 75%),radial-gradient(40% 70% at 72% 120%,#0035d6,transparent 75%)}
.g2{background:radial-gradient(45% 60% at 42% 126%,#0096ff,transparent 75%);mix-blend-mode:screen}
.t{position:absolute;left:72px;top:64px;bottom:88px;width:600px;display:flex;flex-direction:column}
.top{display:flex;align-items:center;gap:16px}
.top img{width:44px;filter:brightness(0) invert(1)}
.mono{font-family:ui-monospace,"SF Mono",Menlo,Consolas,"DejaVu Sans Mono",monospace;font-size:18px;letter-spacing:.08em;text-transform:uppercase;color:#8c8c8c}
.top .mono{color:#f2f2f2;text-transform:none;letter-spacing:0;font-size:20px}
.body{margin-top:auto}
.body .mono{margin-bottom:22px}
h1{font-size:64px;font-weight:600;line-height:1.02;letter-spacing:-.035em}
h1 span{color:rgb(255 255 255/.6)}
.pic{position:absolute;right:56px;top:56px;bottom:56px;width:420px;border-radius:24px;overflow:hidden;border:1px solid #262626;background:#0e0e0e}
.pic img{width:100%;height:100%;object-fit:cover;object-position:${c.pos}}
/* text-only cards take the full width */
${img ? '' : '.t{width:960px}h1{font-size:80px}'}
</style></head><body><div class="g"></div><div class="g2"></div>
<div class="t"><div class="top"><img src="${logo}" alt=""><span class="mono">jorgefrias.eu</span></div>
<div class="body"><p class="mono">${c.eyebrow}</p><h1>${c.h} <span>${c.s}</span></h1></div></div>
${img ? `<div class="pic"><img src="${img}" alt=""></div>` : ''}</body></html>`;

mkdirSync(root + 'public/img/og', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const c of cards) {
  await page.setContent(html(c, c.img && await dataUrl(c.img, 900)));
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot();
  await sharp(png).jpeg({ quality: 86, mozjpeg: true }).toFile(`${root}public/img/og/${c.file}.jpg`);
}
await browser.close();
