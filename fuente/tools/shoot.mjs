// Capturas de una página, sección a sección, como se ve al bajar.
// Uso: node fuente/tools/shoot.mjs <carpeta> [pagina.html] [ordenador|movil] [paleta] [escala]
import fs from 'node:fs';
import path from 'node:path';
import { loadPlaywright, ARGS, serve, guard, watchConsole, sleep } from './lib.mjs';

const { chromium } = loadPlaywright();
const [outDir = 'capturas', file = 'index.html', kind = 'ordenador', pal = '', scale = '1'] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const mobile = kind === 'movil';
const { server, url } = await serve();
const browser = await chromium.launch({ args: ARGS });
const ctx = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }, deviceScaleFactor: Number(scale), isMobile: mobile, hasTouch: mobile });
const page = await ctx.newPage();
await guard(page);
const logs = watchConsole(page);
await page.goto(url + file + (pal ? `?paleta=${pal}` : ''));
await sleep(2600);
const pre = `${file.replace('.html', '')}-${kind}${pal ? '-' + pal : ''}`;
let n = 0;
const shot = async (name) => page.screenshot({ path: path.join(outDir, `${pre}-${String(n++).padStart(2, '0')}-${name}.png`) });
await shot('entrada');
const marks = await page.evaluate(() => [...document.querySelectorAll('main > section, main > .marquee, footer')].map((s) => ({ id: s.id || s.className.split(' ')[0], top: s.getBoundingClientRect().top + scrollY, h: s.getBoundingClientRect().height })));
const vh = mobile ? 844 : 900;
const plan = [];
marks.forEach((m, i) => {
  if (i === 0) return;
  plan.push({ name: m.id, y: m.top });
  if (m.h > vh * 1.7) plan.push({ name: m.id + '-b', y: m.top + (m.h - vh) * 0.6 });
});
for (const p of plan) {
  const from = await page.evaluate(() => scrollY);
  const steps = Math.max(1, Math.min(14, Math.round(Math.abs(p.y - from) / (vh * 0.6))));
  for (let s = 1; s <= steps; s++) { await page.evaluate((y) => window.scrollTo(0, y), from + ((p.y - from) * s) / steps); await sleep(50); }
  await sleep(1500);
  await shot(p.name);
}
console.log(pre, '·', n, 'capturas · errores:', logs.length);
logs.slice(0, 10).forEach((l) => console.log('  ', l));
await browser.close();
server.close();
