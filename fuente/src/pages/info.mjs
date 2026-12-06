// Páginas de información: áreas de práctica, el despacho y contacto.
import { SITE, SERVICES, AREAS, PRINCIPLES, CONTACT_TIPS } from '../site.mjs';
import { esc, icon, mark, finalCta, crumbs, crumbsLd, svcById, mailText } from '../layout.mjs';

export function areas() {
  const body = `
<section class="page-hero scene" data-scene="paper" aria-labelledby="pgT">
  <div class="wrap">
    ${crumbs([['Inicio', ''], ['Áreas de práctica', 'areas.html']])}
    <p class="sec-k mono">Áreas de práctica</p>
    <h1 class="h1 split" id="pgT">Las materias que llevamos, explicadas una a una.</h1>
    <p class="lede lede-l">Derecho civil en toda su amplitud, derecho penal, derecho laboral y administrativo-contencioso. Cada área tiene su consulta en línea por ${SITE.price} € + IVA.</p>
  </div>
</section>
<section class="areas scene" data-scene="paper" aria-label="Materias">
  <div class="wrap areas-grid">
    <nav class="areas-nav mono" aria-label="Índice de materias"><ol>${AREAS.map((a, i) => `<li><a href="#${a.id}" data-spy="${a.id}"><span>0${i + 1}</span>${esc(a.title)}</a></li>`).join('')}</ol></nav>
    <div class="areas-list">${AREAS.map((a, i) => {
    const s = svcById(a.service);
    return `
      <article class="area" id="${a.id}" aria-labelledby="${a.id}T">
        <header class="area-h"><span class="area-n mono">0${i + 1}</span><span class="area-ic">${icon(s.icon)}</span><div><p class="mono area-sub">${esc(a.sub)}</p><h2 class="h2" id="${a.id}T">${esc(a.title)}</h2></div></header>
        <p class="area-intro">${esc(a.intro)}</p>
        <dl class="area-groups">${a.groups.map(([t, d], k) => `<div class="reveal-up" style="--i:${k}"><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>
        <div class="area-a"><button type="button" class="btn btn-ink" data-add="${s.id}">Consultar un asunto de ${esc(a.title.replace('Derecho ', 'derecho ').replace('Jurisdicción', 'la jurisdicción'))}${icon('arrow')}</button><a class="link" href="${s.slug}">${esc(s.product)} · ${SITE.price} € + IVA</a></div>
      </article>`;
  }).join('')}
    </div>
  </div>
</section>
<section class="ask scene" data-scene="night" aria-labelledby="askT">
  <div class="wrap ask-grid">
    <h2 class="h2 split" id="askT">¿Necesita saber si su asunto tiene recorrido?</h2>
    <div class="ask-a"><a class="btn btn-cta magnetic" href="consultas.html#solicitud">Solicitar una consulta en línea${icon('arrow')}</a><a class="btn btn-line" href="consultas.html#opciones">Ver tipos de consulta</a></div>
  </div>
</section>`;
  return {
    path: 'areas.html',
    title: 'Áreas de práctica: civil, penal, laboral y administrativo | albogred',
    desc: 'Derecho civil en toda su amplitud, penal, laboral y administrativo-contencioso. Detalle de las materias que lleva el despacho, con consulta en línea por 70 € + IVA.',
    body,
    bodyClass: 'pg-areas',
    schema: [crumbsLd([['Inicio', ''], ['Áreas de práctica', 'areas.html']])],
  };
}

export function despacho() {
  const body = `
<section class="page-hero page-hero-night scene" data-scene="night" aria-labelledby="pgT">
  <div class="wrap">
    ${crumbs([['Inicio', ''], ['El despacho', 'despacho.html']])}
    <p class="sec-k mono">El despacho</p>
    <h1 class="h1 split" id="pgT">Un despacho generalista con trato directo.</h1>
    <p class="lede lede-l">${SITE.years} años de experiencia jurídica en derecho civil, penal, laboral y administrativo. Un abogado de referencia por asunto, honorarios por escrito y una plataforma para que su consulta no dependa de un horario de oficina.</p>
    <div class="desp-mark" aria-hidden="true">${mark()}</div>
  </div>
</section>
<section class="story scene" data-scene="paper" aria-labelledby="stT">
  <div class="wrap story-grid">
    <div><p class="sec-k mono">Cómo entendemos la abogacía</p><h2 class="h2 split" id="stT">Los principios que sostienen cada expediente.</h2></div>
    <div class="story-txt">
      <p>Cada expediente lo lleva un abogado de referencia, que es su único interlocutor de principio a fin. Contesta su abogado, no una centralita.</p>
      <p>${esc(SITE.legalName)} es un despacho de ${esc(SITE.locality)} (${esc(SITE.region)}), colegiado en el ${esc(SITE.bar)}, que atiende sus consultas íntegramente en línea desde albogred.</p>
      <blockquote class="quote"><p>«Un cliente informado toma mejores decisiones.»</p><cite class="mono">albogred</cite></blockquote>
    </div>
  </div>
  <div class="wrap princ-grid princ-grid-l">${PRINCIPLES.map((p, i) => `<article class="princ reveal-up" style="--i:${i}"><span class="mono princ-n">0${i + 1}</span><h3>${esc(p.t)}</h3><p>${esc(p.d)}</p></article>`).join('')}</div>
</section>
<section class="trust scene" data-scene="paper" aria-labelledby="matT">
  <div class="wrap">
    <div class="sec-head sec-head-row"><h2 class="h2 split" id="matT">Las materias que trabaja el despacho.</h2><a class="link link-arrow" href="areas.html">Ver áreas de práctica${icon('arrow')}</a></div>
    <div class="mat-grid">${SERVICES.map((s, i) => `<a class="mat reveal-up" href="${s.slug}" style="--i:${i}" data-cursor="Ver ficha"><span class="mat-ic">${icon(s.icon)}</span><b>${esc(s.short)}</b><span>${esc(s.tagline)}</span><span class="mono mat-p">${SITE.price} € + IVA</span></a>`).join('')}</div>
  </div>
</section>
${finalCta({ title: '¿Necesita saber si su asunto tiene recorrido?' })}`;
  return {
    path: 'despacho.html',
    title: 'El despacho: 30 años de trato directo | albogred',
    desc: 'Un despacho generalista con trato directo: un abogado de referencia por asunto, honorarios por escrito y consultas íntegramente en línea. 30 años de experiencia.',
    body,
    bodyClass: 'pg-despacho',
    schema: [crumbsLd([['Inicio', ''], ['El despacho', 'despacho.html']])],
  };
}

export function contacto() {
  const body = `
<section class="page-hero scene" data-scene="paper" aria-labelledby="pgT">
  <div class="wrap">
    ${crumbs([['Inicio', ''], ['Contacto', 'contacto.html']])}
    <p class="sec-k mono">Contacto</p>
    <h1 class="h1 split" id="pgT">Cuéntenos su caso.</h1>
    <p class="lede lede-l">¿No sabe qué consulta le corresponde o tiene dudas antes de solicitar? Escríbanos y le indicamos la materia y el honorario. Atención íntegramente en línea.</p>
  </div>
</section>
<section class="contact scene" data-scene="paper" aria-label="Formulario de consulta">
  <div class="wrap contact-grid">
    <form class="form card-form" data-form="contacto" action="mailto:${SITE.email}" method="post" enctype="text/plain" novalidate>
      <p class="mono form-k">Formulario de consulta</p>
      <input type="hidden" name="subject" value="[albogred] Consulta desde contacto">
      <label class="hp" aria-hidden="true">No rellenar <input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off"></label>
      <div class="field"><label for="ctNom">Nombre y apellidos</label><input id="ctNom" name="nombre" autocomplete="name" required></div>
      <div class="field-row"><div class="field"><label for="ctTel">Teléfono</label><input id="ctTel" name="telefono" type="tel" inputmode="tel" autocomplete="tel" required></div><div class="field"><label for="ctEm">Email</label><input id="ctEm" name="email" type="email" autocomplete="email" required></div></div>
      <div class="field"><label for="ctMat">Materia</label><select id="ctMat" name="materia" required><option value="">Seleccione una materia</option><option>Derecho civil</option><option>Derecho penal</option><option>Derecho laboral</option><option>Derecho Administrativo y Jurisdicción contencioso-administrativa</option><option>No lo sé</option></select></div>
      <div class="field"><label for="ctMsg">Consulta</label><textarea id="ctMsg" name="consulta" rows="6" required></textarea></div>
      <p class="urgent small">${icon('bolt')}<span>Si su asunto tiene un plazo corto (un despido, una notificación administrativa o una citación judicial), indíquelo en el primer mensaje.</span></p>
      <label class="check"><input type="checkbox" name="consentimiento" value="Acepto" required><span>Autorizo al despacho a tratar mis datos con la única finalidad de responder a esta consulta. <a href="privacidad.html">Política de privacidad</a>.</span></label>
      <p class="form-err" role="alert" hidden></p>
      <button type="submit" class="btn btn-cta magnetic">Enviar la consulta${icon('arrow')}</button>
    </form>
    <aside class="contact-side">
      <dl class="cdata">
        <div><dt class="mono">Correo</dt><dd><a href="mailto:${SITE.email}">${mailText()}</a></dd></div>
        <div><dt class="mono">Plazos en horario de atención</dt><dd>${esc(SITE.attention)}</dd></div>
        <div><dt class="mono">Atención</dt><dd>Íntegramente en línea, desde su área privada</dd></div>
        <div><dt class="mono">Instagram</dt><dd><a href="${SITE.instagram}" rel="noopener" target="_blank">${SITE.igHandle}</a></dd></div>
      </dl>
      <div class="tips"><h2 class="h3">Qué nos ayuda a estudiar su caso.</h2>${CONTACT_TIPS.map((t, i) => `<article class="tip reveal-up" style="--i:${i}"><span class="mono">0${i + 1}</span><h3>${esc(t.t)}</h3><p>${esc(t.d)}</p></article>`).join('')}</div>
    </aside>
  </div>
</section>`;
  return {
    path: 'contacto.html',
    title: 'Contacto: escríbanos antes de solicitar | albogred',
    desc: 'Cuéntenos su caso por escrito: le indicamos qué consulta le corresponde y el honorario antes de solicitar. Atención íntegramente en línea.',
    body,
    bodyClass: 'pg-contacto',
    schema: [crumbsLd([['Inicio', ''], ['Contacto', 'contacto.html']]), { '@type': 'ContactPage', url: SITE.origin + '/contacto.html', name: 'Contacto' }],
  };
}
