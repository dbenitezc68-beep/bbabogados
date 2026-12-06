// Utilidades de las pruebas: servidor local de la web (como Vercel), navegador y red cortada hacia fuera.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function loadPlaywright() {
  const req = createRequire(import.meta.url);
  for (const p of ['playwright', '/opt/node-tools/node_modules/playwright', '/opt/node22/lib/node_modules/playwright']) {
    try { return req(p); } catch (e) { /* se prueba la siguiente */ }
  }
  throw new Error('Playwright no está instalado (npm install -g playwright)');
}
// WebGL por software para que el fondo de la portada también se pruebe sin tarjeta gráfica
export const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };

// Sirve la carpeta del sitio: / → index.html y lo que no existe → 404.html con estado 404 (como Vercel)
export function serve(port = 0) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const file = path.join(SITE, p);
      if (!file.startsWith(SITE) || p.includes('/fuente/') || p.includes('/.git')) { res.writeHead(403); res.end(); return; }
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404, { 'Content-Type': TYPES['.html'] });
        fs.createReadStream(path.join(SITE, '404.html')).pipe(res);
        return;
      }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(port, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}/` }));
  });
}

// Corta todo lo que salga del ordenador; Web3Forms se simula (nunca se envía un correo de verdad en las pruebas)
export async function guard(page, state = { mode: 'ok', sent: [], blocked: [] }) {
  await page.route('**/*', async (route) => {
    const u = route.request().url();
    if (u.startsWith('http://127.0.0.1') || u.startsWith('data:') || u.startsWith('blob:')) return route.continue();
    if (u.startsWith('https://api.web3forms.com/')) {
      state.sent.push({ url: u, body: route.request().postData() || '' });
      if (state.mode === 'offline') return route.abort('internetdisconnected');
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: state.mode === 'ok', message: state.mode === 'ok' ? 'Email sent successfully!' : 'Error' }) });
    }
    state.blocked.push(u);
    return route.abort('blockedbyclient');
  });
  return state;
}

export const watchConsole = (page) => {
  const logs = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/Failed to load resource|net::ERR_|GL Driver Message|GPU stall/.test(m.text())) logs.push(`[${m.type()}] ${m.text()}`); });
  page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
  return logs;
};

export const PAGES = ['index.html', 'consultas.html', 'consulta-civil.html', 'consulta-penal.html', 'consulta-laboral.html', 'consulta-administrativo.html', 'areas.html', 'despacho.html', 'contacto.html', 'area-cliente.html', 'despacho-documentos.html', 'aviso-legal.html', 'privacidad.html', '404.html'];
