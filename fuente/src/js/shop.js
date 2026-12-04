// La tienda: «Mi consulta» (la cesta, que guarda la materia elegida mientras se navega), el panel lateral con la
// solicitud en 4 pasos, el bloque de solicitud de consultas.html y el filtro del catálogo.
import { $, $$, session, trapTab, pointerIn } from './util.js';
import { matchCases } from './finder.js';
import { deliver, fieldOk } from './forms.js';

const KEY = 'alb-cesta';

export function initShop(ctx) {
  const { DATA, gsap, motion, fine, lock, unlock, state, scrollTo } = ctx;
  const svc = (id) => DATA.services.find((s) => s.id === id);
  const cartBtn = $('[data-cart-open]');
  const badge = $('[data-cart-badge]');
  const drawer = $('#drawer');
  const panel = drawer && $('.drawer-panel', drawer);
  const pageForm = $('#coPage');

  // ---------- Cesta ----------
  const getCart = () => (svc(session.get(KEY)) ? session.get(KEY) : '');
  const syncBadge = () => {
    const s = svc(getCart());
    if (badge) badge.hidden = !s;
    if (cartBtn) cartBtn.setAttribute('aria-label', s ? `Mi consulta: ${s.product}` : 'Mi consulta: vacía');
  };
  const setCart = (id) => { if (id) session.set(KEY, id); else session.del(KEY); syncBadge(); };
  syncBadge();
  const bump = () => {
    if (!cartBtn) return;
    cartBtn.classList.remove('bump');
    void cartBtn.offsetWidth;
    cartBtn.classList.add('bump');
  };

  // ---------- Solicitud en 4 pasos ----------
  const steppers = $$('form[data-checkout]').map((form) => stepper(form));
  function stepper(form) {
    const panes = $$('.co-pane', form);
    const track = $$('.co-track li', form);
    const back = $('[data-co-back]', form);
    const next = $('[data-co-next]', form);
    const send = $('[data-co-send]', form);
    const done = $('[data-co-done]', form);
    const nav = $('.co-nav', form);
    const relato = form.elements.relato;
    const count = $('[data-count]', form);
    const pick = $('[data-pick]', form);
    let cur = 1;
    form.classList.add('is-stepper');

    const err = (name, on) => {
      const e = $(`[data-err="${name}"]`, form);
      if (e) e.hidden = !on;
      const el = form.elements[name];
      if (el && el.setAttribute) { if (on) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); }
    };
    const label = () => { const r = $('input[name="materia"]:checked', form); return r ? r.dataset.label : ''; };
    const checks = {
      1: () => { const ok = !!label(); err('materia', !ok); return ok; },
      2: () => { const ok = relato.value.trim().length >= 40; err('relato', !ok); return ok; },
      3: () => ['nombre', 'telefono', 'email', 'consentimiento'].map((n) => { const ok = fieldOk(form.elements[n]); err(n, !ok); return ok; }).every(Boolean),
    };
    const firstBad = () => {
      const p = panes[cur - 1];
      const bad = $('[aria-invalid="true"]', p) || (cur === 1 ? $('input[name="materia"]', p) : null);
      if (bad) bad.focus();
    };
    const focusPane = () => {
      const p = panes[cur - 1];
      const el = cur === 1 ? ($('input:checked', p) || $('input', p)) : cur === 4 ? send : $('textarea, input:not([type="checkbox"])', p);
      if (el) el.focus({ preventScroll: true });
    };
    const show = (n, focus = true) => {
      cur = n;
      panes.forEach((p) => p.classList.toggle('on', Number(p.dataset.pane) === n));
      track.forEach((li, i) => { li.classList.toggle('on', i + 1 === n); li.classList.toggle('done', i + 1 < n); });
      back.hidden = n === 1;
      next.hidden = n === 4;
      send.hidden = n !== 4;
      if (n === 4) $('[data-sum="materia"]', form).textContent = label();
      // Paso 2: qué consulta se está pidiendo, con su honorario y la opción de cambiarla
      if (n === 2 && pick) {
        const r = $('input[name="materia"]:checked', form);
        pick.hidden = !r;
        if (r) {
          $('[data-pick-name]', pick).textContent = r.dataset.label;
          $('[data-pick-ic]', pick).innerHTML = $('.co-opt-ic', r.closest('.co-opt')).innerHTML;
        }
      }
      // En el bloque de la página, que el paso nuevo quede a la vista
      if (form === pageForm && focus) { const r = form.getBoundingClientRect(); if (r.top < 60 || r.top > innerHeight * 0.6) scrollTo(form); }
      if (focus) focusPane();
    };
    const go = (n) => { if (n > cur && !checks[cur]()) { firstBad(); return; } show(n); };
    back.addEventListener('click', () => show(cur - 1));
    if (pick) $('[data-co-change]', pick).addEventListener('click', () => show(1));
    next.addEventListener('click', () => go(cur + 1));
    form.addEventListener('change', (e) => {
      if (e.target.name !== 'materia') return;
      setCart(e.target.value);
      err('materia', false);
      steppers.forEach((s) => { if (s.form !== form) s.select(e.target.value); });
      if (cur === 1 && e.isTrusted) setTimeout(() => { if (cur === 1) show(2); }, 260);
    });
    $$('input, textarea', form).forEach((el) => el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', () => {
      if (el.getAttribute('aria-invalid') === 'true' && (el === relato ? relato.value.trim().length >= 40 : fieldOk(el))) err(el.name, false);
    }));
    const counter = () => { if (count) count.textContent = `${relato.value.length} / 4000`; };
    relato.addEventListener('input', counter);
    form.addEventListener('keydown', (e) => {
      // Intro en un campo de una línea avanza de paso en vez de enviar
      if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' && cur < 4) { e.preventDefault(); go(cur + 1); }
    });

    const fail = document.createElement('p');
    fail.className = 'co-err';
    fail.setAttribute('role', 'alert');
    fail.hidden = true;
    nav.after(fail);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (cur < 4) { go(cur + 1); return; }
      for (const n of [1, 2, 3]) if (!checks[n]()) { show(n); firstBad(); return; }
      fail.hidden = true;
      send.disabled = true;
      send.classList.add('is-busy');
      const s = svc(form.elements.materia.value);
      const res = await deliver(form, ctx, { materia: s ? s.product : label(), honorario: `${DATA.site.price} € + IVA (${DATA.price.total.toFixed(2).replace('.', ',')} € con IVA), solo si se acepta` });
      send.disabled = false;
      send.classList.remove('is-busy');
      if (!res.ok) {
        fail.innerHTML = `No hemos podido enviar la solicitud. Vuelva a intentarlo o <a href="${res.mailto}">envíela por correo</a>.`;
        fail.hidden = false;
        return;
      }
      finish(res);
    });

    const finish = (res) => {
      const sent = res.mode === 'sent';
      document.dispatchEvent(new CustomEvent('alb:sent', { detail: { kind: 'Solicitud', sent } }));
      $('[data-done-word]', done).textContent = sent ? 'enviada' : 'preparada';
      $('[data-done-ref]', done).textContent = new Intl.DateTimeFormat('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date());
      $('[data-done-title]', done).textContent = sent ? 'Solicitud enviada.' : 'Su solicitud está lista.';
      $('[data-done-text]', done).textContent = sent
        ? `Le escribiremos a ${form.elements.email.value.trim()} en un máximo de 2 horas de horario del despacho. Siguiente paso: entrar en su área privada con un código de un solo uso.`
        : 'El envío automático de esta web se activa al publicarla. Mientras tanto, envíela por correo: se abre su programa de correo con todo rellenado.';
      const acts = $('.co-done-a', done);
      const old = $('[data-done-mail]', acts);
      if (old) old.remove();
      const area = $('a', acts);
      if (!sent) {
        const a = document.createElement('a');
        a.className = 'btn btn-cta';
        a.href = res.mailto;
        a.dataset.doneMail = '';
        a.textContent = 'Enviar por correo';
        acts.prepend(a);
        area.className = 'btn btn-line';
      } else area.className = 'btn btn-cta';
      [...panes, $('.co-track', form), nav, fail].forEach((el) => { el.hidden = true; });
      done.hidden = false;
      done.focus({ preventScroll: false });
      setCart('');
    };
    const reset = () => {
      form.reset();
      counter();
      [...panes, $('.co-track', form), nav].forEach((el) => { el.hidden = false; });
      done.hidden = true;
      $$('[aria-invalid]', form).forEach((el) => el.removeAttribute('aria-invalid'));
      $$('[data-err]', form).forEach((el) => { el.hidden = true; });
      show(1, false);
    };
    $('[data-co-reset]', done).addEventListener('click', () => { reset(); focusPane(); });

    // Elegir materia desde fuera (tarjetas, buscador): se marca y se pasa al relato
    const select = (id) => { const r = $(`input[name="materia"][value="${id}"]`, form); if (r) r.checked = true; };
    const preset = (id, hint) => {
      if (!done.hidden) reset();
      if (id) select(id);
      if (hint && !relato.value.trim()) { relato.value = hint; counter(); }
      if (id) err('materia', false);
      show(cur === 1 && label() ? 2 : cur, false);
    };
    if (getCart()) select(getCart());
    show(1, false);
    return { form, preset, select, focus: focusPane };
  }

  // ---------- Panel lateral ----------
  const dForm = steppers.find((s) => s.form.id === 'coDrawer');
  let isOpen = false;
  let opener = null;
  const openDrawer = (id, { hint = '', from = null } = {}) => {
    if (!drawer || !dForm) return;
    opener = from || document.activeElement;
    dForm.preset(id || getCart(), hint);
    if (state.closeFinder) state.closeFinder(false);
    if (!isOpen) {
      isOpen = true;
      drawer.hidden = false;
      void drawer.offsetWidth;
      drawer.classList.add('open');
      lock();
    }
    setTimeout(() => dForm.focus(), motion ? 380 : 0);
  };
  const closeDrawer = () => {
    if (!isOpen) return;
    isOpen = false;
    drawer.classList.remove('open');
    setTimeout(() => { if (!isOpen) drawer.hidden = true; }, motion ? 650 : 0);
    unlock();
    if (opener && opener.focus && document.contains(opener)) opener.focus({ preventScroll: true });
  };
  if (drawer) {
    drawer.addEventListener('click', (e) => { if (e.target.closest('[data-drawer-close]')) closeDrawer(); });
    panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeDrawer(); } trapTab(panel, e); });
  }

  // El punto que vuela de la tarjeta a «Mi consulta»
  const fly = (from, then) => {
    const hdr = $('#hdr');
    const target = cartBtn && cartBtn.getClientRects().length ? cartBtn : null;
    if (!motion || !from || !target || !from.getClientRects().length) { bump(); then(); return; }
    if (hdr) hdr.classList.remove('is-up');
    const a = from.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    const dot = document.createElement('span');
    dot.className = 'fly';
    dot.setAttribute('aria-hidden', 'true');
    document.body.appendChild(dot);
    gsap.set(dot, { x: a.left + a.width / 2, y: a.top + a.height / 2, xPercent: -50, yPercent: -50, scale: 0.3 });
    gsap.timeline({ onComplete: () => { dot.remove(); bump(); then(); } })
      .to(dot, { scale: 1, duration: 0.2, ease: 'back.out(3)' })
      .to(dot, { x: b.left + b.width / 2, duration: 0.62, ease: 'power2.inOut' }, 0.08)
      .to(dot, { y: b.top + b.height / 2, duration: 0.62, ease: 'back.in(1.7)' }, 0.08)
      .to(dot, { scale: 0.35, duration: 0.2, ease: 'power2.in' }, 0.5);
  };

  // Elegir una consulta desde cualquier sitio: vuela a la cesta y se abre la solicitud con la materia puesta
  state.request = (id, { hint = '', from = null } = {}) => {
    if (!svc(id)) return;
    setCart(id);
    steppers.forEach((s) => s.select(id));
    if (!drawer) return;
    fly(from, () => openDrawer(id, { hint, from }));
  };
  // «Solicitar consulta» sin materia: en consultas.html baja al bloque de solicitud; en el resto, abre el panel
  state.openRequest = (from) => {
    if (pageForm) { scrollTo($('#solicitud')); setTimeout(() => steppers.find((s) => s.form === pageForm).focus(), 700); } else openDrawer('', { from });
  };

  document.addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]');
    if (add) { e.preventDefault(); state.request(add.dataset.add, { from: add }); return; }
    if (e.target.closest('[data-cart-open]')) { e.preventDefault(); openDrawer('', { from: cartBtn }); return; }
    // Los enlaces «Solicitar consulta» (consultas.html#solicitud) abren el panel sin salir de la página
    const a = e.target.closest('a[href]');
    if (!a || pageForm || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    const u = new URL(a.href, location.href);
    if (u.origin === location.origin && /\/consultas\.html$/.test(u.pathname) && u.hash === '#solicitud' && drawer) {
      e.preventDefault();
      openDrawer('', { from: a });
    }
  });

  // Brillo que sigue al ratón en las tarjetas
  if (fine) $$('.svc').forEach((c) => {
    const at = pointerIn(c);
    c.addEventListener('pointermove', (e) => {
      const [x, y, w, h] = at(e);
      c.style.setProperty('--mx', `${(x * w).toFixed(1)}px`);
      c.style.setProperty('--my', `${(y * h).toFixed(1)}px`);
    }, { passive: true });
  });

  // ---------- Filtro del catálogo (consultas.html) ----------
  const flt = $('[data-filter]');
  if (!flt) return;
  const qi = $('[data-filter-q]', flt);
  const chips = $$('[data-filter-k]', flt);
  const out = $('[data-filter-out]', flt);
  const grid = $('.shop-grid-full');
  const cards = $$('.svc', grid);
  const order = cards.slice();
  const Flip = window.Flip;
  const all = `${cards.length} consultas · ${DATA.site.price} € + IVA cada una`;
  const apply = (q, animate = true) => {
    const res = q.trim() ? matchCases(q, DATA.services) : [];
    const ids = res.map((r) => r.s.id);
    const st = animate && motion && Flip && (!ctx.fx || ctx.fx.on('E13')) ? Flip.getState(cards) : null;
    const seq = ids.length ? ids.map((id) => cards.find((c) => c.dataset.svc === id)) : order;
    seq.forEach((c) => grid.appendChild(c));
    cards.forEach((c) => {
      c.style.display = !ids.length || ids.includes(c.dataset.svc) ? '' : 'none';
      c.classList.toggle('is-hit', ids[0] === c.dataset.svc);
      c.classList.remove('reveal-up');
      c.classList.add('in');
    });
    if (st) {
      cards.forEach((c) => { c.style.transition = 'none'; });
      Flip.from(st, {
        duration: 0.75, ease: 'expo.inOut', absolute: true, scale: true,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: 0.6, delay: 0.15, ease: 'expo.out' }),
        onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.92, duration: 0.35 }),
        onComplete: () => cards.forEach((c) => { c.style.transition = ''; }),
      });
    }
    if (!q.trim()) out.textContent = all;
    else if (!ids.length) out.textContent = `Ninguna materia encaja con «${q.trim()}». Escríbanos y le decimos qué consulta le corresponde.`;
    else out.textContent = ids.length === 1 ? `Su consulta: ${svc(ids[0]).product} · ${DATA.site.price} € + IVA` : `${ids.length} consultas encajan · la primera es la más probable`;
  };
  let t = 0;
  qi.addEventListener('input', () => {
    chips.forEach((c) => c.classList.toggle('on', !qi.value.trim() && c.dataset.filterK === ''));
    clearTimeout(t);
    t = setTimeout(() => apply(qi.value), 160);
  });
  chips.forEach((c) => c.addEventListener('click', () => {
    chips.forEach((x) => x.classList.toggle('on', x === c));
    qi.value = c.dataset.filterK ? c.textContent : '';
    apply(c.dataset.filterK ? c.textContent : '');
  }));
  const caso = new URLSearchParams(location.search).get('caso');
  if (caso) { qi.value = caso; apply(caso, false); chips.forEach((c) => c.classList.remove('on')); }
}
