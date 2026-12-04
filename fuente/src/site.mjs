// Datos de la web de albogred: marca, contacto, consultas, pasos, preguntas y paletas.
// Todo lo que aparece en varias páginas sale de aquí. Si cambia un dato (un precio, un correo, un horario),
// se cambia en este archivo y se vuelve a construir (node fuente/tools/build.mjs).

export const SITE = {
  origin: 'https://www.albogred.com',
  // Dominios donde la web ya es la definitiva: allí no se muestra el selector de paletas
  prodHosts: ['albogred.com', 'www.albogred.com'],
  brand: 'albogred',
  legalName: 'Benitez-Cano Abogados',
  activity: 'Asesoramiento jurídico y representación procesal',
  locality: 'Almendralejo',
  region: 'Badajoz',
  postal: '06200',
  country: 'ES',
  bar: 'Ilustre Colegio de Abogados de Badajoz',
  years: 30,
  email: 'albogredconsultas@albogred.com',
  instagram: 'https://www.instagram.com/albogred/',
  igHandle: '@albogred',
  // Horario en el que corren los plazos (chat, pago e informe)
  attention: 'Lunes a viernes, de 10:00 a 14:00 y de 18:00 a 20:30',
  attentionShort: 'L–V · 10:00–14:00 y 18:00–20:30',
  attentionSpec: [['10:00', '14:00'], ['18:00', '20:30']],
  price: 70,
  vat: 21,
  // Clave de Web3Forms del despacho (https://web3forms.com, gratuita, ligada a su correo). Vacía = los formularios
  // no envían nada: avisan de que el envío está pendiente de conectar y ofrecen mandarlo por correo.
  web3formsKey: '',
  // Paleta por defecto mientras el despacho decide (se cambia aquí y se reconstruye)
  defaultPalette: 'toga',
  credit: { name: 'INTEREMPREX', url: 'https://www.interemprex.com' },
};

const eur = (n) => n.toFixed(2).replace('.', ',') + ' €';
export const PRICE = {
  base: SITE.price,
  vat: Math.round(SITE.price * SITE.vat) / 100,
  get total() { return this.base + this.vat; },
  fmt: eur,
};

// ---------- Consultas (la «tienda») ----------
// Las cuatro materias de la web actual, con el mismo honorario. «topics» y «keywords» salen de las páginas de
// áreas y consultas; las palabras clave alimentan el buscador de casos («¿Qué le ha pasado?»).
export const SERVICES = [
  {
    id: 'civil',
    slug: 'consulta-civil.html',
    code: 'C-01',
    name: 'Derecho Civil, familia y sucesiones',
    short: 'Civil, familia y sucesiones',
    product: 'Consulta de Derecho Civil',
    tagline: 'Familia, herencias, contratos e inmobiliario',
    desc: 'Divorcios y custodia, herencias y particiones, contratos y reclamaciones de cantidad, arrendamientos, desahucios y compraventas.',
    long: 'La materia más amplia del despacho y la que más asuntos ocupa: familia y sucesiones, contratos, reclamaciones de cantidad, arrendamientos y desahucios e inmobiliario, incluidas las compraventas.',
    topics: ['Divorcios y separaciones', 'Custodia y pensiones', 'Herencias y particiones', 'Legítimas', 'Contratos', 'Reclamaciones de cantidad', 'Arrendamientos y desahucios', 'Compraventas', 'Medidas de apoyo'],
    cases: [
      ['Me divorcio o me separo', 'Mutuo acuerdo o contencioso, convenio regulador, uso de la vivienda.'],
      ['Una herencia sin repartir', 'Aceptación o renuncia, partición entre herederos, legítimas y testamentos.'],
      ['Mi inquilino no paga', 'Reclamación de rentas, desahucio por impago y fianza.'],
      ['Me deben dinero', 'Reclamación de cantidad, contratos incumplidos y compraventas.'],
    ],
    keywords: ['divorcio', 'divorciar', 'separacion', 'separar', 'custodia', 'guarda', 'pension', 'alimentos', 'convenio regulador', 'regimen de visitas', 'herencia', 'heredar', 'heredero', 'testamento', 'legitima', 'particion', 'sucesion', 'donacion', 'contrato', 'alquiler', 'arrendamiento', 'inquilino', 'casero', 'arrendador', 'desahucio', 'fianza', 'compraventa', 'comprar casa', 'vender casa', 'vivienda', 'piso', 'inmobiliaria', 'deuda', 'me deben', 'impago', 'reclamacion de cantidad', 'factura impagada', 'vecino', 'comunidad de propietarios', 'obras', 'humedades', 'tutela', 'curatela', 'incapacitacion', 'medidas de apoyo', 'pareja de hecho', 'hijos', 'familia', 'responsabilidad civil', 'indemnizacion por danos', 'seguro'],
    icon: 'civil',
  },
  {
    id: 'penal',
    slug: 'consulta-penal.html',
    code: 'C-02',
    name: 'Derecho Penal',
    short: 'Penal',
    product: 'Consulta de Derecho Penal',
    tagline: 'Defensa y acusación en todas las fases',
    desc: 'Denuncia, instrucción y juicio oral, delitos de tráfico y alcoholemia, medidas cautelares, recursos y ejecución de la pena.',
    long: 'Defensa y acusación en todas las fases del procedimiento penal: denuncia, instrucción, juicio oral, recursos y ejecución de la pena.',
    topics: ['Denuncias', 'Detención e instrucción', 'Juicio oral', 'Acusación particular', 'Delitos económicos', 'Tráfico y alcoholemia', 'Violencia de género', 'Medidas cautelares', 'Recursos y ejecución'],
    cases: [
      ['Me han citado como investigado', 'Qué significa la citación, qué decir y qué no antes de declarar.'],
      ['Quiero denunciar', 'Denuncia o querella, acusación particular y pruebas que conviene guardar.'],
      ['Alcoholemia o delito de tráfico', 'Juicio rápido, conformidad y retirada del permiso de conducir.'],
      ['Tengo un juicio penal pendiente', 'Estrategia de defensa, recursos y ejecución de la pena.'],
    ],
    keywords: ['denuncia', 'denunciar', 'denunciado', 'querella', 'detenido', 'detencion', 'citacion', 'citado', 'investigado', 'imputado', 'juicio rapido', 'juicio penal', 'delito', 'robo', 'hurto', 'estafa', 'apropiacion', 'alcoholemia', 'alcohol', 'trafico', 'carne de conducir', 'permiso de conducir', 'conducir sin', 'violencia', 'violencia de genero', 'amenazas', 'lesiones', 'agresion', 'pelea', 'orden de alejamiento', 'antecedentes penales', 'condena', 'prision', 'carcel', 'libertad condicional', 'acoso', 'injurias', 'calumnias', 'okupa', 'okupacion', 'drogas'],
    icon: 'penal',
  },
  {
    id: 'laboral',
    slug: 'consulta-laboral.html',
    code: 'C-03',
    name: 'Derecho Laboral',
    short: 'Laboral',
    product: 'Consulta de Derecho Laboral',
    tagline: 'Despidos y reclamación de cantidades',
    desc: 'Despidos procedentes, improcedentes y nulos, reclamación de salarios y finiquitos, diferencias salariales e impugnación de sanciones.',
    long: 'Despidos, reclamación de cantidades, finiquitos y conflictos entre trabajador y empresa: qué derechos le asisten y qué podemos reclamar.',
    urgent: 'Si le han despedido, tiene 20 días hábiles para impugnar el despido. No lo deje para el final.',
    topics: ['Despidos', 'Despidos objetivos y colectivos', 'Salarios y horas extra', 'Finiquitos', 'Indemnizaciones', 'Modificación de condiciones', 'Jornada y excedencias', 'Conciliación y demanda', 'Sanciones'],
    cases: [
      ['Me han despedido', 'Procedente, improcedente o nulo: qué indemnización le corresponde y cómo impugnarlo.'],
      ['No me pagan lo que me deben', 'Salarios, horas extra, complementos y finiquitos.'],
      ['Me han sancionado', 'Impugnación de sanciones y modificaciones de condiciones.'],
      ['Quiero reducir jornada', 'Reducciones, excedencias y permisos.'],
    ],
    keywords: ['despido', 'despedido', 'despedir', 'carta de despido', 'finiquito', 'indemnizacion', 'nomina', 'salario', 'sueldo', 'horas extra', 'empresa', 'jefe', 'trabajo', 'trabajador', 'contrato de trabajo', 'contrato temporal', 'baja', 'incapacidad', 'ere', 'erte', 'sancion laboral', 'amonestacion', 'jornada', 'reduccion de jornada', 'excedencia', 'vacaciones', 'paro', 'acoso laboral', 'smac', 'conciliacion', 'convenio colectivo', 'antiguedad', 'traslado', 'autonomo', 'falso autonomo', 'seguridad social'],
    icon: 'laboral',
  },
  {
    id: 'administrativo',
    slug: 'consulta-administrativo.html',
    code: 'C-04',
    name: 'Administrativo y contencioso-administrativo',
    short: 'Administrativo y contencioso',
    product: 'Consulta de Derecho Administrativo',
    tagline: 'Sanciones, recursos y responsabilidad',
    desc: 'Impugnación de actos y sanciones, recursos de reposición y alzada, responsabilidad patrimonial y vía contencioso-administrativa.',
    long: 'Recursos frente a la Administración, sanciones y multas, responsabilidad patrimonial y vía contencioso-administrativa.',
    topics: ['Multas y sanciones', 'Recursos de reposición y alzada', 'Silencio administrativo', 'Licencias', 'Responsabilidad patrimonial', 'Función pública', 'Contencioso-administrativo', 'Medidas cautelares'],
    cases: [
      ['Me han puesto una multa', 'Sanciones de tráfico, municipales o de otras administraciones: alegaciones y recursos.'],
      ['La Administración no me contesta', 'Silencio administrativo, plazos y vía previa.'],
      ['Me han denegado una licencia', 'Licencias, autorizaciones y recurso contencioso.'],
      ['Me he caído en la calle', 'Responsabilidad patrimonial por el mal funcionamiento de un servicio público.'],
    ],
    keywords: ['multa', 'multa de trafico', 'multa de aparcamiento', 'sancion de trafico', 'perdida de puntos', 'multa del ayuntamiento', 'sancion', 'sancionado','expediente sancionador', 'alegaciones', 'ayuntamiento', 'administracion', 'junta', 'ministerio', 'dgt', 'recurso', 'recurrir', 'alzada', 'reposicion', 'silencio administrativo', 'licencia', 'licencia de obras', 'autorizacion', 'permiso de obra', 'responsabilidad patrimonial', 'caida en la calle', 'acera', 'hospital publico', 'funcionario', 'oposicion', 'oposiciones', 'interino', 'contencioso', 'notificacion', 'subvencion', 'ayuda publica', 'expropiacion', 'urbanismo'],
    icon: 'administrativo',
  },
];

// ---------- Los ocho pasos ----------
export const STEPS = [
  { n: 1, name: 'Alta en su área privada', tag: 'Con su email', text: 'Escriba su correo y le enviamos un código de un solo uso que caduca en dos minutos: no necesita contraseña.', clock: 0 },
  { n: 2, name: 'Solicitud', tag: 'Sin plazo', text: 'Relate su caso en el formulario, sin prisa. Al enviarlo recibe una referencia y un correo de confirmación.', clock: 0 },
  { n: 3, name: 'Aceptación', tag: 'Sin plazo', text: 'El despacho estudia su solicitud y la acepta o la descarta antes de cualquier cobro. Si la descarta, no se le cobra nada.', clock: 0 },
  { n: 4, name: 'Intercambio por chat', tag: '2 horas', text: 'Chat privado con el letrado y una zona para su documentación, durante dos horas de horario de atención.', clock: 2 },
  { n: 5, name: 'Cierre del intercambio', tag: 'Solo lectura', text: 'El letrado cierra el chat: queda en solo lectura y deja de admitir archivos.', clock: 0 },
  { n: 6, name: 'Pago', tag: 'Pasarela segura', text: 'Abone la consulta en la pasarela segura, dentro de las dos horas de atención siguientes al cierre del chat.', clock: 0 },
  { n: 7, name: 'Informe', tag: '2 horas', text: 'Su informe en PDF, con la valoración y los siguientes pasos, en su área privada como máximo dos horas después del pago.', clock: 2 },
  { n: 8, name: 'Factura', tag: 'Con IVA', text: 'Emitimos su factura con el IVA aplicable al confirmar el pago. Le llega por correo y queda en su área.', clock: 0 },
];

// Las siete fases que se ven dentro del área privada (el alta es la puerta de entrada)
export const PHASES = ['Solicitud', 'Aceptación', 'Intercambio por chat', 'Cierre del intercambio', 'Pago', 'Informe', 'Factura'];

// ---------- Por qué aquí ----------
export const FEATURES = [
  { t: 'Precio claro', d: 'El honorario se ve antes de empezar, con el IVA indicado aparte. Se abona después de que el despacho acepte su solicitud.' },
  { t: 'Chat con el despacho', d: 'Aceptada la consulta, se abre un chat en su área privada para aclarar el caso y enviar la documentación que le pidamos.' },
  { t: 'Informe por escrito', d: 'Un informe en PDF con la valoración y los siguientes pasos, para leerlo y descargarlo cuando quiera.' },
  { t: 'Factura al momento', d: 'Su factura, con el IVA aplicable, en cuanto el pago queda confirmado. Se la enviamos por correo.' },
];

// ---------- Preguntas frecuentes ----------
export const FAQ = [
  ['¿Cuánto tarda en resolverse una consulta?', 'En horas, desde que el despacho la acepta: dos horas de chat e intercambio de documentos y dos horas más, desde el pago, para el informe. La solicitud y la aceptación no tienen plazo. Los plazos solo corren en horario de atención (lunes a viernes, de 10:00 a 14:00 y de 18:00 a 20:30), nunca en festivos ni fines de semana.'],
  ['¿Cómo se contrata y se paga la consulta?', 'Nos cuenta su caso por escrito y le respondemos con la valoración y los honorarios. Solo paga si el despacho acepta su consulta: se abona en la pasarela segura al cerrar el chat y antes de recibir el informe.'],
  ['¿Cómo se calculan los honorarios?', 'La consulta tiene un honorario fijo de 70 € más IVA, sea cual sea la materia. Si después quiere que llevemos su asunto, los honorarios se dan siempre por escrito y antes de actuar: en la mayoría de procedimientos, con presupuesto cerrado y pago fraccionado en los asuntos largos.'],
  ['¿Cómo se atiende la consulta?', 'Íntegramente en línea, desde su área privada, en siete fases: solicitud, aceptación, intercambio por chat, cierre, pago, informe y factura.'],
  ['¿La consulta incluye llevar mi asunto?', 'No. La consulta es un diagnóstico inicial con un informe por escrito y no comprende la ejecución del procedimiento. Si después quiere que llevemos su asunto, se contrata aparte, con una hoja de encargo.'],
  ['¿Cuánto tiempo tendré acceso a mi consulta?', 'Mientras esté activa. Cuando el despacho la da por resuelta, sigue en su área 96 horas para que descargue el informe y la factura; después se da de baja automáticamente.'],
  ['¿Cuánto puede tardar mi procedimiento?', 'Depende del juzgado y de su carga de trabajo. En la valoración le damos un calendario orientativo y le avisamos de los plazos que debe vigilar.'],
  ['¿Es confidencial lo que cuento?', 'Sí. Todo lo que comparta queda protegido por el secreto profesional desde el primer contacto.'],
];

// ---------- Opiniones (tal como aparecen en la web actual: solo iniciales y tipo de asunto) ----------
export const REVIEWS = [
  { who: 'M. R.', what: 'Sucesión y partición de herencia', text: 'Me explicaron la herencia paso a paso y en un lenguaje que entendía.' },
  { who: 'J. L.', what: 'Despido improcedente', text: 'Mi despido se resolvió en conciliación con una indemnización mejor de la que esperaba.' },
  { who: 'C. S.', what: 'Sanción administrativa', text: 'Recurrimos una sanción administrativa que parecía perdida y nos la anularon.' },
];

// ---------- El despacho ----------
export const PRINCIPLES = [
  { t: 'Rigor documental', d: 'Cada valoración se apoya en los documentos de su caso. Lo que no está acreditado se lo decimos, para que sepa qué conviene conseguir.' },
  { t: 'Claridad al explicar', d: 'Sin tecnicismos innecesarios: qué opciones tiene, qué riesgos asume y qué plazos debe vigilar, por escrito.' },
  { t: 'Cercanía real', d: 'Un abogado de referencia por asunto, que es su único interlocutor. Contesta su abogado, no una centralita.' },
  { t: 'Discreción', d: 'Secreto profesional desde el primer mensaje y un único canal de comunicación por expediente.' },
];

// ---------- Áreas de práctica (página areas.html) ----------
export const AREAS = [
  { id: 'civil', title: 'Derecho Civil', sub: 'Nuestra especialidad', service: 'civil', intro: 'La materia que más asuntos ocupa en el despacho, en toda su amplitud.', groups: [
    ['Contratos y reclamaciones', 'Contratos, incumplimientos y reclamaciones dinerarias.'],
    ['Inmobiliario', 'Compraventas, arrendamientos y desahucios.'],
    ['Familia', 'Divorcios, separaciones y convenios reguladores; guarda y custodia; pensiones.'],
    ['Sucesiones', 'Herencias, testamentos, particiones y legítimas.'],
    ['Capacidad civil', 'Medidas de apoyo a las personas con discapacidad, tutela y curatela.'],
  ] },
  { id: 'penal', title: 'Derecho Penal', sub: 'Defensa y acusación', service: 'penal', intro: 'Le acompañamos desde la denuncia o la detención hasta la ejecución de la pena.', groups: [
    ['Detención e instrucción', 'Asistencia en la detención, declaración y fase de instrucción.'],
    ['Juicio oral', 'Defensa o acusación en el juicio y conformidades.'],
    ['Acusación particular', 'Delitos contra la propiedad y delitos económicos.'],
    ['Seguridad vial', 'Delitos de tráfico y alcoholemia.'],
    ['Personas', 'Violencia de género, lesiones, amenazas y delitos contra la libertad sexual.'],
    ['Medidas, recursos y ejecución', 'Medidas cautelares, apelación y casación, ejecución de penas y libertad condicional.'],
  ] },
  { id: 'laboral', title: 'Derecho Laboral', sub: 'Trabajadores frente a la empresa', service: 'laboral', intro: 'Despidos, cantidades y condiciones de trabajo, con la vía previa y el juzgado de lo social.', groups: [
    ['Despidos', 'Procedentes, improcedentes y nulos; objetivos y colectivos. El plazo para impugnar un despido es de 20 días hábiles.'],
    ['Reclamación de cantidades', 'Salarios, horas extra, complementos y finiquitos.'],
    ['Indemnizaciones', 'Indemnizaciones y diferencias salariales.'],
    ['Condiciones de trabajo', 'Modificación de condiciones, jornada, reducciones, excedencias y permisos.'],
    ['Conciliación y demanda', 'Papeleta ante el SMAC y demanda ante el juzgado de lo social.'],
    ['Sanciones', 'Impugnación de sanciones disciplinarias.'],
  ] },
  { id: 'administrativo', title: 'Derecho Administrativo', sub: 'Vía administrativa', service: 'administrativo', intro: 'Su relación con la Administración: actos, sanciones, licencias y responsabilidad.', groups: [
    ['Impugnación de actos', 'Recursos de reposición y de alzada.'],
    ['Vía previa y silencio', 'Plazos, silencio administrativo y reclamaciones previas.'],
    ['Sanciones', 'Multas y expedientes sancionadores.'],
    ['Licencias y autorizaciones', 'Solicitudes, denegaciones y requerimientos.'],
    ['Responsabilidad patrimonial', 'Daños causados por el funcionamiento de los servicios públicos.'],
    ['Función pública', 'Funcionarios y personal laboral del sector público.'],
  ] },
  { id: 'contencioso', title: 'Jurisdicción contencioso-administrativa', sub: 'Vía judicial', service: 'administrativo', intro: 'Cuando la vía administrativa se agota, llevamos su asunto ante los tribunales.', groups: [
    ['Procedimiento', 'Recurso contencioso-administrativo y demanda.'],
    ['Medidas cautelares', 'Suspensión de actos mientras se resuelve.'],
    ['Recursos', 'Recursos frente a sentencias.'],
  ] },
];

// ---------- Contacto: qué nos ayuda ----------
export const CONTACT_TIPS = [
  { t: 'Un relato con fechas', d: 'Qué pasó y cuándo, en orden. Las fechas nos dicen qué plazos siguen abiertos.' },
  { t: 'La documentación clave', d: 'Contratos, cartas, notificaciones o sentencias. Si aún no la tiene a mano, díganos cuál es.' },
  { t: 'Qué quiere conseguir', d: 'Cobrar, recurrir, llegar a un acuerdo o simplemente saber dónde está. Nos ayuda a orientar la respuesta.' },
  { t: 'Sus dudas por escrito', d: 'Las preguntas concretas que quiere ver respondidas. Así ninguna se queda fuera del informe.' },
];

// ---------- Alcance de la consulta ----------
export const SCOPE = [
  'La consulta es un diagnóstico inicial: no garantiza un resultado ni comprende la ejecución del procedimiento ni cálculos concretos, como la cuantía de una indemnización o una liquidación.',
  'Abonar la consulta no implica contratar el asunto. Si quiere que lo llevemos, se contrata aparte con una hoja de encargo.',
  'Rigen las normas de honorarios del colegio profesional donde radique el asunto.',
];

// ---------- Paletas de color ----------
// Siete propuestas para elegir con la web ya montada. Cada una define el papel (secciones claras), la noche
// (secciones oscuras), el acento (llamadas a la acción y detalles) y un segundo acento para los degradados.
// La construcción comprueba el contraste de cada pareja de colores (WCAG AA) y se para si alguna no llega.
export const PALETTES = [
  { id: 'toga', name: 'Toga', mood: 'Azul noche, marfil y latón: la confianza de un despacho clásico con brillo de tienda premium.',
    paper: '#F4F1EA', paper2: '#E9E4D8', ink: '#151823', ink2: '#575B68', night: '#0F1322', night2: '#1A2036', chalk: '#F2EFE7', chalk2: '#A9ADBD',
    accent: '#C49A4A', onAccent: '#151823', accentPaper: '#7D591B', accentNight: '#D9B46A', accent2: '#6F8BEA' },
  { id: 'sello', name: 'Sello', mood: 'Granate de lacre sobre crema y dorado: sobrio, jurídico y con carácter.',
    paper: '#F6EFE6', paper2: '#ECE1D3', ink: '#1F1517', ink2: '#5E5153', night: '#1A0E11', night2: '#2A171B', chalk: '#F6ECE2', chalk2: '#B9A5A2',
    accent: '#8E1F2C', onAccent: '#FFF4EC', accentPaper: '#8E1F2C', accentNight: '#EE8E96', accent2: '#D9A441' },
  { id: 'bosque', name: 'Bosque', mood: 'Verde biblioteca, hueso y ámbar de lámpara de banquero: calma y experiencia.',
    paper: '#F1F0E8', paper2: '#E4E3D7', ink: '#122019', ink2: '#4F5B55', night: '#0C1A14', night2: '#15281F', chalk: '#EEF0E7', chalk2: '#A3B0A8',
    accent: '#1F6B4A', onAccent: '#F4F2EA', accentPaper: '#1F6B4A', accentNight: '#6CCB98', accent2: '#E3A33A' },
  { id: 'cobalto', name: 'Cobalto', mood: 'Azul cobalto y coral sobre blanco frío: plataforma digital, clara y moderna.',
    paper: '#F3F5FA', paper2: '#E5E9F3', ink: '#0E1530', ink2: '#4D5571', night: '#0A1230', night2: '#142048', chalk: '#EEF1F9', chalk2: '#A6AFCB',
    accent: '#2F5BFF', onAccent: '#FFFFFF', accentPaper: '#2347D6', accentNight: '#93A9FF', accent2: '#FF7A59' },
  { id: 'tinta', name: 'Tinta', mood: 'Blanco roto, negro tinta y un rojo de señal: editorial, directo y con mucha personalidad.',
    paper: '#EFEEEA', paper2: '#E3E1DB', ink: '#111111', ink2: '#55565A', night: '#111213', night2: '#1C1D20', chalk: '#EEEDE8', chalk2: '#A2A3A8',
    accent: '#D42A22', onAccent: '#FFFFFF', accentPaper: '#B8241D', accentNight: '#FF6A5F', accent2: '#F2C11D' },
  { id: 'mediterraneo', name: 'Mediterráneo', mood: 'Terracota, arena y verde azulado: cálido, cercano y de aquí.',
    paper: '#F6EFE5', paper2: '#ECE2D4', ink: '#1F1A16', ink2: '#5C5249', night: '#0E2A2D', night2: '#173A3E', chalk: '#F4EDE3', chalk2: '#A9BDBB',
    accent: '#B24A23', onAccent: '#FFFFFF', accentPaper: '#A6431F', accentNight: '#F59B72', accent2: '#3FA6A0' },
  { id: 'nocturno', name: 'Nocturno', mood: 'Casi negro con lima eléctrica: rapidez de servicio digital, sin aspecto de despacho.',
    paper: '#EEF0F4', paper2: '#E1E4EB', ink: '#0B0D12', ink2: '#4F5563', night: '#07080C', night2: '#11131B', chalk: '#E9ECF2', chalk2: '#9BA1B0',
    accent: '#C6F432', onAccent: '#0B0D12', accentPaper: '#4A6600', accentNight: '#C6F432', accent2: '#6C8CFF' },
];

// ---------- Páginas (orden del menú y del mapa del sitio) ----------
export const NAV = [
  ['consultas.html', 'Consultas', 'La tienda: elija su consulta'],
  ['areas.html', 'Áreas', 'Las materias, una a una'],
  ['despacho.html', 'El despacho', '30 años de trato directo'],
  ['contacto.html', 'Contacto', 'Escríbanos antes de solicitar'],
];

// ---------- Animaciones (catálogo para elegir) ----------
// Cada efecto lleva un código. En las vistas previas hay un panel «Animaciones» (junto al de paletas) para encender y
// apagar cada uno, probarlo y copiar un enlace con la selección (?fx=A01.A03…). Lo que se apague por defecto para
// todos los visitantes se pone en FX_OFF. A = nuevas, E = las que ya tenía la web.
export const FX = [
  { id: 'A01', group: 'nuevas', name: 'Balanza 3D que se equilibra', where: 'Portada', href: 'index.html#balanza', desc: 'En el plato, «Su problema». Al bajar caen los pesos del despacho hasta equilibrarla, con chispas al final. 3D propio y cámara que sigue al ratón.' },
  { id: 'A02', group: 'nuevas', name: 'Anillo 3D de casos', where: 'Portada', href: 'index.html#casos', desc: 'Los 16 casos más frecuentes giran en un anillo que se arrastra con inercia y se encaja solo. Cada tarjeta lleva a su consulta.' },
  { id: 'A03', group: 'nuevas', name: 'Tarjetas holográficas', where: 'Tienda', href: 'consultas.html#catalogo', desc: 'Las fichas de consulta se inclinan hacia el ratón con reflejo de luz, brillo tornasolado y un borde de luz que gira.' },
  { id: 'A04', group: 'nuevas', name: 'Titulares que respiran', where: 'Toda la web', href: 'index.html#catalogo', desc: 'Las letras de los titulares ganan grosor y se ondulan con la velocidad del scroll (tipografía variable).' },
  { id: 'A05', group: 'nuevas', name: 'Rótulos que se descifran', where: 'Toda la web', href: 'index.html#catalogo', desc: 'Los rótulos pequeños aparecen descifrándose letra a letra, como en un terminal.' },
  { id: 'A06', group: 'nuevas', name: 'Transición de tinta', where: 'Al cambiar de página', href: 'consultas.html', desc: 'Al pulsar un enlace, una ola de tinta cubre la pantalla desde el punto pulsado y se retira en la página siguiente.' },
  { id: 'A07', group: 'nuevas', name: 'Mazo 3D al enviar', where: 'Solicitud y contacto', try: 'gavel', desc: 'Al enviar la solicitud, un mazo en 3D golpea su base con onda expansiva y chispas: «Solicitud recibida».' },
  { id: 'A08', group: 'nuevas', name: 'Precarga con sello', where: 'Primera visita', try: 'preload', desc: 'Una vez por visita: se dibuja la marca, cuenta hasta 100 y un sello estampa la entrada antes de abrir la web.' },
  { id: 'A09', group: 'nuevas', name: 'Constelación de la balanza', where: 'Final de la portada', href: 'index.html#ctaFinalT', desc: 'Cientos de partículas forman una balanza que se deshace al pasar el ratón o el dedo y se vuelve a montar.' },
  { id: 'A10', group: 'nuevas', name: 'Sellos con física', where: 'Portada · El despacho', href: 'index.html#despacho', desc: 'Sellos de garantía que caen, ruedan y chocan; se pueden coger y lanzar con el ratón o el dedo.' },
  { id: 'A11', group: 'nuevas', name: 'Telón del pie', where: 'Toda la web', href: 'contacto.html', desc: 'Al llegar al final, la página se levanta como un telón y descubre el pie, que ya estaba debajo.' },
  { id: 'A12', group: 'nuevas', name: 'Pasillo 3D de fases', where: 'Área de cliente', href: 'area-cliente.html#fases', desc: 'Las 7 fases de la consulta como paneles en un pasillo 3D que se recorre con el scroll.' },
  { id: 'E01', group: 'web', name: 'Fondo de seda en WebGL', where: 'Portada', href: 'index.html', desc: 'El fondo de la entrada ondula como seda con los colores de la paleta y sigue al ratón.' },
  { id: 'E02', group: 'web', name: 'Escenario 3D de la entrada', where: 'Portada', href: 'index.html', desc: 'La esfera de 2 horas y las fichas flotantes se inclinan con el ratón y se separan al bajar.' },
  { id: 'E03', group: 'web', name: 'Manifiesto palabra a palabra', where: 'Portada', href: 'index.html#por-que', desc: 'La sección se fija y sus palabras se iluminan una a una con el scroll.' },
  { id: 'E04', group: 'web', name: 'Carril horizontal de pasos', where: 'Portada y Consultas', href: 'index.html#pasos', desc: 'Los 8 pasos pasan en horizontal mientras la sección queda fijada (en pantallas anchas).' },
  { id: 'E05', group: 'web', name: 'Cifras que ruedan', where: 'Toda la web', href: 'index.html#despacho', desc: 'Los números (años, horas, precio) ruedan como un cuentakilómetros al aparecer.' },
  { id: 'E06', group: 'web', name: 'Cinta de materias', where: 'Portada', href: 'index.html', desc: 'La cinta de materias avanza sola y acelera con la velocidad del scroll.' },
  { id: 'E07', group: 'web', name: 'Cursor propio y botones imán', where: 'Toda la web (ratón)', href: 'index.html', desc: 'Cursor con aro y etiquetas («Ver ficha») y botones que se dejan atraer por el ratón.' },
  { id: 'E08', group: 'web', name: 'Scroll suave', where: 'Toda la web (ratón)', href: 'index.html', desc: 'La rueda del ratón desplaza con inercia suave (Lenis). En el móvil ya es nativo.' },
  { id: 'E09', group: 'web', name: 'Hojas que se ensanchan', where: 'Toda la web', href: 'index.html#catalogo', desc: 'Cada sección entra como una hoja redondeada que se ensancha hasta ocupar el ancho.' },
  { id: 'E10', group: 'web', name: 'Titulares palabra a palabra', where: 'Toda la web', href: 'index.html#catalogo', desc: 'Las palabras de los titulares suben desde abajo al aparecer.' },
  { id: 'E11', group: 'web', name: 'Palabra gigante del pie', where: 'Toda la web', href: 'contacto.html', desc: '«albogred» sube letra a letra al llegar al pie.' },
  { id: 'E12', group: 'web', name: 'Cambio de paleta en círculo', where: 'Panel de paletas', href: 'index.html', desc: 'La paleta nueva se abre como un círculo desde el botón pulsado.' },
  { id: 'E13', group: 'web', name: 'Filtro animado de la tienda', where: 'Consultas', href: 'consultas.html#catalogo', desc: 'Al filtrar, las fichas se recolocan deslizándose a su nuevo sitio.' },
];
// Apagadas por defecto para todos (se rellena cuando el despacho elija; el panel puede encenderlas igualmente)
export const FX_OFF = [];
