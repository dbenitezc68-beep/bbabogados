// Catálogo de animaciones: qué efectos están encendidos (lo decide el <head> antes de pintar, con clases no-A01…)
// y el panel «Animaciones» para elegirlos con la web montada. Comparte sitio y reglas con el selector de paletas:
// se ve en las vistas previas y en el dominio definitivo solo con ?paletas.
import { $, $$, store, session } from './util.js';

export function createFx(DATA, html) {
  const ids = DATA.fx || [];
  const off = new Set(ids.filter((id) => html.classList.contains('no-' + id)));
  const hooks = {};
  return {
    ids,
    off,
    on: (id) => !off.has(id),
    // Los módulos registran aquí lo que el panel puede «probar» (el mazo, la precarga…)
    hook: (name, fn) => { hooks[name] = fn; },
    run: (name) => (hooks[name] ? (hooks[name](), true) : false),
  };
}

export function initFxPanel(ctx) {
  const { fx, html, note, scrollTo } = ctx;
  const pal = $('#pal');
  const btn = $('.fx-btn');
  const panel = $('#fxPanel');
  const count = $('[data-fx-count]');
  // Al volver de «Aplicar», la página se queda donde estaba
  const y = session.get('alb-fx-y');
  if (y != null) { session.del('alb-fx-y'); setTimeout(() => scrollTo(Number(y), { immediate: true }), 120); }
  if (!pal || pal.hidden || !btn || !panel) return;

  const sw = $$('[data-fx]', panel);
  const picked = new Set(fx.ids.filter((id) => fx.on(id)));
  const same = () => fx.ids.every((id) => picked.has(id) === fx.on(id));
  const sync = () => {
    sw.forEach((b) => b.setAttribute('aria-checked', String(picked.has(b.dataset.fx))));
    if (count) count.textContent = `${picked.size}/${fx.ids.length}`;
    panel.classList.toggle('is-dirty', !same());
  };
  sync();

  const palBtn = $('.pal-btn', pal);
  const palPanel = $('#palPanel');
  const open = (on) => {
    panel.hidden = !on;
    btn.setAttribute('aria-expanded', String(on));
    if (on && palPanel && !palPanel.hidden) { palPanel.hidden = true; palBtn.setAttribute('aria-expanded', 'false'); }
    if (on) { const f = sw[0]; if (f) f.focus({ preventScroll: true }); }
  };
  btn.addEventListener('click', () => open(panel.hidden));
  if (palBtn) palBtn.addEventListener('click', () => { if (!panel.hidden) open(false); });
  $('[data-fx-close]', panel).addEventListener('click', () => { open(false); btn.focus(); });
  document.addEventListener('pointerdown', (e) => { if (!panel.hidden && !pal.contains(e.target)) open(false); });
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { open(false); btn.focus(); } });

  sw.forEach((b) => b.addEventListener('click', () => { const id = b.dataset.fx; if (picked.has(id)) picked.delete(id); else picked.add(id); sync(); }));
  $$('[data-fx-all]', panel).forEach((b) => b.addEventListener('click', () => { picked.clear(); if (b.dataset.fxAll === '1') fx.ids.forEach((id) => picked.add(id)); sync(); }));

  // Guarda la selección y recarga (sin ?fx= en la dirección, que mandaría sobre lo guardado)
  const save = () => store.set('alb-fx', JSON.stringify(fx.ids.filter((id) => !picked.has(id))));
  const reload = (href) => {
    save();
    const u = new URL(href || location.href, location.href);
    u.searchParams.delete('fx');
    if (!href) session.set('alb-fx-y', String(Math.round(scrollY)));
    const here = u.pathname === location.pathname && u.search === location.search;
    if (here && !u.hash) location.reload();
    else { location.assign(u.toString()); if (here) location.reload(); }
  };
  $('[data-fx-apply]', panel).addEventListener('click', () => reload());
  // «Ver»: si hay cambios sin aplicar, se aplican al ir
  $$('[data-fx-go]', panel).forEach((a) => a.addEventListener('click', (e) => {
    if (same()) { open(false); return; }
    e.preventDefault();
    e.stopPropagation();
    reload(a.getAttribute('href'));
  }));
  // «Probar»: el mazo se lanza aquí mismo; la precarga necesita recargar la página
  $$('[data-fx-try]', panel).forEach((b) => b.addEventListener('click', () => {
    const t = b.dataset.fxTry;
    if (t === 'preload') { picked.add('A08'); session.del('alb-pre'); reload(); return; }
    open(false);
    if (!fx.run(t)) note('Esta animación está apagada: enciéndala y pulse Aplicar para probarla.');
  }));

  // Enlace con la selección (y la paleta) para enviarlo
  $('[data-fx-copy]', panel).addEventListener('click', async () => {
    const u = new URL(location.href);
    u.hash = '';
    u.search = '';
    u.searchParams.set('paleta', html.getAttribute('data-palette') || '');
    u.searchParams.set('fx', picked.size === fx.ids.length ? 'todas' : picked.size ? fx.ids.filter((id) => picked.has(id)).join('.') : 'ninguna');
    u.searchParams.set('paletas', '1');
    const s = u.toString();
    let ok = false;
    try { await navigator.clipboard.writeText(s); ok = true; } catch (e) { ok = false; }
    note(ok ? `Enlace copiado: ${picked.size} de ${fx.ids.length} animaciones` : 'No se pudo copiar. Enlace: ' + s);
  });
}
