# Balanza 3D de la portada

`gen.py` modela en Blender (por código) la balanza de plata de la portada a partir de una balanza real: pie
cuadrilobulado con gallones y cuentas, nudo con hojas de acanto, columna acanalada, capitel, horquilla con eje y
tuercas, cruz con volutas, cadenas de eslabones y platos de borde enrollado. También hace las pesas: tres de hierro
fundido, la grande con «SUS PROBLEMAS» en relieve, y una de latón con «NUESTRAS SOLUCIONES» (letra Cinzel, licencia OFL
en `fonts/`).

Hornea con Cycles la oclusión ambiental en el color de vértice y calcula la curvatura; el código de la web
(`fuente/src/js/balanza3d.js`) las usa para ennegrecer la plata en los huecos y pulirla en los relieves:

- R = oclusión, G = curvatura (0,5 = plano), B = letras (1 en las letras grabadas).

Cada pieza sale con su origen en su eje: `base` (pie y columna) en el suelo, `beam` (cruz) en el eje, `panL` y `panR`
en el punto del que cuelgan, y cada pesa (`w_prob1…3`, `w_sol`) en el centro de su base.

## Volver a generarla

```sh
cd fuente/modelos/balanza
python3.13 -m venv .venv && .venv/bin/pip install bpy==5.3.0 numpy
npm ci
PYTHON=.venv/bin/python sh make.sh            # --preview para sacar vistas en out/
cd ../../tools && npm run build
```

`make.sh` deja `assets/models/balanza.glb` simplificado y comprimido con meshopt (~1,1 MB). La imagen fija
`assets/img/balanza-3d.webp` se saca del propio 3D ya montado (fondo negro y blanco para recuperar la transparencia).
