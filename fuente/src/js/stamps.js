// A10 · Sellos con física. Los sellos de garantía caen en su bandeja al aparecer, ruedan, chocan entre sí y se
// pueden coger y lanzar con el ratón o con el dedo. Física propia de círculos (gravedad, rebote, rozamiento y giro).
import { $, $$, onVisible } from './util.js';

export function initStamps(ctx) {
  const { fx, motion } = ctx;
  const box = $('[data-stamps]');
  if (!box || !motion || !fx.on('A10')) return;
  const els = $$('.stamp-ph', box);
  if (!els.length) return;
  box.classList.add('is-physics');

  let W = box.clientWidth;
  let H = box.clientHeight;
  const B = els.map((el, i) => {
    const r = el.offsetWidth / 2;
    return { el, r, m: r * r, x: W * (0.12 + 0.76 * ((i * 0.37) % 1)), y: -r - i * 90, vx: (Math.random() - 0.5) * 140, vy: 0, a: (Math.random() - 0.5) * 30, w: (Math.random() - 0.5) * 120 };
  });
  const G = 2200;
  const E = 0.38; // rebote
  let drag = null;
  let raf = 0;
  let last = 0;
  let calm = 0;
  let started = false;
  let visible = false;

  const render = () => B.forEach((b) => { b.el.style.transform = `translate3d(${(b.x - b.r).toFixed(1)}px, ${(b.y - b.r).toFixed(1)}px, 0) rotate(${b.a.toFixed(1)}deg)`; });

  const step = (dt) => {
    B.forEach((b) => {
      if (b === (drag && drag.b)) return;
      b.vy += G * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.a += b.w * dt;
      b.w *= Math.pow(0.6, dt);
      // Suelo y paredes
      if (b.y + b.r > H) { b.y = H - b.r; if (b.vy > 0) b.vy = -b.vy * E; if (Math.abs(b.vy) < 40) b.vy = 0; b.vx *= Math.pow(0.04, dt); b.w = (b.vx / b.r) * 57.3; }
      if (b.x - b.r < 0) { b.x = b.r; if (b.vx < 0) b.vx = -b.vx * E; }
      if (b.x + b.r > W) { b.x = W - b.r; if (b.vx > 0) b.vx = -b.vx * E; }
      if (b.y - b.r < -H * 3) b.y = -H * 3 + b.r;
    });
    // Choques entre sellos (con el que se arrastra como si pesara mucho)
    for (let it = 0; it < 3; it++) {
      for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
        const p = B[i], q = B[j];
        const dx = q.x - p.x, dy = q.y - p.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const over = p.r + q.r - d;
        if (over <= 0) continue;
        const nx = dx / d, ny = dy / d;
        const ip = drag && drag.b === p ? 0 : 1 / p.m;
        const iq = drag && drag.b === q ? 0 : 1 / q.m;
        const sum = ip + iq || 1;
        p.x -= nx * over * (ip / sum); p.y -= ny * over * (ip / sum);
        q.x += nx * over * (iq / sum); q.y += ny * over * (iq / sum);
        const rv = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
        if (rv < 0) {
          const jn = (-(1 + E) * rv) / sum;
          p.vx -= jn * ip * nx; p.vy -= jn * ip * ny;
          q.vx += jn * iq * nx; q.vy += jn * iq * ny;
          // El roce hace girar a los dos
          const tv = (q.vx - p.vx) * -ny + (q.vy - p.vy) * nx;
          p.w += tv * 0.25; q.w -= tv * 0.25;
        }
      }
    }
    // Los empujones de los choques nunca sacan un sello por el suelo o las paredes
    B.forEach((b) => {
      if (b === (drag && drag.b)) return;
      if (b.y + b.r > H) b.y = H - b.r;
      if (b.x - b.r < 0) b.x = b.r;
      else if (b.x + b.r > W) b.x = W - b.r;
    });
  };

  const loop = (now) => {
    raf = 0;
    const dt = Math.min(0.033, last ? (now - last) / 1000 : 0.016);
    last = now;
    const sub = 3;
    for (let k = 0; k < sub; k++) step(dt / sub);
    render();
    const moving = B.some((b) => Math.abs(b.vx) > 6 || Math.abs(b.vy) > 6 || b.y + b.r < H - 1);
    calm = moving || drag ? 0 : calm + dt;
    if (visible && calm < 0.6) raf = requestAnimationFrame(loop);
    else last = 0;
  };
  const wake = () => { calm = 0; if (!raf) raf = requestAnimationFrame(loop); };

  // Coger y lanzar
  els.forEach((el, i) => {
    const b = B[i];
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const r = box.getBoundingClientRect();
      drag = { b, id: e.pointerId, ox: e.clientX - r.left - b.x, oy: e.clientY - r.top - b.y, t: performance.now(), px: b.x, py: b.y };
      b.vx = b.vy = 0;
      el.classList.add('is-held');
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ }
      wake();
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag || drag.b !== b || e.pointerId !== drag.id) return;
      const r = box.getBoundingClientRect();
      const nx = Math.max(b.r, Math.min(W - b.r, e.clientX - r.left - drag.ox));
      const ny = Math.max(-H, Math.min(H - b.r, e.clientY - r.top - drag.oy));
      const now = performance.now();
      const dt = Math.max(8, now - drag.t) / 1000;
      b.vx = b.vx * 0.5 + ((nx - b.x) / dt) * 0.5;
      b.vy = b.vy * 0.5 + ((ny - b.y) / dt) * 0.5;
      b.w = b.vx * 0.3;
      b.x = nx; b.y = ny;
      drag.t = now;
      wake();
    });
    const end = (e) => {
      if (!drag || drag.b !== b || (e && e.pointerId !== drag.id)) return;
      if (performance.now() - drag.t > 80) { b.vx *= 0.2; b.vy *= 0.2; }
      const max = 2600;
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > max) { b.vx *= max / sp; b.vy *= max / sp; }
      el.classList.remove('is-held');
      drag = null;
      wake();
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
  });

  addEventListener('resize', () => {
    W = box.clientWidth;
    H = box.clientHeight;
    B.forEach((b) => { b.r = b.el.offsetWidth / 2; b.x = Math.max(b.r, Math.min(W - b.r, b.x)); });
    wake();
  }, { passive: true });
  render();
  // Caen la primera vez que la bandeja entra en pantalla
  onVisible(box, (v) => {
    visible = v;
    if (v && !started) { started = true; box.classList.add('is-live'); }
    if (v) wake();
  }, '0px 0px -12% 0px');
}
