// A02 · Anillo 3D de casos. Las tarjetas de casos frecuentes forman un anillo en 3D (CSS) que gira solo, se arrastra
// con inercia, se encaja en la tarjeta más cercana y gira un poco con el scroll. Con el teclado, la tarjeta que recibe
// el foco pasa al frente. Sin el efecto (o sin JavaScript) es una fila de tarjetas con desplazamiento horizontal.
import { $, $$, onVisible } from './util.js';

export function initRing(ctx) {
  const { fx, motion, ST, fine } = ctx;
  const stage = $('[data-ring]');
  if (!stage || !motion || !fx.on('A02')) return;
  const sec = stage.closest('.ring');
  const list = $('.ring-list', stage);
  const cards = $$('.ring-card', stage);
  const N = cards.length;
  if (N < 3) return;
  sec.classList.add('is-3d');
  const step = 360 / N;
  const wrapA = (a) => ((a % 360) + 540) % 360 - 180; // -180…180

  let R = 600;
  const layout = () => {
    const w = cards[0].offsetWidth || 260;
    R = Math.round(((w + (innerWidth < 760 ? 14 : 26)) * N) / (2 * Math.PI));
    cards.forEach((c, i) => { c.style.transform = `rotateY(${(i * step).toFixed(3)}deg) translateZ(${R}px)`; });
  };
  layout();

  let rot = 0; // giro propio (arrastre, inercia, encaje, giro automático)
  let sRot = 0; // giro que añade el scroll
  let vel = 0; // grados por segundo
  let target = null; // encaje pendiente
  let drag = null;
  let hover = false;
  let idleFor = 0;
  let visible = false;
  let raf = 0;
  let last = 0;
  const front = () => Math.round((rot + sRot) / step);

  // Por fotograma solo cambian el giro del anillo y la opacidad de cada tarjeta (y solo si ha variado): nada que
  // obligue a recalcular estilos de lo que hay dentro de las tarjetas
  const op = cards.map(() => -1);
  const render = () => {
    const total = rot + sRot;
    list.style.transform = `translateZ(${-R}px) rotateX(-6deg) rotateY(${(-total).toFixed(3)}deg)`;
    cards.forEach((c, i) => {
      const a = wrapA(i * step - total);
      const f = Math.cos((a * Math.PI) / 180);
      const o = Math.round((0.12 + 0.88 * Math.max(0, f)) * 200) / 200;
      if (o !== op[i]) { op[i] = o; c.style.opacity = o; }
      c.classList.toggle('is-front', Math.abs(a) < step / 2);
      c.classList.toggle('is-back', f < 0.25);
    });
  };

  const loop = (now) => {
    raf = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    let busy = false;
    if (drag) busy = true;
    else if (Math.abs(vel) > 4) { rot += vel * dt; vel *= Math.pow(0.12, dt); busy = true; idleFor = 0; }
    else {
      if (target == null && Math.abs(vel) > 0) { target = front() * step - sRot; vel = 0; }
      if (target != null) {
        const d = target - rot;
        rot += d * Math.min(1, dt * 9);
        if (Math.abs(d) < 0.02) { rot = target; target = null; } else busy = true;
      } else if (!hover && visible) {
        // Quieto un momento: vuelve a girar despacio
        idleFor += dt;
        if (idleFor > 2.2) { rot += dt * 7 * Math.min(1, (idleFor - 2.2) / 1.5); busy = true; } else busy = true;
      }
    }
    render();
    if (busy && visible) raf = requestAnimationFrame(loop);
    else last = 0;
  };
  const wake = () => { if (!raf && visible) { last = 0; raf = requestAnimationFrame(loop); } };

  // Arrastre (ratón y dedo). La captura del puntero se pide solo al superar el umbral: así un toque abre la tarjeta
  let moved = false;
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, last: e.clientX, t: performance.now(), id: e.pointerId, on: false };
    moved = false;
    vel = 0;
    target = null;
    idleFor = 0;
    wake();
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.on) {
      if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
      drag.on = true;
      moved = true;
      stage.classList.add('is-drag');
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ }
    }
    const now = performance.now();
    const k = 360 / (2 * Math.PI * R);
    const d = (e.clientX - drag.last) * k;
    rot -= d;
    const dt = Math.max(1, now - drag.t) / 1000;
    vel = vel * 0.6 + (-d / dt) * 0.4;
    drag.last = e.clientX;
    drag.t = now;
  });
  const end = (e) => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    stage.classList.remove('is-drag');
    if (performance.now() - drag.t > 90) vel = 0;
    if (!drag.on) vel = 0;
    drag = null;
    idleFor = 0;
    if (Math.abs(vel) < 4) target = front() * step - sRot;
    wake();
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  stage.addEventListener('lostpointercapture', end);
  // Tras arrastrar no se abre la tarjeta que quedó debajo
  stage.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  stage.addEventListener('dragstart', (e) => e.preventDefault());
  // Rueda o panel táctil en horizontal
  stage.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    rot += e.deltaX * (360 / (2 * Math.PI * R)) * 0.8;
    target = null;
    vel = 0;
    idleFor = 0;
    clearTimeout(stage._w);
    stage._w = setTimeout(() => { target = front() * step - sRot; wake(); }, 140);
    wake();
  }, { passive: false });
  if (fine) {
    stage.addEventListener('pointerenter', () => { hover = true; if (!drag && Math.abs(vel) < 4) { target = front() * step - sRot; wake(); } });
    stage.addEventListener('pointerleave', () => { hover = false; idleFor = 0; wake(); });
  }
  // Teclado: la tarjeta con el foco pasa al frente
  stage.addEventListener('focusin', (e) => {
    const c = e.target.closest('.ring-card');
    if (!c) return;
    const i = cards.indexOf(c);
    const want = i * step - sRot;
    target = rot + wrapA(want - rot);
    vel = 0;
    hover = true;
    wake();
  });
  stage.addEventListener('focusout', () => { hover = false; });

  // Con el scroll, el anillo gira un poco (al bajar, hacia la izquierda)
  if (ST) ST.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onUpdate: (self) => { sRot = self.progress * 50; if (!drag) render(); } });
  addEventListener('resize', () => { layout(); render(); }, { passive: true });
  onVisible(stage, (v) => { visible = v; if (v) wake(); }, '100px');
  render();
}
