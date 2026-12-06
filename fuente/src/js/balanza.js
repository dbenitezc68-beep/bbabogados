// A01 · Balanza de la portada: una foto de estudio recortada (latón pulido) con efecto. Al verse entra desde abajo
// enfocándose y un destello recorre el metal; luego flota despacio. Con ratón se inclina en 3D hacia el puntero y un
// brillo sigue a la luz por el metal (recortado con la propia foto). Al pulsarla vuelve a pasar el destello.
// Solo cambia variables CSS (transformaciones y opacidad) y solo mientras el ratón se mueve: quieta, no gasta nada.
// Sin JavaScript, con «reducir movimiento» o con el efecto apagado queda la foto quieta.
import { $, clamp, onVisible, pointerIn } from './util.js';

export function initBalanza(ctx) {
  const { motion, fine, fx } = ctx;
  const hero = $('.hero');
  const sp = hero && $('[data-scale-photo]', hero);
  if (!sp || !motion || (fx && !fx.on('A01'))) return;
  const img = $('.sp-img', sp);

  // Entrada: cuando la foto está cargada y la portada a la vista (tras la cortina de precarga, si la hay)
  let shown = false;
  const show = () => {
    if (shown) return;
    shown = true;
    setTimeout(() => {
      sp.classList.add('in');
      setTimeout(() => sp.classList.add('live'), 1500); // acabada la entrada, la inclinación responde sin retardo
    }, (ctx.introDelay || 0) * 1000 + 120);
  };
  const ready = () => onVisible(sp, (v) => { if (v) show(); }, '0px');
  if (img.complete && img.naturalWidth) ready();
  else { img.addEventListener('load', ready, { once: true }); img.addEventListener('error', ready, { once: true }); }

  // Destello otra vez al pulsar la balanza
  sp.addEventListener('pointerdown', () => { sp.classList.remove('sweep'); void sp.offsetWidth; sp.classList.add('sweep'); });

  if (!fine) return; // en táctil: entrada, flotación y destello, sin inclinación

  // Inclinación y brillo hacia el puntero (en toda la portada), con inercia
  const at = pointerIn(hero);
  const cur = { x: 0, y: 0, g: 0 };
  const tgt = { x: 0, y: 0, g: 0 };
  let raf = 0;
  const step = () => {
    cur.x += (tgt.x - cur.x) * 0.08;
    cur.y += (tgt.y - cur.y) * 0.08;
    cur.g += (tgt.g - cur.g) * 0.06;
    sp.style.setProperty('--ry', (cur.x * 9).toFixed(3) + 'deg');
    sp.style.setProperty('--rx', (cur.y * -6).toFixed(3) + 'deg');
    sp.style.setProperty('--gx', (50 + cur.x * 38).toFixed(2) + '%');
    sp.style.setProperty('--gy', (34 + cur.y * 30).toFixed(2) + '%');
    sp.style.setProperty('--gl', cur.g.toFixed(3));
    const done = Math.abs(tgt.x - cur.x) < 0.001 && Math.abs(tgt.y - cur.y) < 0.001 && Math.abs(tgt.g - cur.g) < 0.002;
    raf = done ? 0 : requestAnimationFrame(step);
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(step); };
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const [u, v] = at(e);
    tgt.x = clamp(u * 2 - 1, -1, 1);
    tgt.y = clamp(v * 2 - 1, -1, 1);
    tgt.g = 0.9;
    wake();
  }, { passive: true });
  hero.addEventListener('pointerleave', () => { tgt.x = 0; tgt.y = 0; tgt.g = 0; wake(); }, { passive: true });
}
