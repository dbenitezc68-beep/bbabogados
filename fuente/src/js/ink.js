// A06 · Transición de tinta entre páginas. Al pulsar un enlace a otra página, una ola de tinta (color de acento y
// después el de noche) cubre la pantalla desde el punto pulsado, con unas salpicaduras; la página siguiente nace
// cubierta (lo decide el <head>, así no hay parpadeo) y la tinta se retira hacia ese mismo punto.
import { $ } from './util.js';

const EASE = 'cubic-bezier(.76,0,.24,1)';

export function initInk(ctx) {
  const { fx, motion, html } = ctx;
  const ink = $('.ink');
  if (!ink) return;
  const [la, lb] = ink.querySelectorAll('i');
  const radius = (x, y) => Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 40;
  const circle = (r, x, y) => `circle(${Math.max(0, r).toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;

  // ---------- Llegada: la tinta se retira ----------
  if (html.classList.contains('ink-in')) {
    const [fx0, fy0] = (html.getAttribute('data-ink') || '0.5,0.5').split(',').map(Number);
    const x = (Number.isFinite(fx0) ? fx0 : 0.5) * innerWidth;
    const y = (Number.isFinite(fy0) ? fy0 : 0.5) * innerHeight;
    const R = radius(x, y);
    const go = () => {
      if (go.done) return;
      go.done = true;
      ink.classList.add('is-out');
      const a = lb.animate({ clipPath: [circle(R, x, y), circle(0, x, y)] }, { duration: 760, easing: EASE, fill: 'forwards' });
      la.animate({ clipPath: [circle(R, x, y), circle(0, x, y)] }, { duration: 760, delay: 110, easing: EASE, fill: 'forwards' });
      const end = () => { html.classList.remove('ink-in'); ink.classList.remove('is-out'); la.getAnimations().forEach((k) => k.cancel()); lb.getAnimations().forEach((k) => k.cancel()); };
      a.finished.then(() => setTimeout(end, 140), end);
    };
    // Con las letras ya cargadas (o como mucho medio segundo después) para no destapar un salto de tipografía
    const fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.race([fonts, new Promise((r) => setTimeout(r, 500))]).then(() => requestAnimationFrame(go));
  }

  // Volver atrás puede traer la página tal como se dejó (cubierta): se destapa sin más
  let busy = false;
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    busy = false;
    ink.classList.remove('is-cover', 'is-out');
    html.classList.remove('ink-in');
    [la, lb].forEach((l) => l.getAnimations().forEach((k) => k.cancel()));
    ink.querySelectorAll('.ink-drop').forEach((d) => d.remove());
  });

  if (!motion || !fx.on('A06')) return;

  // ---------- Salida: la tinta cubre la pantalla y se navega ----------
  const internal = (a) => {
    if (!a || a.target && a.target !== '_self' || a.hasAttribute('download') || a.dataset.noInk != null) return null;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return null;
    if (!/(\.html|\/)$/.test(url.pathname)) return null;
    if (url.pathname === location.pathname && url.search === location.search) return null;
    return url;
  };
  // En window (después de los demás): si otro módulo ya se ocupó del clic (p. ej. abrir la cesta), no hay ola
  addEventListener('click', (e) => {
    if (busy || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]');
    const url = internal(a);
    if (!url) return;
    e.preventDefault();
    busy = true;
    // Con el teclado no hay punto pulsado: la ola sale del centro del enlace
    const r = a.getBoundingClientRect();
    const kb = !e.detail;
    const x = kb ? r.left + r.width / 2 : e.clientX;
    const y = kb ? r.top + r.height / 2 : e.clientY;
    const R = radius(x, y);
    ink.classList.add('is-cover');
    // Salpicaduras que salen por delante de la ola
    for (let i = 0; i < 9; i++) {
      const d = document.createElement('b');
      d.className = 'ink-drop';
      const s = 10 + Math.random() * 26;
      const ang = (i / 9) * Math.PI * 2 + Math.random() * 0.5;
      const dist = 60 + Math.random() * 150;
      d.style.cssText = `left:${x - s / 2}px;top:${y - s / 2}px;width:${s}px;height:${s}px`;
      ink.appendChild(d);
      d.animate([{ transform: 'translate(0,0) scale(.2)', opacity: 1 }, { transform: `translate(${Math.cos(ang) * dist}px,${Math.sin(ang) * dist}px) scale(1)`, opacity: 1, offset: 0.55 }, { transform: `translate(${Math.cos(ang) * dist * 1.25}px,${Math.sin(ang) * dist * 1.25}px) scale(1.6)`, opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
    }
    la.animate({ clipPath: [circle(0, x, y), circle(R, x, y)] }, { duration: 640, easing: EASE, fill: 'forwards' });
    const b = lb.animate({ clipPath: [circle(0, x, y), circle(R, x, y)] }, { duration: 640, delay: 120, easing: EASE, fill: 'forwards' });
    let gone = false;
    const leave = () => {
      if (gone) return;
      gone = true;
      try { sessionStorage.setItem('alb-ink', `${(x / innerWidth).toFixed(4)},${(y / innerHeight).toFixed(4)},${Date.now()}`); } catch (err) { /* sin almacenamiento: la página siguiente entra sin tinta */ }
      location.href = url.href;
      setTimeout(() => { busy = false; }, 1500);
    };
    b.finished.then(leave, leave);
    setTimeout(leave, 1100);
  });
}
