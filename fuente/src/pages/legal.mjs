// Textos legales (aviso legal y privacidad) y página 404.
// Borrador basado en los textos de la web actual: el despacho debe revisarlo y completar lo marcado como pendiente.
import { SITE } from '../site.mjs';
import { esc, icon, crumbs, crumbsLd, mailText } from '../layout.mjs';

const pend = (t) => `<mark class="pend">pendiente: ${esc(t)}</mark>`;
const draft = `<p class="draft mono" role="note">${icon('bolt')}<span>Borrador basado en los textos de la web actual. El despacho debe revisarlo y completar los datos pendientes antes de publicar.</span></p>`;

const legalPage = ({ path, title, h1, desc, sections, updated = 'diciembre de 2026' }) => ({
  path,
  title: `${title} | albogred`,
  desc,
  bodyClass: 'pg-legal',
  schema: [crumbsLd([['Inicio', ''], [h1, path]])],
  body: `
<section class="page-hero scene" data-scene="paper" aria-labelledby="pgT">
  <div class="wrap legal-w">
    ${crumbs([['Inicio', ''], [h1, path]])}
    <h1 class="h1" id="pgT">${esc(h1)}</h1>
    <p class="mono small">Última actualización: ${updated}</p>
    ${draft}
  </div>
</section>
<section class="legal scene" data-scene="paper" aria-label="${esc(h1)}">
  <div class="wrap legal-w legal-grid">
    <nav class="legal-nav mono" aria-label="Apartados"><ol>${sections.map(([t], i) => `<li><a href="#s${i + 1}">${esc(t)}</a></li>`).join('')}</ol></nav>
    <div class="legal-txt">${sections.map(([t, html], i) => `<section id="s${i + 1}"><h2>${esc(t)}</h2>${html}</section>`).join('')}</div>
  </div>
</section>`,
});

export const avisoLegal = () => legalPage({
  path: 'aviso-legal.html',
  title: 'Aviso legal',
  h1: 'Aviso legal',
  desc: `Aviso legal de albogred: datos del titular, condiciones de uso, propiedad intelectual y responsabilidad del sitio de ${SITE.legalName}.`,
  sections: [
    ['1. Datos identificativos del titular', `<p>En cumplimiento del artículo 10 de la Ley 34/2002, de 11 de julio, de servicios de la sociedad de la información y de comercio electrónico (LSSI-CE), se informa de los datos del titular de este sitio web:</p>
      <dl class="ldata"><div><dt>Titular</dt><dd>${esc(SITE.legalName)}</dd></div><div><dt>Nombre comercial</dt><dd>albogred</dd></div><div><dt>NIF/CIF</dt><dd>${pend('NIF/CIF')}</dd></div><div><dt>Actividad</dt><dd>${esc(SITE.activity)}</dd></div><div><dt>Domicilio profesional</dt><dd>${esc(SITE.locality)} (${esc(SITE.region)}), España ${pend('dirección completa')}</dd></div><div><dt>Correo electrónico</dt><dd><a href="mailto:${SITE.email}">${mailText()}</a></dd></div><div><dt>Colegiación</dt><dd>${esc(SITE.bar)} · número de colegiado ${pend('número')}</dd></div><div><dt>Normas profesionales</dt><dd>Estatuto General de la Abogacía Española y Código Deontológico de la Abogacía Española, disponibles en abogacia.es</dd></div></dl>`],
    ['2. Objeto y ámbito de aplicación', '<p>Este aviso regula el acceso y el uso del sitio web albogred.com, desde el que el despacho informa de sus servicios y presta consultas jurídicas en línea a través del área privada del cliente. Acceder al sitio atribuye la condición de usuario e implica la aceptación de estas condiciones.</p>'],
    ['3. Condiciones de uso', '<p>El usuario se compromete a hacer un uso adecuado y lícito del sitio y de sus contenidos, y a no emplearlos para actividades contrarias a la ley, a la buena fe o al orden público, ni para dañar, inutilizar o sobrecargar el sitio o impedir su normal utilización.</p>'],
    ['4. Naturaleza de la información', '<p>Los contenidos de este sitio tienen carácter informativo y no constituyen asesoramiento jurídico personalizado. La relación profesional solo nace con la aceptación de una consulta o, para la tramitación de un asunto, con la aceptación por escrito de un presupuesto y la firma de la hoja de encargo.</p>'],
    ['5. Propiedad intelectual e industrial', '<p>Los textos, el diseño, el código, los logotipos y demás elementos del sitio son propiedad del despacho o de terceros que han autorizado su uso, y están protegidos por la normativa de propiedad intelectual e industrial. Queda prohibida su reproducción, distribución o transformación sin autorización expresa.</p>'],
    ['6. Exclusión de responsabilidad', '<p>El despacho no garantiza la disponibilidad continua del sitio ni la ausencia de errores, y no responde de los daños que pudieran derivarse de interrupciones, virus o fallos técnicos ajenos a su control, ni del uso que se haga de la información publicada.</p>'],
    ['7. Enlaces a sitios de terceros', '<p>Los enlaces a sitios de terceros se ofrecen solo como referencia. El despacho no controla esos sitios ni responde de sus contenidos o de sus políticas.</p>'],
    ['8. Protección de datos personales', '<p>El tratamiento de los datos personales que se recogen en este sitio se explica en la <a href="privacidad.html">política de privacidad</a>.</p>'],
    ['9. Modificaciones', '<p>El despacho puede modificar en cualquier momento este aviso legal, la configuración del sitio y sus contenidos. Las modificaciones se aplican desde su publicación.</p>'],
    ['10. Legislación aplicable y jurisdicción', `<p>Estas condiciones se rigen por la legislación española. Para cualquier controversia serán competentes los juzgados y tribunales que correspondan conforme a la ley, con preferencia de los de ${esc(SITE.region)} cuando la normativa lo permita y sin perjuicio de los derechos que asisten a los consumidores.</p>`],
  ],
});

export const privacidad = () => legalPage({
  path: 'privacidad.html',
  title: 'Política de privacidad',
  h1: 'Política de privacidad',
  desc: 'Cómo tratamos los datos personales de los formularios de consulta y contratación: responsable, finalidades, base jurídica, conservación y derechos.',
  sections: [
    ['1. Responsable del tratamiento', `<dl class="ldata"><div><dt>Responsable</dt><dd>${esc(SITE.legalName)}</dd></div><div><dt>NIF/CIF</dt><dd>${pend('NIF/CIF')}</dd></div><div><dt>Domicilio profesional</dt><dd>${esc(SITE.locality)} (${esc(SITE.region)}), España</dd></div><div><dt>Contacto de privacidad</dt><dd><a href="mailto:${SITE.email}">${mailText()}</a></dd></div></dl>`],
    ['2. Qué datos tratamos y de dónde proceden', '<p>Los que usted nos facilita en los formularios y en su área privada: datos identificativos y de contacto (nombre y apellidos, email y teléfono), los datos de su caso (relato, materia, fechas y documentación que aporte), los de la cita y el pago y, si contrata la tramitación de un asunto, los necesarios para la hoja de encargo (NIF o DNI y domicilio). El despacho no almacena los datos de su tarjeta: el pago se procesa en la pasarela segura.</p>'],
    ['3. Para qué usamos sus datos y con qué base jurídica', '<ul><li><b>Atender su solicitud o consulta:</b> su consentimiento.</li><li><b>Prestar la consulta, gestionar el pago y, en su caso, el encargo:</b> la ejecución del contrato o de las medidas precontractuales que usted solicita.</li><li><b>Emitir facturas y cumplir obligaciones fiscales y profesionales:</b> obligación legal.</li><li><b>Enviarle comunicaciones informativas, si las acepta:</b> su consentimiento, que puede retirar cuando quiera.</li></ul>'],
    ['4. Secreto profesional y confidencialidad', '<p>Toda la información que nos confíe queda protegida por el secreto profesional de la abogacía desde el primer contacto, además de por la normativa de protección de datos.</p>'],
    ['5. Cuánto tiempo conservamos los datos', `<p>Los de las consultas no contratadas, el tiempo necesario para responderlas y atender posibles reclamaciones. Los de los expedientes y la facturación, durante los plazos que exigen las normas fiscales, mercantiles y profesionales. La consulta se da de baja de su área 96 horas después de resolverse. ${pend('plazos concretos de conservación')}</p>`],
    ['6. A quién comunicamos los datos', `<p>No cedemos sus datos a terceros salvo obligación legal. Acceden a ellos, como encargados del tratamiento y con contrato, los proveedores de alojamiento web, correo electrónico, pasarela de pago y asesoría fiscal y contable. ${pend('nombres de los proveedores')}</p>`],
    ['7. Transferencias internacionales', '<p>No están previstas. Si algún proveedor tratara datos fuera del Espacio Económico Europeo, se haría con las garantías del Reglamento General de Protección de Datos.</p>'],
    ['8. Sus derechos', `<p>Puede ejercer sus derechos de acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad, y retirar su consentimiento, escribiendo a <a href="mailto:${SITE.email}">${mailText()}</a>. Si considera que no se han respetado, puede reclamar ante la Agencia Española de Protección de Datos (<a href="https://www.aepd.es" rel="noopener" target="_blank">www.aepd.es</a>).</p>`],
    ['9. Seguridad de la información', '<p>Aplicamos medidas técnicas y organizativas adecuadas al riesgo: acceso al área privada con código de un solo uso, comunicaciones cifradas y un único canal de comunicación por expediente.</p>'],
    ['10. Menores de edad', '<p>Los formularios están dirigidos a mayores de 14 años. Si es menor, necesita el consentimiento de sus padres o tutores.</p>'],
    ['11. Cookies y almacenamiento local', '<p>Este sitio no usa cookies de analítica ni de publicidad. Guarda en su navegador, sin enviarlas a ningún servidor, solo las preferencias que usted elige (por ejemplo, reducir el movimiento) y la consulta que ha seleccionado mientras navega.</p>'],
    ['12. Modificaciones de esta política', '<p>Podemos actualizar esta política para adaptarla a cambios normativos o del servicio. La versión vigente es siempre la publicada en esta página.</p>'],
  ],
});

export const notFound = () => ({
  path: '404.html',
  title: 'Página no encontrada | albogred',
  desc: 'La página que busca no existe. Busque su caso o vuelva a la tienda de consultas.',
  noindex: true,
  base: '/',
  bodyClass: 'pg-404',
  body: `
<section class="nf scene" data-scene="night" aria-labelledby="pgT">
  <div class="wrap">
    <p class="nf-code mono" aria-hidden="true">404</p>
    <h1 class="h1 split" id="pgT">Esta página no existe.</h1>
    <p class="lede lede-l">Puede que el enlace haya cambiado. Díganos qué le ha pasado y le llevamos a su consulta.</p>
    <div class="nf-a"><button type="button" class="btn btn-cta magnetic" data-finder-open>${icon('search')}Buscar mi caso</button><a class="btn btn-line" href="/consultas.html">Ver las consultas</a><a class="btn btn-line" href="/">Volver al inicio</a></div>
  </div>
</section>`,
});
