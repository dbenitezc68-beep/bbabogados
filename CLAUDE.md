# albogred (Benítez-Cano Abogados)

Web de un **cliente real en producción** (`albogred.com`, antes
`www.barrerabenitez-cano.com`): una tienda de consultas jurídicas en línea. El
cliente elige la materia, cuenta su caso y recibe un informe por escrito; solo
paga si el despacho acepta la consulta. Diseño y desarrollo: INTEREMPREX.

## Lo primero: los archivos de la raíz están generados

Los `.html` de la raíz y `assets/` **se generan** desde `fuente/`. No se editan
a mano: se cambia `fuente/src` y se vuelve a construir. Vercel publica la raíz
tal cual, sin paso de construcción, y no sube `fuente/` (`.vercelignore`).

| Dónde | Qué hay |
|---|---|
| `fuente/src/site.mjs` | **Todos los datos**: precio, IVA, correo, horario, consultas, pasos, preguntas, reseñas, paletas y la lista `FX` de animaciones |
| `fuente/src/layout.mjs` | Cabecera, pie, cesta, solicitud en 4 pasos, iconos y el SEO de cada página |
| `fuente/src/pages/*.mjs` | El contenido de cada página |
| `fuente/src/js/*.js` | Comportamiento, con un motor 3D propio en `gl3d.js` |
| `fuente/src/styles.css` | Estilos; los colores salen de las paletas de `site.mjs` |

## Construir y probar

Node 20 o más reciente. Desde `fuente/tools`:

```bash
npm ci
npm run build             # la construcción se para si una paleta no llega a WCAG AA
npm test                  # 14 páginas: errores, desbordes, SEO básico
npm run test:interact     # solicitud completa, formularios, paletas, tienda, área de cliente
```

Playwright con Chromium. Las pruebas **no envían nada fuera del ordenador**: el
envío de formularios se simula.

`.github/workflows/ci.yml` hace en cada push y cada PR: construir, comprobar que
la raíz publicada coincide **byte a byte** con lo que producen las fuentes
(`sitemap.xml` queda fuera, su `lastmod` es la fecha del día) y ejecutar
`npm test`. `npm run test:interact` todavía no está en el CI: el 2026-12-16
fallaba una de sus 52 comprobaciones, «El ancla #pasos lleva al inicio del
carril», de forma reproducible. Ejecútalo a mano hasta que eso se resuelva.

## Reglas de este repositorio

- **Es de un cliente, y está en producción.** Precio, condiciones, textos
  legales, horario y cualquier compromiso con el usuario final no se cambian por
  iniciativa propia: los aprueba el despacho. Ante la duda, no publicar.
- **El precio y el IVA viven en un único sitio** (`site.mjs`). Si aparecen
  escritos a mano en una página, eso es un error a corregir, no un dato a
  replicar.
- **La construcción falla a propósito si una paleta no llega al contraste
  mínimo (WCAG AA).** No bajes el umbral para que pase: corrige los colores.
- **Accesibilidad y degradación.** Con «reducir movimiento» no se ejecuta
  ninguna animación, y sin JavaScript o sin WebGL cada efecto tiene su
  alternativa estática. Cualquier pieza nueva necesita la suya.
- **Las reglas de fluidez de `fuente/README.md` están medidas**: los lienzos
  solo dibujan mientras algo se mueve, nada se anima fuera de la vista ni con la
  pestaña oculta. No las deshagas sin medir.
- **Los redirects de `vercel.json` sostienen el SEO antiguo** (URLs de
  `abogado-*-almendralejo.html` y de las políticas anteriores). No los borres al
  renombrar páginas: añade el nuevo.
- **Datos de clientes del despacho.** Es un despacho de abogados: cualquier cosa
  que recoja, muestre o envíe datos de un consultante toca secreto profesional y
  RGPD. No añadas analítica, terceros ni formularios nuevos sin decidir antes
  qué se recoge y con qué base legal.
- Nunca subas `.vercel`, `fuente/src/js/_data.json` ni credenciales.
