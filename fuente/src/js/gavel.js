// A07 · Mazo 3D al enviar. Cuando una solicitud o un mensaje sale bien, un mazo de juez (3D propio, gl3d.js) se
// levanta, golpea su base con chispas, onda expansiva y temblor de pantalla, y aparece «Solicitud recibida».
// Se monta la primera vez que hace falta (nada de WebGL hasta entonces) y el panel de animaciones puede probarlo.
import { m4, lathe, turn, createRenderer, lin, apply } from './gl3d.js';

const L = 2.6; // largo del mango (del puño al centro de la cabeza)
const REST = [-2.55, 1.07, 0]; // puño (eje de giro)
const easeIn = (t) => t * t * t;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function initGavel(ctx) {
  const { fx, motion } = ctx;
  if (!fx) return;
  let ui = null;
  let R = null;
  let parts = null;
  let raf = 0;

  const build = () => {
    const box = document.createElement('div');
    box.className = 'gavel';
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = '<canvas class="gavel-gl"></canvas><i class="gavel-wave"></i><p class="gavel-t"><b></b><span class="mono"></span></p>';
    document.body.appendChild(box);
    const canvas = box.querySelector('canvas');
    R = createRenderer(canvas);
    if (!R) { box.remove(); return false; }
    const head = [[0, -0.75], [0.35, -0.75], [0.35, -0.75], [0.4, -0.72], [0.42, -0.66], [0.42, -0.3], [0.385, -0.13], [0.385, 0.13], [0.42, 0.3], [0.42, 0.66], [0.4, 0.72], [0.35, 0.75], [0.35, 0.75], [0, 0.75]];
    const band = [[0.405, -0.06], [0.44, -0.05], [0.445, 0], [0.44, 0.05], [0.405, 0.06]];
    const handle = [[0, -0.17], [0.09, -0.155], [0.135, -0.07], [0.125, 0.04], [0.085, 0.22], [0.088, 1.5], [0.105, 2.1], [0.125, 2.22], [0.125, 2.22], [0.09, 2.3], [0.09, L], [0, L]];
    const block = [[0, 0], [1.25, 0], [1.25, 0], [1.29, 0.04], [1.29, 0.22], [1.23, 0.3], [1.1, 0.33], [1.1, 0.33], [0, 0.33]];
    const inlay = [[0.95, 0.333], [0.8, 0.333]];
    parts = {
      head: R.mesh(lathe(head, 56)),
      band: R.mesh(lathe(band, 56)),
      handle: R.mesh(turn(lathe(handle, 28), m4.rz(-Math.PI / 2))),
      block: R.mesh(lathe(block, 72)),
      inlay: R.mesh(lathe(inlay, 72)),
    };
    ui = { box, canvas, wave: box.querySelector('.gavel-wave'), t: box.querySelector('.gavel-t b'), s: box.querySelector('.gavel-t span') };
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); R = null; });
    return true;
  };

  const colors = () => {
    const cs = getComputedStyle(document.documentElement);
    const v = (n) => lin(cs.getPropertyValue(n));
    const chalk = v('--chalk');
    return {
      metal: chalk.map((c) => c * 0.8), a: v('--accent'), dark: v('--night2').map((c) => c * 1.5 + 0.01),
      env: { sky: v('--night2').map((c) => c * 1.8 + 0.03), floor: v('--night').map((c) => c * 0.9 + 0.012), key: [1.2, 1.12, 1.04], rim: v('--accent2').map((c) => c * 1.3) },
      halo: v('--accent').map((c) => c * 0.8), spark: v('--accent').map((c) => Math.min(1, c * 1.5 + 0.2)),
    };
  };

  // Ángulo del mazo (radianes, positivo = levantado) y temblor a lo largo del golpe
  const pose = (t) => {
    if (t < 0.5) return 0.55 + (1.25 - 0.55) * easeOut(t / 0.5); // entra y se levanta
    if (t < 0.64) return 1.25 * (1 - easeIn((t - 0.5) / 0.14)); // golpe
    if (t < 0.82) return 0.2 * Math.sin(((t - 0.64) / 0.18) * Math.PI) * 0.9; // rebote
    return 0.03 * (1 - easeInOut(Math.min(1, (t - 0.82) / 0.5)));
  };

  const strike = (kind = 'Solicitud', sent = true) => {
    if (!motion) return;
    if (!ui && !build()) return;
    if (!R) return;
    cancelAnimationFrame(raf);
    const c = colors();
    const { box, canvas, wave } = ui;
    const msg = kind === 'Mensaje';
    ui.t.textContent = sent ? (msg ? 'Mensaje recibido' : 'Solicitud recibida') : (msg ? 'Mensaje listo' : 'Solicitud lista');
    ui.s.textContent = sent ? (msg ? 'Le contestamos por email' : 'Le escribimos en 2 horas de despacho') : 'Solo falta enviarla por correo';
    box.classList.remove('is-hit', 'is-out');
    box.classList.add('on');
    let start = 0;
    let hit = false;
    let last = 0;
    const loop = (now) => {
      if (!start) { start = now; last = now; }
      const t = (now - start) / 1000;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const [w, h] = R.size();
      const asp = w / h;
      const narrow = asp < 0.9;
      const fov = 0.62;
      const dist = narrow ? 13 / Math.max(0.5, asp * 1.25) : 8.6;
      const eye = [Math.sin(0.5) * dist, 3.4, Math.cos(0.5) * dist];
      const shake = hit && t < 0.95 ? Math.sin(t * 90) * 0.06 * (1 - (t - 0.64) / 0.31) : 0;
      const vp = m4.mul(m4.t(shake * 0.4, narrow ? 0.18 : 0.06, 0), m4.mul(m4.persp(fov, asp, 0.1, 80), m4.look(eye, [-0.7 + shake, 1.15, 0])));
      const a = pose(t);
      const g = m4.mul(m4.t(...REST), m4.rz(a)); // mazo entero: gira en el puño
      const headM = m4.mul(g, m4.t(L, 0, 0));
      const squash = hit ? 1 - 0.07 * Math.max(0, 1 - (t - 0.64) / 0.16) : 1;
      const blockM = m4.s(1 + (1 - squash) * 0.5, squash, 1 + (1 - squash) * 0.5);
      const intro = Math.min(1, t / 0.25);
      const fade = t > 1.75 ? Math.max(0, 1 - (t - 1.75) / 0.35) : 1;
      const al = Math.min(intro, fade);
      const metal = { col: c.metal, metal: 1, rough: 0.2, alpha: al };
      const items = [
        { mesh: parts.block, m: blockM, col: c.dark, metal: 0.65, rough: 0.32, alpha: al },
        { mesh: parts.inlay, m: blockM, col: c.a, metal: 1, rough: 0.2, alpha: al, both: true },
        { mesh: parts.handle, m: g, ...metal },
        { mesh: parts.head, m: headM, ...metal },
        { mesh: parts.band, m: m4.mul(headM, m4.t(0, 0.47, 0)), col: c.a, metal: 1, rough: 0.16, alpha: al },
        { mesh: parts.band, m: m4.mul(headM, m4.t(0, -0.47, 0)), col: c.a, metal: 1, rough: 0.16, alpha: al },
      ];
      if (!hit && t >= 0.64) {
        hit = true;
        const at = apply(headM, [0, -0.75, 0]);
        R.burst(at, 220, 5.2);
        const p = m4.project(vp, at, canvas.clientWidth, canvas.clientHeight);
        wave.style.left = p[0].toFixed(1) + 'px';
        wave.style.top = p[1].toFixed(1) + 'px';
        box.classList.add('is-hit');
        document.documentElement.classList.add('fx-shake');
        setTimeout(() => document.documentElement.classList.remove('fx-shake'), 420);
        if (navigator.vibrate) try { navigator.vibrate(18); } catch (e) { /* sin vibración */ }
      }
      const headBottom = apply(headM, [0, -0.75, 0]);
      const shadows = new Float32Array([0, 0, 1.6, 0.85 * al, headBottom[0], headBottom[2], 0.8, Math.max(0, 0.6 - headBottom[1] * 0.18) * al, 0, 0, 1, 0, 0, 0, 1, 0]);
      R.draw({ vp, eye, items, env: c.env, shadows, halo: c.halo.map((x) => x * al), spark: true, sparkCol: c.spark, dt });
      if (t > 1.85) box.classList.add('is-out');
      if (t < 2.25) raf = requestAnimationFrame(loop);
      else { box.classList.remove('on', 'is-hit', 'is-out'); raf = 0; }
    };
    raf = requestAnimationFrame(loop);
  };

  fx.hook('gavel', () => strike('Solicitud'));
  if (!fx.on('A07')) return;
  document.addEventListener('alb:sent', (e) => strike(e.detail && e.detail.kind, !e.detail || e.detail.sent !== false));
}
