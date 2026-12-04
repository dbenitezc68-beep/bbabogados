// Iconos (favicon, Apple, Android) y la imagen para compartir (Open Graph, 1200 × 630) con la paleta por defecto.
// Se dibujan con el navegador a partir del sello y las fuentes de la web, así que si cambia la paleta basta con
// cambiar defaultPalette en src/site.mjs y volver a ejecutar: node fuente/tools/icons.mjs
import fs from 'node:fs';
import path from 'node:path';
import { loadPlaywright, SITE as ROOT } from './lib.mjs';
import { SITE, PALETTES } from '../src/site.mjs';
import { mark } from '../src/layout.mjs';

const { chromium } = loadPlaywright();
const pal = PALETTES.find((p) => p.id === SITE.defaultPalette);
const out = (f) => path.join(ROOT, 'assets', f);
const font = (f) => `data:font/woff2;base64,${fs.readFileSync(path.join(ROOT, 'assets/web/fonts', f)).toString('base64')}`;
const seal = (accent) => mark().replace('var(--accent-line)', accent);

// Sello sobre la noche: «round» con esquinas para pestañas y Android; «bleed» a sangre para Apple y maskable,
// que recortan ellos (en maskable el dibujo queda dentro del círculo seguro del 80 %)
const iconSvg = (size, { round = true, inset = 0.094 } = {}) => {
  const pad = size * inset;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
<rect width="${size}" height="${size}" rx="${round ? size * 0.234 : 0}" fill="${pal.night}"/>
<g transform="translate(${pad} ${pad}) scale(${(size - pad * 2) / 32})" style="color:${pal.chalk}">${seal(pal.accentNight).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g></svg>`;
};

const ICONS = [
  ['favicon-32.png', 32, { inset: 0.06 }],
  ['apple-touch-icon.png', 180, { round: false, inset: 0.16 }],
  ['icon-192.png', 192, {}],
  ['icon-512.png', 512, {}],
  ['icon-maskable-512.png', 512, { round: false, inset: 0.2 }],
];

// Dial del plazo: anillo con marcas y el arco de las dos horas, como el reloj de la portada
const dial = (r = 190) => {
  const c = r + 20;
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const a = (i / 60) * Math.PI * 2;
    const long = i % 5 === 0;
    const r1 = r - (long ? 22 : 12);
    return `<line x1="${c + Math.sin(a) * r1}" y1="${c - Math.cos(a) * r1}" x2="${c + Math.sin(a) * (r - 4)}" y2="${c - Math.cos(a) * (r - 4)}" stroke="${long ? pal.chalk : pal.chalk2}" stroke-opacity="${long ? 0.9 : 0.45}" stroke-width="${long ? 2.4 : 1.4}" stroke-linecap="round"/>`;
  }).join('');
  const ra = r + 10;
  const len = 2 * Math.PI * ra;
  return `<svg width="${c * 2}" height="${c * 2}" viewBox="0 0 ${c * 2} ${c * 2}" aria-hidden="true">
<circle cx="${c}" cy="${c}" r="${ra}" fill="none" stroke="${pal.chalk}" stroke-opacity=".12" stroke-width="6"/>
<circle cx="${c}" cy="${c}" r="${ra}" fill="none" stroke="${pal.accentNight}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${len * 0.72} ${len}" transform="rotate(-90 ${c} ${c})"/>
${ticks}
</svg>`;
};

const og = `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
@font-face { font-family: F; src: url(${font('fraunces.woff2')}) format('woff2'); font-weight: 100 900; }
@font-face { font-family: F; src: url(${font('fraunces-italic.woff2')}) format('woff2'); font-weight: 100 900; font-style: italic; }
@font-face { font-family: I; src: url(${font('inter.woff2')}) format('woff2'); font-weight: 100 900; }
@font-face { font-family: M; src: url(${font('jetbrains-mono.woff2')}) format('woff2'); font-weight: 100 800; }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; overflow: hidden; background: ${pal.night}; color: ${pal.chalk}; font-family: I, sans-serif; }
.c { position: relative; width: 1200px; height: 630px; padding: 64px 72px; display: flex; flex-direction: column;
  background: radial-gradient(620px 460px at 88% 8%, ${pal.accent2}33, transparent 70%), radial-gradient(700px 420px at 72% 108%, ${pal.accent}40, transparent 70%), radial-gradient(520px 380px at -6% 112%, ${pal.night2}, transparent 70%); }
.c::after { content: ''; position: absolute; inset: 22px; border: 1px solid ${pal.chalk}1F; border-radius: 26px; pointer-events: none; }
.brand { display: flex; align-items: center; gap: 14px; font: 500 34px/1 F, serif; letter-spacing: -.01em; }
.brand svg { width: 44px; height: 44px; color: ${pal.chalk}; }
h1 { margin-top: auto; font: 400 76px/1 F, serif; letter-spacing: -.025em; font-variation-settings: 'opsz' 144; max-width: 700px; }
h1 em { font-style: italic; color: ${pal.accentNight}; }
.meta { margin-top: 34px; display: flex; gap: 12px; font: 500 17px/1 M, monospace; letter-spacing: .06em; text-transform: uppercase; color: ${pal.chalk2}; }
.meta span { padding: 11px 16px; border: 1px solid ${pal.chalk}2E; border-radius: 999px; }
.meta b { color: ${pal.chalk}; font-weight: 600; }
.dial { position: absolute; right: 56px; top: 92px; }
.dial-t { position: absolute; right: 56px; top: 92px; width: 420px; height: 420px; display: grid; place-content: center; text-align: center; }
.dial-t b { font: 400 112px/1 F, serif; letter-spacing: -.03em; }
.dial-t small { display: block; margin-top: 10px; font: 500 15px/1.4 M, monospace; letter-spacing: .12em; text-transform: uppercase; color: ${pal.chalk2}; }
.url { position: absolute; right: 72px; bottom: 58px; font: 500 17px/1 M, monospace; letter-spacing: .08em; color: ${pal.chalk2}; }
</style></head><body><div class="c">
<div class="brand">${seal(pal.accentNight)}albogred</div>
<h1>Su consulta legal,<br>por escrito<br>y <em>en horas.</em></h1>
<div class="meta"><span><b>${SITE.price} €</b> + IVA</span><span>Solo paga si se acepta</span></div>
<div class="dial">${dial()}</div>
<div class="dial-t"><b>2 h</b><small>Respuesta en horario<br>de despacho</small></div>
<div class="url">albogred.com</div>
</div></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const [file, size, opt] of ICONS) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block}</style>${iconSvg(size, opt)}`);
  await page.screenshot({ path: out(file), omitBackground: true });
  console.log(file.padEnd(24), `${size} × ${size}`, (fs.statSync(out(file)).size / 1024).toFixed(1), 'KB');
}
await page.setViewportSize({ width: 1200, height: 630 });
await page.setContent(og, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: out('og-image.jpg'), type: 'jpeg', quality: 88 });
console.log('og-image.jpg'.padEnd(24), '1200 × 630', (fs.statSync(out('og-image.jpg')).size / 1024).toFixed(1), 'KB');
await browser.close();
