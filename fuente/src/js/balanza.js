// A01 · Balanza 3D que se equilibra. En el plato izquierdo, «Su problema»; al bajar caen en el derecho los pesos
// del despacho (estudio, chat, informe y siguientes pasos) y la cruz se mueve con un muelle físico hasta quedar en
// equilibrio, con chispas al final. WebGL propio (gl3d.js), colores de la paleta y cámara que sigue al cursor.
import { m4, lathe, turn, createRenderer, lin, apply } from './gl3d.js';
import { $, $$, onVisible } from './util.js';

const PIVOT = [0, 3.12, 0];
const ARM = 2.02;
// Pesos: lado (-1 izquierda, 1 derecha), masa, tamaño y sitio en el plato (x, z, altura)
const WEIGHTS = [
  { side: -1, mass: 4, s: 1.45, at: [0, 0, 0], tone: 'b' },
  { side: 1, mass: 1, s: 0.92, at: [-0.36, 0.2, 0], tone: 'a' },
  { side: 1, mass: 1, s: 0.92, at: [0.36, 0.2, 0], tone: 'a' },
  { side: 1, mass: 1, s: 0.92, at: [0, -0.4, 0], tone: 'a' },
  { side: 1, mass: 1, s: 0.78, at: [0, 0, 0.47], tone: 'a' },
];
const AT = [0.1, 0.3, 0.5, 0.7];
const sphere = (r, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * Math.PI; return [r * Math.sin(t), -r * Math.cos(t)]; });
const bounce = (x) => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375; return n * (x -= 2.625 / d) * x + 0.984375; };

export function initBalanza(ctx) {
  const { gsap, ST, motion, fine, fx } = ctx;
  const sec = $('#balanza');
  if (!sec) return;
  const on = !fx || fx.on('A01');
  const canvas = $('.scale-gl', sec);
  const pin = $('.scale-pin', sec);
  const chips = $$('.scale-weights li', sec);
  const pct = $('[data-scale-pct]', sec);
  const tags = $$('[data-tag]', sec);
  const ringEl = $('.scale-ring', sec);
  const uiTop = $('.scale-top', sec);
  const uiBottom = $('.scale-bottom', sec);
  let box = null;
  // Hueco libre entre el titular y la lista (en vertical la balanza se encaja ahí)
  const measure = () => { const r = canvas.getBoundingClientRect(); if (uiTop && uiBottom && r.height) box = { a: uiTop.getBoundingClientRect().bottom - r.top, b: uiBottom.getBoundingClientRect().top - r.top }; };
  let ring = null;
  if (!on || !canvas) { sec.classList.add('scale-off'); chips.forEach((c) => c.classList.add('on')); return; }

  const live = motion && !!ST;
  let progress = live ? 0 : 1;
  // Fijada mientras caen los pesos (en ordenador y en móvil)
  if (live) {
    ST.create({ trigger: sec, start: 'top top', end: () => '+=' + Math.round(innerHeight * (innerWidth < 760 ? 1.9 : 2.3)), pin, scrub: true, anticipatePin: 1, invalidateOnRefresh: true, onUpdate: (self) => { progress = self.progress; wake(); } });
  }

  let R = null;
  let parts = null;
  let colors = null;
  const W = WEIGHTS.map((w, i) => ({ ...w, p: live ? 0 : 1, landed: !live, k: i }));
  let tilt = live ? 0.22 : 0;
  let vel = 0;
  let even = false;
  let evenAt = 0;
  let t = 0;
  let raf = 0;
  let visible = false;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  if (fine) sec.addEventListener('pointermove', (e) => { const r = sec.getBoundingClientRect(); mouse.tx = (e.clientX - r.left) / r.width - 0.5; mouse.ty = (e.clientY - r.top) / r.height - 0.5; }, { passive: true });

  const readColors = () => {
    const cs = getComputedStyle(document.documentElement);
    const v = (n) => lin(cs.getPropertyValue(n));
    const chalk = v('--chalk');
    colors = {
      frame: chalk.map((c) => c * 0.78),
      a: v('--accent'), b: v('--accent2'),
      env: { sky: v('--night2').map((c) => c * 1.6 + 0.02), floor: v('--night').map((c) => c * 0.9 + 0.012), key: [1.15, 1.08, 1], rim: v('--accent2').map((c) => c * 1.3) },
      halo: v('--accent').map((c) => c * 0.7),
      spark: v('--accent').map((c) => Math.min(1, c * 1.4 + 0.15)),
    };
  };

  const build = () => {
    R = createRenderer(canvas);
    if (!R) return false;
    readColors();
    const base = [[0, 0], [1.2, 0], [1.2, 0], [1.2, 0.12], [1.2, 0.12], [1.04, 0.18], [0.92, 0.18], [0.92, 0.18], [0.92, 0.28], [0.92, 0.28], [0.62, 0.34], [0.46, 0.36], [0.46, 0.36], [0.46, 0.44], [0.46, 0.44], [0.2, 0.5], [0.13, 0.58], [0.11, 2.7], [0.11, 2.7], [0.2, 2.76], [0.2, 2.84], [0.2, 2.84], [0.13, 2.9], [0.1, 3.0], [0, 3.02]];
    const beam = [[0, -ARM - 0.05], [0.045, -ARM - 0.05], [0.06, -ARM + 0.1], [0.075, -0.4], [0.11, -0.12], [0.11, 0.12], [0.075, 0.4], [0.06, ARM - 0.1], [0.045, ARM + 0.05], [0, ARM + 0.05]];
    const pan = [[0, -1.84], [0.3, -1.83], [0.58, -1.76], [0.78, -1.6], [0.83, -1.55], [0.83, -1.55], [0.8, -1.56], [0.6, -1.7], [0.32, -1.77], [0, -1.78]];
    const weight = [[0, 0], [0.33, 0], [0.33, 0], [0.35, 0.03], [0.35, 0.25], [0.31, 0.3], [0.13, 0.33], [0.1, 0.37], [0.14, 0.42], [0.14, 0.47], [0.07, 0.52], [0, 0.53]];
    parts = {
      base: R.mesh(lathe(base, 64)),
      beam: R.mesh(turn(lathe(beam, 40), m4.rz(-Math.PI / 2))),
      knob: R.mesh(lathe(sphere(0.1), 28)),
      hub: R.mesh(lathe(sphere(0.16), 40)),
      needle: R.mesh(lathe([[0, 0], [0.05, 0], [0.05, 0], [0.035, 0.08], [0.012, 0.95], [0, 0.97]], 18)),
      rod: R.mesh(lathe([[0, 0], [1, 0], [1, 0], [1, 1], [1, 1], [0, 1]], 10)),
      pan: R.mesh(lathe(pan, 72)),
      weight: R.mesh(lathe(weight, 48)),
    };
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; R = null; sec.classList.add('scale-nogl'); });
    document.addEventListener('alb:palette', () => { if (R) { readColors(); wake(true); } });
    sec.classList.add('scale-ready');
    return true;
  };

  // Simulación: presencia de cada peso, muelle de la cruz y chispas al quedar en equilibrio
  const step = (dt) => {
    let massL = 0, massR = 0;
    W.forEach((w, i) => {
      const want = i === 0 ? 1 : progress >= AT[i - 1] ? 1 : 0;
      const before = w.p;
      w.p = want ? Math.min(1, w.p + dt / 0.85) : Math.max(0, w.p - dt / 0.4);
      if (want && before < 1 && w.p >= 1 && !w.landed) { w.landed = true; if (i > 0) vel -= 0.75; }
      if (!want) w.landed = false;
      if (w.landed) { if (w.side < 0) massL += w.mass; else massR += w.mass; }
      if (chips[i - 1]) chips[i - 1].classList.toggle('on', w.landed);
    });
    const target = Math.max(-0.25, Math.min(0.25, (massL - massR) * 0.055));
    vel += (38 * (target - tilt) - 5.2 * vel) * dt;
    tilt += vel * dt;
    const nowEven = W.every((w) => w.landed) && Math.abs(tilt) < 0.012;
    if (nowEven && !even) { even = true; evenAt = t; sec.classList.add('is-even'); if (R && live) { const tip = apply(m4.mul(m4.t(...PIVOT), m4.rz(tilt)), [0, 0.98, 0]); R.burst(tip, 200, 4.6); R.burst(PIVOT, 60, 2.4); } }
    if (!W.every((w) => w.landed) && even) { even = false; sec.classList.remove('is-even'); }
    if (pct) pct.textContent = Math.round(Math.max(0, 1 - Math.abs(tilt) / 0.22) * 100) + ' %';
  };

  const frame = (dt) => {
    const [w, h] = R.size();
    const asp = w / h;
    const narrow = asp < 0.9;
    mouse.x += (mouse.tx - mouse.x) * 0.06;
    mouse.y += (mouse.ty - mouse.y) * 0.06;
    const yaw = 0.42 + mouse.x * 0.7 + (fine ? 0 : Math.sin(t * 0.25) * 0.18);
    const fov = 0.55;
    const hf = Math.atan(Math.tan(fov / 2) * asp);
    const dist = Math.min(22, Math.max(10.6, 3.25 / Math.tan(hf)));
    const eye = [Math.sin(yaw) * dist, 2.7 + mouse.y * -1.6, Math.cos(yaw) * dist];
    const look = [0, 1.75, 0];
    let vp = m4.mul(m4.persp(fov, asp, 0.1, 60), m4.look(eye, look));
    if (narrow && box) {
      // En vertical: se encoge y se centra en el hueco que dejan los textos (de la punta de la aguja al borde de la base)
      const ny = (p) => (vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13]) / (vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15]);
      const yT = ny([0, PIVOT[1] + 1.02, 0]);
      const yB = ny([Math.sin(yaw) * 1.2, 0, Math.cos(yaw) * 1.2]);
      const ch = canvas.clientHeight || 1;
      const tT = 1 - (2 * (box.a + 14)) / ch;
      const tB = 1 - (2 * (box.b - 10)) / ch;
      const k = Math.max(0.55, Math.min(1, (tT - tB) / (yT - yB)));
      vp = m4.mul(m4.t(0, (tT + tB - k * (yT + yB)) / 2, 0), m4.mul(m4.s(k, k, 1), vp));
    } else vp = m4.mul(m4.t(narrow ? 0 : 0.24, -0.06, 0), vp);
    const c = colors;
    const metal = { col: c.frame, metal: 1, rough: 0.18 };
    const beamM = m4.mul(m4.t(...PIVOT), m4.rz(tilt));
    const items = [
      { mesh: parts.base, m: m4.id(), ...metal },
      { mesh: parts.hub, m: m4.t(...PIVOT), col: c.a, metal: 1, rough: 0.2 },
      { mesh: parts.beam, m: beamM, ...metal },
      { mesh: parts.needle, m: beamM, col: c.a, metal: 1, rough: 0.15, glow: even ? 0.35 * Math.max(0, 1 - (t - evenAt) / 2.2) : 0 },
    ];
    ring = m4.project(vp, apply(beamM, [0, 0.98, 0]), canvas.clientWidth, canvas.clientHeight);
    const sh = [0, 0, 1.75, 0.9];
    [-1, 1].forEach((side) => {
      const end = apply(beamM, [side * ARM, 0, 0]);
      items.push({ mesh: parts.knob, m: m4.t(...end), ...metal });
      const swing = Math.max(-0.12, Math.min(0.12, -vel * 0.16)) + Math.sin(t * 1.1 + side) * 0.01;
      const panM = m4.mul(m4.t(end[0], end[1] - 0.04, end[2]), m4.rz(swing));
      items.push({ mesh: parts.pan, m: panM, ...metal, both: true });
      [90, 210, 330].forEach((deg) => {
        const a = (deg * Math.PI) / 180;
        const top = apply(panM, [0, -0.02, 0]);
        const rim = apply(panM, [Math.cos(a) * 0.79, -1.56, Math.sin(a) * 0.79]);
        items.push({ mesh: parts.rod, m: m4.span(top, rim, 0.011), ...metal, rough: 0.35 });
      });
      const bottom = apply(panM, [0, -1.84, 0]);
      sh.push(bottom[0], bottom[2], 0.95, Math.max(0.15, Math.min(0.65, 0.95 - bottom[1] * 0.42)));
      // Pesos de este plato
      W.forEach((wt, i) => {
        if (wt.side !== side || wt.p <= 0) return;
        const fall = wt.landed || wt.p >= 1 ? 0 : (1 - bounce(wt.p)) * 3.4;
        const local = m4.mul(m4.t(wt.at[0], -1.775 + wt.at[2] + fall, wt.at[1]), m4.mul(m4.ry(i * 0.7), m4.s(wt.s)));
        const m = m4.mul(panM, local);
        items.push({ mesh: parts.weight, m, col: wt.tone === 'b' ? c.b : c.a, metal: 1, rough: 0.22, alpha: Math.min(1, wt.p * 4) });
        wt.screen = m4.project(vp, apply(m, [0, 0.62, 0]), canvas.clientWidth, canvas.clientHeight);
      });
    });
    R.draw({ vp, eye, items, env: c.env, shadows: new Float32Array(sh.concat([0, 0, 1, 0]).slice(0, 16)), halo: c.halo, spark: live, sparkCol: c.spark, dt });
    // Etiquetas HTML: «Su problema» y el último peso que ha caído (la lista de abajo ya lleva la cuenta), sin salirse
    let latest = 0;
    W.forEach((wt, i) => { if (i && wt.p > 0) latest = i; });
    const cw = canvas.clientWidth;
    tags.forEach((el) => {
      const i = Number(el.dataset.tag);
      const wt = W[i];
      if (!wt || !wt.screen) return;
      const tw = el.offsetWidth || 90;
      const th = el.offsetHeight || 24;
      const x = Math.max(8, Math.min(cw - tw - 8, wt.screen[0] - tw / 2));
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${(wt.screen[1] - th - 10).toFixed(1)}px, 0)`;
      el.classList.toggle('on', (i === 0 || i === latest) && wt.p > 0.3);
    });
    if (ringEl && ring) ringEl.style.transform = `translate3d(${ring[0].toFixed(1)}px, ${ring[1].toFixed(1)}px, 0)`;
  };

  let last = 0;
  let idle = 0;
  const loop = (now) => {
    raf = 0;
    if (!R) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    t += dt;
    step(dt);
    frame(dt);
    // Se sigue dibujando mientras haya movimiento o la sección esté a la vista con animaciones
    const busy = Math.abs(vel) > 0.0005 || W.some((w) => w.p > 0 && w.p < 1) || Math.abs(mouse.tx - mouse.x) > 0.001 || (even && t - evenAt < 2.5);
    idle = busy ? 0 : idle + dt;
    if (visible && live && idle < (fine ? 2 : 8)) raf = requestAnimationFrame(loop);
    else last = 0;
  };
  function wake(force) {
    if (!R) return;
    if (!live) { step(0); frame(0); return; }
    if (force || !raf) { idle = 0; if (!raf) raf = requestAnimationFrame(loop); }
  }
  if (fine) sec.addEventListener('pointermove', () => wake(), { passive: true });
  addEventListener('resize', () => { measure(); wake(true); }, { passive: true });

  onVisible(sec, (v) => {
    visible = v;
    if (v && !R) {
      let ok = false;
      try { ok = build(); } catch (e) { ok = false; R = null; }
      if (!ok) { sec.classList.add('scale-nogl'); chips.forEach((ch) => ch.classList.add('on')); return; }
    }
    if (v) { measure(); wake(true); }
  }, '300px');
}
