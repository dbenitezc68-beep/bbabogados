// Selector de paletas: cambia los colores de toda la web en vivo para decidir con la web ya montada.
// Se ve fuera del dominio definitivo (vistas previas, local) o con ?paletas en la dirección. La elección se guarda
// en este navegador (localStorage «alb-paleta») y el enlace copiado la comparte (?paleta=id).
import { $, $$, store } from './util.js';

export function initPalette(ctx) {
  const { DATA, html, note, motion } = ctx;
  const list = DATA.palettes;
  const ids = list.map((p) => p.id);
  const meta = $('meta[name="theme-color"]');
  const current = () => (ids.includes(html.getAttribute('data-palette')) ? html.getAttribute('data-palette') : DATA.site.defaultPalette);
  const byId = (id) => list.find((p) => p.id === id) || list[0];

  const pal = $('#pal');
  const nameEl = pal && $('[data-pal-name]', pal);
  const radios = pal ? $$('[data-pal]', pal) : [];
  const sync = () => {
    const p = byId(current());
    if (meta) meta.setAttribute('content', p.night);
    if (nameEl) nameEl.textContent = p.name;
    radios.forEach((b) => {
      const on = b.dataset.pal === p.id;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    });
  };
  sync();

  // ¿Se enseña el panel? ?paletas lo enciende en este navegador y ?paletas=0 lo apaga
  const q = new URLSearchParams(location.search);
  if (q.get('paletas') === '0') store.del('alb-paletas');
  else if (q.has('paletas')) store.set('alb-paletas', '1');
  const prod = DATA.site.prodHosts.includes(location.hostname);
  if (!pal || (prod && store.get('alb-paletas') !== '1')) return;
  pal.hidden = false;
  html.classList.add('has-pal');

  const btn = $('.pal-btn', pal);
  const panel = $('#palPanel');

  const set = (id) => {
    html.setAttribute('data-palette', id);
    store.set('alb-paleta', id);
    const u = new URL(location.href);
    if (u.searchParams.has('paleta')) {
      u.searchParams.set('paleta', id);
      history.replaceState(history.state, '', u);
    }
    sync();
    document.dispatchEvent(new CustomEvent('alb:palette', { detail: { id } }));
  };

  // El cambio entra como un círculo que se abre desde el botón pulsado (View Transitions, donde existan)
  const apply = (id, from) => {
    if (!ids.includes(id) || id === current()) return;
    if (!motion || !document.startViewTransition || (ctx.fx && !ctx.fx.on('E12'))) { set(id); return; }
    const r = from && from.getBoundingClientRect ? from.getBoundingClientRect() : null;
    const x = r && r.width ? r.left + r.width / 2 : innerWidth / 2;
    const y = r && r.height ? r.top + r.height / 2 : innerHeight / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    html.classList.add('vt-pal');
    let vt;
    try { vt = document.startViewTransition(() => set(id)); } catch (e) { html.classList.remove('vt-pal'); set(id); return; }
    vt.ready.then(() => {
      html.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] }, { duration: 760, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' });
    }).catch(() => {});
    vt.finished.catch(() => {}).then(() => html.classList.remove('vt-pal'));
  };
  const step = (d, from, announce) => {
    const i = ids.indexOf(current());
    const id = ids[(i + d + ids.length) % ids.length];
    apply(id, from);
    if (announce && panel.hidden) note(`Paleta ${byId(id).name}: ${byId(id).mood}`);
    if (!panel.hidden) { const r = $(`[data-pal="${id}"]`, panel); if (r) r.focus({ preventScroll: true }); }
  };

  // Abrir y cerrar el panel
  const open = (on) => {
    panel.hidden = !on;
    btn.setAttribute('aria-expanded', String(on));
    if (on) { const r = $(`[data-pal="${current()}"]`, panel); if (r) r.focus({ preventScroll: true }); }
  };
  btn.addEventListener('click', () => open(panel.hidden));
  $('[data-pal-close]', panel).addEventListener('click', () => { open(false); btn.focus(); });
  document.addEventListener('pointerdown', (e) => { if (!panel.hidden && !pal.contains(e.target)) open(false); });

  radios.forEach((b) => b.addEventListener('click', () => apply(b.dataset.pal, b)));
  $$('[data-pal-step]', panel).forEach((b) => b.addEventListener('click', () => step(Number(b.dataset.palStep), b)));

  // Copiar un enlace que abre la web con esta paleta (y el panel, para seguir comparando)
  const copyLink = async () => {
    const u = new URL(location.href);
    u.hash = '';
    u.searchParams.set('paleta', current());
    u.searchParams.set('paletas', '1');
    const s = u.toString();
    let ok = false;
    try { await navigator.clipboard.writeText(s); ok = true; } catch (e) {
      const t = document.createElement('textarea');
      t.value = s;
      t.setAttribute('readonly', '');
      t.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      document.body.appendChild(t);
      t.select();
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      t.remove();
    }
    note(ok ? `Enlace copiado con la paleta ${byId(current()).name}` : 'No se pudo copiar. Enlace: ' + s);
  };
  $('[data-pal-copy]', panel).addEventListener('click', copyLink);

  // Teclado: flechas dentro del panel (grupo de opciones) y [ ] en cualquier parte de la página
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { open(false); btn.focus(); return; }
    if (!e.target.closest('[data-pal]')) return;
    const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (k) { e.preventDefault(); step(k, e.target); }
    if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); const id = e.key === 'Home' ? ids[0] : ids[ids.length - 1]; apply(id, e.target); $(`[data-pal="${id}"]`, panel).focus(); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || (e.key !== '[' && e.key !== ']')) return;
    const t = e.target;
    if (t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]')) return;
    e.preventDefault();
    step(e.key === ']' ? 1 : -1, btn, true);
  });
}
