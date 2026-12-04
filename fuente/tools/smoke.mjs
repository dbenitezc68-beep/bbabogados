// Prueba rápida de todas las páginas: ordenador, móvil, sin movimiento y sin librerías. Recorre cada página de
// arriba abajo, cuenta errores de consola, desbordes laterales y revisa el SEO básico de cada una.
// Uso: node fuente/tools/smoke.mjs [solo-esta-pagina.html]
import { loadPlaywright, ARGS, serve, guard, watchConsole, sleep, PAGES } from './lib.mjs';

const { chromium } = loadPlaywright();
const only = process.argv[2];
const CASES = [
  { kind: 'ordenador', vp: { width: 1440, height: 900 } },
  { kind: 'móvil', vp: { width: 390, height: 844 }, mobile: true },
  { kind: 'sin-movimiento', vp: { width: 1280, height: 800 }, reduced: true },
  { kind: 'sin-librerías', vp: { width: 1280, height: 800 }, nolibs: true },
];

const { server, url } = await serve();
const browser = await chromium.launch({ args: ARGS });
let bad = 0;
for (const c of CASES) {
  const ctx = await browser.newContext({ viewport: c.vp, isMobile: !!c.mobile, hasTouch: !!c.mobile, deviceScaleFactor: 1, reducedMotion: c.reduced ? 'reduce' : 'no-preference' });
  for (const p of PAGES.filter((x) => !only || x === only)) {
    const page = await ctx.newPage();
    await guard(page);
    if (c.nolibs) await page.route(/vendor\/(gsap|ScrollTrigger|Flip|lenis)/, (r) => r.abort());
    const logs = watchConsole(page);
    await page.goto(url + p, { waitUntil: 'load' });
    await sleep(c.reduced || c.nolibs ? 500 : 1300);
    // Bajar poco a poco hasta el final para que se disparen todas las animaciones de scroll
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y <= h; y += Math.round(c.vp.height * 0.7)) { await page.evaluate((v) => window.scrollTo(0, v), y); await sleep(60); }
    await sleep(400);
    // En móvil Chrome ensancha la página si algo no cabe: se mide contra el ancho de la pantalla, no contra innerWidth
    const st = await page.evaluate((vw) => {
      const m = (s) => (document.querySelector(s) || {}).content || '';
      let ld = 'ok';
      document.querySelectorAll('script[type="application/ld+json"]').forEach((s) => { try { JSON.parse(s.textContent); } catch (e) { ld = 'JSON roto'; } });
      return {
        cls: document.documentElement.className,
        over: Math.max(document.documentElement.scrollWidth, innerWidth) - vw,
        title: document.title,
        desc: m('meta[name="description"]'),
        canon: (document.querySelector('link[rel="canonical"]') || {}).href || '',
        robots: m('meta[name="robots"]'),
        h1: document.querySelectorAll('h1').length,
        ld,
        noAlt: [...document.querySelectorAll('img:not([alt])')].length,
        dupIds: (() => { const seen = {}; const d = []; document.querySelectorAll('[id]').forEach((e) => { if (seen[e.id]) d.push(e.id); seen[e.id] = 1; }); return d; })(),
        // Cajas que se salen por la derecha (el body recorta, así que scrollWidth no lo enseña)
        wide: [...document.querySelectorAll('main *, .hdr *, .foot *')].filter((e) => {
          if (e.closest('.marquee, .hero-stage, .foot-word, .crm, .phone, .sr-only, [hidden], .hp, .mq-track, .steps-track, .ring-list, .corr-stage')) return false; // filas con scroll propio o escenas 3D recortadas
          const r = e.getBoundingClientRect();
          return r.width > 0 && r.right > vw + 1 && getComputedStyle(e).position !== 'fixed';
        }).slice(0, 4).map((e) => e.tagName.toLowerCase() + '.' + [...e.classList].join('.') + ' →' + Math.round(e.getBoundingClientRect().right)),
        hiddenH1: (() => { const e = document.querySelector('h1'); if (!e) return true; const s = getComputedStyle(e); return s.opacity === '0' || s.visibility === 'hidden'; })(),
      };
    }, c.vp.width);
    const issues = [];
    if (logs.length) issues.push(`${logs.length} errores`);
    if (st.over > 0) issues.push(`desborde lateral ${st.over}px`);
    if (st.wide.length) issues.push('se sale por la derecha: ' + st.wide.join(', '));
    if (st.h1 !== 1) issues.push(`${st.h1} h1`);
    if (st.hiddenH1) issues.push('h1 oculto');
    if (st.ld !== 'ok') issues.push(st.ld);
    if (st.noAlt) issues.push(`${st.noAlt} imágenes sin alt`);
    if (st.dupIds.length) issues.push('ids repetidos: ' + st.dupIds.join(', '));
    if (c.kind === 'ordenador') {
      if (st.title.length > 70) issues.push(`título largo (${st.title.length})`);
      if (st.desc.length < 70 || st.desc.length > 165) issues.push(`descripción de ${st.desc.length} caracteres`);
      if (!st.canon.startsWith('https://www.albogred.com/')) issues.push('sin canónica');
    }
    if (issues.length) bad++;
    console.log(`${issues.length ? 'MAL' : 'OK '} · ${c.kind.padEnd(14)} · ${p.padEnd(30)} ${issues.join(' · ')}`);
    logs.slice(0, 5).forEach((l) => console.log('      ', l.slice(0, 300)));
    await page.close();
  }
  await ctx.close();
}
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
