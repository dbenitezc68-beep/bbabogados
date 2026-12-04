// Efectos ligeros del catálogo de animaciones: A03 tarjetas holográficas · A05 rótulos que se descifran
import { $$, onVisible, clamp, pointerIn } from './util.js';

export function initExtras(ctx) {
  const { fx, motion, fine } = ctx;
  if (!motion) return;
  if (fx.on('A05')) decode();
  if (fx.on('A03') && fine) holo();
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
    const at = pointerIn(card);
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const [x, y] = at(e);
      px = clamp(x, 0, 1);
      py = clamp(y, 0, 1);
      if (!raf) raf = requestAnimationFrame(paint);
    }, { passive: true });
    card.addEventListener('pointerleave', () => { px = 0.5; py = 0.5; paint(); });
  });
}
