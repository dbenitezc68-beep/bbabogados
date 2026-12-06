// La tienda: consultas.html (catálogo, solicitud, pago, devoluciones y contratación) y una ficha por consulta.
import { SITE, SERVICES, SCOPE, PRICE, FAQ } from '../site.mjs';
import { esc, icon, serviceCard, checkout, faqList, finalCta, crumbs, crumbsLd, serviceLd, svcById } from '../layout.mjs';
import { stepsTrack } from './home.mjs';

const facts = () => `<ul class="facts mono">
  <li>${icon('card')}<span><b>${SITE.price} € + IVA</b> por consulta</span></li>
  <li>${icon('chat')}<span><b>2 h</b> de chat con el letrado</span></li>
  <li>${icon('doc')}<span><b>2 h</b> para su informe</span></li>
  <li>${icon('shield')}<span>Solo paga <b>si se acepta</b></span></li>
</ul>`;

const PROBLEMS = [
  ['Despido', 'despido'], ['Herencia', 'herencia'], ['Divorcio', 'divorcio'], ['Multa', 'multa'], ['Alcoholemia', 'alcoholemia'],
  ['Alquiler o desahucio', 'desahucio'], ['Me deben dinero', 'me deben'], ['Denuncia', 'denuncia'], ['Finiquito', 'finiquito'], ['Licencia', 'licencia'],
];

export function consultas() {
  const body = `
<section class="page-hero scene" data-scene="paper" aria-labelledby="pgT">
  <div class="wrap">
    ${crumbs([['Inicio', ''], ['Consultas', 'consultas.html']])}
    <p class="sec-k mono">La tienda de consultas</p>
    <h1 class="h1 split" id="pgT">Solicite su consulta por escrito.</h1>
    <p class="lede lede-l">Elija la materia, cuéntenos su caso y reciba un informe por escrito en su área privada. Cada consulta se corresponde con una materia del despacho y todas tienen el mismo honorario.</p>
    ${facts()}
  </div>
</section>

<section class="shop shop-full scene" data-scene="paper" id="catalogo" aria-labelledby="catT">
  <div class="wrap" id="opciones">
    <div class="filter" data-filter>
      <h2 class="h3" id="catT">Materias de consulta</h2>
      <div class="filter-in">${icon('search')}<label class="sr-only" for="filterQ">Filtrar por su problema</label><input id="filterQ" type="search" placeholder="Filtrar por su problema: despido, herencia, multa…" autocomplete="off" data-filter-q></div>
      <div class="chips" role="group" aria-label="Problemas frecuentes"><button type="button" class="chip on" data-filter-k="">Todas</button>${PROBLEMS.map(([l, k]) => `<button type="button" class="chip" data-filter-k="${k}">${l}</button>`).join('')}</div>
      <p class="filter-out mono" data-filter-out aria-live="polite">4 consultas · ${SITE.price} € + IVA cada una</p>
    </div>
    <div class="shop-grid shop-grid-full">${SERVICES.map((s, i) => serviceCard(s, { i }).replace('<article class="svc', `<article id="${s.id}" class="svc`)).join('')}</div>
  </div>
</section>

<section class="prepay scene" data-scene="night" id="antes-de-pagar" aria-labelledby="preT">
  <div class="wrap prepay-grid">
    <div><p class="sec-k mono">Antes de ningún pago</p><h2 class="h2 split" id="preT">Su consulta se revisa antes de cualquier cobro.</h2></div>
    <ol class="prepay-list">
      <li class="reveal-up"><b>Usted solicita</b><span>Sin pago y sin plazo: relata su caso cuando quiera.</span></li>
      <li class="reveal-up" style="--i:1"><b>El despacho acepta o descarta</b><span>Si la descarta, no se le cobra nada.</span></li>
      <li class="reveal-up" style="--i:2"><b>Solo entonces paga</b><span>Al cerrar el chat y antes de recibir el informe, en la pasarela segura.</span></li>
    </ol>
  </div>
</section>

${stepsTrack('fases', true)}

<section class="order scene" data-scene="paper" id="solicitud" aria-labelledby="solT">
  <div class="wrap order-grid">
    <div class="order-side">
      <p class="sec-k mono">Solicitud de consulta</p>
      <h2 class="h2 split" id="solT">Cuéntenos su caso por escrito.</h2>
      <p class="lede">La solicitud se atiende por orden de llegada. Respondemos en un máximo de 2 horas de horario del despacho.</p>
      <div class="scope">
        <p class="scope-h mono">${icon('scale')}Alcance de la consulta</p>
        <ul>${SCOPE.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      </div>
    </div>
    <div class="order-box">${checkout('coPage')}</div>
  </div>
</section>

<section class="pay scene" data-scene="paper" id="pago" aria-labelledby="payT">
  <div class="wrap pay-grid">
    <div class="pay-card reveal-up">
      <p class="sec-k mono">Pago anticipado</p>
      <h2 class="h3" id="payT">Abone su consulta tras recibir nuestra valoración.</h2>
      <p>Cuando el despacho acepta su solicitud y cierra el intercambio por chat, el pago se activa en su área privada. Se abona en la pasarela segura, dentro de las dos horas de horario de atención siguientes al cierre, y antes de que se redacte su informe.</p>
      <dl class="co-bill"><div><dt>Honorario</dt><dd class="mono">${PRICE.fmt(PRICE.base)}</dd></div><div><dt>IVA (${SITE.vat} %)</dt><dd class="mono">${PRICE.fmt(PRICE.vat)}</dd></div><div class="tot"><dt>Total</dt><dd class="mono">${PRICE.fmt(PRICE.total)}</dd></div></dl>
      <p class="mono small">${icon('lock')}El despacho no almacena los datos de su tarjeta.</p>
      <a class="btn btn-ink" href="area-cliente.html">Ir a mi área para pagar</a>
    </div>
    <div class="pay-card reveal-up" style="--i:1" id="contratacion">
      <p class="sec-k mono">Contratación del asunto</p>
      <h2 class="h3">De la consulta a la tramitación de su caso.</h2>
      <p>Si después de la consulta quiere que llevemos su asunto, se contrata aparte: preparamos la hoja de encargo en PDF con el objeto, el tipo de actuación (judicial o extrajudicial) y los honorarios, y la firma con su certificado electrónico o de forma manuscrita ante el letrado.</p>
      <p>Los honorarios se dan siempre por escrito y antes de actuar: en la mayoría de procedimientos, con presupuesto cerrado y pago fraccionado en los asuntos largos.</p>
      <a class="btn btn-ink" href="area-cliente.html?app_encargo=1#encargo">Contratar la tramitación desde mi área privada</a>
    </div>
  </div>
</section>

<section class="refund scene" data-scene="paper" id="devoluciones" aria-labelledby="refT">
  <div class="wrap refund-grid">
    <div><p class="sec-k mono">Pasarela de devolución</p><h2 class="h3" id="refT">Devolución de importes ya abonados.</h2><p>Si hubo un error en el cobro, un cobro duplicado o el servicio abonado no pudo prestarse, solicite la devolución. Se hace al mismo medio de pago.</p></div>
    <form class="form card-form" data-form="devolucion" action="mailto:${SITE.email}" method="post" enctype="text/plain" novalidate>
      <input type="hidden" name="subject" value="[albogred] Solicitud de devolución">
      <label class="hp" aria-hidden="true">No rellenar <input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off"></label>
      <div class="field-row"><div class="field"><label for="rfRef">Referencia del pago o de la consulta</label><input id="rfRef" name="referencia" required></div><div class="field"><label for="rfImp">Importe abonado</label><input id="rfImp" name="importe" inputmode="decimal" required placeholder="${PRICE.fmt(PRICE.total)}"></div></div>
      <div class="field-row"><div class="field"><label for="rfNom">Nombre y apellidos</label><input id="rfNom" name="nombre" autocomplete="name" required></div><div class="field"><label for="rfEm">Email</label><input id="rfEm" name="email" type="email" autocomplete="email" required></div></div>
      <div class="field"><label for="rfMot">Motivo</label><select id="rfMot" name="motivo" required><option value="">Seleccione un motivo</option><option>Error en el cobro</option><option>Cobro duplicado</option><option>Servicio abonado no cubierto por operativa: carga de trabajo, falta de disponibilidad o límites de la plataforma</option><option>Otro</option></select></div>
      <div class="field"><label for="rfDet">Detalle de lo ocurrido</label><textarea id="rfDet" name="detalle" rows="4" required></textarea></div>
      <label class="check"><input type="checkbox" name="consentimiento" value="Acepto" required><span>Autorizo al despacho a tratar mis datos para gestionar esta devolución. <a href="privacidad.html">Política de privacidad</a>.</span></label>
      <p class="form-err" role="alert" hidden></p>
      <button type="submit" class="btn btn-ink">Solicitar la devolución</button>
    </form>
  </div>
</section>

<section class="faq-sec scene" data-scene="paper" aria-labelledby="faq2T">
  <div class="wrap faq-grid">
    <div class="faq-side"><p class="sec-k mono">Dudas</p><h2 class="h2 split" id="faq2T">Antes de solicitar.</h2></div>
    ${faqList([FAQ[1], FAQ[2], FAQ[4], FAQ[0]], 'faq2')}
  </div>
</section>

${finalCta()}`;
  return {
    path: 'consultas.html',
    title: 'Solicitar consulta legal en línea · 70 € + IVA | albogred',
    desc: 'Elija su consulta (civil, penal, laboral o administrativo), cuéntenos su caso y reciba un informe por escrito en horas. Solo paga si el despacho acepta su consulta.',
    body,
    bodyClass: 'pg-shop',
    schema: [crumbsLd([['Inicio', ''], ['Consultas', 'consultas.html']]), ...SERVICES.map(serviceLd)],
  };
}

export function product(s) {
  const others = SERVICES.filter((o) => o.id !== s.id);
  const body = `
<section class="pd scene" data-scene="paper" aria-labelledby="pdT">
  <div class="wrap">
    ${crumbs([['Inicio', ''], ['Consultas', 'consultas.html'], [s.short, s.slug]])}
    <div class="pd-grid">
      <div class="pd-main">
        <p class="sec-k mono"><span class="pd-ic">${icon(s.icon)}</span>${s.code} · Consulta en línea</p>
        <h1 class="h1 split" id="pdT">${esc(s.product)} en línea</h1>
        <p class="pd-tag">${esc(s.tagline)}</p>
        <p class="lede lede-l">${esc(s.long)}</p>
        ${s.urgent ? `<p class="urgent">${icon('bolt')}<span>${esc(s.urgent)}</span></p>` : ''}
        <ul class="tags" aria-label="Asuntos que cubre">${s.topics.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      </div>
      <aside class="buy" aria-label="Contratar la consulta">
        <div class="buy-in">
          <p class="buy-k mono">Honorario de la consulta</p>
          <p class="buy-price"><b>${SITE.price}</b><span>€</span><small>+ IVA</small></p>
          <p class="buy-tot mono">${PRICE.fmt(PRICE.total)} con IVA (${SITE.vat} %)</p>
          <ul class="buy-list">
            <li>${icon('doc')}Estudio de la documentación que nos remita</li>
            <li>${icon('chat')}2 h de chat con el letrado</li>
            <li>${icon('doc')}Informe por escrito en 2 h desde el pago</li>
            <li>${icon('invoice')}Factura con IVA al momento</li>
          </ul>
          <button type="button" class="btn btn-cta btn-block magnetic" data-add="${s.id}" data-cursor="Añadir">Solicitar esta consulta${icon('arrow')}</button>
          <p class="buy-free">${icon('shield')}Hoy no paga nada: solo si el despacho acepta su consulta.</p>
          <a class="link" href="contacto.html">¿Dudas? Escribir antes de solicitar</a>
        </div>
      </aside>
    </div>
  </div>
</section>

<section class="cases scene" data-scene="paper" aria-labelledby="casT">
  <div class="wrap">
    <div class="sec-head"><p class="sec-k mono">Casos que vemos a menudo</p><h2 class="h2 split" id="casT">¿Le suena alguno?</h2></div>
    <div class="case-grid">${s.cases.map(([t, d], i) => `<article class="case reveal-up" style="--i:${i}"><span class="case-n mono">0${i + 1}</span><h3>${esc(t)}</h3><p>${esc(d)}</p><button type="button" class="link link-arrow" data-add="${s.id}">Consultarlo${icon('arrow')}</button></article>`).join('')}</div>
  </div>
</section>

<section class="incl scene" data-scene="night" aria-labelledby="incT">
  <div class="wrap incl-grid">
    <div><p class="sec-k mono">Qué incluye</p><h2 class="h2 split" id="incT">Un diagnóstico claro, por escrito y en horas.</h2></div>
    <div class="incl-cols">
      <div class="incl-col reveal-up"><p class="mono incl-h">Incluye</p><ul class="ticks"><li>${icon('check')}Estudio de su relato y de la documentación</li><li>${icon('check')}Chat privado con el letrado durante 2 horas de atención</li><li>${icon('check')}Informe en PDF con la valoración y los siguientes pasos</li><li>${icon('check')}Factura con el IVA aplicable</li><li>${icon('check')}Acceso a su área 96 horas tras el cierre</li></ul></div>
      <div class="incl-col reveal-up" style="--i:1"><p class="mono incl-h">No incluye</p><ul class="ticks ticks-no"><li>${icon('close')}La ejecución del procedimiento</li><li>${icon('close')}Cálculos concretos, como la cuantía de una indemnización o una liquidación</li><li>${icon('close')}La garantía de un resultado</li></ul><p class="small">Si quiere que llevemos su asunto, se contrata aparte con <a href="consultas.html#contratacion">hoja de encargo</a>.</p></div>
    </div>
  </div>
</section>

<section class="more scene" data-scene="paper" aria-labelledby="morT">
  <div class="wrap">
    <div class="sec-head sec-head-row"><h2 class="h2 split" id="morT">Otras consultas.</h2><a class="link link-arrow" href="consultas.html#catalogo">Ver la tienda completa${icon('arrow')}</a></div>
    <div class="shop-grid shop-grid-3">${others.map((o, i) => serviceCard(o, { i })).join('')}</div>
  </div>
</section>

${finalCta()}`;
  return {
    path: s.slug,
    title: `${s.product} en línea · ${SITE.price} € + IVA | albogred`,
    desc: `${s.product} en línea: ${s.tagline.toLowerCase()}. Informe por escrito en horas por ${SITE.price} € + IVA, y solo paga si se acepta.`,
    body,
    bodyClass: 'pg-product',
    schema: [crumbsLd([['Inicio', ''], ['Consultas', 'consultas.html'], [s.short, s.slug]]), serviceLd(s)],
  };
}

export const products = () => SERVICES.map(product);
export { svcById };
