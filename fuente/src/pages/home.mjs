// Portada (index.html): la tienda de consultas contada como un recorrido.
import { SITE, SERVICES, STEPS, FEATURES, FAQ, REVIEWS, PRINCIPLES, PRICE } from '../site.mjs';
import { esc, icon, mark, serviceCard, faqList, finalCta, faqLd, serviceLd } from '../layout.mjs';

const ticks = () => {
  let s = '';
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    const long = i % 10 === 0;
    const r1 = long ? 84 : 89;
    const x1 = 100 + Math.sin(a) * r1; const y1 = 100 - Math.cos(a) * r1;
    const x2 = 100 + Math.sin(a) * 94; const y2 = 100 - Math.cos(a) * 94;
    s += `<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}"${long ? ' class="lg"' : ''}/>`;
  }
  return s;
};

export const stepIcon = ['user', 'doc', 'check', 'chat', 'lock', 'card', 'doc', 'invoice'];

// A10 · Sellos con física (sin el efecto, una fila de sellos quietos). Decorativos: lo que dicen ya está en la página
const STAMPS = [
  { big: `${SITE.price} €`, small: '+ IVA', ring: 'PRECIO CERRADO · SIN SORPRESAS · ', tone: 'a', d: 150 },
  { big: '2 h', small: 'de chat', ring: 'RESPUESTA EN HORAS · CHAT CON SU ABOGADO · ', tone: 'b', d: 132 },
  { big: icon('doc'), small: 'por escrito', ring: 'INFORME EN SU ÁREA PRIVADA · ', tone: 'i', d: 124 },
  { big: `${SITE.years}`, small: 'años', ring: 'DESPACHO GENERALISTA · TRATO DIRECTO · ', tone: 'a', d: 138 },
  { big: icon('lock'), small: 'secreto', ring: 'SECRETO PROFESIONAL · DESDE EL PRIMER CONTACTO · ', tone: 'b', d: 128 },
  { big: '0 €', small: 'si no se acepta', ring: 'SOLO PAGA SI ACEPTAMOS SU CONSULTA · ', tone: 'i', d: 142 },
  { big: '100 %', small: 'en línea', ring: 'SIN CITAS · SIN DESPLAZAMIENTOS · ', tone: 'a', d: 120 },
];
const stampsTray = () => `<div class="stamps" data-stamps aria-hidden="true">${STAMPS.map((s, i) => `<span class="stamp-ph tone-${s.tone}" style="--d:${s.d}px;--r:${[-8, 6, -4, 9, -10, 4, -6][i]}deg"><svg viewBox="0 0 120 120"><defs><path id="stR${i}" d="M60 60m-47 0a47 47 0 1 1 94 0a47 47 0 1 1-94 0"/></defs><circle cx="60" cy="60" r="57" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="60" cy="60" r="38.5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2 3"/><text font-size="8.6" letter-spacing="1.1" fill="currentColor" textLength="290"><textPath href="#stR${i}">${s.ring}</textPath></text></svg><b>${s.big}</b><small class="mono">${s.small}</small></span>`).join('')}<p class="stamps-hint mono">Cójalos y láncelos</p></div>`;

export const stepsTrack = (id = 'pasos', anchors = false) => `<section class="steps scene" data-scene="paper" id="${id}" aria-labelledby="${id}T">
  <div class="steps-pin">
    <div class="wrap steps-head">
      <div><p class="sec-k mono">Cómo funciona</p><h2 class="h2 split" id="${id}T">Ocho pasos, siempre a la vista.</h2></div>
      <div class="steps-meta">
        <p class="lede">Su consulta avanza como un pedido: sabe en qué fase está, qué falta y cuánto queda.</p>
        <div class="steps-clock" aria-hidden="true"><span class="mono">Plazos que corren</span><b class="mono" data-steps-clock>0 h</b><span class="mono" data-steps-name>01 · Alta</span></div>
      </div>
    </div>
    <div class="steps-view">
      <div class="steps-rail" aria-hidden="true"><i data-steps-bar></i></div>
      <ol class="steps-track">${STEPS.map((s, i) => `
        <li class="step${s.clock ? ' step-clock' : ''}"${anchors ? ` id="paso-${['alta', 'solicitud', 'aceptacion', 'intercambio', 'cierre', 'pago', 'informe', 'factura'][i]}"` : ''} style="--i:${i}">
          <div class="step-top"><span class="step-n mono">${String(s.n).padStart(2, '0')}</span><span class="step-tag mono">${esc(s.tag)}</span></div>
          <span class="step-ic">${icon(stepIcon[i])}</span>
          <h3 class="step-t">${esc(s.name)}</h3>
          <p class="step-d">${esc(s.text)}</p>
        </li>`).join('')}
      </ol>
    </div>
    <p class="wrap steps-note mono">${icon('clock')}Los plazos solo cuentan en horario de atención: ${esc(SITE.attention.toLowerCase())}. Nunca en festivos ni fines de semana.</p>
  </div>
</section>`;

export function home() {
  const body = `
<section class="hero scene" data-scene="night" id="inicio" aria-labelledby="heroT">
  <canvas class="hero-gl" aria-hidden="true"></canvas>
  <div class="hero-veil" aria-hidden="true"></div>
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <p class="eyebrow mono"><span class="live-dot" aria-hidden="true"></span><span data-open-status>Despacho en línea · ${SITE.years} años de experiencia</span></p>
      <h1 class="hero-t" id="heroT"><span class="ht-l">Su consulta legal,</span> <span class="ht-l">en línea y <em class="ht-em">en horas.</em></span></h1>
      <p class="hero-lede">Cuéntenos su caso por escrito y sígalo desde su área privada. Desde que el despacho acepta su consulta, <b>2 horas</b> de chat e intercambio de documentos y <b>2 horas</b> más para el informe: todo en línea y con el honorario a la vista.</p>
      <form class="qfind" role="search" action="consultas.html" data-qfind>
        <label class="sr-only" for="qfind">¿Qué le ha pasado?</label>
        <div class="qfind-in">${icon('search')}<input id="qfind" name="caso" type="text" placeholder="¿Qué le ha pasado? Despido, herencia, multa…" autocomplete="off" enterkeyhint="search"><button class="btn btn-cta" type="submit">Buscar</button></div>
        <div class="qfind-out" data-qfind-out aria-live="polite"></div>
        <p class="qfind-chips"><span class="mono">Pruebe:</span>${['Me han despedido', 'Herencia sin repartir', 'Multa de tráfico', 'Alcoholemia'].map((q) => `<button type="button" data-q="${q}">${q}</button>`).join('')}</p>
      </form>
      <div class="hero-ctas"><a class="btn btn-cta btn-xl magnetic" href="#catalogo" data-cursor="Elegir">Ver las consultas${icon('arrow')}</a><a class="btn btn-line" href="area-cliente.html">${icon('user')}Acceder a mi área privada</a></div>
    </div>
    <div class="hero-stage" aria-hidden="true">
      <div class="stage-rig">
        <div class="dial">
          <svg class="dial-ticks" viewBox="0 0 200 200">${ticks()}</svg>
          <div class="dial-arc"></div>
          <div class="dial-hand"></div>
          <div class="dial-c"><span class="mono">Chat abierto</span><b class="mono" data-countdown="7200">2:00:00</b><span class="mono">de horario de atención</span></div>
        </div>
        <div class="fc fc-chat">
          <div class="fc-h mono">${icon('chat')}Chat con el despacho<span class="fc-live">En línea</span></div>
          <p class="bub bub-l">Hoy me han dado la carta de despido. ¿Qué hago?</p>
          <p class="bub bub-r">Tiene 20 días hábiles para impugnarlo. Súbanos la carta y sus nóminas.</p>
          <p class="bub bub-l bub-file">${icon('doc')}carta-despido.pdf</p>
          <p class="bub bub-r bub-typing"><i></i><i></i><i></i></p>
        </div>
        <div class="fc fc-report">
          <div class="fc-h mono">${icon('doc')}Informe · PDF</div>
          <p class="rep-t">Valoración</p><span class="skel"></span><span class="skel s2"></span><span class="skel s3"></span>
          <p class="rep-t">Siguientes pasos</p><span class="skel s4"></span><span class="skel s5"></span>
          <span class="rep-stamp mono">Entregado</span>
        </div>
        <div class="fc fc-bill">
          <div class="fc-h mono">${icon('invoice')}Factura</div>
          <dl><div><dt>Honorario</dt><dd>${PRICE.fmt(PRICE.base)}</dd></div><div><dt>IVA ${SITE.vat} %</dt><dd>${PRICE.fmt(PRICE.vat)}</dd></div><div class="tot"><dt>Total</dt><dd>${PRICE.fmt(PRICE.total)}</dd></div></dl>
        </div>
        <div class="fc fc-price"><b>${SITE.price}<span>€</span></b><small class="mono">+ IVA · por consulta</small></div>
      </div>
    </div>
  </div>
  <div class="wrap hero-foot">
    <ul class="hero-proof mono"><li>${icon('check')}Honorario a la vista antes de abonar</li><li>${icon('check')}Chat en 2 horas máximo</li><li>${icon('check')}Informe en 2 horas desde el pago</li><li>${icon('check')}Secreto profesional desde el primer minuto</li></ul>
    <a class="scroll-cue mono" href="#catalogo"><i aria-hidden="true"></i>Bajar</a>
  </div>
</section>

<div class="marquee scene" data-scene="paper" aria-hidden="true"><div class="mq-track">${[0, 1].map(() => `<p>${['Despidos', 'Herencias', 'Divorcios', 'Multas y sanciones', 'Alcoholemia', 'Desahucios', 'Contratos', 'Custodia', 'Finiquitos', 'Recursos', 'Denuncias', 'Responsabilidad patrimonial'].map((w) => `<span>${w}</span>`).join('<i>✦</i>')}<i>✦</i></p>`).join('')}</div></div>

<section class="shop scene" data-scene="paper" id="catalogo" aria-labelledby="shopT">
  <div class="wrap">
    <div class="sec-head">
      <p class="sec-k mono">01 — La tienda de consultas</p>
      <h2 class="h2 split" id="shopT">Elija la materia de su consulta.</h2>
      <p class="lede">Cuatro consultas y un mismo honorario: <b>${SITE.price} € + IVA</b>. Incluyen el estudio de la documentación que nos remita y un informe por escrito con la valoración y los siguientes pasos.</p>
    </div>
    <div class="shop-grid">${SERVICES.map((s, i) => serviceCard(s, { i })).join('')}</div>
    <div class="shop-help">
      <div class="help-card reveal-up"><span class="help-ic">${icon('search')}</span><div><h3>¿No sabe en qué materia encaja su caso?</h3><p>Escríbalo con sus palabras y le decimos qué consulta le corresponde. Si prefiere, escríbanos antes de solicitar.</p></div><div class="help-a"><button type="button" class="btn btn-ink" data-finder-open>Buscar mi caso</button><a class="link" href="contacto.html">Escribir antes de solicitar</a></div></div>
      <div class="help-card reveal-up" style="--i:1"><span class="help-ic">${icon('user')}</span><div><h3>¿Ya tiene una consulta abierta?</h3><p>Entre con su email y un código de un solo uso para seguirla.</p></div><div class="help-a"><a class="btn btn-ink" href="area-cliente.html">Acceder a mi área privada</a></div></div>
    </div>
  </div>
</section>

<section class="manifesto scene" data-scene="night" id="por-que" aria-labelledby="manT">
  <div class="man-pin">
    <div class="wrap">
      <p class="sec-k mono">02 — Por qué aquí</p>
      <h2 class="man-t" id="manT" data-words>Una consulta legal no debería ser un misterio. <span class="pill" aria-hidden="true">${icon('clock')}</span> Saber de antemano cuánto cuesta, con quién habla y qué va a recibir. <span class="pill pill-price" aria-hidden="true">${SITE.price} €</span> Sin salir de casa.</h2>
    </div>
  </div>
  <div class="wrap feat-grid">${FEATURES.map((f, i) => `<article class="feat reveal-up" style="--i:${i}"><span class="feat-n mono">0${i + 1}</span><span class="feat-ic">${icon(['card', 'chat', 'doc', 'invoice'][i])}</span><h3>${esc(f.t)}</h3><p>${esc(f.d)}</p></article>`).join('')}</div>
  <div class="wrap man-foot"><a class="btn btn-line" href="consultas.html#opciones">Ver todas las consultas${icon('arrow')}</a></div>
</section>

<section class="scale scene" data-scene="night" id="balanza" aria-labelledby="scaleT">
  <div class="scale-pin">
    <canvas class="scale-gl" aria-hidden="true"></canvas>
    <div class="scale-tags" aria-hidden="true">${['Su problema', 'Estudio', 'Chat 2 h', 'Informe', 'Siguientes pasos'].map((t, i) => `<span class="scale-tag mono${i ? '' : ' is-b'}" data-tag="${i}">${t}</span>`).join('')}<i class="scale-ring"></i></div>
    <div class="wrap scale-ui">
      <div class="scale-top">
        <p class="eyebrow mono"><span class="dot"></span>Su caso, en la balanza</p>
        <h2 class="h2 scale-t" id="scaleT">Usted pone el problema. <em>Nosotros, el peso que lo equilibra.</em></h2>
      </div>
      <div class="scale-bottom">
        <ol class="scale-weights mono">
          <li><b>01</b>Estudio de su caso</li>
          <li><b>02</b>2 h de chat con el letrado</li>
          <li><b>03</b>Informe por escrito</li>
          <li><b>04</b>Siguientes pasos</li>
        </ol>
        <div class="scale-meter"><span class="mono">Equilibrio</span><b data-scale-pct>100 %</b><p class="scale-done">Su caso, resuelto por escrito.</p></div>
      </div>
    </div>
  </div>
</section>

${stepsTrack('pasos')}

<section class="portal scene" data-scene="night" id="area-privada" aria-labelledby="portalT">
  <div class="wrap portal-grid">
    <div class="portal-copy">
      <p class="sec-k mono">03 — Su área privada</p>
      <h2 class="h2 split" id="portalT">Gestione su consulta desde su área de cliente mientras esté activa.</h2>
      <p class="lede">Se entra con su correo y un código de un solo uso: no necesita contraseña.</p>
      <ul class="ticks">
        <li>${icon('doc')}Solicite su consulta y aporte su documentación</li>
        <li>${icon('chat')}Converse con el despacho por chat</li>
        <li>${icon('card')}Abone los honorarios en la pasarela segura</li>
        <li>${icon('invoice')}Descargue su informe y su factura</li>
      </ul>
      <p class="portal-note mono">Resuelta la consulta, sigue en su área 96 horas para descargar lo que necesite.</p>
      <a class="btn btn-cta magnetic" href="area-cliente.html" data-cursor="Entrar">Entrar en mi área${icon('arrow')}</a>
    </div>
    <div class="phone" aria-hidden="true">
      <div class="phone-in">
        <div class="ph-bar mono"><span>9:41</span><span>albogred</span></div>
        <div class="ph-screen ph-login on" data-ph="login">
          ${mark('ph-mark')}
          <p class="ph-t">Acceso con su email</p>
          <div class="ph-field mono"><span data-ph-type data-text="maria.r@correo.es"></span><i class="caret"></i></div>
          <span class="ph-btn">Recibir el código de acceso</span>
          <div class="ph-code mono">${'<i></i>'.repeat(6)}</div>
          <p class="ph-help">Caduca en dos minutos · Sin contraseña</p>
        </div>
        <div class="ph-screen ph-dash" data-ph="dash">
          <p class="ph-k mono">Consulta laboral · Ref. ALB-0412</p>
          <ol class="ph-phases">${['Solicitud', 'Aceptación', 'Intercambio por chat', 'Cierre', 'Pago', 'Informe', 'Factura'].map((p, i) => `<li data-i="${i}"><i></i><span>${p}</span></li>`).join('')}</ol>
          <div class="ph-file mono">${icon('doc')}informe-consulta.pdf<b>Descargar</b></div>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="trust scene" data-scene="paper" id="despacho" aria-labelledby="trustT">
  <div class="wrap">
    <div class="sec-head">
      <p class="sec-k mono">04 — Quién responde</p>
      <h2 class="h2 split" id="trustT">Un despacho generalista con ${SITE.years} años de experiencia.</h2>
      <p class="lede">Derecho civil, penal, laboral y administrativo, con trato directo y honorarios claros. Contesta su abogado, no una centralita.</p>
    </div>
    <dl class="stats">
      <div class="stat reveal-up"><dt class="mono">Años de experiencia</dt><dd><span class="odo mono" data-odo="${SITE.years}">${SITE.years}</span></dd></div>
      <div class="stat reveal-up" style="--i:1"><dt class="mono">Horas de chat</dt><dd><span class="odo mono" data-odo="2">2</span><small>h</small></dd></div>
      <div class="stat reveal-up" style="--i:2"><dt class="mono">Horas para el informe</dt><dd><span class="odo mono" data-odo="2">2</span><small>h</small></dd></div>
      <div class="stat reveal-up" style="--i:3"><dt class="mono">Horas para descargar</dt><dd><span class="odo mono" data-odo="96">96</span><small>h</small></dd></div>
    </dl>
    ${stampsTray()}
    <div class="princ-grid">${PRINCIPLES.map((p, i) => `<article class="princ reveal-up" style="--i:${i}"><h3>${esc(p.t)}</h3><p>${esc(p.d)}</p></article>`).join('')}</div>
    <a class="link link-arrow" href="despacho.html">Conocer el despacho${icon('arrow')}</a>
  </div>
</section>

<section class="ring scene" data-scene="night" id="casos" aria-labelledby="ringT">
  <div class="wrap ring-head">
    <p class="sec-k mono">Casos frecuentes · ${SERVICES.reduce((n, s) => n + s.cases.length, 0)}</p>
    <h2 class="h2 split" id="ringT">¿Se reconoce en alguno? <em>Gire el anillo y elija.</em></h2>
    <p class="lede">Lo que más nos llega cada semana. Todos se resuelven con una consulta de ${SITE.price} € + IVA y un informe por escrito.</p>
  </div>
  <div class="ring-stage" data-ring>
    <ul class="ring-list">${SERVICES.flatMap((s) => s.cases.map(([t, d]) => ({ s, t, d }))).map(({ s, t, d }, i) => `<li class="ring-card" style="--k:${i}"><a href="${s.slug}" data-cursor="Ver consulta"><span class="ring-top"><span class="ring-ic">${icon(s.icon)}</span><span class="mono">${s.code} · ${esc(s.short.split(/,| y /)[0])}</span></span><b>${esc(t)}</b><small>${esc(d)}</small><span class="ring-go mono">Consulta de ${esc(s.short.split(/,| y /)[0].toLowerCase())} · ${SITE.price} €${icon('arrow')}</span></a></li>`).join('')}</ul>
  </div>
  <p class="ring-hint mono" aria-hidden="true"><span>Arrastre para girar</span><span>Pulse una tarjeta para ver su consulta</span></p>
</section>

<section class="reviews scene" data-scene="paper" id="opiniones" aria-labelledby="revT">
  <div class="wrap">
    <div class="sec-head sec-head-row"><h2 class="h2 split" id="revT">Lo que más valoran quienes ya nos han confiado su caso.</h2><p class="mono sec-note">Por confidencialidad mostramos solo iniciales y el tipo de asunto.</p></div>
    <div class="rev-grid">${REVIEWS.map((r, i) => `<figure class="rev reveal-up" style="--i:${i}"><span class="rev-q" aria-hidden="true">“</span><blockquote><p>${esc(r.text)}</p></blockquote><figcaption><b>${esc(r.who)}</b><span class="mono">${esc(r.what)}</span></figcaption></figure>`).join('')}</div>
  </div>
</section>

<section class="faq-sec scene" data-scene="paper" id="preguntas" aria-labelledby="faqT">
  <div class="wrap faq-grid">
    <div class="faq-side"><p class="sec-k mono">05 — Dudas</p><h2 class="h2 split" id="faqT">Lo que suele preguntarse antes de dar el paso.</h2><p class="lede">¿Otra duda? Escríbanos antes de solicitar: le contestamos sin compromiso.</p><a class="btn btn-ink" href="contacto.html">Escribir al despacho</a></div>
    ${faqList(FAQ)}
  </div>
</section>

${finalCta()}`;
  return {
    path: 'index.html',
    title: 'Consultas legales en línea por 70 € + IVA | albogred',
    ogTitle: 'albogred · Su consulta legal, en línea y en horas',
    desc: 'Consultas jurídicas en línea por 70 € + IVA: civil, penal, laboral o administrativo. Cuéntenos su caso y reciba un informe por escrito en horas.',
    body,
    bodyClass: 'pg-home',
    schema: [faqLd(FAQ), { '@type': 'ItemList', name: 'Consultas en línea', itemListElement: SERVICES.map((s, i) => ({ '@type': 'ListItem', position: i + 1, item: serviceLd(s) })) }],
  };
}
