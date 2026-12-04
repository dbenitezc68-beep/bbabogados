// Buscador de casos: «¿Qué le ha pasado?» escrito con sus palabras → qué consulta le corresponde.
// Lo usan el panel Ctrl/⌘ + K, el buscador de la portada y el filtro de la tienda (matchCases).
import { $, $$, norm, trapTab, escHtml, link } from './util.js';

// Palabras que no ayudan a decidir la materia
const STOP = new Set('a al algo ante como con contra cual de del desde donde el ella ellos en entre era es esa ese eso esta este esto estoy fue ha han has hay he hice la las le les lo los me mi mis muy nada ni no nos o os para pero por porque que quien se sea si sin sobre su sus tambien te tengo tiene tienen tu un una uno unos unas va vez y ya yo quiero puedo hacer hago saber'.split(' '));

let INDEX = null;
const indexOf = (services) => {
  if (INDEX && INDEX.src === services) return INDEX.list;
  const list = services.map((s) => ({
    s,
    phrases: [...new Set([...s.keywords, ...s.topics.map(norm), norm(s.short)])].filter(Boolean).map((k) => ({ k, words: k.split(' ') })),
  }));
  INDEX = { src: services, list };
  return list;
};

// Devuelve las consultas que encajan con el texto, de más a menos probable: [{ s, score }]
export function matchCases(q, services) {
  const nq = norm(q);
  if (nq.length < 2) return [];
  const padded = ' ' + nq + ' ';
  const words = nq.split(' ').filter((w) => w.length > 2 && !STOP.has(w));
  return indexOf(services).map(({ s, phrases }) => {
    const scores = phrases.map(({ k, words: kw }) => {
      if (padded.includes(' ' + k + ' ')) return 6 + k.length / 3; // la expresión completa
      let sc = 0;
      words.forEach((w) => kw.forEach((x) => {
        if (x === w) sc = Math.max(sc, x.length < 4 ? 2 : 4);
        else if (w.length >= 3 && x.startsWith(w)) sc = Math.max(sc, w.length >= 4 ? 3 : 1); // a medio escribir: «despi» → despido
        else if (x.length >= 4 && w.startsWith(x)) sc = Math.max(sc, 2.5); // «despidos» → despido
        else if (w.length >= 5 && x.length >= 5 && w.slice(0, 5) === x.slice(0, 5)) sc = Math.max(sc, 1.5); // misma raíz
      }));
      return sc;
    }).filter((v) => v > 0).sort((a, b) => b - a);
    // La mejor coincidencia manda; las demás desempatan (varias pistas de la misma materia suman)
    const score = scores.length ? scores[0] + 0.35 * scores.slice(1, 4).reduce((a, b) => a + b, 0) : 0;
    return { s, score };
  }).filter((r) => r.score > 0).sort((a, b) => b.score - a.score);
}

// Si lo escrito ya es un relato (varias palabras), sirve para empezar el formulario
export const asHint = (q) => {
  const t = String(q || '').trim();
  return t.split(/\s+/).length >= 3 || t.length >= 24 ? t.charAt(0).toUpperCase() + t.slice(1) : '';
};

export function initFinder(ctx) {
  const { DATA, lock, unlock, state } = ctx;
  const box = $('#finder');
  const services = DATA.services;
  const price = `${DATA.site.price} € + IVA`;
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  $$('[data-kbd]').forEach((k) => { k.textContent = isMac ? '⌘ K' : 'Ctrl K'; });

  let open = () => {};
  if (box) {
    const input = $('#finderInput', box);
    const list = $('#finderList', box);
    const dialog = $('.finder-box', box);
    let items = [];
    let active = 0;
    let opener = null;
    let isOpen = false;

    const opt = (id, ic, title, sub, tag, attrs) => `<li role="option" id="${id}" aria-selected="false" ${attrs}><span class="fi-ic">${ic}</span><span class="fi-t"><b>${escHtml(title)}</b><small>${escHtml(sub)}</small></span><span class="fi-k">${escHtml(tag)}</span></li>`;
    const svcOpt = (s, tag) => opt('fo-' + s.id, DATA.icons[s.icon], s.product, s.tagline, tag, `data-act="add" data-id="${s.id}"`);
    const render = () => {
      const q = input.value;
      const typed = norm(q).length >= 2;
      const res = typed ? matchCases(q, services) : [];
      let h = '';
      if (typed && res.length) h += '<li class="grp" role="presentation">Su consulta</li>' + res.map((r, i) => svcOpt(r.s, i === 0 ? 'Mejor opción' : price)).join('');
      if (typed && !res.length) h += `<li class="empty" role="presentation">No encontramos una materia para «${escHtml(q.trim())}». Elija la más cercana o <a href="${link('contacto.html')}">escríbanos antes de solicitar</a>: el despacho la reubica sin coste.</li>`;
      const rest = services.filter((s) => !res.some((r) => r.s.id === s.id));
      if (rest.length) h += `<li class="grp" role="presentation">${res.length ? 'Otras consultas' : 'Consultas · ' + price}</li>` + rest.map((s) => svcOpt(s, price)).join('');
      h += '<li class="grp" role="presentation">Accesos</li>' + DATA.links.map(([href, t, sub, ic], i) => opt('fl-' + i, DATA.icons[ic], t, sub, '', `data-act="go" data-href="${href}"`)).join('');
      list.innerHTML = h;
      items = $$('[role="option"]', list);
      setActive(0);
    };
    const setActive = (i) => {
      if (!items.length) return;
      active = (i + items.length) % items.length;
      items.forEach((el, k) => el.setAttribute('aria-selected', String(k === active)));
      input.setAttribute('aria-activedescendant', items[active].id);
      items[active].scrollIntoView({ block: 'nearest' });
    };
    const close = (restore = true) => {
      if (!isOpen) return;
      isOpen = false;
      box.classList.remove('open');
      setTimeout(() => { if (!isOpen) box.hidden = true; }, ctx.motion ? 420 : 0);
      unlock();
      if (restore && opener && opener.focus) opener.focus({ preventScroll: true });
    };
    const act = (el) => {
      if (!el) return;
      if (el.dataset.act === 'go') {
        close(false);
        if (/#solicitud$/.test(el.dataset.href) && state.openRequest) state.openRequest(opener);
        else location.href = link(el.dataset.href);
        return;
      }
      const hint = asHint(input.value);
      close(false);
      state.request(el.dataset.id, { hint, from: opener });
    };
    open = (prefill = '', from = null) => {
      opener = from || document.activeElement;
      input.value = prefill;
      render();
      if (!isOpen) {
        isOpen = true;
        box.hidden = false;
        void box.offsetWidth;
        box.classList.add('open');
        lock();
      }
      input.focus({ preventScroll: true });
      if (prefill) input.setSelectionRange(prefill.length, prefill.length);
    };
    input.addEventListener('input', render);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
      else if (e.key === 'Enter') { e.preventDefault(); act(items[active]); }
    });
    list.addEventListener('click', (e) => act(e.target.closest('[role="option"]')));
    list.addEventListener('pointermove', (e) => { const el = e.target.closest('[role="option"]'); if (el && items.indexOf(el) !== active) setActive(items.indexOf(el)); });
    box.addEventListener('click', (e) => { if (e.target.closest('[data-finder-close]')) close(); });
    dialog.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } trapTab(dialog, e); });
    state.closeFinder = close;

    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-finder-open]');
      if (b) { e.preventDefault(); open('', b); }
    });
    document.addEventListener('keydown', (e) => {
      const t = e.target;
      const typing = t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]');
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey) && !e.altKey) { e.preventDefault(); if (isOpen) close(); else open(); }
      else if (e.key === '/' && !typing && !isOpen && !e.metaKey && !e.ctrlKey) { e.preventDefault(); open(); }
    });
  }
  state.openFinder = (q, from) => open(q, from);

  // Buscador de la portada: enseña la consulta que encaja mientras se escribe
  const qf = $('[data-qfind]');
  if (!qf) return;
  const qi = $('input', qf);
  const out = $('[data-qfind-out]', qf);
  let t = 0;
  const show = () => {
    const v = qi.value.trim();
    if (norm(v).length < 2) { out.innerHTML = ''; return; }
    const res = matchCases(v, services);
    if (!res.length) {
      out.innerHTML = `<div class="qhit qhit-none"><span class="qhit-ic">${DATA.icons.search}</span><span class="qhit-t"><b>No lo tenemos claro todavía</b><small>Vea las cuatro consultas o escríbanos: le decimos cuál le corresponde.</small></span><button type="button" class="btn btn-line" data-qmore>Ver opciones</button></div>`;
      return;
    }
    const s = res[0].s;
    out.innerHTML = `<div class="qhit"><span class="qhit-ic">${DATA.icons[s.icon]}</span><span class="qhit-t"><b>${escHtml(s.product)}</b><small>${escHtml(s.tagline)} · ${price}</small></span><button type="button" class="btn btn-cta" data-qadd="${s.id}">Solicitar</button></div>`;
  };
  qi.addEventListener('input', () => { clearTimeout(t); t = setTimeout(show, 110); });
  qf.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = matchCases(qi.value, services);
    if (res.length) state.request(res[0].s.id, { hint: asHint(qi.value), from: $('button[type="submit"]', qf) });
    else open(qi.value.trim(), qi);
  });
  out.addEventListener('click', (e) => {
    const add = e.target.closest('[data-qadd]');
    if (add) state.request(add.dataset.qadd, { hint: asHint(qi.value), from: add });
    else if (e.target.closest('[data-qmore]')) open(qi.value.trim(), qi);
  });
  $$('[data-q]', qf).forEach((b) => b.addEventListener('click', () => { qi.value = b.dataset.q; show(); qi.focus({ preventScroll: true }); }));
}
