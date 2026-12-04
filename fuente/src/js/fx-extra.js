// Efectos ligeros del catálogo de animaciones:
// A03 tarjetas holográficas · A04 titulares que respiran · A05 rótulos que se descifran
import { $, $$, onVisible, clamp } from './util.js';

export function initExtras(ctx) {
  const { fx, motion, fine } = ctx;
  if (!motion) return;
  if (fx.on('A05')) decode();
  if (fx.on('A03') && fine) holo();
  if (fx.on('A04') && fine) breathe(ctx);
}

// ---------- A05 · Rótulos que se descifran ----------
// Al entrar en pantalla, cada letra pasa por signos al azar y se fija de izquierda a derecha (solo el texto: los
// puntos y los iconos del rótulo no se tocan; la letra mono no cambia de ancho, así que nada se mueve).
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&/<>*+=';
function decode() {
  $$('.eyebrow, .sec-k').forEach((el) => {
    const nodes = [];
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) if (walk.currentNode.nodeValue.trim()) nodes.push(walk.currentNode);
    if (!nodes.length) return;
    onVisible(el, (v) => {
      if (!v || el._dec) return;
      el._dec = true;
      const finals = nodes.map((n) => n.nodeValue);
      const total = finals.reduce((a, s) => a + s.length, 0);
      const dur = Math.min(1100, 380 + total * 24);
      const t0 = performance.now();
      let tick = -1;
      const frame = (now) => {
        const p = (now - t0) / dur;
        const step = Math.floor((now - t0) / 48);
        if (step !== tick || p >= 1) {
          tick = step;
          let k = 0;
          nodes.forEach((n, j) => {
            const s = finals[j];
            let out = '';
            for (let i = 0; i < s.length; i++, k++) {
              const c = s[i];
              const fixed = p >= 1 || /[\s·.,:;()–-]/.test(c) || p > 0.22 + (k / total) * 0.72;
              out += fixed ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0];
            }
            if (n.nodeValue !== out) n.nodeValue = out;
          });
        }
        if (p < 1) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }, '0px 0px -6% 0px');
  });
}

// ---------- A03 · Tarjetas holográficas ----------
// La ficha se inclina hacia el ratón; encima, un reflejo que sigue al puntero, un brillo tornasolado y un borde de
// luz que gira (todo en CSS: aquí solo se pasan la inclinación y la posición del puntero).
function holo() {
  $$('.svc').forEach((card) => {
    const layer = document.createElement('span');
    layer.className = 'holo';
    layer.setAttribute('aria-hidden', 'true');
    card.appendChild(layer);
    card.classList.add('is-holo');
    let raf = 0;
    let px = 0.5;
    let py = 0.5;
    const paint = () => {
      raf = 0;
      card.style.setProperty('--rx', ((0.5 - py) * 9).toFixed(2) + 'deg');
      card.style.setProperty('--ry', ((px - 0.5) * 11).toFixed(2) + 'deg');
      card.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
      card.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
    };
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = card.getBoundingClientRect();
      px = clamp((e.clientX - r.left) / r.width, 0, 1);
      py = clamp((e.clientY - r.top) / r.height, 0, 1);
      if (!raf) raf = requestAnimationFrame(paint);
    }, { passive: true });
    card.addEventListener('pointerleave', () => { px = 0.5; py = 0.5; paint(); });
  });
}

// ---------- A04 · Titulares que respiran ----------
// Fraunces es variable: cada letra de los titulares gana grosor en una ola que corre con la velocidad del scroll.
// En la portada, además, las letras del titular grande se ensanchan bajo el ratón como bajo una lupa.
const splitLetters = (el) => {
  const out = [];
  const walk = (node) => {
    Array.from(node.childNodes).forEach((ch) => {
      if (ch.nodeType === 3) {
        if (!ch.nodeValue.trim()) return;
        const frag = document.createDocumentFragment();
        for (const c of ch.nodeValue) {
          if (/\s/.test(c)) { frag.appendChild(document.createTextNode(c)); continue; }
          const s = document.createElement('span');
          s.className = 'ch';
          s.textContent = c;
          frag.appendChild(s);
          out.push(s);
        }
        ch.replaceWith(frag);
      } else if (ch.nodeType === 1 && !ch.classList.contains('pill') && ch.tagName !== 'BR') walk(ch);
    });
  };
  walk(el);
  return out;
};

function breathe(ctx) {
  const { fine, lenis } = ctx;
  const html = document.documentElement;
  html.classList.add('fx-breathe');
  // Titulares de sección: --v (velocidad 0…1) y --t (fase de la ola) en el titular; cada letra lleva su --i y el grosor
  // de partida (--w) va en su elemento padre. Las letras se separan en ratos libres del navegador, no al cargar.
  const heads = $$('main h2.h2, main .man-t, main .cta-final-t');
  const ready = [];
  const prep = (h) => {
    const letters = splitLetters(h);
    const parents = [...new Set(letters.map((s) => s.parentNode))];
    const weights = parents.map((p) => getComputedStyle(p).fontWeight);
    parents.forEach((p, i) => p.style.setProperty('--w', weights[i]));
    letters.forEach((s, i) => s.style.setProperty('--i', i));
    h._on = false;
    onVisible(h, (on) => { h._on = on; }, '0px');
    ready.push(h);
  };
  const queue = heads.slice();
  const idle = window.requestIdleCallback || ((f) => setTimeout(() => f({ timeRemaining: () => 8 }), 60));
  const work = (dl) => {
    let n = 0;
    // Si el navegador no encuentra un rato libre en 1,5 s, se prepara al menos un titular igualmente
    while (queue.length && (dl.timeRemaining() > 3 || (dl.didTimeout && n < 1))) { prep(queue.shift()); n++; }
    if (queue.length) idle(work, { timeout: 1500 });
  };
  idle(work, { timeout: 1500 });

  let v = 0;
  let target = 0;
  let lastY = scrollY;
  let lastT = performance.now();
  let lastW = 0;
  let t = 0;
  let raf = 0;
  const write = (vs, ts) => ready.forEach((h) => { if (h._on) { h.style.setProperty('--v', vs); if (ts) h.style.setProperty('--t', ts); } });
  const loop = (now) => {
    raf = 0;
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    v += (target - v) * Math.min(1, dt * 6);
    target *= Math.pow(0.02, dt);
    t += dt * (4 + v * 10);
    const more = v > 0.003 || target > 0.003;
    // Se escribe a 30 fotogramas por segundo: el grosor va en escalones y así el navegador recalcula la mitad
    if (!more) write('0');
    else if (now - lastW > 31) { lastW = now; write(v.toFixed(3), t.toFixed(2)); }
    if (more) raf = requestAnimationFrame(loop);
  };
  const onScroll = (y) => {
    const now = performance.now();
    const dt = Math.max(8, now - lastT);
    const speed = Math.abs(y - lastY) / dt;
    lastY = y;
    target = Math.max(target, clamp(speed / 3.2, 0, 1));
    if (!raf) { lastT = now; raf = requestAnimationFrame(loop); }
  };
  if (lenis) lenis.on('scroll', (l) => onScroll(l.scroll));
  else addEventListener('scroll', () => onScroll(scrollY), { passive: true });

  // Titular de la portada: lupa bajo el ratón (las letras se separan la primera vez que pasa el ratón)
  const h1 = $('.hero-t');
  const hero = $('.hero');
  if (!h1 || !hero || !fine) return;
  let letters = [];
  let base = [];
  let cur = [];
  const prepLens = () => {
    if (letters.length) return;
    letters = splitLetters(h1);
    base = letters.map((s) => Number(getComputedStyle(s).fontWeight) || 400);
    cur = letters.map(() => 0);
  };
  let mx = -1e4;
  let my = -1e4;
  let r2 = 0;
  const lens = () => {
    r2 = 0;
    const rects = letters.map((s) => s.getBoundingClientRect());
    let busy = false;
    letters.forEach((s, i) => {
      const r = rects[i];
      const d = Math.hypot(r.left + r.width / 2 - mx, r.top + r.height / 2 - my);
      const want = Math.max(0, 1 - d / 190);
      cur[i] += (want * want - cur[i]) * 0.22;
      if (Math.abs(want * want - cur[i]) > 0.004) busy = true;
      s.style.fontWeight = Math.round(base[i] + cur[i] * (780 - base[i]));
    });
    if (busy) r2 = requestAnimationFrame(lens);
  };
  hero.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; prepLens(); mx = e.clientX; my = e.clientY; if (!r2) r2 = requestAnimationFrame(lens); }, { passive: true });
  hero.addEventListener('pointerleave', () => { mx = -1e4; my = -1e4; if (!r2 && letters.length) r2 = requestAnimationFrame(lens); });
}
