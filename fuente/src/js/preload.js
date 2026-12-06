// A08 · Precarga con sello (una vez por visita). Se dibuja la marca, «albogred» sube letra a letra, el contador
// llega a 100 y un sello de tinta estampa la entrada con un golpe; después la cortina se abre en dos.
// El <head> la enseña desde el primer pintado (clase pre-on) solo si toca; aquí solo se anima y se retira.
import { $, $$, session } from './util.js';

export const PRE_OPEN = 1.3; // segundos hasta que la cortina empieza a abrirse (la portada retrasa su entrada)

export function initPreload(ctx) {
  const { gsap, html, motion } = ctx;
  const pre = $('.pre');
  const on = html.classList.contains('pre-on');
  session.set('alb-pre', '1');
  if (!pre || !on) return;
  let tl = null;
  const finish = () => { if (tl) { tl.kill(); tl = null; } html.classList.remove('pre-on'); pre.classList.remove('is-open', 'is-stamped'); };
  if (!motion) { finish(); return; }

  const inner = $('.pre-in', pre);
  const strokes = $$('.pre-mark circle, .pre-mark path', pre);
  const letters = $$('.pre-word span', pre);
  const num = $('[data-pre-n]', pre);
  const seal = $('.pre-seal', pre);
  const [top, bottom] = $$('.pre-shut', pre);
  const count = { n: 0 };

  tl = gsap.timeline({ defaults: { overwrite: true } });
  tl.fromTo(strokes, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.75, ease: 'power2.inOut', stagger: 0.07 }, 0.02)
    .fromTo(letters, { yPercent: 115, y: 0 }, { yPercent: 0, y: 0, duration: 0.7, ease: 'expo.out', stagger: 0.03 }, 0.12)
    .to(count, { n: 100, duration: 0.85, ease: 'power3.inOut', onUpdate: () => { num.textContent = String(Math.round(count.n)).padStart(3, '0'); } }, 0.05)
    // El sello cae desde arriba girando y golpea
    .fromTo(seal, { scale: 2.7, rotation: -42, autoAlpha: 0 }, { scale: 1, rotation: -11, autoAlpha: 1, duration: 0.3, ease: 'power4.in' }, 0.72)
    .add(() => pre.classList.add('is-stamped'), 1.02)
    .fromTo(inner, { x: 0, y: 0 }, { keyframes: [{ x: -7, y: 4 }, { x: 6, y: -3 }, { x: -3, y: 2 }, { x: 0, y: 0 }], duration: 0.26, ease: 'none' }, 1.02)
    // Se abre la cortina: la portada empieza su entrada a la vez
    .add(() => { pre.classList.add('is-open'); html.classList.remove('pre-on'); }, PRE_OPEN)
    .to(inner, { autoAlpha: 0, scale: 0.94, duration: 0.35, ease: 'power2.in' }, PRE_OPEN)
    .to(top, { yPercent: -100, duration: 0.85, ease: 'expo.inOut' }, PRE_OPEN + 0.05)
    .to(bottom, { yPercent: 100, duration: 0.85, ease: 'expo.inOut' }, PRE_OPEN + 0.05)
    .add(finish);
  // Por si la pestaña está en segundo plano (los fotogramas se paran): nunca se queda tapando la web
  setTimeout(finish, 4500);
}
