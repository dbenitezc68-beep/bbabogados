// Construye la web publicada a partir de fuente/src:
//   *.html (raíz)            → una página por archivo, con su SEO (títulos, descripciones, datos estructurados)
//   assets/web/app.js        → todo el JavaScript (minificado)
//   assets/web/styles.css    → estilos, paletas y fuentes (minificado)
//   assets/web/vendor, fonts → GSAP, Lenis y las tres familias tipográficas, servidas desde la propia web
//   sitemap.xml, robots.txt, site.webmanifest, assets/favicon.svg
// Antes de escribir nada comprueba el contraste de las 7 paletas (WCAG AA) y se para si alguna pareja no llega.
// Uso: node fuente/tools/build.mjs   (o npm run build dentro de fuente/tools)
import { build, transform } from 'esbuild';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, SERVICES, PALETTES, STEPS, PRICE, FX, FX_OFF } from '../src/site.mjs';
import { page, icon, mark } from '../src/layout.mjs';
import { home } from '../src/pages/home.mjs';
import { consultas, products } from '../src/pages/shop.mjs';
import { areas, despacho, contacto } from '../src/pages/info.mjs';
import { areaCliente, despachoDocs } from '../src/pages/portal.mjs';
import { avisoLegal, privacidad, notFound } from '../src/pages/legal.mjs';

const tools = path.dirname(fileURLToPath(import.meta.url));
const fuente = path.resolve(tools, '..');
const site = path.resolve(fuente, '..');
const nm = (p) => path.join(tools, 'node_modules', p);
const hash = (b) => crypto.createHash('sha1').update(b).digest('hex').slice(0, 10);
const wr = (rel, data) => { const f = path.join(site, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); };

// ---------- 1. Paletas: variables CSS y contraste ----------
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const problems = [];
const report = [];
const paletteCss = PALETTES.map((p) => {
  // Acento como línea o icono (no texto): el propio acento si destaca 3:1; si no, su versión oscura o clara
  const linePaper = cr(p.accent, p.paper) >= 3 && cr(p.accent, p.paper2) >= 3 ? p.accent : p.accentPaper;
  const lineNight = cr(p.accent, p.night) >= 3 && cr(p.accent, p.night2) >= 3 ? p.accent : p.accentNight;
  // Botón principal: relleno de acento solo donde se distingue del fondo y su texto se lee bien
  const ctaPaper = cr(p.accent, p.paper) >= 3 && cr(p.onAccent, p.accent) >= 4.5 ? [p.accent, p.onAccent] : cr(p.paper, p.accentPaper) >= 4.5 ? [p.accentPaper, p.paper] : [p.ink, p.paper];
  const ctaNight = cr(p.accent, p.night) >= 3 && cr(p.onAccent, p.accent) >= 4.5 ? [p.accent, p.onAccent] : cr(p.night, p.accentNight) >= 4.5 ? [p.accentNight, p.night] : [p.chalk, p.night];
  const need = [
    ['texto sobre papel', p.ink, p.paper, 4.5], ['texto sobre papel 2', p.ink, p.paper2, 4.5],
    ['texto secundario sobre papel', p.ink2, p.paper, 4.5], ['texto secundario sobre papel 2', p.ink2, p.paper2, 4.5],
    ['texto sobre noche', p.chalk, p.night, 4.5], ['texto sobre noche 2', p.chalk, p.night2, 4.5],
    ['texto secundario sobre noche', p.chalk2, p.night, 4.5], ['texto secundario sobre noche 2', p.chalk2, p.night2, 4.5],
    ['acento (texto) sobre papel', p.accentPaper, p.paper, 4.5], ['acento (texto) sobre papel 2', p.accentPaper, p.paper2, 4.5],
    ['acento (texto) sobre noche', p.accentNight, p.night, 4.5], ['acento (texto) sobre noche 2', p.accentNight, p.night2, 4.5],
    ['texto sobre acento', p.onAccent, p.accent, 4.5],
    ['botón en papel (texto)', ctaPaper[1], ctaPaper[0], 4.5], ['botón en papel (forma)', ctaPaper[0], p.paper, 3],
    ['botón en noche (texto)', ctaNight[1], ctaNight[0], 4.5], ['botón en noche (forma)', ctaNight[0], p.night, 3],
    ['línea de acento en papel', linePaper, p.paper2, 3], ['línea de acento en noche', lineNight, p.night2, 3],
  ];
  const worst = need.map(([what, a, b, min]) => { const v = cr(a, b); if (v < min) problems.push(`${p.id}: ${what} ${v.toFixed(2)} < ${min}`); return v / min; }).sort((a, b) => a - b)[0];
  report.push(`${p.id.padEnd(13)} botón papel ${ctaPaper[0] === p.accent ? 'acento' : ctaPaper[0] === p.ink ? 'tinta' : 'acento oscuro'} · botón noche ${ctaNight[0] === p.accent ? 'acento' : 'acento claro'} · margen mínimo ×${worst.toFixed(2)}`);
  const vars = { paper: p.paper, paper2: p.paper2, ink: p.ink, ink2: p.ink2, night: p.night, night2: p.night2, chalk: p.chalk, chalk2: p.chalk2, accent: p.accent, 'on-accent': p.onAccent, accent2: p.accent2, 'accent-paper': p.accentPaper, 'accent-night': p.accentNight, 'accent-line-paper': linePaper, 'accent-line-night': lineNight, 'cta-paper-bg': ctaPaper[0], 'cta-paper-fg': ctaPaper[1], 'cta-night-bg': ctaNight[0], 'cta-night-fg': ctaNight[1] };
  const sel = p.id === SITE.defaultPalette ? `:root,html[data-palette="${p.id}"]` : `html[data-palette="${p.id}"]`;
  return `${sel}{${Object.entries(vars).map(([k, v]) => `--${k}:${v}`).join(';')}}`;
}).join('\n');
if (problems.length) {
  console.error('Contraste insuficiente en las paletas (WCAG AA):\n' + problems.map((t) => '  ' + t).join('\n'));
  process.exit(1);
}

// ---------- 2. Librerías y fuentes servidas desde la web ----------
const VENDOR = { gsap: 'gsap/dist/gsap.min.js', ScrollTrigger: 'gsap/dist/ScrollTrigger.min.js', Flip: 'gsap/dist/Flip.min.js', lenis: 'lenis/dist/lenis.min.js' };
const vendorUrl = {};
for (const [name, src] of Object.entries(VENDOR)) {
  const code = fs.readFileSync(nm(src), 'utf8').replace(/\n\/\/# sourceMappingURL=\S+\s*$/, '\n');
  wr(`assets/web/vendor/${name}.min.js`, code);
  vendorUrl[name] = `assets/web/vendor/${name}.min.js?v=${hash(code)}`;
}
const FONTS = [
  ['Fraunces', 'normal', '100 900', '@fontsource-variable/fraunces/files/fraunces-latin-opsz-normal.woff2', 'fraunces.woff2', 'fraunces'],
  ['Fraunces', 'italic', '100 900', '@fontsource-variable/fraunces/files/fraunces-latin-opsz-italic.woff2', 'fraunces-italic.woff2', 'fraunces'],
  ['Inter', 'normal', '100 900', '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2', 'inter.woff2', 'inter'],
  ['JetBrains Mono', 'normal', '100 800', '@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2', 'jetbrains-mono.woff2', 'jetbrains-mono'],
];
const fontUrl = {};
const RANGE = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const faces = FONTS.map(([fam, style, w, src, out, pkg]) => {
  const buf = fs.readFileSync(nm(src));
  wr('assets/web/fonts/' + out, buf);
  wr(`assets/web/fonts/OFL-${pkg}.txt`, fs.readFileSync(nm(`@fontsource-variable/${pkg}/LICENSE`)));
  fontUrl[out] = `fonts/${out}?v=${hash(buf)}`;
  return `@font-face{font-family:'${fam}';font-style:${style};font-weight:${w};font-display:swap;src:url(${fontUrl[out]}) format('woff2');unicode-range:${RANGE}}`;
});
// Se precargan las dos que pinta el titular de entrada
const preload = ['fraunces.woff2', 'inter.woff2'].map((f) => 'assets/web/' + fontUrl[f]);

// ---------- 3. Datos para el navegador (buscador, cesta, paletas) ----------
const SHORT = ['Alta', 'Solicitud', 'Aceptación', 'Chat', 'Cierre', 'Pago', 'Informe', 'Factura'];
const DATA = {
  site: { prodHosts: SITE.prodHosts, email: SITE.email, price: SITE.price, vat: SITE.vat, web3formsKey: SITE.web3formsKey, attentionSpec: SITE.attentionSpec, defaultPalette: SITE.defaultPalette },
  price: { base: PRICE.base, vat: PRICE.vat, total: PRICE.total },
  services: SERVICES.map(({ id, slug, code, product, short, tagline, keywords, topics, icon: ic }) => ({ id, slug, code, product, short, tagline, keywords, topics, icon: ic })),
  steps: STEPS.map((s, i) => ({ clock: s.clock, short: SHORT[i] })),
  palettes: PALETTES.map(({ id, name, mood, night }) => ({ id, name, mood, night })),
  fx: FX.map((f) => f.id),
  fxOff: FX_OFF,
  icons: Object.fromEntries(['civil', 'penal', 'laboral', 'administrativo', 'search', 'user', 'mail', 'doc', 'scale', 'shield', 'arrow'].map((n) => [n, icon(n)])),
  links: [
    ['consultas.html#solicitud', 'Solicitar una consulta', `Formulario en 4 pasos · ${SITE.price} € + IVA`, 'doc'],
    ['area-cliente.html', 'Mi área privada', 'Entrar con su email y un código de un solo uso', 'user'],
    ['contacto.html', 'Escribir antes de solicitar', 'Le decimos qué consulta le corresponde', 'mail'],
    ['areas.html', 'Áreas de práctica', 'Las materias del despacho, una a una', 'scale'],
    ['despacho.html', 'El despacho', `${SITE.years} años de trato directo`, 'shield'],
  ],
};
fs.writeFileSync(path.join(fuente, 'src/js/_data.json'), JSON.stringify(DATA));

// ---------- 4. JavaScript y estilos ----------
const js = (await build({ entryPoints: [path.join(fuente, 'src/js/main.js')], bundle: true, format: 'iife', target: ['es2020'], minify: true, legalComments: 'none', write: false, logLevel: 'warning' })).outputFiles[0].text;
const cssSrc = [...faces, fs.readFileSync(nm('lenis/dist/lenis.css'), 'utf8'), paletteCss, fs.readFileSync(path.join(fuente, 'src/styles.css'), 'utf8')].join('\n');
const css = (await transform(cssSrc, { loader: 'css', minify: true, logLevel: 'warning' })).code;
wr('assets/web/app.js', js);
wr('assets/web/styles.css', css);
// Balanza 3D de la portada (Three.js): paquete aparte que la portada carga después del primer pintado
// Lleva three.js y el descompresor de meshoptimizer (los dos con licencia MIT): sus avisos van al final del paquete y,
// completos, en balanza3d.js.LICENSE.txt al lado
const bal3d = (await build({ entryPoints: [path.join(fuente, 'src/js/balanza3d.js')], nodePaths: [path.join(tools, 'node_modules')], bundle: true, format: 'iife', target: ['es2020'], minify: true, legalComments: 'eof', banner: { js: '/*! Incluye three.js y meshoptimizer (MIT): avisos de copyright y licencia en balanza3d.js.LICENSE.txt */' }, write: false, logLevel: 'warning' })).outputFiles[0].text;
wr('assets/web/balanza3d.js', bal3d);
{
  const mit = fs.readFileSync(nm('three/LICENSE'), 'utf8').trim();
  const meshopt = fs.readFileSync(nm('three/examples/jsm/libs/meshopt_decoder.module.js'), 'utf8').match(/Copyright[^\n]*/)[0].trim();
  wr('assets/web/balanza3d.js.LICENSE.txt', `balanza3d.js (la balanza 3D de la portada) incluye código de terceros:\n\n== three.js (https://threejs.org) ==\n\n${mit}\n\n== meshoptimizer, descompresor (https://github.com/zeux/meshoptimizer) ==\n\n${mit.replace(/Copyright[^\n]*/, meshopt)}\n`);
}
globalThis.ALB_BAL3D = `assets/web/balanza3d.js?v=${hash(bal3d)}`;
// Modelo de la balanza (se genera con fuente/modelos/balanza; aquí solo se le pone la huella para la caché)
globalThis.ALB_BALGLB = `assets/models/balanza.glb?v=${hash(fs.readFileSync(path.join(site, 'assets/models/balanza.glb')))}`;
const assetsFor = (p) => ({
  css: `assets/web/styles.css?v=${hash(css)}`,
  js: `assets/web/app.js?v=${hash(js)}`,
  // Flip solo hace falta para el filtro animado de la tienda
  vendor: [vendorUrl.gsap, vendorUrl.ScrollTrigger, ...(p.path === 'consultas.html' ? [vendorUrl.Flip] : []), vendorUrl.lenis],
  preload,
});

// ---------- 5. Páginas ----------
const PAGES = [home(), consultas(), ...products(), areas(), despacho(), contacto(), areaCliente(), despachoDocs(), avisoLegal(), privacidad(), notFound()];
const sizes = [`balanza3d.js ${(bal3d.length / 1024).toFixed(0)} KB`];
for (const p of PAGES) {
  let out = page(p, assetsFor(p));
  // La 404 puede servirse en cualquier ruta: sus enlaces internos van desde la raíz
  if (p.base === '/') out = out.replace(/(href|action)="(?!https?:|mailto:|tel:|#|\/|data:)([^"]*)"/g, '$1="/$2"');
  wr(p.path, out);
  sizes.push(`${p.path} ${(Buffer.byteLength(out) / 1024).toFixed(0)} KB`);
}

// ---------- 6. SEO y archivos de la raíz ----------
const today = new Date().toISOString().slice(0, 10);
const PRIORITY = { 'index.html': '1.0', 'consultas.html': '0.9', 'areas.html': '0.7', 'despacho.html': '0.6', 'contacto.html': '0.6', 'area-cliente.html': '0.5', 'aviso-legal.html': '0.2', 'privacidad.html': '0.2' };
const indexable = PAGES.filter((p) => !p.noindex);
wr('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexable.map((p) => `  <url>
    <loc>${SITE.origin}/${p.path === 'index.html' ? '' : p.path}</loc>
    <lastmod>${today}</lastmod>
    <priority>${PRIORITY[p.path] || '0.8'}</priority>
  </url>`).join('\n')}
</urlset>
`);
wr('robots.txt', `User-agent: *
Allow: /

Sitemap: ${SITE.origin}/sitemap.xml
`);
const def = PALETTES.find((p) => p.id === SITE.defaultPalette);
wr('site.webmanifest', JSON.stringify({
  name: 'albogred · Consultas legales en línea',
  short_name: 'albogred',
  description: 'Consultas jurídicas en línea con informe por escrito en horas.',
  lang: 'es',
  start_url: '/',
  display: 'standalone',
  background_color: def.paper,
  theme_color: def.night,
  icons: [
    { src: '/assets/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/assets/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: '/assets/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}, null, 2) + '\n');
// Icono vectorial: el sello sobre la noche de la paleta por defecto
wr('assets/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill="${def.night}"/><g transform="translate(6 6) scale(1.625)" style="color:${def.chalk};--accent-line:${def.accentNight}">${mark().replace(/^<svg[^>]*>|<\/svg>$/g, '').replace('var(--accent-line)', def.accentNight)}</g></svg>
`);

const kb = (f) => (fs.statSync(path.join(site, f)).size / 1024).toFixed(0) + ' KB';
console.log('Paletas (contraste AA comprobado):\n' + report.map((r) => '  ' + r).join('\n'));
console.log(`${PAGES.length} páginas · app.js ${kb('assets/web/app.js')} · styles.css ${kb('assets/web/styles.css')}`);
console.log('  ' + sizes.join(' · '));
