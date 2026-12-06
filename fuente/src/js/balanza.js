// A01 · Balanza de plata de la portada, en piezas. Es una foto de estudio recortada y separada en cinco piezas
// (base, columna, platos y brazo). Al abrir la web las piezas llegan desde fuera y se montan una tras otra; al bajar,
// la portada se queda fija un momento y la balanza se despieza como un plano de montaje, con el nombre de cada pieza
// (en móvil se despieza al pasar por ella, sin fijar la portada). Con ratón se inclina hacia el puntero y al pulsarla
// las piezas saltan y vuelven a su sitio. Solo mueve transformaciones y solo mientras algo cambia: quieta, no gasta.
// Sin JavaScript, con «reducir movimiento» o con el efecto apagado se ve la foto entera quieta.
import { $, $$, clamp, cssSize, onVisible, pointerIn } from './util.js';

// Hacia dónde sale cada pieza al despiezar: [x, y] en anchos de la balanza, giro en grados y orden de montaje
const MOVE = {
  base: { v: [0, 0.1], r: 0, order: 0 },
  columna: { v: [0, -0.005], r: 0, order: 1 },
  'plato-izq': { v: [-0.13, 0.03], r: -6, order: 2 },
  'plato-der': { v: [0.13, 0.05], r: 5, order: 3 },
  brazo: { v: [0, -0.11], r: -3, order: 4 },
};
// Dónde va la etiqueta de cada pieza: punto de la pieza (0…1) y lado
const TAG = {
  brazo: { at: [1, 0.3], side: 'r' },
  'plato-izq': { at: [0.02, 0.9], side: 'l' },
  'plato-der': { at: [0.55, 1.12], side: 'c' },
  columna: { at: [0.5, -0.045], side: 'c' },
  base: { at: [0.94, 0.62], side: 'r' },
};
const INTRO = { from: 1.9, dur: 1.15, gap: 0.13 }; // de dónde llegan (veces el despiece), segundos y escalonado
const RATIO = 1400 / 1285; // alto / ancho de la foto entera
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const backOut = (t) => { const c = 1.5; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };

export function initBalanza(ctx) {
  const { motion, fine, fx, ST } = ctx;
  const hero = $('.hero');
  const sp = hero && $('[data-scale-photo]', hero);
  if (!sp || !motion || (fx && !fx.on('A01'))) return;
  const stage = sp.closest('.hero-stage');
  const boxEl = $('.sp-box', sp);
  const parts = $$('.sp-part', sp).map((el) => {
    const id = el.dataset.part;
    const tag = $(`[data-tag="${id}"]`, sp);
    if (tag) tag.classList.add('is-' + TAG[id].side);
    // Caja de la pieza en fracciones de la foto entera (home.mjs la pone en su estilo)
    const bw = parseFloat(el.style.width) / 100;
    const box = [parseFloat(el.style.left) / 100, parseFloat(el.style.top) / 100, bw, (bw * el.height) / el.width / RATIO];
    return { el, id, tag, box, m: MOVE[id], t: TAG[id], intro: INTRO.from, fade: 0 };
  });
  if (!parts.length) return;

  let scrollE = 0; // despiece por el scroll (0…1)
  let kick = 0; let kickV = 0; // salto al pulsar (muelle)
  let introAt = -1; // momento (s) en que empezó la entrada
  let raf = 0; let last = 0; let visible = true;
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };

  const frame = (now) => {
    raf = 0;
    const t = now / 1000;
    const dt = last ? Math.min(t - last, 1 / 20) : 1 / 60;
    last = t;
    let busy = false;
    const W = box.w || boxEl.clientWidth;
    const H = W * RATIO;

    // Entrada: cada pieza llega desde fuera, desenfocada, y encaja con un pequeño rebote
    if (introAt >= 0) {
      parts.forEach((p) => {
        const k = clamp((t - introAt - p.m.order * INTRO.gap) / INTRO.dur, 0, 1);
        p.intro = INTRO.from * (1 - backOut(k));
        p.fade = smooth(0, 0.55, k);
        if (k < 1) busy = true;
      });
    }
    // Muelle del salto al pulsar
    if (kick || kickV) {
      kickV += (-kick * 90 - kickV * 11) * dt;
      kick += kickV * dt;
      if (Math.abs(kick) < 0.0005 && Math.abs(kickV) < 0.002) { kick = 0; kickV = 0; } else busy = true;
    }
    // Inclinación hacia el ratón
    tilt.x += (tilt.tx - tilt.x) * 0.08;
    tilt.y += (tilt.ty - tilt.y) * 0.08;
    if (Math.abs(tilt.tx - tilt.x) > 0.001 || Math.abs(tilt.ty - tilt.y) > 0.001) busy = true;
    sp.style.setProperty('--ry', (tilt.x * 8).toFixed(3) + 'deg');
    sp.style.setProperty('--rx', (tilt.y * -5).toFixed(3) + 'deg');

    const o = smooth(0.35, 0.8, scrollE);
    parts.forEach((p) => {
      const e = p.intro + scrollE + kick * (0.35 + p.m.order * 0.04);
      const x = p.m.v[0] * W * e;
      const y = p.m.v[1] * W * e;
      p.el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${(p.m.r * e).toFixed(3)}deg)`;
      p.el.style.opacity = p.fade.toFixed(3);
      p.el.style.filter = p.fade < 1 ? `blur(${((1 - p.fade) * 10).toFixed(2)}px)` : '';
      if (p.tag) {
        const [bx, by, bw, bh] = p.box;
        const side = p.t.side;
        const push = side === 'l' ? -1 : side === 'r' ? 1 : 0;
        const ax = (bx + bw * p.t.at[0]) * W + x + push * (10 - (1 - o) * 14);
        const ay = (by + bh * p.t.at[1]) * H + y + (push ? 0 : (1 - o) * 10);
        p.tag.style.opacity = o.toFixed(3);
        p.tag.style.transform = `translate3d(${ax.toFixed(1)}px,${ay.toFixed(1)}px,0) translate(${side === 'l' ? '-100%' : side === 'c' ? '-50%' : '0'},-50%)`;
      }
    });
    sp.classList.toggle('is-still', !busy && introAt >= 0 && scrollE < 0.01);
    if (busy && visible) raf = requestAnimationFrame(frame);
  };
  const wake = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
  const box = cssSize(boxEl, wake);

  // Entrada cuando las fotos están cargadas y la balanza a la vista (tras la cortina de precarga, si la hay)
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    sp.classList.add('is-parts');
    wake();
    setTimeout(() => { introAt = performance.now() / 1000; wake(); }, (ctx.introDelay || 0) * 1000 + 150);
  };
  const imgs = $$('.sp-part', sp);
  const ready = () => onVisible(sp, (v) => { visible = v; if (v) { start(); wake(); } }, '0px');
  let left = imgs.filter((i) => !(i.complete && i.naturalWidth)).length;
  if (!left) ready();
  else imgs.forEach((i) => { if (!(i.complete && i.naturalWidth)) { const done = () => { if (--left === 0) ready(); }; i.addEventListener('load', done, { once: true }); i.addEventListener('error', done, { once: true }); } });

  // Despiece con el scroll: en pantalla ancha la portada se queda fija mientras se despieza; en estrecha, al pasar
  if (ST) {
    const onUpdate = (self) => { scrollE = self.progress; wake(); };
    if (window.matchMedia('(min-width: 981px)').matches) ST.create({ trigger: hero, start: 'top top', end: '+=85%', pin: true, scrub: 0.6, onUpdate, refreshPriority: 1 });
    else ST.create({ trigger: stage, start: 'center 72%', end: 'center 28%', scrub: 0.6, onUpdate });
  }

  // Al pulsarla, las piezas saltan y vuelven a su sitio
  sp.addEventListener('pointerdown', () => { kickV += 6; wake(); });

  if (!fine) return;
  const at = pointerIn(hero);
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const [u, v] = at(e);
    tilt.tx = clamp(u * 2 - 1, -1, 1);
    tilt.ty = clamp(v * 2 - 1, -1, 1);
    wake();
  }, { passive: true });
  hero.addEventListener('pointerleave', () => { tilt.tx = 0; tilt.ty = 0; wake(); }, { passive: true });
}
