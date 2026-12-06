// Área de cliente (area-cliente.html) y acceso del despacho (despacho-documentos.html).
// La lógica real (códigos de un solo uso, chat, documentos, pagos, informes y facturas) es la aplicación a medida
// de la fase siguiente. Mientras tanto, estas páginas conservan la entrada y enseñan cómo será la experiencia en
// modo demostración: no envían ni guardan nada fuera del navegador.
import { SITE, PHASES, STEPS, SCOPE, SERVICES, PRICE } from '../site.mjs';
import { esc, icon, mark, crumbs, crumbsLd } from '../layout.mjs';

const demoFlag = `<p class="demo-flag mono" role="note">${icon('bolt')}<span>Vista de demostración. El acceso real se conectará con la aplicación del despacho; aquí no se envía ni se guarda nada.</span></p>`;

const login = (who) => `
  <form class="app-step" data-portal-step="email" novalidate>
    <h2 class="h3">${who === 'office' ? 'Acceso del despacho' : 'Acceso con su email'}</h2>
    <p>Escriba su email y le enviamos un código de un solo uso. No necesita contraseña: caduca en dos minutos.</p>
    <div class="field"><label for="${who}Email">Email</label><input id="${who}Email" name="email" type="email" autocomplete="email" required placeholder="${who === 'office' ? 'correo del despacho' : 'nombre@correo.es'}"><p class="co-err" role="alert" hidden>Revise el email.</p></div>
    <button type="submit" class="btn btn-cta btn-block" disabled data-js-enable>Recibir el código de acceso${icon('arrow')}</button>
    <p class="small">Se envía al email que indique aquí; no llega ni por SMS ni por WhatsApp. Si no lo ve en unos minutos, revise la carpeta de spam.</p>
  </form>
  <form class="app-step" data-portal-step="code" hidden novalidate>
    <h2 class="h3">Escriba su código</h2>
    <p>Lo hemos enviado a <b data-portal-email></b>. Caduca en <b class="mono" data-portal-ttl>2:00</b>.</p>
    <div class="otp" role="group" aria-label="Código de acceso de 6 cifras">${[1, 2, 3, 4, 5, 6].map((n) => `<input inputmode="numeric" maxlength="1" autocomplete="${n === 1 ? 'one-time-code' : 'off'}" aria-label="Cifra ${n}">`).join('')}</div>
    <p class="small mono" data-portal-hint>Demostración: sirve cualquier código de 6 cifras.</p>
    <div class="app-a"><button type="submit" class="btn btn-cta">Entrar${icon('arrow')}</button><button type="button" class="link" data-portal-back>Cambiar de email</button></div>
  </form>`;

// Las siete fases en tarjetas. Con el efecto A12 se convierten en un pasillo 3D que se recorre con el scroll
const corridor = () => `
<section class="corr scene" data-scene="night" id="fases" aria-labelledby="fasesT">
  <div class="corr-stage" data-corr>
    <div class="wrap corr-head">
      <p class="sec-k mono">Su consulta, fase por fase</p>
      <h2 class="h2" id="fasesT">De la solicitud a la factura, en siete fases.</h2>
    </div>
    <div class="corr-view">
      <ol class="corr-list wrap">${STEPS.slice(1).map((st, i) => `<li class="corr-p"><p class="corr-n">${String(i + 1).padStart(2, '0')}</p><p class="corr-tag mono">${esc(st.tag)}</p><h3 class="corr-t">${esc(st.name)}</h3><p class="corr-d">${esc(st.text)}</p></li>`).join('')}</ol>
    </div>
    <p class="corr-hud mono" aria-hidden="true"><span data-corr-n>01</span><i><b data-corr-bar></b></i><span>${String(STEPS.length - 1).padStart(2, '0')}</span></p>
  </div>
</section>`;

export function areaCliente() {
  const s = SERVICES[2];
  const body = `
<section class="page-hero page-hero-night scene" data-scene="night" aria-labelledby="pgT">
  <div class="wrap">
    ${crumbs([['Inicio', ''], ['Área de cliente', 'area-cliente.html']])}
    <p class="sec-k mono">Área privada del cliente</p>
    <h1 class="h1 split" id="pgT">Su consulta, sus honorarios y sus documentos, en un solo lugar.</h1>
    <p class="lede lede-l">Solicite su consulta, converse con el despacho, aporte su documentación, abone los honorarios y descargue su informe y su factura. Se entra con su correo y un código de un solo uso.</p>
  </div>
</section>
<section class="app scene" data-scene="paper" id="acceso" aria-label="Acceso al área privada">
  <div class="wrap app-grid">
    <div class="app-card" data-portal="client">
      ${demoFlag}
      ${login('client')}
      <div class="app-step dash" data-portal-step="dash" hidden tabindex="-1">
        <header class="dash-h"><div><p class="mono">Consulta en línea · Ref. DEMO-0412</p><p class="dash-t">${esc(s.product)}</p><p class="small" data-portal-who></p></div><button type="button" class="btn btn-ghost btn-s" data-portal-out>Cerrar sesión</button></header>
        <ol class="dash-phases" aria-label="Fases de su consulta">${PHASES.map((p, i) => `<li data-i="${i}" class="${i < 2 ? 'done' : i === 2 ? 'now' : ''}"><i>${i < 2 ? icon('check') : i + 1}</i><span>${p}</span><small class="mono">${i < 2 ? 'Hecho' : i === 2 ? 'En curso' : 'Pendiente'}</small></li>`).join('')}</ol>
        <div class="dash-grid">
          <div class="dash-panel dash-chat">
            <p class="dash-k mono">${icon('chat')}Intercambio por chat<span class="mono" data-chat-clock>1:42:10</span></p>
            <p class="small">El contador solo avanza en horario de atención: ${esc(SITE.attention.toLowerCase())}, nunca en festivos.</p>
            <div class="chat-log" data-chat-log>
              <p class="bub bub-r">Buenos días. Hemos aceptado su consulta. ¿Puede subir la carta de despido y sus tres últimas nóminas?</p>
              <p class="bub bub-l">Ya las subo. La carta me la dieron el lunes.</p>
            </div>
            <form class="chat-in" data-chat-form><label class="sr-only" for="chatMsg">Mensaje</label><input id="chatMsg" placeholder="Escriba al despacho…" autocomplete="off"><button type="submit" class="btn btn-cta btn-s">Enviar</button></form>
          </div>
          <div class="dash-panel">
            <p class="dash-k mono">${icon('upload')}Documentación</p>
            <label class="drop"><input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp,.heic" data-drop><span>${icon('upload')}<b>Arrastre aquí sus archivos o pulse para elegirlos</b><small class="mono">PDF, JPG, PNG, WEBP o HEIC</small></span></label>
            <ul class="files mono" data-files><li class="empty">Todavía no ha subido documentación.</li></ul>
            <div class="field"><label for="dashNote">Nota para el despacho (opcional)</label><textarea id="dashNote" rows="2"></textarea></div>
          </div>
          <div class="dash-panel">
            <p class="dash-k mono">${icon('card')}Pago<span class="mono">Pendiente</span></p>
            <dl class="co-bill"><div><dt>Consulta jurídica en línea</dt><dd class="mono">${PRICE.fmt(PRICE.base)}</dd></div><div><dt>IVA (${SITE.vat} %)</dt><dd class="mono">${PRICE.fmt(PRICE.vat)}</dd></div><div class="tot"><dt>Total</dt><dd class="mono">${PRICE.fmt(PRICE.total)}</dd></div></dl>
            <button type="button" class="btn btn-ink btn-block" data-demo-note="El pago se activa cuando el despacho cierra el intercambio. En la demostración no se cobra nada.">Abonar la consulta y pasar al pago seguro</button>
          </div>
          <div class="dash-panel">
            <p class="dash-k mono">${icon('doc')}Informe<span class="mono">--:--:--</span></p>
            <p class="small">Su informe en PDF estará aquí como máximo dos horas después del pago verificado. También se lo enviamos por correo.</p>
            <p class="dash-k mono">${icon('invoice')}Factura<span class="mono">Pendiente</span></p>
            <p class="small">Se emite con el IVA aplicable al confirmar el pago.</p>
          </div>
        </div>
      </div>
    </div>
    <aside class="app-side">
      <p class="sec-k mono">Su consulta, fase por fase</p>
      <ol class="phase-list">${PHASES.map((p, i) => `<li class="reveal-up" style="--i:${i}"><span class="mono">${String(i + 1).padStart(2, '0')}</span>${esc(p)}</li>`).join('')}</ol>
      <p class="app-96">${icon('clock')}<span>Cuando el despacho da por resuelta su consulta, sigue en su área <b>96 horas</b> para descargar lo que necesite. Pasado ese plazo, se da de baja automáticamente.</span></p>
      <div class="scope"><p class="scope-h mono">${icon('scale')}Antes de empezar</p><ul>${SCOPE.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>
    </aside>
  </div>
</section>${corridor()}
<section class="encargo scene" data-scene="paper" id="encargo" aria-labelledby="encT">
  <div class="wrap encargo-grid">
    <div><p class="sec-k mono">Contratación del asunto</p><h2 class="h2 split" id="encT">¿Quiere que llevemos su asunto?</h2><p class="lede">Preparamos la hoja de encargo en PDF para que la firme. Hasta su firma, ni la plataforma ni el despacho asumen los plazos del asunto: vigílelos o avísenos de los que corren.</p></div>
    <form class="form card-form" data-demo-form novalidate>
      ${demoFlag}
      <p class="mono form-k">Letrado que asumiría el asunto · datos del cliente</p>
      <div class="field-row"><div class="field"><label for="enNom">Nombre y apellidos</label><input id="enNom" autocomplete="name"></div><div class="field"><label for="enNif">NIF / DNI</label><input id="enNif" autocomplete="off"></div></div>
      <div class="field-row"><div class="field"><label for="enTel">Teléfono</label><input id="enTel" type="tel" autocomplete="tel"></div><div class="field"><label for="enEm">Email</label><input id="enEm" type="email" autocomplete="email"></div></div>
      <div class="field"><label for="enDom">Domicilio</label><input id="enDom" autocomplete="street-address"></div>
      <div class="field-row"><div class="field"><label for="enMat">Materia del asunto</label><select id="enMat"><option value="">Seleccione</option>${SERVICES.map((x) => `<option>${esc(x.short)}</option>`).join('')}</select></div><div class="field"><label for="enCol">Colegio profesional donde radica el asunto</label><input id="enCol" placeholder="Ej.: Badajoz"></div></div>
      <fieldset class="field"><legend>Tipo de actuación</legend><div class="seg"><label><input type="radio" name="enTipo" checked><span>Judicial</span></label><label><input type="radio" name="enTipo"><span>Extrajudicial</span></label></div></fieldset>
      <div class="field"><label for="enObj">Objeto del encargo</label><textarea id="enObj" rows="3"></textarea></div>
      <fieldset class="field"><legend>Cómo desea firmar</legend><div class="seg"><label><input type="radio" name="enFirma" checked><span>Con mi certificado electrónico</span></label><label><input type="radio" name="enFirma"><span>Firma manuscrita ante el letrado</span></label></div></fieldset>
      <button type="submit" class="btn btn-ink" disabled data-js-enable>Solicitar la contratación y preparar la hoja en PDF</button>
    </form>
  </div>
</section>`;
  return {
    path: 'area-cliente.html',
    title: 'Área privada del cliente | albogred',
    desc: 'Su área privada de albogred: entre con su email y un código de un solo uso para seguir su consulta, hablar con el despacho, pagar y descargar su informe.',
    body,
    bodyClass: 'pg-portal',
    schema: [crumbsLd([['Inicio', ''], ['Área de cliente', 'area-cliente.html']])],
  };
}

export function despachoDocs() {
  const body = `
<section class="page-hero page-hero-night scene" data-scene="night" aria-labelledby="pgT">
  <div class="wrap">
    <p class="sec-k mono">Área reservada del despacho</p>
    <h1 class="h1 split" id="pgT">La documentación de los clientes, lista para dar de alta cada asunto.</h1>
    <p class="lede lede-l">Solicitudes de consulta recibidas y documentación remitida por los clientes, lista para descargar. Acceso solo para el despacho.</p>
  </div>
</section>
<section class="app scene" data-scene="paper" aria-label="Acceso del despacho">
  <div class="wrap app-grid">
    <div class="app-card" data-portal="office">
      ${demoFlag}
      ${login('office')}
      <div class="app-step dash" data-portal-step="dash" hidden tabindex="-1">
        <header class="dash-h"><div><p class="mono">CRM · Clientes</p><p class="dash-t">Sus clientes, etapa por etapa.</p></div><button type="button" class="btn btn-ghost btn-s" data-portal-out>Cerrar sesión</button></header>
        <div class="crm">${PHASES.map((p) => `<div class="crm-col"><p class="mono">${esc(p)}<b>0</b></p><p class="crm-empty">Sin consultas</p></div>`).join('')}</div>
        <p class="small">Todavía no hay clientes con consulta. · <span class="mono">Consultas eliminadas: 0</span></p>
      </div>
    </div>
    <aside class="app-side">
      <p class="sec-k mono">Qué hace el despacho aquí</p>
      <ul class="ticks"><li>${icon('check')}Ve las solicitudes y las acepta o las descarta</li><li>${icon('chat')}Abre y cierra el chat de cada consulta</li><li>${icon('card')}Comprueba los pagos</li><li>${icon('doc')}Publica los informes y envía las facturas</li><li>${icon('lock')}Cierra las consultas resueltas</li></ul>
    </aside>
  </div>
</section>`;
  return {
    path: 'despacho-documentos.html',
    title: 'Área del despacho | albogred',
    desc: 'Área reservada del despacho: solicitudes de consulta recibidas y documentación remitida por los clientes.',
    body,
    noindex: true,
    bodyClass: 'pg-office',
  };
}

export { mark };
