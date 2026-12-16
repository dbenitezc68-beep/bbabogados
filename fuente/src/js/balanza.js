// A01 · Balanza 3D de plata de la portada. Este archivo solo la carga: el 3D (Three.js) va en un paquete aparte,
// assets/web/balanza3d.js, que se pide después del primer pintado para no retrasar la entrada, y el modelo se descarga
// a la vez que el paquete. Mientras tanto, sin WebGL, sin JavaScript, con «reducir movimiento» o con el efecto apagado
// queda la imagen fija de la misma balanza.
import { $, $$ } from './util.js';

// Los mismos atributos que pide Three.js: el contexto que se crea aquí es el que usa luego
const GL_ATTRS = { alpha: true, depth: true, stencil: false, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' };
const WIDE = '(min-width: 981px)';

export function initBalanza(ctx) {
  const { gsap, motion, fine, fx, ST } = ctx;
  const bootAt = performance.now();
  const hero = $('.hero');
  const box = hero && $('[data-balanza3d]', hero);
  if (!box || !motion || (fx && !fx.on('A01'))) return;
  if (!('WebGL2RenderingContext' in window)) { box.classList.add('is-still'); return; } // sin WebGL 2: queda la imagen
  const canvas = $('.b3-gl', box);

  // En pantalla ancha la portada se queda fija mientras salen las pesas. El fijado se crea ya, con el resto de la página,
  // y no al llegar el 3D: así el alto de la página no cambia después y las anclas (#pasos…) caen en su sitio. Si la
  // pantalla pasa a estrecha (una tableta que gira) se deshace y las pesas vuelven a los platos
  const scroll = { p: 0, on: null };
  const mm = gsap && ST ? gsap.matchMedia() : null;
  if (mm) {
    mm.add(WIDE, () => {
      ST.create({ trigger: hero, start: 'top top', end: '+=110%', pin: true, refreshPriority: 1, onUpdate: (self) => { scroll.p = self.progress; if (scroll.on) scroll.on(); } });
      return () => { scroll.p = 0; if (scroll.on) scroll.on(); };
    });
  }
  let failed = false;
  const fail = () => {
    if (failed) return;
    failed = true;
    box.classList.remove('is-ready');
    box.classList.add('is-still');
    // Sin 3D la portada fija sería un tramo muerto: se suelta
    if (mm) { mm.revert(); ST.refresh(); }
  };

  const load = () => {
    let gl = null;
    try { gl = canvas.getContext('webgl2', GL_ATTRS); } catch (e) { gl = null; }
    if (!gl) { fail(); return; } // el navegador no da WebGL 2: queda la imagen y no se descarga nada más
    const model = fetch(box.dataset.model).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('modelo ' + r.status))));
    model.catch(() => {}); // el fallo se atiende al montar
    const s = document.createElement('script');
    s.src = box.dataset.src;
    s.async = true;
    s.onerror = fail;
    s.onload = () => {
      if (failed) return;
      if (!window.albMountBalanza3D) { fail(); return; }
      try {
        window.albMountBalanza3D({
          context: gl,
          data: model,
          stage: box.closest('.hero-stage') || box,
          canvas,
          cards: $$('.b3-card', box),
          hero,
          copy: $('.hero-copy', hero),
          fine,
          scroll,
          // la entrada espera a que se abra la cortina de la precarga, contando desde que arrancó la página
          introFrom: bootAt + ((ctx.introDelay || 0) + 0.2) * 1000,
          onReady: () => box.classList.add('is-ready'),
          onFail: fail,
          // contexto WebGL perdido (pestaña en segundo plano en el móvil): imagen fija hasta que el navegador lo devuelva
          onLost: (lost, ready) => { box.classList.toggle('is-still', lost); box.classList.toggle('is-ready', !lost && !!ready); },
        });
      } catch (e) { fail(); }
    };
    document.head.appendChild(s);
  };
  // Después del primer pintado y con el navegador libre
  const later = window.requestIdleCallback || ((f) => setTimeout(f, 200));
  requestAnimationFrame(() => later(load, { timeout: 1200 }));
}
