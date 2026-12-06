// A01 · Balanza 3D de plata de la portada. Este archivo solo la carga: el 3D (Three.js) va en un paquete aparte,
// assets/web/balanza3d.js, que se pide después del primer pintado para no retrasar la entrada. Mientras tanto, sin
// WebGL, sin JavaScript, con «reducir movimiento» o con el efecto apagado queda la imagen fija de la misma balanza.
import { $, $$ } from './util.js';

export function initBalanza(ctx) {
  const { motion, fine, fx, ST } = ctx;
  const hero = $('.hero');
  const box = hero && $('[data-balanza3d]', hero);
  if (!box || !motion || (fx && !fx.on('A01'))) return;
  const canvas = $('.b3-gl', box);
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) { box.classList.add('is-still'); return; } // sin WebGL: queda la imagen

  const mount = () => {
    if (!window.albMountBalanza3D) return;
    window.albMountBalanza3D({
      src: box.dataset.model,
      stage: box.closest('.hero-stage') || box,
      canvas,
      cards: $$('.b3-card', box),
      hero,
      copy: $('.hero-copy', hero),
      fine,
      ST,
      introDelay: (ctx.introDelay || 0) + 0.2,
      onReady: () => { box.classList.add('is-ready'); if (ST) { ST.sort(); ST.refresh(); } },
      onFail: () => { box.classList.remove('is-ready'); box.classList.add('is-still'); },
    });
  };
  const load = () => {
    const s = document.createElement('script');
    s.src = box.dataset.src;
    s.async = true;
    s.onload = mount;
    document.head.appendChild(s);
  };
  // Después del primer pintado y con el navegador libre
  const later = window.requestIdleCallback || ((f) => setTimeout(f, 200));
  requestAnimationFrame(() => later(load, { timeout: 1200 }));
}
