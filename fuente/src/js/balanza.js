// A01 · Balanza 3D de la portada. Ocupa el escenario de la entrada: en el plato izquierdo, «Su problema»; al verse,
// caen en el derecho los pesos del despacho (estudio, chat, informe y siguientes pasos) y la cruz se mueve con un
// muelle hasta quedar en equilibrio, con chispas. La cámara sigue al ratón. Para ir fluida: se monta después del
// primer pintado, compila sus sombreadores sin congelar la página, dibuja a resolución limitada y solo mientras algo
// se mueve (quieta, no gasta nada).
// WebGL propio (gl3d.js) y colores de la paleta. Sin WebGL, sin el efecto o sin JavaScript queda la balanza en SVG.
import { m4, lathe, turn, createRendererLater, lin, apply } from './gl3d.js';
import { $, $$, onVisible, pointerIn } from './util.js';

const PIVOT = [0, 3.12, 0];
const ARM = 2.02;
const YAW = 0.42;
const FOV = 0.55;
const LOOK = [0, 2.05, 0];
const PAN_R = 0.97; // radio del plato (borde)
const FLOOR_Y = -1.786; // fondo del plato, bajo el gancho
// Plato derecho: los cuatro pesos del despacho en dos filas de dos, vistas de frente desde la cámara, dentro del fondo
// plano del plato (no tocan el borde curvo). Caen primero los de atrás.
const cell = (u, f) => [0.3 * (u * Math.cos(YAW) + f * Math.sin(YAW)), 0.3 * (f * Math.cos(YAW) - u * Math.sin(YAW)), 0];
// Hilos de cada plato: a la izquierda, detrás y a la derecha vistos desde la cámara. Así quedan en los huecos entre los
// pesos (a 45° de cada uno) y ninguno los atraviesa, ni quietos ni mientras caen, y no hay hilo por delante de los pesos
const RODS = [1, 2, 3].map((k) => Math.PI / 2 - YAW + (k * Math.PI) / 2);
// Pesos: lado (-1 izquierda, 1 derecha), masa, tamaño y sitio en el plato (x, z, altura). El grande pesa lo que los
// cuatro pequeños juntos y también abulta lo mismo (1,27³ ≈ 4 × 0,8³)
const WEIGHTS = [
  { side: -1, mass: 4, s: 1.27, at: [0, 0, 0], tone: 'b' },
  { side: 1, mass: 1, s: 0.8, at: cell(-1, -1), tone: 'a' },
  { side: 1, mass: 1, s: 0.8, at: cell(1, -1), tone: 'a' },
  { side: 1, mass: 1, s: 0.8, at: cell(-1, 1), tone: 'a' },
  { side: 1, mass: 1, s: 0.8, at: cell(1, 1), tone: 'a' },
];
const DROP = [0.35, 0.95, 1.55, 2.15]; // segundos (desde que empieza) en que cae cada peso del despacho
// Caja que tiene que caber en el lienzo (balanza entera, con los platos y la aguja): ocupa el 86 % del ancho o el 88 % del alto
const BOX = [];
[-(ARM + PAN_R), ARM + PAN_R].forEach((x) => [0, 4.2].forEach((y) => [-PAN_R, PAN_R].forEach((z) => BOX.push([x, y, z]))));
const sphere = (r, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * Math.PI; return [r * Math.sin(t), -r * Math.cos(t)]; });
const bounce = (x) => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375; return n * (x -= 2.625 / d) * x + 0.984375; };
const ndc = (vp, p) => { const w = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15]; return [(vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12]) / w, (vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13]) / w]; };

export function initBalanza(ctx) {
  const { motion, fine, fx } = ctx;
  const hero = $('.hero');
  const stage = hero && $('.hero-stage', hero);
  const canvas = stage && $('.scale-gl', stage);
  if (!canvas || (fx && !fx.on('A01'))) return; // queda la balanza en SVG
  const tags = $$('[data-tag]', stage);
  const ringEl = $('.scale-ring', stage);
  const live = motion; // con «reducir movimiento» se dibuja una vez, ya en equilibrio

  let R = null;
  let parts = null;
  let colors = null;
  const W = WEIGHTS.map((w, i) => ({ ...w, p: live && i ? 0 : 1, landed: !live || !i, screen: null }));
  let tilt = live ? 0.22 : 0;
  let vel = 0;
  let even = !live;
  let evenAt = -9;
  let t = 0;
  let startAt = -1; // momento (en t) en que empiezan a caer los pesos
  let raf = 0;
  let visible = false;
  let fit = { dist: 14, cx: 0, cy: 0, asp: 0 };
  let tagSz = null; // tamaño de las etiquetas: se mide una vez (y al cambiar de tamaño), no en cada fotograma
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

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

  // Piezas de la balanza (con el renderizador ya listo)
  const build = () => {
    readColors();
    const base = [[0, 0], [1.2, 0], [1.2, 0], [1.2, 0.12], [1.2, 0.12], [1.04, 0.18], [0.92, 0.18], [0.92, 0.18], [0.92, 0.28], [0.92, 0.28], [0.62, 0.34], [0.46, 0.36], [0.46, 0.36], [0.46, 0.44], [0.46, 0.44], [0.2, 0.5], [0.13, 0.58], [0.11, 2.7], [0.11, 2.7], [0.2, 2.76], [0.2, 2.84], [0.2, 2.84], [0.13, 2.9], [0.1, 3.0], [0, 3.02]];
    const beam = [[0, -ARM - 0.05], [0.045, -ARM - 0.05], [0.06, -ARM + 0.1], [0.075, -0.4], [0.11, -0.12], [0.11, 0.12], [0.075, 0.4], [0.06, ARM - 0.1], [0.045, ARM + 0.05], [0, ARM + 0.05]];
    // Plato ancho y de fondo plano (hasta r ≈ 0,7), con el borde curvado hacia arriba: por fuera y luego por dentro
    const pan = [[0, -1.84], [0.5, -1.835], [0.72, -1.81], [0.86, -1.74], [0.94, -1.65], [PAN_R, -1.61], [PAN_R, -1.61], [0.94, -1.625], [0.86, -1.71], [0.72, -1.77], [0.5, -1.785], [0, -1.79]];
    const weight = [[0, 0], [0.33, 0], [0.33, 0], [0.35, 0.03], [0.35, 0.25], [0.31, 0.3], [0.13, 0.33], [0.1, 0.37], [0.14, 0.42], [0.14, 0.47], [0.07, 0.52], [0, 0.53]];
    parts = {
      base: R.mesh(lathe(base, 56)),
      beam: R.mesh(turn(lathe(beam, 32), m4.rz(-Math.PI / 2))),
      knob: R.mesh(lathe(sphere(0.1), 20)),
      hub: R.mesh(lathe(sphere(0.16), 32)),
      needle: R.mesh(lathe([[0, 0], [0.05, 0], [0.05, 0], [0.035, 0.08], [0.012, 0.95], [0, 0.97]], 16)),
      rod: R.mesh(lathe([[0, 0], [1, 0], [1, 0], [1, 1], [1, 1], [0, 1]], 8)),
      pan: R.mesh(lathe(pan, 56)),
      weight: R.mesh(lathe(weight, 40)),
    };
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; R = null; stage.classList.remove('scale-ready'); stage.classList.add('scale-nogl'); });
    document.addEventListener('alb:palette', () => { if (R) { readColors(); wake(true); } });
  };

  // Encuadre: la distancia y el centrado que hacen caber la balanza en el lienzo (se calcula al cambiar de tamaño)
  const view = (asp, dist, yaw, my) => {
    const eye = [Math.sin(yaw) * dist, LOOK[1] + dist * 0.12 - my * 1.2, Math.cos(yaw) * dist];
    return { eye, vp: m4.mul(m4.persp(FOV, asp, 0.1, 80), m4.look(eye, LOOK)) };
  };
  const frame0 = (asp) => {
    let dist = 14;
    for (let k = 0; k < 5; k++) {
      const { vp } = view(asp, dist, YAW, 0);
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      BOX.forEach((p) => { const q = ndc(vp, p); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
      const need = Math.max((x1 - x0) / 2 / 0.86, (y1 - y0) / 2 / 0.88);
      fit = { dist, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, asp };
      dist *= need;
    }
  };

  // Simulación: caída de cada peso, muelle de la cruz y chispas al quedar en equilibrio
  const step = (dt) => {
    const since = startAt < 0 ? -1 : t - startAt;
    let massL = 0;
    let massR = 0;
    W.forEach((w, i) => {
      const want = !live || i === 0 || (since >= 0 && since >= DROP[i - 1]);
      const before = w.p;
      w.p = want ? Math.min(1, w.p + dt / 0.85) : 0;
      if (want && before < 1 && w.p >= 1 && !w.landed) { w.landed = true; if (i > 0) vel -= 0.75; }
      if (w.landed) { if (w.side < 0) massL += w.mass; else massR += w.mass; }
    });
    if (!live) return;
    const target = Math.max(-0.25, Math.min(0.25, (massL - massR) * 0.055));
    vel += (38 * (target - tilt) - 5.2 * vel) * dt;
    tilt += vel * dt;
    if (!even && W.every((w) => w.landed) && Math.abs(tilt) < 0.012) {
      even = true;
      evenAt = t;
      stage.classList.add('is-even');
      if (R) { const tip = apply(m4.mul(m4.t(...PIVOT), m4.rz(tilt)), [0, 0.98, 0]); R.burst(tip, 180, 4.4); R.burst(PIVOT, 50, 2.2); }
    }
  };

  const frame = (dt) => {
    const [w, h] = R.size();
    const asp = w / h;
    if (Math.abs(asp - fit.asp) > 0.001) frame0(asp);
    mouse.x += (mouse.tx - mouse.x) * 0.07;
    mouse.y += (mouse.ty - mouse.y) * 0.07;
    const { eye, vp: raw } = view(asp, fit.dist, YAW + mouse.x * 0.6, mouse.y);
    const vp = m4.mul(m4.t(-fit.cx, -fit.cy, 0), raw);
    const c = colors;
    const metal = { col: c.frame, metal: 1, rough: 0.18 };
    const beamM = m4.mul(m4.t(...PIVOT), m4.rz(tilt));
    const items = [
      { mesh: parts.base, m: m4.id(), ...metal },
      { mesh: parts.hub, m: m4.t(...PIVOT), col: c.a, metal: 1, rough: 0.2 },
      { mesh: parts.beam, m: beamM, ...metal },
      { mesh: parts.needle, m: beamM, col: c.a, metal: 1, rough: 0.15, glow: even ? 0.35 * Math.max(0, 1 - (t - evenAt) / 2.2) : 0 },
    ];
    const [cw, chh] = R.css();
    const ring = m4.project(vp, apply(beamM, [0, 0.98, 0]), cw, chh);
    const sh = [0, 0, 1.75, 0.9];
    [-1, 1].forEach((side) => {
      const end = apply(beamM, [side * ARM, 0, 0]);
      items.push({ mesh: parts.knob, m: m4.t(...end), ...metal });
      const swing = Math.max(-0.12, Math.min(0.12, -vel * 0.16));
      const panM = m4.mul(m4.t(end[0], end[1] - 0.04, end[2]), m4.rz(swing));
      items.push({ mesh: parts.pan, m: panM, ...metal, both: true });
      RODS.forEach((a) => {
        const top = apply(panM, [0, -0.02, 0]);
        const rim = apply(panM, [Math.cos(a) * (PAN_R - 0.02), -1.615, Math.sin(a) * (PAN_R - 0.02)]);
        items.push({ mesh: parts.rod, m: m4.span(top, rim, 0.011), ...metal, rough: 0.35 });
      });
      const bottom = apply(panM, [0, -1.84, 0]);
      sh.push(bottom[0], bottom[2], PAN_R + 0.08, Math.max(0.15, Math.min(0.65, 0.95 - bottom[1] * 0.42)));
      W.forEach((wt, i) => {
        if (wt.side !== side || wt.p <= 0) return;
        const fall = wt.landed || wt.p >= 1 ? 0 : (1 - bounce(wt.p)) * 3.4;
        const local = m4.mul(m4.t(wt.at[0], FLOOR_Y + wt.at[2] + fall, wt.at[1]), m4.mul(m4.ry(i * 0.7), m4.s(wt.s)));
        const m = m4.mul(panM, local);
        items.push({ mesh: parts.weight, m, col: wt.tone === 'b' ? c.b : c.a, metal: 1, rough: 0.22, alpha: Math.min(1, wt.p * 4) });
        wt.screen = m4.project(vp, apply(m, [0, 0.62, 0]), cw, chh);
      });
    });
    R.draw({ vp, eye, items, env: c.env, shadows: new Float32Array(sh.concat([0, 0, 1, 0]).slice(0, 16)), halo: c.halo, spark: live, sparkCol: c.spark, dt });
    // Etiquetas: «Su problema» y el último peso que ha caído, sin salirse del lienzo
    let latest = 0;
    W.forEach((wt, i) => { if (i && wt.p > 0) latest = i; });
    if (!tagSz) tagSz = tags.map((el) => [el.offsetWidth || 90, el.offsetHeight || 24]);
    tags.forEach((el, k) => {
      const i = Number(el.dataset.tag);
      const wt = W[i];
      if (!wt || !wt.screen) return;
      const [tw, th] = tagSz[k];
      const x = Math.max(8, Math.min(cw - tw - 8, wt.screen[0] - tw / 2));
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${(wt.screen[1] - th - 10).toFixed(1)}px, 0)`;
      el.classList.toggle('on', (i === 0 || i === latest) && wt.p > 0.3);
    });
    if (ringEl) ringEl.style.transform = `translate3d(${ring[0].toFixed(1)}px, ${ring[1].toFixed(1)}px, 0)`;
  };

  let last = 0;
  let idle = 0;
  // Resolución adaptable: si los fotogramas tardan (equipo modesto), mientras se mueve se dibuja con menos píxeles, por
  // escalones; al quedarse quieta se dibuja una última vez a resolución completa, así que en reposo siempre se ve nítida
  let slow = 0;
  let quality = 1;
  let still = false;
  const pace = (ms) => {
    if (ms > 24 && ms < 250) slow++; else slow = Math.max(0, slow - 2);
    if (slow > 20 && quality > 0.6) { quality = Math.round((quality - 0.2) * 10) / 10; R.quality(quality); slow = 0; }
  };
  const loop = (now) => {
    raf = 0;
    if (!R) return;
    if (still) { R.quality(quality); still = false; }
    if (last) pace(now - last);
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    t += dt;
    step(dt);
    frame(dt);
    // Solo se dibuja mientras algo se mueve: pesos cayendo, cruz oscilando, chispas o el ratón
    const falling = startAt >= 0 && !even;
    const busy = falling || Math.abs(vel) > 0.0005 || W.some((w) => w.p > 0 && w.p < 1) || Math.abs(mouse.tx - mouse.x) > 0.002 || Math.abs(mouse.ty - mouse.y) > 0.002 || (even && t - evenAt < 2.6);
    idle = busy ? 0 : idle + dt;
    if (visible && idle < 0.3) raf = requestAnimationFrame(loop);
    else {
      last = 0;
      if (quality < 1) { R.quality(1); frame(0); still = true; }
    }
  };
  function wake(force) {
    if (!R) return;
    if (!live) { frame(0); return; }
    if (force || !raf) { idle = 0; if (!raf) raf = requestAnimationFrame(loop); }
  }

  if (fine && live) {
    const at = pointerIn(hero);
    hero.addEventListener('pointermove', (e) => {
      const [x, y] = at(e);
      mouse.tx = x - 0.5;
      mouse.ty = y - 0.5;
      wake();
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { mouse.tx = 0; mouse.ty = 0; wake(); });
  }
  addEventListener('resize', () => { fit.asp = 0; tagSz = null; wake(true); }, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { tagSz = null; });

  // Los pesos empiezan a caer cuando se ve buena parte del escenario (en el móvil queda debajo del texto)
  const begin = () => {
    if (startAt >= 0 || !live) return;
    startAt = t + Math.max(0.25, (ctx.introDelay || 0) + 0.55 - performance.now() / 1000);
    wake(true);
  };
  if (live && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); begin(); } }, { threshold: 0.35 });
    io.observe(stage);
  } else begin();

  // Se monta después del primer pintado y los sombreadores se compilan sin congelar la página (la entrada sigue fluida)
  const mount = () => {
    createRendererLater(canvas, { maxDpr: fine ? 1.6 : 1.4 }, (r) => {
      R = r;
      try { if (R) build(); } catch (e) { R = null; }
      if (!R) { stage.classList.add('scale-nogl'); return; }
      stage.classList.add('scale-ready');
      wake(true);
    });
  };
  onVisible(hero, (v) => { visible = v; if (v && R) wake(true); }, '0px');
  requestAnimationFrame(() => setTimeout(mount, 0));
}
