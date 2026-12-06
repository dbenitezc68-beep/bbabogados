// Prueba las interacciones de verdad, como lo haría una persona: buscador, cesta, solicitud en 4 pasos, paletas,
// filtro de la tienda, formularios, acceso de demostración, pasos fijados y página 404.
// Uso: node fuente/tools/interact.mjs
import { loadPlaywright, ARGS, serve, guard, watchConsole, sleep } from './lib.mjs';

const { chromium } = loadPlaywright();
const { server, url } = await serve();
const browser = await chromium.launch({ args: ARGS });
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(`${ok ? 'OK ' : 'MAL'} · ${name}${extra ? ' · ' + extra : ''}`); };
const fresh = async (vp = { width: 1440, height: 900 }, opts = {}) => {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, ...opts });
  const page = await ctx.newPage();
  const net = await guard(page);
  const logs = watchConsole(page);
  return { ctx, page, net, logs };
};
const fillStep3 = async (page, form) => {
  await page.fill(`${form} [name="nombre"]`, 'María Rodríguez Pérez');
  await page.fill(`${form} [name="telefono"]`, '600 123 456');
  await page.fill(`${form} [name="email"]`, 'maria@example.com');
  await page.check(`${form} [name="consentimiento"]`);
};

// ---------- 1. Portada: buscador Ctrl K → cesta → solicitud completa (sin clave de Web3Forms) ----------
{
  const { ctx, page, logs } = await fresh();
  await page.goto(url + 'index.html');
  await sleep(1200);
  await page.keyboard.press('Control+k');
  await sleep(500);
  check('Ctrl K abre el buscador', await page.isVisible('#finder.open'));
  await page.keyboard.type('me han despedido del trabajo');
  await sleep(200);
  const first = await page.getAttribute('#finderList [role="option"][aria-selected="true"]', 'data-id');
  check('«me han despedido del trabajo» → laboral', first === 'laboral', first);
  await page.keyboard.press('Enter');
  await sleep(1600);
  check('Enter abre la cesta con la solicitud', await page.isVisible('#drawer.open .drawer-panel'));
  const sel = await page.evaluate(() => (document.querySelector('#coDrawer input[name="materia"]:checked') || {}).value);
  check('La materia llega marcada', sel === 'laboral', sel);
  check('Pasa directo al paso 2', await page.isVisible('#coDrawer .co-pane[data-pane="2"].on'));
  const rel = await page.inputValue('#coDrawer [name="relato"]');
  check('El relato empieza con lo escrito', rel.startsWith('Me han despedido'), rel);
  check('La cesta marca 1', await page.isVisible('[data-cart-badge]:not([hidden])'));
  await page.click('#coDrawer [data-co-next]');
  check('Relato corto: avisa y no avanza', await page.isVisible('#coDrawer [data-err="relato"]:not([hidden])') && await page.isVisible('#coDrawer .co-pane[data-pane="2"].on'));
  await page.fill('#coDrawer [name="relato"]', 'Me han despedido el lunes con una carta. Llevaba seis años en la empresa y no estoy de acuerdo con las causas.');
  await page.click('#coDrawer [data-co-next]');
  await sleep(300);
  check('Paso 3 visible', await page.isVisible('#coDrawer .co-pane[data-pane="3"].on'));
  await page.fill('#coDrawer [name="telefono"]', '12-34');
  await page.click('#coDrawer [data-co-next]');
  check('Datos incompletos: no avanza', await page.isVisible('#coDrawer .co-pane[data-pane="3"].on') && await page.isVisible('#coDrawer [data-err="telefono"]:not([hidden])'));
  await fillStep3(page, '#coDrawer');
  await page.click('#coDrawer [data-co-next]');
  await sleep(300);
  const sum = await page.textContent('#coDrawer [data-sum="materia"]');
  check('Resumen con la consulta y el total', sum.includes('Laboral') && (await page.textContent('#coDrawer .co-bill')).includes('84,70'), sum);
  await page.click('#coDrawer [data-co-send]');
  await sleep(500);
  check('Sin clave: «Su solicitud está lista» y envío por correo', await page.isVisible('#coDrawer [data-co-done]') && (await page.getAttribute('#coDrawer [data-done-mail]', 'href') || '').startsWith('mailto:albogredconsultas@albogred.com'));
  const mail = decodeURIComponent(await page.getAttribute('#coDrawer [data-done-mail]', 'href') || '');
  check('El correo lleva consulta, relato y datos', mail.includes('Consulta de Derecho Laboral') && mail.includes('seis años') && mail.includes('600 123 456'));
  check('La cesta se vacía al terminar', await page.isHidden('[data-cart-badge]'));
  await page.keyboard.press('Escape');
  await sleep(800);
  check('Esc cierra la cesta', await page.isHidden('#drawer'));
  check('Sin errores de consola', !logs.length, logs.join(' | '));
  await ctx.close();
}

// ---------- 2. Buscador de la portada y enlaces «Solicitar consulta» ----------
{
  const { ctx, page, logs } = await fresh();
  await page.goto(url + 'index.html');
  await sleep(1000);
  await page.fill('#qfind', 'multa de tráfico');
  await sleep(400);
  check('«multa de tráfico» → administrativo', ((await page.textContent('[data-qfind-out]')) || '').includes('Administrativo'));
  await page.click('[data-qadd]');
  await sleep(1500);
  const sel = await page.evaluate(() => (document.querySelector('#coDrawer input[name="materia"]:checked') || {}).value);
  check('«Solicitar» abre la cesta con administrativo', sel === 'administrativo', sel);
  await page.click('#drawer [data-drawer-close].icon-btn');
  await sleep(800);
  await page.click('.hdr-cta');
  await sleep(900);
  check('«Solicitar consulta» de la cabecera abre la cesta sin salir de la portada', page.url().endsWith('index.html') && await page.isVisible('#drawer.open'));
  check('Sin errores de consola', !logs.length, logs.join(' | '));
  await ctx.close();
}

// ---------- 3. Paletas: panel, círculo, teclas y enlace ----------
{
  const { ctx, page, logs } = await fresh();
  await page.goto(url + 'index.html');
  await sleep(1000);
  check('Panel de paletas visible fuera del dominio definitivo', await page.isVisible('#pal'));
  await page.click('.pal-btn');
  await page.click('[data-pal="cobalto"]');
  await sleep(1000);
  const st = await page.evaluate(() => ({ p: document.documentElement.dataset.palette, ls: localStorage.getItem('alb-paleta'), meta: document.querySelector('meta[name="theme-color"]').content, acc: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() }));
  check('Cambia a Cobalto (atributo, guardado, color del navegador y variables)', st.p === 'cobalto' && st.ls === 'cobalto' && st.meta === '#0A1230' && st.acc.toUpperCase() === '#2F5BFF', JSON.stringify(st));
  await page.keyboard.press('Escape');
  await page.keyboard.press(']');
  await sleep(900);
  check('La tecla ] pasa a la siguiente (Tinta)', await page.evaluate(() => document.documentElement.dataset.palette) === 'tinta');
  await page.reload();
  await sleep(800);
  check('Se recuerda al recargar', await page.evaluate(() => document.documentElement.dataset.palette) === 'tinta');
  await page.goto(url + 'consultas.html?paleta=bosque');
  await sleep(800);
  check('?paleta=bosque en el enlace manda', await page.evaluate(() => document.documentElement.dataset.palette) === 'bosque');
  check('Sin errores de consola', !logs.length, logs.join(' | '));
  await ctx.close();
}

// ---------- 4. Tienda: filtro, bloque de solicitud y fichas ----------
{
  const { ctx, page, logs } = await fresh();
  await page.goto(url + 'consultas.html');
  await sleep(1000);
  const vis = () => page.evaluate(() => [...document.querySelectorAll('.shop-grid-full .svc')].filter((c) => getComputedStyle(c).display !== 'none').map((c) => c.dataset.svc));
  await page.click('[data-filter-k="despido"]');
  await sleep(1100);
  check('Chip «Despido» deja solo laboral', JSON.stringify(await vis()) === '["laboral"]', JSON.stringify(await vis()));
  await page.fill('[data-filter-q]', 'herencia de mi padre');
  await sleep(1200);
  check('«herencia de mi padre» deja solo civil', JSON.stringify(await vis()) === '["civil"]', JSON.stringify(await vis()));
  await page.click('[data-filter-k=""]');
  await sleep(1100);
  check('«Todas» vuelve a las 4 en su orden', JSON.stringify(await vis()) === '["civil","penal","laboral","administrativo"]', JSON.stringify(await vis()));
  await page.click('.hdr-cta');
  await sleep(1600);
  const y = await page.evaluate(() => document.getElementById('solicitud').getBoundingClientRect().top);
  check('En consultas, «Solicitar consulta» baja al formulario (sin cesta)', Math.abs(y) < 200 && await page.isHidden('#drawer'), 'top ' + Math.round(y));
  await page.click('#coPage input[value="penal"] + .co-opt-box');
  await sleep(600);
  check('Elegir materia en el formulario avanza solo al paso 2', await page.isVisible('#coPage .co-pane[data-pane="2"].on'));
  check('Sin errores de consola', !logs.length, logs.join(' | '));
  await ctx.close();
}

// ---------- 5. Envío con clave de Web3Forms (simulada) y formulario de contacto ----------
{
  const { ctx, page, net, logs } = await fresh();
  await page.route(/assets\/web\/app\.js/, async (route) => {
    const r = await route.fetch();
    const body = (await r.text()).replace('web3formsKey:""', 'web3formsKey:"CLAVE-DE-PRUEBA"');
    await route.fulfill({ response: r, body });
  });
  await page.goto(url + 'consulta-penal.html');
  await sleep(1000);
  await page.click('.buy [data-add]');
  await sleep(1500);
  await page.fill('#coDrawer [name="relato"]', 'Me han citado como investigado por un accidente de tráfico y no sé qué tengo que declarar.');
  await page.click('#coDrawer [data-co-next]');
  await fillStep3(page, '#coDrawer');
  await page.click('#coDrawer [data-co-next]');
  await page.click('#coDrawer [data-co-send]');
  await sleep(800);
  const sent = net.sent[0] ? JSON.parse(net.sent[0].body) : {};
  check('Con clave: se envía a Web3Forms con la consulta y los datos', sent.access_key === 'CLAVE-DE-PRUEBA' && sent.materia === 'Consulta de Derecho Penal' && sent.email === 'maria@example.com' && !('botcheck' in sent), JSON.stringify(sent).slice(0, 160));
  check('Pantalla «Solicitud enviada»', (await page.textContent('#coDrawer [data-done-title]')) === 'Solicitud enviada.');
  await page.goto(url + 'contacto.html');
  await sleep(900);
  await page.click('[data-form="contacto"] button[type="submit"]');
  const err = await page.textContent('[data-form="contacto"] .form-err');
  check('Contacto vacío: dice qué campos faltan', err.includes('nombre') && err.includes('email'), err);
  await page.fill('#ctNom', 'Juan Pérez');
  await page.fill('#ctTel', '+34 611 22 33 44');
  await page.fill('#ctEm', 'juan@example.com');
  await page.selectOption('#ctMat', { index: 3 });
  await page.fill('#ctMsg', 'Quiero saber si puedo reclamar las horas extra de los últimos dos años.');
  await page.check('[data-form="contacto"] [name="consentimiento"]');
  await page.click('[data-form="contacto"] button[type="submit"]');
  await sleep(800);
  check('Contacto enviado a Web3Forms', net.sent.length === 2 && JSON.parse(net.sent[1].body).consulta.includes('horas extra'));
  check('Pantalla «Mensaje enviado»', await page.isVisible('.form-done') && (await page.textContent('.form-done')).includes('Mensaje enviado'));
  check('Sin errores de consola', !logs.length, logs.join(' | '));
  await ctx.close();
}

// ---------- 6. Área de cliente (demostración) ----------
{
  const { ctx, page, logs } = await fresh();
  await page.goto(url + 'area-cliente.html');
  await sleep(900);
  await page.fill('#clientEmail', 'no-es-un-email');
  await page.click('[data-portal="client"] [data-portal-step="email"] button[type="submit"]');
  check('Email mal escrito: avisa', await page.isVisible('[data-portal="client"] [data-portal-step="email"] .co-err:not([hidden])'));
  await page.fill('#clientEmail', 'maria@example.com');
  await page.click('[data-portal="client"] [data-portal-step="email"] button[type="submit"]');
  await sleep(300);
  check('Pide el código de 6 cifras', await page.isVisible('[data-portal="client"] .otp'));
  await page.keyboard.type('418207');
  await sleep(600);
  check('Con 6 cifras entra en el panel', await page.isVisible('[data-portal="client"] [data-portal-step="dash"]'));
  await page.fill('#chatMsg', 'Hola, ya he subido la carta');
  await page.press('#chatMsg', 'Enter');
  await sleep(1700);
  check('El chat de demostración contesta', (await page.textContent('[data-chat-log]')).includes('Demostración'));
  check('Sin errores de consola', !logs.length, logs.join(' | '));
  await ctx.close();
}

// ---------- 7. Pasos fijados (ordenador) y en columna (móvil) ----------
{
  const { ctx, page, logs } = await fresh();
  await page.goto(url + 'index.html#pasos');
  await sleep(1800);
  check('Ordenador: los pasos se fijan en carril horizontal', await page.evaluate(() => document.documentElement.classList.contains('steps-pinned')));
  const st = await page.evaluate(() => { const s = document.getElementById('pasos'); return { top: Math.round(s.getBoundingClientRect().top) }; });
  check('El ancla #pasos lleva al inicio del carril', Math.abs(st.top) < 40, JSON.stringify(st));
  const y0 = await page.evaluate(() => window.scrollY);
  for (let k = 1; k <= 10; k++) { await page.mouse.wheel(0, 260); await sleep(60); }
  await sleep(1200);
  const now = await page.evaluate(() => ({ clock: document.querySelector('[data-steps-clock]').textContent, on: [...document.querySelectorAll('#pasos .step')].findIndex((s) => s.classList.contains('on')), x: getComputedStyle(document.querySelector('#pasos .steps-track')).transform }));
  check('Al bajar, el carril avanza y el contador suma horas', now.on > 2 && now.x !== 'none' && now.clock !== '0 h', JSON.stringify(now) + ' · bajado ' + (await page.evaluate(() => window.scrollY) - y0));
  check('Sin errores de consola', !logs.length, logs.join(' | '));
  await ctx.close();
  const m = await fresh({ width: 390, height: 844 }, { isMobile: true, hasTouch: true });
  await m.page.goto(url + 'index.html');
  await sleep(900);
  check('Móvil: los pasos van en columna', !(await m.page.evaluate(() => document.documentElement.classList.contains('steps-pinned'))));
  await m.ctx.close();
}

// ---------- 8. Página 404 en una ruta cualquiera ----------
{
  const { ctx, page, logs } = await fresh();
  const r = await page.goto(url + 'no/existe/esta-pagina');
  await sleep(800);
  const hrefs = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).filter((h) => !/^(https?:|mailto:|#)/.test(h)));
  check('404 con estado 404 y estilos cargados', r.status() === 404 && await page.evaluate(() => getComputedStyle(document.body).fontFamily.includes('Inter')));
  check('Todos sus enlaces internos van desde la raíz', hrefs.every((h) => h.startsWith('/')), hrefs.filter((h) => !h.startsWith('/')).join(', '));
  await page.click('.nf [data-finder-open]');
  await sleep(500);
  check('«Buscar mi caso» abre el buscador', await page.isVisible('#finder.open'));
  check('Sin errores de consola', !logs.length, logs.join(' | '));
  await ctx.close();
}

await browser.close();
server.close();
console.log(fails ? `${fails} comprobaciones fallidas` : 'Todas las comprobaciones correctas');
process.exit(fails ? 1 : 0);
