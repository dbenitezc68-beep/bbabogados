// Los ocho pasos: en pantallas anchas la sección se fija y los pasos pasan en horizontal con el scroll; en móvil,
// sin animaciones o sin JavaScript van en columna. El contador suma las horas de los plazos que corren.
import { $, $$, onVisible } from './util.js';

export function initSteps(ctx) {
  const { gsap, ST, motion, html, state, DATA } = ctx;
  const secs = $$('.steps');
  if (!secs.length) return;
  const anchors = {};
  state.stepY = (id) => (anchors[id] ? anchors[id]() : null);

  // Paso activo: tarjeta resaltada, horas acumuladas y nombre corto
  secs.forEach((sec) => {
    const steps = $$('.step', sec);
    const clock = $('[data-steps-clock]', sec);
    const name = $('[data-steps-name]', sec);
    let sum = 0;
    const hours = DATA.steps.map((s) => (sum += s.clock));
    let cur = -1;
    sec._steps = steps;
    sec._set = (i) => {
      if (i === cur || !steps[i]) return;
      const before = cur;
      cur = i;
      steps.forEach((s, k) => s.classList.toggle('on', k === i));
      if (name) name.textContent = `${String(i + 1).padStart(2, '0')} · ${DATA.steps[i].short}`;
      if (clock && clock.textContent !== `${hours[i]} h`) {
        clock.textContent = `${hours[i]} h`;
        if (motion && before > -1) gsap.fromTo(clock, { yPercent: i > before ? 45 : -45, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.55, ease: 'expo.out', overwrite: true });
      }
    };
    sec._set(0);
  });

  // Sin fijar: el paso que cruza el centro de la pantalla es el activo
  const observe = () => {
    const ios = secs.flatMap((sec) => sec._steps.map((s, i) => onVisible(s, (v) => { if (v) sec._set(i); }, '-45% 0px -45% 0px')));
    return () => ios.forEach((io) => io && io.disconnect());
  };
  if (!motion || !ST || (ctx.fx && !ctx.fx.on('E04'))) { observe(); return; }

  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px)', () => {
    html.classList.add('steps-pinned');
    secs.forEach((sec) => {
      const pin = $('.steps-pin', sec);
      const track = $('.steps-track', sec);
      const view = $('.steps-view', sec);
      const bar = $('[data-steps-bar]', sec);
      const steps = sec._steps;
      const n = steps.length;
      const dist = () => Math.max(0, track.scrollWidth - view.clientWidth);
      const tw = gsap.to(track, {
        x: () => -dist(),
        ease: 'none',
        scrollTrigger: {
          trigger: sec,
          start: 'top top',
          end: () => '+=' + Math.round(Math.max(dist(), innerHeight * 0.6) * 1.5),
          pin,
          scrub: 0.6,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (bar) bar.style.transform = `scaleX(${self.progress.toFixed(4)})`;
            sec._set(Math.min(n - 1, Math.round(self.progress * (n - 1))));
          },
        },
      });
      // Anclas: cada paso con id (paso-pago…) y la propia sección llevan al punto exacto del carril
      steps.forEach((s, i) => { if (s.id) anchors[s.id] = () => { const st = tw.scrollTrigger; return st.start + (st.end - st.start) * (i / (n - 1)); }; });
      if (sec.id) anchors[sec.id] = () => tw.scrollTrigger.start;
    });
    ST.sort();
    ST.refresh();
    return () => {
      html.classList.remove('steps-pinned');
      Object.keys(anchors).forEach((k) => delete anchors[k]);
      secs.forEach((sec) => { const bar = $('[data-steps-bar]', sec); if (bar) bar.style.transform = ''; });
    };
  });
  mm.add('(max-width: 899.98px)', () => observe());
}
