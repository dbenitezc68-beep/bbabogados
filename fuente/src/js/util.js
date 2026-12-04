export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;

export const store = {
  get(k, s = localStorage) { try { return s.getItem(k); } catch (e) { return null; } },
  set(k, v, s = localStorage) { try { s.setItem(k, v); } catch (e) { /* almacenamiento no disponible */ } },
  del(k, s = localStorage) { try { s.removeItem(k); } catch (e) { /* idem */ } },
};
export const session = {
  get: (k) => store.get(k, sessionStorage),
  set: (k, v) => store.set(k, v, sessionStorage),
  del: (k) => store.del(k, sessionStorage),
};

// Tamaño en CSS de un elemento sin leerlo en cada fotograma: se mide al empezar y luego lo avisa ResizeObserver.
// Leer clientWidth en cada fotograma obliga al navegador a recalcular la maquetación si algo ha cambiado en la página.
export function cssSize(el, onChange) {
  const box = { w: el.clientWidth, h: el.clientHeight };
  const set = (w, h) => { if (w === box.w && h === box.h) return; box.w = w; box.h = h; if (onChange) onChange(box); };
  if ('ResizeObserver' in window) new ResizeObserver((es) => { const r = es[es.length - 1].contentRect; set(r.width, r.height); }).observe(el);
  else addEventListener('resize', () => set(el.clientWidth, el.clientHeight), { passive: true });
  return box;
}

// Posición del puntero dentro de un elemento (0…1, más su ancho y alto) sin medir su caja en cada movimiento: se mide
// al entrar el puntero y otra vez solo si desde entonces ha habido scroll (de la página o de un panel) o cambio de ventana
let epoch = 0;
const bump = () => { epoch++; };
addEventListener('resize', bump, { passive: true });
document.addEventListener('scroll', bump, { passive: true, capture: true });
export function pointerIn(el) {
  let r = null;
  el.addEventListener('pointerenter', () => { r = null; }, { passive: true });
  return (e) => {
    if (!r || r.e !== epoch) { const b = el.getBoundingClientRect(); r = { x: b.left, y: b.top, w: b.width || 1, h: b.height || 1, e: epoch }; }
    return [(e.clientX - r.x) / r.w, (e.clientY - r.y) / r.h, r.w, r.h];
  };
}

// Avisa cuando un elemento entra o sale de pantalla
export function onVisible(el, cb, rootMargin = '80px') {
  if (!el) return null;
  if (!('IntersectionObserver' in window)) { cb(true); return null; }
  const io = new IntersectionObserver((es) => es.forEach((e) => cb(e.isIntersecting, e)), { rootMargin });
  io.observe(el);
  return io;
}

// Quita acentos y pasa a minúsculas para comparar textos escritos a mano
export const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();

export const eur = (n) => n.toFixed(2).replace('.', ',') + ' €';

export function safe(name, fn) {
  try { return fn(); } catch (err) {
    console.warn('[albogred] No se pudo iniciar ' + name, err);
    return null;
  }
}

// Envuelve cada palabra en <span class="w"><span>…</span></span> para hacerla subir
export function splitWords(el) {
  if (el.dataset.splitDone) return $$('.w > span', el);
  const walk = (node) => {
    Array.from(node.childNodes).forEach((child) => {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((p) => {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
          const w = document.createElement('span');
          w.className = 'w';
          const i = document.createElement('span');
          i.textContent = p;
          w.appendChild(i);
          frag.appendChild(w);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === 1 && !child.classList.contains('pill')) walk(child);
    });
  };
  walk(el);
  el.dataset.splitDone = '1';
  return $$('.w > span', el);
}

// Palabras sueltas (para el manifiesto que se ilumina palabra a palabra)
export function splitPlain(el) {
  const words = [];
  const walk = (node) => {
    Array.from(node.childNodes).forEach((child) => {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((p) => {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
          const s = document.createElement('span');
          s.className = 'mw';
          s.textContent = p;
          frag.appendChild(s);
          words.push(s);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === 1 && child.classList.contains('pill')) {
        child.classList.add('mw');
        words.push(child);
      } else if (child.nodeType === 1) walk(child);
    });
  };
  walk(el);
  return words;
}

export const prefersFine = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

// Mantiene el tabulador dentro de un panel abierto (cesta, buscador)
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
export function trapTab(container, e) {
  if (e.key !== 'Tab') return;
  const els = $$(FOCUSABLE, container).filter((el) => el.getClientRects().length > 0);
  if (!els.length) return;
  const first = els[0];
  const last = els[els.length - 1];
  if (!container.contains(document.activeElement)) { e.preventDefault(); first.focus(); return; }
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

// Enlaces que crea el JavaScript: desde la raíz en el servidor (también valen en la página 404, que puede estar en
// cualquier ruta) y relativos si se abre el archivo directamente
export const link = (p) => (/^https?:$/.test(location.protocol) ? '/' : '') + p;

export const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
