import DATA from './_data.json';
import { $, $$, store, onVisible, safe, splitWords, splitPlain, prefersFine } from './util.js';
import { initPalette } from './palette.js';
import { initFinder } from './finder.js';
import { initShop } from './shop.js';
import { initForms } from './forms.js';
import { initHero } from './hero.js';
import { initSteps } from './steps.js';
import { initPortal, initPhone } from './portal.js';
import { initBalanza } from './balanza.js';
import { createFx, initFxPanel } from './fx.js';
import { initExtras } from './fx-extra.js';
import { initInk } from './ink.js';
import { initPreload, PRE_OPEN } from './preload.js';
import { initGavel } from './gavel.js';
import { initRing } from './ring.js';
import { initConstellation } from './constellation.js';
import { initStamps } from './stamps.js';
import { initCorridor } from './corridor.js';

// Si GSAP no llega a cargar, la página queda estática pero usable
function gsapStub() {
  const tw = { to: () => tw, from: () => tw, fromTo: () => tw, set: () => tw, kill() {}, play() {}, pause() {}, progress: () => tw, timeScale: () => tw, then: (f) => f && f() };
  return { registerPlugin() {}, to: () => tw, from: () => tw, fromTo: () => tw, set: () => tw, timeline: () => tw, quickTo: () => () => {}, matchMedia: () => ({ add() {} }), ticker: { add() {}, remove() {}, lagSmoothing() {} }, utils: { toArray: (x) => $$(x) } };
}

function boot() {
  const html = document.documentElement;
  const W = window;
  // Animaciones encendidas (el <head> ya puso las clases no-A01… según la selección guardada o el enlace)
  const fx = createFx(DATA, html);
  const libs = !!(W.gsap && W.ScrollTrigger);
  const gsap = libs ? W.gsap : gsapStub();
  const ST = libs ? W.ScrollTrigger : null;
  const motion = libs && html.classList.contains('js-motion');
  if (!motion) { html.classList.remove('js-motion'); html.classList.add('js-reduced'); }
  const fine = prefersFine();
  if (fine) html.classList.add('fine');
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (libs) {
    gsap.registerPlugin(ST);
    if (W.Flip) gsap.registerPlugin(W.Flip);
    ST.config({ ignoreMobileResize: true });
    gsap.config({ autoSleep: 30 });
  }
  // En táctil, ScrollTrigger deja un bucle de fotogramas que no para nunca: se corta (como en la web de INTEREMPREX)
  if (libs && !fine && !/firefox/i.test(navigator.userAgent)) {
    const raf = W.requestAnimationFrame;
    W.requestAnimationFrame = function (cb) { return cb && cb.name === '_rafBugFix' ? 0 : raf.call(W, cb); };
  }

  // Scroll suave solo con ratón o panel táctil; en pantallas táctiles el scroll nativo ya es suave
  let lenis = null;
  if (motion && fine && W.Lenis && fx.on('E08')) {
    lenis = new W.Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 0.95, allowNestedScroll: true });
    lenis.on('scroll', ST.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const hdr = $('#hdr');
  const offset = () => (hdr ? hdr.offsetHeight : 70) + 12;
  const scrollTo = (target, { immediate = false } = {}) => {
    if (target == null) return;
    const y = typeof target === 'number' ? target : target.getBoundingClientRect().top + W.scrollY - offset();
    if (lenis) lenis.scrollTo(y, { immediate, duration: Math.min(2.2, 0.9 + Math.abs(y - W.scrollY) / 9000), easing: (t) => 1 - Math.pow(1 - t, 4) });
    else W.scrollTo({ top: y, behavior: motion && !immediate ? 'smooth' : 'auto' });
  };
  let locks = 0;
  const lock = () => { locks++; if (lenis) lenis.stop(); html.style.overflow = 'hidden'; };
  const unlock = () => { locks = Math.max(0, locks - 1); if (!locks) { if (lenis) lenis.start(); html.style.overflow = ''; } };
  const toast = $('.toast');
  const note = (text) => {
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add('on');
    clearTimeout(note.t);
    note.t = setTimeout(() => toast.classList.remove('on'), 4200);
  };
  const state = {};
  const ctx = { gsap, ST, motion, fine, lenis, scrollTo, lock, unlock, note, state, DATA, html, fx };

  // ---------- Hojas: cada sección se apila con su fondo redondeado ----------
  const scenes = $$('main > .scene');
  scenes.forEach((s, i) => {
    if (i === 0) return;
    const bg = document.createElement('div');
    bg.className = 'scene-bg';
    bg.setAttribute('aria-hidden', 'true');
    s.prepend(bg);
    if (motion && fx.on('E09')) {
      const from = W.innerWidth < 760 ? 0.95 : 0.92;
      gsap.fromTo(bg, { scaleX: from }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: s, start: 'top bottom', end: 'top 35%', scrub: true } });
    }
  });

  // ---------- Cabecera: se esconde al bajar, aparece al subir y toma el color de la hoja que tiene debajo ----------
  const bar = $('.progress-top i');
  let lastY = W.scrollY;
  let maxY = 1;
  const measure = () => { maxY = Math.max(1, document.documentElement.scrollHeight - W.innerHeight); };
  measure();
  W.addEventListener('resize', measure, { passive: true });
  const mbar = $('#mbar');
  let mbarBlock = false;
  const onScroll = (y) => {
    if (hdr) {
      hdr.classList.toggle('is-solid', y > 40);
      if (y > 320 && y > lastY + 4 && !locks) hdr.classList.add('is-up');
      else if (y < lastY - 4 || y < 320) hdr.classList.remove('is-up');
    }
    if (bar) bar.style.transform = `scaleX(${Math.min(1, y / maxY)})`;
    if (mbar) mbar.classList.toggle('on', y > W.innerHeight * 0.7 && !mbarBlock && !locks);
    lastY = y;
  };
  if (lenis) lenis.on('scroll', (l) => onScroll(l.scroll));
  else W.addEventListener('scroll', () => onScroll(W.scrollY), { passive: true });
  onScroll(W.scrollY);
  if (hdr && 'IntersectionObserver' in W) {
    const all = [...$$('main > .scene, .marquee'), $('.foot')].filter(Boolean);
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) hdr.dataset.scene = e.target.dataset.scene || 'paper'; }), { rootMargin: '-3% 0px -96% 0px' });
    all.forEach((s) => io.observe(s));
  }
  // La barra del móvil se aparta cuando ya hay una llamada a la acción grande a la vista
  $$('.cta-final, .foot, .order, .buy').forEach((el) => onVisible(el, (v) => { el._v = v; mbarBlock = $$('.cta-final, .foot, .order, .buy').some((x) => x._v); onScroll(W.scrollY); }, '0px'));

  // ---------- Menú del móvil ----------
  const menu = $('#menu');
  const menuBtn = $('#menuBtn');
  if (menu && menuBtn) {
    const set = (open) => {
      menuBtn.setAttribute('aria-expanded', String(open));
      if (open) {
        menu.hidden = false;
        lock();
        if (motion) gsap.fromTo($$('nav a, .menu-foot', menu), { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.05, duration: 0.8, ease: 'expo.out' });
      } else { menu.hidden = true; unlock(); }
      menuBtn.querySelector('span').textContent = open ? 'Cerrar' : 'Menú';
    };
    menuBtn.addEventListener('click', () => set(menu.hidden));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) set(false); });
  }

  // ---------- Anclas con scroll suave (y destinos dentro del carril de pasos) ----------
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    const url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname || !url.hash) return;
    const id = decodeURIComponent(url.hash.slice(1));
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    if (state.stepY && state.stepY(id) != null) scrollTo(state.stepY(id));
    else scrollTo(el);
    history.replaceState(null, '', url.hash);
  });

  // ---------- Cursor y botones magnéticos (solo ratón) ----------
  const cursor = $('.cursor');
  if (cursor && fine && motion && fx.on('E07')) {
    const ring = $('.cursor-ring', cursor);
    const dot = $('.cursor-dot', cursor);
    const label = $('.cursor-label', cursor);
    const rx = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' });
    const ry = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });
    const dx = gsap.quickTo(dot, 'x', { duration: 0.08 });
    const dy = gsap.quickTo(dot, 'y', { duration: 0.08 });
    // Oculto hasta que se mueve el ratón: así no asoma en la esquina ni llega volando desde ella
    let shown = false;
    gsap.set(cursor, { autoAlpha: 0 });
    W.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (!shown) {
        shown = true;
        gsap.set([ring, dot], { x: e.clientX, y: e.clientY });
        gsap.to(cursor, { autoAlpha: 1, duration: 0.3 });
      }
      rx(e.clientX); ry(e.clientY); dx(e.clientX); dy(e.clientY);
      const t = e.target.closest && e.target.closest('a, button, [data-cursor], label, summary, input, textarea, select');
      const lab = t && t.closest('[data-cursor]') ? t.closest('[data-cursor]').dataset.cursor : '';
      cursor.classList.toggle('is-hover', !!t && !lab);
      cursor.classList.toggle('has-label', !!lab);
      if (lab && label.textContent !== lab) label.textContent = lab;
    }, { passive: true });
    W.addEventListener('pointerdown', () => cursor.classList.add('is-down'));
    W.addEventListener('pointerup', () => cursor.classList.remove('is-down'));
    document.addEventListener('mouseleave', () => gsap.to(cursor, { autoAlpha: 0, duration: 0.3 }));
    document.addEventListener('mouseenter', () => { if (shown) gsap.to(cursor, { autoAlpha: 1, duration: 0.3 }); });
  }
  if (fine && motion && fx.on('E07')) {
    $$('.magnetic').forEach((el) => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.45)' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.45)' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * 0.22);
        yTo((e.clientY - (r.top + r.height / 2)) * 0.3);
      });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }

  // ---------- Apariciones ----------
  const reveals = $$('.reveal-up');
  if (motion && 'IntersectionObserver' in W) {
    // Terminada la aparición se quita la clase: así el elemento recupera sus propias transiciones (p. ej. al pasar el ratón)
    const settle = (el) => setTimeout(() => el.classList.remove('reveal-up', 'in'), 1250 + (parseFloat(el.style.getPropertyValue('--i')) || 0) * 70);
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); settle(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach((el) => io.observe(el));
  } else reveals.forEach((el) => el.classList.add('in'));
  // Titulares (h2) cuyas palabras suben al entrar; los h1 no se esconden nunca (cuentan para la carga)
  if (motion && fx.on('E10')) {
    $$('h2.split, .cta-final-t.split').forEach((h) => {
      const words = splitWords(h);
      gsap.set(words, { yPercent: 105 });
      onVisible(h, (v) => {
        if (!v || h._done) return;
        h._done = true;
        gsap.to(words, { yPercent: 0, duration: 1.15, ease: 'expo.out', stagger: 0.035 });
      }, '0px 0px -10% 0px');
    });
  }
  if (motion) {
    // Elementos pequeños de la cabecera de cada página
    const ph = $('.page-hero, .pd');
    if (ph) gsap.from($$('.crumbs, .sec-k, .facts li, .tags li, .pd-tag, .buy-in', ph), { y: 22, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.05, delay: 0.1 });
  }

  // ---------- Manifiesto: las palabras se iluminan una a una mientras la sección está fijada ----------
  const man = $('[data-words]');
  if (man) {
    const words = splitPlain(man);
    if (motion && fx.on('E03')) {
      const tl = gsap.timeline({ scrollTrigger: { trigger: man.closest('.manifesto'), start: 'top top', end: () => '+=' + W.innerHeight * 1.4, pin: man.closest('.man-pin'), scrub: 0.6 } });
      tl.to(words, { opacity: 1, stagger: 0.1, duration: 0.3, ease: 'none' }, 0);
      words.forEach((w, i) => { if (w.classList.contains('pill')) tl.fromTo(w, { scale: 0.2, rotate: -14 }, { scale: 1, rotate: 0, duration: 0.35, ease: 'back.out(3)' }, i * 0.1); });
      tl.to({}, { duration: 0.5 });
    }
  }

  // ---------- Cinta de materias: avanza sola y acelera con el scroll ----------
  const mq = $('.mq-track');
  if (mq && motion && fx.on('E06')) {
    const tw = gsap.to(mq, { xPercent: -50, repeat: -1, ease: 'none', duration: 38 });
    tw.pause();
    onVisible(mq, (v) => (v ? tw.play() : tw.pause()));
    if (ST) ST.create({ trigger: mq, start: 'top bottom', end: 'bottom top', onUpdate: (self) => { const v = Math.abs(self.getVelocity()); tw.timeScale(1 + Math.min(6, v / 400)); gsap.to(tw, { timeScale: 1, duration: 1.2, ease: 'power2.out', overwrite: true }); } });
  }

  // ---------- Cifras que ruedan ----------
  $$('[data-odo]').forEach((el) => {
    if (!motion || !fx.on('E05')) return;
    const target = String(el.dataset.odo);
    el.textContent = '';
    el.setAttribute('aria-label', target);
    const cols = target.split('').map((d) => {
      const col = document.createElement('span');
      col.className = 'dg';
      col.setAttribute('aria-hidden', 'true');
      for (let k = 0; k < 20; k++) { const s = document.createElement('span'); s.textContent = String(k % 10); col.appendChild(s); }
      el.appendChild(col);
      return [col, 10 + Number(d)];
    });
    onVisible(el, (v) => {
      if (!v || el._done) return;
      el._done = true;
      cols.forEach(([col, idx], i) => gsap.fromTo(col, { yPercent: 0 }, { yPercent: -(idx / 20) * 100, duration: 1.8 + i * 0.25, ease: 'expo.out' }));
    }, '0px 0px -10% 0px');
  });

  // ---------- Palabra gigante del pie ----------
  const fw = $$('.foot-word span');
  if (fw.length && motion && fx.on('E11')) gsap.fromTo(fw, { yPercent: 100 }, { yPercent: 0, ease: 'none', stagger: 0.04, scrollTrigger: { trigger: '.foot', start: 'top 85%', end: 'bottom bottom', scrub: 0.8 } });

  // ---------- Preguntas: apertura suave ----------
  $$('.faq-item').forEach((d) => {
    const sum = $('summary', d);
    const body = $('.faq-a', d);
    sum.addEventListener('click', (e) => {
      if (!motion || !body.animate) return;
      e.preventDefault();
      if (d.open) {
        const h = body.offsetHeight;
        body.animate([{ height: h + 'px' }, { height: '0px' }], { duration: 380, easing: 'cubic-bezier(.65,0,.35,1)' }).onfinish = () => { d.open = false; };
      } else {
        d.open = true;
        const h = body.offsetHeight;
        body.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' });
      }
    });
  });

  // ---------- Índice de áreas que sigue la lectura ----------
  const spy = $$('[data-spy]');
  if (spy.length) spy.forEach((a) => onVisible(document.getElementById(a.dataset.spy), (v) => { if (v) { spy.forEach((x) => x.classList.toggle('on', x === a)); } }, '-35% 0px -60% 0px'));

  // ---------- Estado del despacho (hora de Madrid) ----------
  const st = $('[data-open-status]');
  if (st) safe('el horario', () => {
    const parts = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
    const get = (t) => (parts.find((p) => p.type === t) || {}).value || '';
    const wd = get('weekday').toLowerCase();
    const mins = Number(get('hour')) * 60 + Number(get('minute'));
    const weekend = /^(s[áa]b|dom)/.test(wd);
    const spans = DATA.site.attentionSpec.map(([o, c]) => [o, c, ...[o, c].map((t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; })]);
    const now = !weekend && spans.find((s) => mins >= s[2] && mins < s[3]);
    const next = !weekend && spans.find((s) => mins < s[2]);
    st.textContent = now ? `Atendiendo ahora · hasta las ${now[1]}` : next ? `Solicite ya · atendemos desde las ${next[0]}` : 'Solicite ya · le atendemos el próximo día laborable';
  });

  // ---------- Reducir movimiento ----------
  $$('[data-motion-toggle]').forEach((b) => {
    b.textContent = motion ? 'Reducir movimiento' : 'Activar movimiento';
    b.addEventListener('click', () => { store.set('alb-motion', motion ? 'reduced' : 'full'); location.reload(); });
  });
  $$('[data-js-enable]').forEach((b) => { b.disabled = false; });

  // ---------- Módulos ----------
  safe('las paletas', () => initPalette(ctx));
  safe('el catálogo de animaciones', () => initFxPanel(ctx));
  // Con precarga, la entrada de la portada espera a que se abra la cortina
  ctx.introDelay = motion && html.classList.contains('pre-on') ? PRE_OPEN : 0;
  safe('la precarga', () => initPreload(ctx));
  safe('la transición de tinta', () => initInk(ctx));
  safe('el buscador', () => initFinder(ctx));
  safe('la tienda', () => initShop(ctx));
  safe('los formularios', () => initForms(ctx));
  safe('la portada', () => initHero(ctx));
  safe('los pasos', () => initSteps(ctx));
  safe('el teléfono', () => initPhone(ctx));
  safe('el área privada', () => initPortal(ctx));
  safe('la balanza', () => initBalanza(ctx));
  safe('los efectos del catálogo', () => initExtras(ctx));
  safe('el mazo', () => initGavel(ctx));
  safe('el anillo de casos', () => initRing(ctx));
  safe('la constelación', () => initConstellation(ctx));
  safe('los sellos', () => initStamps(ctx));
  safe('el pasillo de fases', () => initCorridor(ctx));

  // Destino de la dirección (#…) una vez montado todo
  const go = () => {
    if (ST) { ST.sort(); ST.refresh(); }
    measure();
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    const y = state.stepY && state.stepY(id);
    setTimeout(() => scrollTo(y != null ? y : el, { immediate: true }), 30);
  };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
  W.addEventListener('load', () => { if (ST) ST.refresh(); measure(); }, { once: true });
  requestAnimationFrame(() => html.classList.add('is-ready'));
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
