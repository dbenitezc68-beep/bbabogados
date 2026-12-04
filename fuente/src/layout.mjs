// Piezas comunes de todas las páginas: cabecera, menú, pie, cesta (solicitud), buscador de casos, selector de
// paletas, iconos y la plantilla <head> con el SEO de cada página.
import { SITE, SERVICES, PALETTES, NAV, PRICE, FAQ, FX, FX_OFF } from './site.mjs';

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const svcById = (id) => SERVICES.find((s) => s.id === id);
// El correo en texto corta antes de la arroba si no cabe (albogredconsultas / @albogred.com), nunca a mitad de palabra
export const mailText = (m = SITE.email) => esc(m).replace('@', '<wbr>@');

// ---------- Iconos (trazo propio, 24 × 24) ----------
const P = {
  civil: '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M9.5 20v-5.5h5V20"/><path d="M14.8 7.2V4.5h2.4v4.6"/>',
  penal: '<path d="m13.5 4.5 6 6"/><path d="m11 7 6 6"/><path d="m12.2 5.8 5 5"/><path d="M14.2 10.3 6 18.5"/><path d="M4 20.5h9"/>',
  laboral: '<rect x="3.5" y="7.5" width="17" height="12" rx="1.5"/><path d="M9 7.5V5.3c0-.5.4-.8.8-.8h4.4c.4 0 .8.3.8.8v2.2"/><path d="M3.5 12.5h17"/><path d="M11 12.5v1.6h2v-1.6"/>',
  administrativo: '<path d="M3.5 9 12 4.5 20.5 9"/><path d="M4.5 9.5h15"/><path d="M6.5 10v7M10 10v7M14 10v7M17.5 10v7"/><path d="M3.5 19.5h17"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
  user: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.8 20c.9-3.6 3.7-5.5 7.2-5.5s6.3 1.9 7.2 5.5"/>',
  bag: '<path d="M5.5 8.5h13l-1 11.5h-11z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/>',
  arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="1.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  chat: '<path d="M4.5 6.5c0-1.1.9-2 2-2h11c1.1 0 2 .9 2 2v8c0 1.1-.9 2-2 2H10l-4.5 3.5V16.4c-.6-.3-1-1-1-1.9z"/><path d="M8.5 9.5h7M8.5 12.5h4.5"/>',
  doc: '<path d="M6.5 3.5h7l4 4v13h-11z"/><path d="M13.5 3.5v4h4"/><path d="M9 12h6M9 15h6M9 18h3.5"/>',
  invoice: '<path d="M6.5 3.5h11v17l-2-1.3-1.8 1.3-1.7-1.3-1.7 1.3-1.8-1.3-2 1.3z"/><path d="M9.5 8h5M9.5 11.5h5M9.5 15h3"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="1.5"/><path d="m4 6.5 8 6.5 8-6.5"/>',
  insta: '<rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.6"/><circle cx="16.8" cy="7.2" r=".6" fill="currentColor"/>',
  shield: '<path d="M12 3.5 5 6.5v5c0 4.3 3 7.6 7 9 4-1.4 7-4.7 7-9v-5z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  upload: '<path d="M12 15.5V5"/><path d="m7.5 9.5 4.5-4.5 4.5 4.5"/><path d="M5 15.5v3c0 .8.7 1.5 1.5 1.5h11c.8 0 1.5-.7 1.5-1.5v-3"/>',
  card: '<rect x="3.5" y="6" width="17" height="12.5" rx="1.5"/><path d="M3.5 10h17M7 14.5h4"/>',
  scale: '<path d="M12 4v16M7 20h10"/><path d="M5 7.5h14"/><path d="m5 7.5-2.5 6a2.7 2.7 0 0 0 5 0z"/><path d="m19 7.5-2.5 6a2.7 2.7 0 0 0 5 0z"/>',
  bolt: '<path d="M13 3.5 5.5 13.5H12L11 20.5l7.5-10H12z"/>',
  menu: '<path d="M4 8h16M4 16h16"/>',
  spark: '<path d="M11 3.5c.7 4.3 2.7 6.3 7 7-4.3.7-6.3 2.7-7 7-.7-4.3-2.7-6.3-7-7 4.3-.7 6.3-2.7 7-7z"/><path d="M18.5 14.5c.3 1.7 1 2.4 2.7 2.7-1.7.3-2.4 1-2.7 2.7-.3-1.7-1-2.4-2.7-2.7 1.7-.3 2.4-1 2.7-2.7z"/>',
};
export const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${P[n] || ''}</svg>`;

// Sello de la marca: una esfera de reloj cuyas agujas forman una marca de visto bueno («en horas, resuelto»)
export const mark = (cls = '') => `<svg class="mark ${cls}" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><circle cx="16" cy="16" r="13.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 4.6v2.2M27.4 16h-2.2M16 27.4v-2.2M4.6 16h2.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path class="mark-check" d="M10.4 15.6l4 4.1 7.6-8.9" fill="none" stroke="var(--accent-line)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const money = (n) => PRICE.fmt(n);

// ---------- Tarjeta de producto (consulta) ----------
export function serviceCard(s, { h = 'h3', i = 0 } = {}) {
  return `<article class="svc reveal-up" data-svc="${s.id}" data-cursor="Ver ficha" style="--i:${i}">
  <div class="svc-glow" aria-hidden="true"></div>
  <div class="svc-top"><span class="svc-ic">${icon(s.icon)}</span><span class="svc-code mono">${s.code}</span><a class="svc-more mono" href="${s.slug}">Ver ficha<span class="sr-only"> de la ${esc(s.product)}</span> →</a></div>
  <${h} class="svc-title"><a href="${s.slug}" class="svc-link">${esc(s.name)}</a></${h}>
  <p class="svc-tag">${esc(s.tagline)}</p>
  <p class="svc-desc">${esc(s.desc)}</p>
  <ul class="svc-topics" aria-label="Asuntos habituales">${s.topics.slice(0, 6).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
  <div class="svc-buy">
    <p class="svc-price"><span class="sr-only">Honorario: </span><b>${SITE.price}</b><span class="cur">€</span><small>+ IVA</small></p>
    <p class="svc-eta mono">${icon('clock')}<span>Chat 2 h<br>Informe 2 h</span></p>
  </div>
  <div class="svc-actions">
    <button type="button" class="btn btn-cta btn-block" data-add="${s.id}" data-cursor="Añadir">Solicitar esta consulta${icon('arrow')}</button>
  </div>
</article>`;
}

// ---------- Preguntas frecuentes ----------
export const faqList = (items = FAQ, id = 'faq') => `<div class="faq" id="${id}">${items.map(([q, a], i) => `
  <details class="faq-item reveal-up" style="--i:${i}"><summary><span class="faq-n mono">${String(i + 1).padStart(2, '0')}</span><span class="faq-q">${esc(q)}</span><span class="faq-x" aria-hidden="true"></span></summary><div class="faq-a"><p>${esc(a)}</p></div></details>`).join('')}
</div>`;

// ---------- Solicitud (la «caja» de la tienda) ----------
// La misma pieza sirve para el panel lateral (cesta) y para el bloque #solicitud de consultas.html. Sin JavaScript
// es un formulario normal con todos los campos a la vista; con JavaScript se convierte en un asistente de 4 pasos.
export function checkout(id, { preset = '' } = {}) {
  const f = (n) => `${id}-${n}`;
  const radios = SERVICES.map((s) => `<label class="co-opt"><input type="radio" name="materia" value="${s.id}" data-label="${esc(s.product)}"${s.id === preset ? ' checked' : ''} required><span class="co-opt-box"><span class="co-opt-ic">${icon(s.icon)}</span><span class="co-opt-txt"><b>${esc(s.short)}</b><small>${esc(s.tagline)}</small></span><span class="co-opt-price mono">${SITE.price} € + IVA</span></span></label>`).join('');
  const key = SITE.web3formsKey;
  return `<form class="co" id="${id}" data-checkout action="${key ? 'https://api.web3forms.com/submit' : 'mailto:' + SITE.email}" method="post"${key ? '' : ' enctype="text/plain"'} novalidate>
  ${key ? `<input type="hidden" name="access_key" value="${esc(key)}">` : ''}
  <input type="hidden" name="subject" value="[albogred] Solicitud de consulta">
  <input type="hidden" name="from_name" value="Web albogred">
  <label class="hp" aria-hidden="true">No rellenar <input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off"></label>
  <ol class="co-track mono" aria-hidden="true"><li class="on"><i>1</i>Materia</li><li><i>2</i>Su caso</li><li><i>3</i>Sus datos</li><li><i>4</i>Enviar</li></ol>
  <fieldset class="co-pane" data-pane="1">
    <legend class="co-legend">¿De qué materia es su consulta?</legend>
    <div class="co-opts">${radios}</div>
    <p class="co-help">¿No lo tiene claro? <button type="button" class="link" data-finder-open>Busque su caso</button> o elija la más cercana: el despacho la reubica sin coste.</p>
    <p class="co-err" role="alert" data-err="materia" hidden>Elija una materia para continuar.</p>
  </fieldset>
  <fieldset class="co-pane" data-pane="2">
    <legend class="co-legend">Cuéntenos su caso</legend>
    <p class="co-pick" data-pick hidden><span class="co-pick-ic" data-pick-ic aria-hidden="true"></span><span class="co-pick-t"><b data-pick-name></b><small class="mono">${SITE.price} € + IVA · solo si se acepta</small></span><button type="button" class="link" data-co-change>Cambiar</button></p>
    <div class="field"><label for="${f('relato')}">Relato de su caso</label>
      <textarea id="${f('relato')}" name="relato" rows="7" minlength="40" maxlength="4000" required placeholder="Qué ha pasado, cuándo y qué le gustaría conseguir." aria-describedby="${f('relato-h')}"></textarea>
      <p class="field-h" id="${f('relato-h')}"><span>Mejor con fechas y los documentos que tenga.</span><span class="mono" data-count>0 / 4000</span></p>
      <p class="co-err" role="alert" data-err="relato" hidden>Cuéntenos un poco más (al menos 40 caracteres).</p></div>
    <label class="check"><input type="checkbox" name="plazo_corto" value="Sí"><span>Mi asunto tiene un plazo corto (un despido, una notificación o una citación judicial).</span></label>
  </fieldset>
  <fieldset class="co-pane" data-pane="3">
    <legend class="co-legend">Sus datos de contacto</legend>
    <div class="field"><label for="${f('nombre')}">Nombre y apellidos</label><input id="${f('nombre')}" name="nombre" autocomplete="name" required><p class="co-err" role="alert" data-err="nombre" hidden>Escriba su nombre y apellidos.</p></div>
    <div class="field-row">
      <div class="field"><label for="${f('tel')}">Teléfono móvil</label><input id="${f('tel')}" name="telefono" type="tel" inputmode="tel" autocomplete="tel" required><p class="co-err" role="alert" data-err="telefono" hidden>Revise el teléfono.</p></div>
      <div class="field"><label for="${f('email')}">Email</label><input id="${f('email')}" name="email" type="email" autocomplete="email" required><p class="co-err" role="alert" data-err="email" hidden>Revise el email: ahí recibirá su código de acceso.</p></div>
    </div>
    <label class="check"><input type="checkbox" name="consentimiento" value="Acepto" required><span>Autorizo al despacho a tratar mis datos con la única finalidad de responder a esta solicitud de consulta. <a href="privacidad.html">Política de privacidad</a>.</span></label>
    <p class="co-err" role="alert" data-err="consentimiento" hidden>Necesitamos su autorización para responderle.</p>
  </fieldset>
  <div class="co-pane co-sum" data-pane="4">
    <p class="co-legend">Revise y envíe</p>
    <dl class="co-bill">
      <div><dt>Consulta</dt><dd data-sum="materia">—</dd></div>
      <div><dt>Honorario</dt><dd class="mono">${money(PRICE.base)}</dd></div>
      <div><dt>IVA (${SITE.vat} %)</dt><dd class="mono">${money(PRICE.vat)}</dd></div>
      <div class="tot"><dt>Total si se acepta</dt><dd class="mono">${money(PRICE.total)}</dd></div>
    </dl>
    <p class="co-free">${icon('shield')}<span><b>Hoy no paga nada.</b> Solo abona la consulta si el despacho la acepta, al cerrar el chat y antes de recibir su informe.</span></p>
  </div>
  <div class="co-nav">
    <button type="button" class="btn btn-ghost" data-co-back hidden>Atrás</button>
    <button type="button" class="btn btn-cta magnetic" data-co-next hidden>Continuar${icon('arrow')}</button>
    <button type="submit" class="btn btn-cta magnetic" data-co-send>Enviar la solicitud${icon('arrow')}</button>
  </div>
  <div class="co-done" data-co-done hidden tabindex="-1">
    <div class="stamp" aria-hidden="true"><span>Solicitud</span><b data-done-word>enviada</b><small class="mono" data-done-ref></small></div>
    <p class="co-done-t" data-done-title>Solicitud enviada.</p>
    <p class="co-done-d" data-done-text>Le escribiremos al email que nos ha indicado. Siguiente paso: entrar en su área privada con un código de un solo uso.</p>
    <div class="co-done-a"><a class="btn btn-cta" href="area-cliente.html">Ir a mi área privada${icon('arrow')}</a><button type="button" class="btn btn-ghost" data-co-reset>Hacer otra solicitud</button></div>
  </div>
</form>`;
}

// ---------- Bloque final de llamada a la acción ----------
export const finalCta = ({ title = 'Cuéntenos su caso y le responderemos con la valoración y los honorarios.' } = {}) => `<section class="cta-final scene" data-scene="night" aria-labelledby="ctaFinalT">
  <div class="wrap">
    <p class="eyebrow mono"><span class="live-dot" aria-hidden="true"></span>Respondemos en un máximo de 2 horas de horario del despacho</p>
    <h2 class="cta-final-t split" id="ctaFinalT">${esc(title)}</h2>
    <div class="cta-final-row">
      <a class="btn btn-cta btn-xl magnetic" href="consultas.html#solicitud" data-cursor="Empezar">Solicitar consulta en línea${icon('arrow')}</a>
      <a class="btn btn-line" href="area-cliente.html">Acceder a mi área privada</a>
      <a class="btn btn-line" href="consultas.html#catalogo">Ver tipos de consulta</a>
    </div>
    <p class="cta-final-note">${icon('lock')}Todo lo que comparta queda protegido por el secreto profesional desde el primer contacto.</p>
  </div>
</section>`;

// ---------- Cabecera, menú y pie ----------
const header = (path) => `<a class="skip" href="#main">Saltar al contenido</a>
<header class="hdr" id="hdr">
  <a class="brand" href="index.html" aria-label="albogred, inicio">${mark()}<span class="brand-word">albogred</span></a>
  <nav class="hdr-nav" aria-label="Principal">${NAV.map(([href, label]) => `<a href="${href}"${href === path ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
  <div class="hdr-tools">
    <button type="button" class="tool tool-find" data-finder-open aria-label="Buscar mi caso">${icon('search')}<span class="tool-l">Buscar mi caso</span><kbd class="mono" data-kbd>Ctrl K</kbd></button>
    <a class="tool tool-area" href="area-cliente.html"${path === 'area-cliente.html' ? ' aria-current="page"' : ''}>${icon('user')}<span class="tool-l">Mi área</span></a>
    <button type="button" class="tool tool-cart" data-cart-open aria-label="Mi consulta: vacía">${icon('bag')}<span class="tool-l" data-cart-label>Mi consulta</span><b class="cart-badge mono" data-cart-badge hidden>1</b></button>
    <a class="btn btn-cta hdr-cta" href="consultas.html#solicitud">Solicitar consulta</a>
    <button type="button" class="menu-btn" id="menuBtn" aria-expanded="false" aria-controls="menu"><span>Menú</span>${icon('menu')}</button>
  </div>
  <div class="progress-top" aria-hidden="true"><i></i></div>
</header>
<div class="menu" id="menu" hidden>
  <nav aria-label="Menú">
    <a href="index.html"><small class="mono">00</small>Inicio</a>
    ${NAV.map(([href, label], i) => `<a href="${href}"><small class="mono">0${i + 1}</small>${label}</a>`).join('')}
    <a href="area-cliente.html"><small class="mono">05</small>Mi área privada</a>
  </nav>
  <div class="menu-foot"><a class="btn btn-cta" href="consultas.html#solicitud">Solicitar consulta · ${SITE.price} € + IVA</a><p class="mono">${SITE.attentionShort}</p></div>
</div>`;

const footer = () => `<footer class="foot scene" data-scene="night">
  <div class="wrap foot-cols">
    <div class="foot-brand">
      <a class="brand" href="index.html" aria-label="albogred, inicio">${mark()}<span class="brand-word">albogred</span></a>
      <p>Consultas legales en línea de ${esc(SITE.legalName)}. Despacho generalista con ${SITE.years} años de experiencia: civil, penal, laboral y administrativo, con trato directo y honorarios claros.</p>
      <p class="mono foot-bar">${icon('scale')}${esc(SITE.bar)}</p>
    </div>
    <div><p class="foot-h mono">Consultas</p><ul>${SERVICES.map((s) => `<li><a href="${s.slug}">${esc(s.short)}</a></li>`).join('')}<li><a href="consultas.html#solicitud">Solicitar consulta</a></li></ul></div>
    <div><p class="foot-h mono">Despacho</p><ul><li><a href="areas.html">Áreas de práctica</a></li><li><a href="despacho.html">El despacho</a></li><li><a href="contacto.html">Contacto</a></li><li><a href="area-cliente.html">Área de cliente</a></li></ul></div>
    <div><p class="foot-h mono">Contacto</p><ul>
      <li><a href="mailto:${SITE.email}">${icon('mail')}${mailText()}</a></li>
      <li><a href="${SITE.instagram}" rel="noopener" target="_blank">${icon('insta')}${SITE.igHandle}</a></li>
      <li class="foot-hours">${icon('clock')}<span>Plazos en horario de atención:<br>${SITE.attention}</span></li>
    </ul></div>
  </div>
  <p class="foot-word" aria-hidden="true">${'albogred'.split('').map((c) => `<span>${c}</span>`).join('')}</p>
  <div class="wrap foot-legal mono">
    <span>© ${new Date().getFullYear()} ${esc(SITE.legalName)} · albogred</span>
    <span><a href="aviso-legal.html">Aviso legal</a> · <a href="privacidad.html">Privacidad</a> · <button type="button" class="link" data-motion-toggle>Reducir movimiento</button></span>
    <span><a href="despacho-documentos.html" rel="nofollow">Acceso del despacho</a> · Web: <a href="${SITE.credit.url}" rel="noopener" target="_blank">${SITE.credit.name}</a></span>
  </div>
</footer>`;

// Cesta: el panel lateral con la solicitud
const drawer = () => `<div class="drawer" id="drawer" hidden>
  <div class="drawer-scrim" data-drawer-close></div>
  <aside class="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="drawerT" data-lenis-prevent>
    <header class="drawer-h"><div><p class="mono">Mi consulta</p><p class="drawer-t" id="drawerT">Solicitud en 4 pasos</p></div><button type="button" class="icon-btn" data-drawer-close aria-label="Cerrar">${icon('close')}</button></header>
    ${checkout('coDrawer')}
  </aside>
</div>`;

// Buscador de casos (Ctrl/⌘ + K)
const finder = () => `<div class="finder" id="finder" hidden>
  <div class="finder-scrim" data-finder-close></div>
  <div class="finder-box" role="dialog" aria-modal="true" aria-labelledby="finderL" data-lenis-prevent>
    <label class="finder-l mono" id="finderL" for="finderInput">¿Qué le ha pasado? Escríbalo con sus palabras</label>
    <div class="finder-in">${icon('search')}<input id="finderInput" type="text" autocomplete="off" spellcheck="false" placeholder="Ej.: me han despedido, una herencia, una multa…" role="combobox" aria-expanded="true" aria-controls="finderList" aria-autocomplete="list"><kbd class="mono">Esc</kbd></div>
    <ul class="finder-list" id="finderList" role="listbox" aria-label="Resultados"></ul>
    <p class="finder-foot mono"><span>↑ ↓ elegir · Enter abrir</span><span>El despacho reubica su consulta si la materia no es la exacta</span></p>
  </div>
</div>`;

// A08 · Precarga con sello (una vez por visita; el <head> decide si se ve con la clase pre-on)
const sealText = 'ALBOGRED · CONSULTAS JURÍDICAS EN LÍNEA · ALMENDRALEJO · ';
const preload = () => `<div class="pre" aria-hidden="true">
  <i class="pre-shut pre-shut-t"></i><i class="pre-shut pre-shut-b"></i>
  <div class="pre-in">
    <svg class="pre-mark" viewBox="0 0 32 32"><circle cx="16" cy="16" r="13.6" pathLength="1"/><path d="M16 4.6v2.2M27.4 16h-2.2M16 27.4v-2.2M4.6 16h2.2" pathLength="1"/><path class="pre-check" d="M10.4 15.6l4 4.1 7.6-8.9" pathLength="1"/></svg>
    <p class="pre-word">${'albogred'.split('').map((c) => `<span>${c}</span>`).join('')}</p>
    <p class="pre-count mono"><b data-pre-n>000</b><span>Abriendo su despacho en línea</span></p>
    <svg class="pre-seal" viewBox="0 0 200 200"><defs><filter id="preRough" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.2"/></filter><path id="preRing" d="M100 100m-79 0a79 79 0 1 1 158 0a79 79 0 1 1-158 0"/></defs><g filter="url(#preRough)"><circle cx="100" cy="100" r="94" fill="none" stroke="currentColor" stroke-width="5"/><circle cx="100" cy="100" r="64" fill="none" stroke="currentColor" stroke-width="2"/><text font-size="13.2" letter-spacing="2.1" fill="currentColor"><textPath href="#preRing">${sealText}</textPath></text><g transform="translate(70 62) scale(2.5)" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${P.scale}</g><text x="100" y="146" text-anchor="middle" font-size="12" letter-spacing="2.4" fill="currentColor">${SITE.years} AÑOS</text></g></svg>
  </div>
</div>`;

// Selector de paletas (solo fuera del dominio definitivo o con ?paletas)
const palettePanel = () => `<div class="pal" id="pal" hidden>
  <button type="button" class="fx-btn" aria-expanded="false" aria-controls="fxPanel">${icon('spark')}<span>Animaciones</span><b class="mono" data-fx-count>${FX.length - FX_OFF.length}/${FX.length}</b></button>
  <button type="button" class="pal-btn" aria-expanded="false" aria-controls="palPanel"><span class="pal-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>Paleta · <b data-pal-name>Toga</b></span></button>
  <div class="pal-panel" id="palPanel" role="dialog" aria-label="Paletas de color" hidden data-lenis-prevent>
    <div class="pal-h"><p class="mono">Modo revisión · ${PALETTES.length} paletas</p><button type="button" class="icon-btn" data-pal-close aria-label="Cerrar paletas">${icon('close')}</button></div>
    <p class="pal-intro">Pruébelas con la web real. La elección se guarda en este navegador y el enlace la comparte. Teclas <kbd class="mono">[</kbd> <kbd class="mono">]</kbd> para pasar de una a otra.</p>
    <ul class="pal-list" role="radiogroup" aria-label="Paleta">${PALETTES.map((p) => `<li><button type="button" role="radio" aria-checked="false" data-pal="${p.id}"><span class="pal-sw" aria-hidden="true">${[p.night, p.paper, p.accent, p.accent2, p.ink].map((c) => `<i style="background:${c}"></i>`).join('')}</span><span class="pal-txt"><b>${esc(p.name)}${p.id === SITE.defaultPalette ? ' <em class="mono">Recomendada</em>' : ''}</b><small>${esc(p.mood)}</small></span></button></li>`).join('')}</ul>
    <div class="pal-f"><button type="button" class="btn btn-ghost btn-s" data-pal-step="-1" aria-label="Paleta anterior">←</button><button type="button" class="btn btn-ghost btn-s" data-pal-step="1" aria-label="Paleta siguiente">→</button><button type="button" class="btn btn-cta btn-s" data-pal-copy>Copiar enlace</button></div>
  </div>
${fxPanel()}
</div>`;

// Catálogo de animaciones: interruptor por efecto, enlace para verlo o botón para probarlo
const fxItem = (f) => `<li><button type="button" role="switch" aria-checked="true" data-fx="${f.id}"><span class="fx-sw" aria-hidden="true"></span><span class="fx-txt"><b><em class="mono">${f.id}</em>${esc(f.name)}</b><small>${esc(f.desc)}</small><span class="fx-where mono">${esc(f.where)}</span></span></button>${f.try ? `<button type="button" class="fx-go mono" data-fx-try="${f.try}">Probar</button>` : `<a class="fx-go mono" href="${f.href}" data-fx-go>Ver</a>`}</li>`;
const fxPanel = () => {
  const nuevas = FX.filter((f) => f.group === 'nuevas');
  const web = FX.filter((f) => f.group !== 'nuevas');
  return `<div class="pal-panel fx-panel" id="fxPanel" role="dialog" aria-label="Animaciones" hidden data-lenis-prevent>
    <div class="pal-h"><p class="mono">Modo revisión · ${FX.length} animaciones</p><button type="button" class="icon-btn" data-fx-close aria-label="Cerrar animaciones">${icon('close')}</button></div>
    <p class="pal-intro">Encienda o apague cada una y pulse <b>Aplicar</b>: la página se recarga con su selección, que se guarda en este navegador. <b>Copiar selección</b> da un enlace con las que se quedan para enviárnoslo.</p>
    <p class="fx-g mono">Nuevas · ${nuevas.length}</p>
    <ul class="fx-list">${nuevas.map(fxItem).join('')}</ul>
    <p class="fx-g mono">Ya estaban en la web · ${web.length}</p>
    <ul class="fx-list">${web.map(fxItem).join('')}</ul>
    <div class="fx-f"><button type="button" class="btn btn-ghost btn-s" data-fx-all="1">Todas</button><button type="button" class="btn btn-ghost btn-s" data-fx-all="0">Ninguna</button><button type="button" class="btn btn-ghost btn-s" data-fx-copy>Copiar selección</button><button type="button" class="btn btn-cta btn-s" data-fx-apply>Aplicar</button></div>
  </div>`;
};

const mbar = () => `<div class="mbar" id="mbar"><p><span class="mbar-price"><b class="mono">${SITE.price} €</b> + IVA</span><span class="mbar-sub">Informe en horas</span></p><a class="btn btn-cta" href="consultas.html#solicitud">Solicitar consulta</a></div>`;

// ---------- Datos estructurados ----------
export const orgLd = () => ({
  '@type': ['LegalService', 'Organization'],
  '@id': SITE.origin + '/#despacho',
  name: 'albogred',
  alternateName: SITE.legalName,
  legalName: SITE.legalName,
  url: SITE.origin + '/',
  logo: SITE.origin + '/assets/icon-512.png',
  image: SITE.origin + '/assets/og-image.jpg',
  description: 'Plataforma de consultas jurídicas en línea: elija la materia, cuéntenos su caso y reciba un informe por escrito en su área privada.',
  email: SITE.email,
  priceRange: `${SITE.price} € + IVA`,
  address: { '@type': 'PostalAddress', addressLocality: SITE.locality, addressRegion: SITE.region, addressCountry: SITE.country },
  areaServed: { '@type': 'Country', name: 'España' },
  knowsLanguage: 'es',
  sameAs: [SITE.instagram],
  openingHoursSpecification: SITE.attentionSpec.map(([o, c]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: o, closes: c })),
  memberOf: { '@type': 'Organization', name: SITE.bar },
});
export const serviceLd = (s) => ({
  '@type': 'Service',
  '@id': `${SITE.origin}/${s.slug}#servicio`,
  name: s.product + ' en línea',
  serviceType: 'Consulta jurídica en línea',
  description: s.long,
  url: `${SITE.origin}/${s.slug}`,
  provider: { '@id': SITE.origin + '/#despacho' },
  areaServed: { '@type': 'Country', name: 'España' },
  availableChannel: { '@type': 'ServiceChannel', serviceUrl: `${SITE.origin}/area-cliente.html`, name: 'Área privada del cliente' },
  offers: { '@type': 'Offer', price: String(SITE.price), priceCurrency: 'EUR', priceSpecification: { '@type': 'UnitPriceSpecification', price: String(SITE.price), priceCurrency: 'EUR', valueAddedTaxIncluded: false }, availability: 'https://schema.org/InStock', url: `${SITE.origin}/${s.slug}` },
});
export const faqLd = (items) => ({ '@type': 'FAQPage', mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
export const crumbsLd = (list) => ({ '@type': 'BreadcrumbList', itemListElement: list.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE.origin + '/' + path })) });
export const crumbs = (list) => `<nav class="crumbs mono" aria-label="Migas de pan"><ol>${list.map(([name, path], i) => `<li>${i < list.length - 1 ? `<a href="${path || 'index.html'}">${esc(name)}</a>` : `<span aria-current="page">${esc(name)}</span>`}</li>`).join('')}</ol></nav>`;

// ---------- Página completa ----------
// assets: { css, js, vendor[], fonts[] } con sus direcciones versionadas, las pone build.mjs
export function page({ path, title, desc, body, schema = [], noindex = false, base = '', ogTitle, bodyClass = '' }, assets) {
  const url = SITE.origin + '/' + (path === 'index.html' ? '' : path);
  const ld = { '@context': 'https://schema.org', '@graph': [orgLd(), { '@type': 'WebSite', '@id': SITE.origin + '/#web', url: SITE.origin + '/', name: 'albogred', inLanguage: 'es-ES', publisher: { '@id': SITE.origin + '/#despacho' } }, { '@type': 'WebPage', '@id': url + '#pagina', url, name: title, description: desc, inLanguage: 'es-ES', isPartOf: { '@id': SITE.origin + '/#web' } }, ...schema] };
  const palIds = JSON.stringify(PALETTES.map((p) => p.id));
  // Antes de pintar: paleta elegida (enlace o navegador) y si hay animaciones (sin «reducir movimiento»)
  // y qué animaciones están apagadas (clases no-A01…: ?fx=A01.A02 enciende solo esas y lo guarda en el navegador),
  // si toca la precarga (una vez por visita) y si llega una transición de tinta desde la página anterior
  const fxIds = JSON.stringify(FX.map((f) => f.id));
  const boot = `(function(d){var h=d.documentElement,q=new URLSearchParams(location.search),g=function(k,s){try{return(s||localStorage).getItem(k)}catch(e){return null}},w=function(k,v,s){try{v==null?(s||localStorage).removeItem(k):(s||localStorage).setItem(k,v)}catch(e){}},ids=${palIds},p=q.get('paleta')||g('alb-paleta');if(p&&ids.indexOf(p)>-1)h.setAttribute('data-palette',p);var m=g('alb-motion'),r=q.has('reducido')||(m?m==='reduced':matchMedia('(prefers-reduced-motion: reduce)').matches);h.className+=' js'+(r?' js-reduced':' js-motion');var all=${fxIds},f=q.get('fx'),o=null,c=' ';if(f!==null){var on=f==='todas'?all:f==='ninguna'?[]:f.toUpperCase().split(/[^A-Z0-9]+/);o=all.filter(function(x){return on.indexOf(x)<0});w('alb-fx',JSON.stringify(o))}else{try{o=JSON.parse(g('alb-fx'))}catch(e){}}if(!o||!o.join)o=${JSON.stringify(FX_OFF)};for(var i=0;i<o.length;i++)c+=' no-'+o[i];var ss=sessionStorage,k=g('alb-ink',ss);w('alb-ink',null,ss);if(!r&&o.indexOf('A06')<0&&k&&Date.now()-k.split(',')[2]<9000){c+=' ink-in';h.setAttribute('data-ink',k)}if(!r&&o.indexOf('A08')<0&&!g('alb-pre',ss)&&!k)c+=' pre-on';h.className+=c})(document)`;
  return `<!doctype html>
<html lang="es" data-palette="${SITE.defaultPalette}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="${noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1'}">
<meta name="theme-color" content="#0F1322">
<meta name="format-detection" content="telephone=no">
<meta property="og:type" content="website">
<meta property="og:site_name" content="albogred">
<meta property="og:locale" content="es_ES">
<meta property="og:title" content="${esc(ogTitle || title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE.origin}/assets/og-image.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="albogred · Su consulta legal, en línea y en horas">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(ogTitle || title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${SITE.origin}/assets/og-image.jpg">
<link rel="icon" href="${base}assets/favicon.svg" type="image/svg+xml">
<link rel="icon" href="${base}assets/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="${base}assets/apple-touch-icon.png">
<link rel="manifest" href="${base}site.webmanifest">
${assets.preload.map((f) => `<link rel="preload" href="${base}${f}" as="font" type="font/woff2" crossorigin>`).join('\n')}
<link rel="stylesheet" href="${base}${assets.css}">
<script>${boot}</script>
${assets.vendor.map((v) => `<script defer src="${base}${v}"></script>`).join('\n')}
<script defer src="${base}${assets.js}"></script>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body class="${bodyClass}">
<div class="ink" aria-hidden="true"><i class="ink-a"></i><i class="ink-b"></i><span class="ink-mark">${mark()}</span></div>
${preload()}
${header(path)}
<main id="main">
${body}
</main>
${footer()}
${mbar()}
${drawer()}
${finder()}
${palettePanel()}
<div class="cursor" aria-hidden="true"><div class="cursor-ring"><span class="cursor-label"></span></div><div class="cursor-dot"></div></div>
<div class="toast mono" role="status" aria-live="polite"></div>
</body>
</html>
`;
}
