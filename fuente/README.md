# Web de albogred · código fuente

La web publicada son los `.html` de la raíz del repositorio y la carpeta `assets/`. Todo eso se genera desde
esta carpeta: no se edita a mano, se cambia aquí y se vuelve a construir. Vercel publica la raíz tal cual
(sin paso de construcción) y no sube esta carpeta (`.vercelignore`).

## Qué hay en cada sitio

| Archivo | Para qué sirve |
| --- | --- |
| `src/site.mjs` | Todos los datos: precio, IVA, correo, horario, consultas, pasos, preguntas, reseñas y paletas. Si cambia un dato, se cambia aquí. |
| `src/layout.mjs` | Piezas comunes: cabecera, pie, cesta y solicitud en 4 pasos, buscador de casos, selector de paletas, iconos y el SEO de cada página (títulos, descripciones, canónicas, Open Graph y datos estructurados). |
| `src/pages/*.mjs` | El contenido de cada página: portada, tienda y fichas, área de cliente, páginas del despacho y legales. |
| `src/js/*.js` | El comportamiento: animaciones (con un motor 3D propio y ligero en `gl3d.js`), tienda, formularios, área de cliente, buscador, pasos y paletas. |
| `src/styles.css` | Los estilos. Los colores salen de las paletas de `site.mjs`. |
| `tools/build.mjs` | Construye la web: páginas, estilos, JavaScript, fuentes, sitemap, robots y manifiesto. |
| `tools/smoke.mjs`, `tools/interact.mjs` | Pruebas automáticas con un navegador real. |
| `tools/icons.mjs` | Iconos y la imagen para compartir en redes (1200 × 630) con la paleta por defecto. |

## Construir

Hace falta Node 20 o más reciente.

```bash
cd fuente/tools
npm ci
npm run build
```

La construcción se para si alguna paleta no llega al contraste mínimo de accesibilidad (WCAG AA) y explica cuál.

## Probar

Las pruebas usan Playwright con Chromium.

```bash
npm test                  # 14 páginas en ordenador, móvil, sin animaciones y sin librerías: errores, desbordes, SEO básico
npm run test:interact     # solicitud completa, formularios, paletas, filtro de la tienda, área de cliente y pasos
npm run shots -- capturas index.html movil toga   # capturas sección a sección (carpeta, página, ordenador|movil, paleta)
```

Las pruebas no envían nada fuera del ordenador: el envío de formularios se simula.

## Paletas

- En cualquier dirección que no sea albogred.com (vistas previas de Vercel, local) aparece el botón **Paleta** abajo
  a la derecha. Las teclas `[` y `]` pasan de una paleta a otra en cualquier página, y **Copiar enlace** comparte la
  web con la paleta elegida (`?paleta=toga&paletas=1`).
- En albogred.com el selector está oculto. Se enciende en un navegador abriendo la web con `?paletas` y se apaga con
  `?paletas=0`.
- Para dejar una fija: cambiar `defaultPalette` en `src/site.mjs`, y después `npm run build` y `npm run icons`.

## Animaciones

Cada efecto tiene un código: de A01 a A12 son los nuevos y de E01 a E13 los que ya tenía la web. La lista, con
dónde se ve cada uno, está en `FX` de `src/site.mjs`.

- Donde aparece el botón **Paleta** aparece también **Animaciones**: un interruptor por efecto, **Ver** o **Probar**
  para ir a donde está, y **Aplicar** para recargar la página con la selección, que se guarda en ese navegador.
- **Copiar selección** da un enlace con las que quedan encendidas (`?paleta=toga&fx=A01.A02.E03&paletas=1`).
  `?fx=todas` y `?fx=ninguna` las encienden o apagan todas.
- Para dejar la selección definitiva: poner en `FX_OFF` de `src/site.mjs` los códigos que se apagan y reconstruir.
  Ahora está vacía, así que están todas encendidas.
- Con «reducir movimiento» activado en el sistema no se ejecuta ninguna. Sin JavaScript el contenido sigue a la
  vista: el anillo de casos es una fila de tarjetas, los sellos una fila y el pasillo de fases una rejilla.

## Formularios

- Sin clave (como ahora): los formularios no envían nada. Muestran la solicitud como preparada y ofrecen mandarla por
  correo con todo ya escrito.
- Para que envíen solos: crear una clave gratuita en [Web3Forms](https://web3forms.com) con el correo del despacho,
  ponerla en `web3formsKey` de `src/site.mjs` y reconstruir. Esa clave es pública por diseño (va en la página).

## Área de cliente

Es una demostración: enseña cómo será el acceso con código de un solo uso, el seguimiento por fases, el chat y la
hoja de encargo, pero no guarda ni envía nada. La parte real llegará con la aplicación a medida.

## Datos pendientes del despacho

Salen marcados como «pendiente» en el aviso legal y la política de privacidad:

- NIF/CIF, número de colegiado y dirección completa del despacho.
- Plazos concretos de conservación de los datos y nombres de los proveedores que los tratan.
- Clave de Web3Forms (ver arriba).

Y conviene confirmar con el despacho lo que su web actual dice de forma distinta en varias páginas: que solo se paga
si el despacho acepta la consulta, que la respuesta es en un máximo de 2 horas de horario de atención, que la sede es
Almendralejo y que el correo principal es albogredconsultas@albogred.com.
