#!/bin/sh
# Genera assets/models/balanza.glb: Blender (gen.py) → simplificar → comprimir con meshopt.
# Requisitos: Python 3.13 con `pip install bpy==5.3.0 numpy` (Blender como módulo) y `npm ci` en esta carpeta.
#   PYTHON=/ruta/al/python sh make.sh [--preview]
set -e
cd "$(dirname "$0")"
${PYTHON:-python3} gen.py "$@"
npx gltf-transform simplify out/balanza-raw.glb out/balanza-s.glb --ratio 0.4 --error 0.0006
npx gltf-transform meshopt out/balanza-s.glb out/balanza.glb --level medium
cp out/balanza.glb ../../../assets/models/balanza.glb
echo "listo: assets/models/balanza.glb ($(wc -c < out/balanza.glb) bytes). Ahora: cd fuente/tools && npm run build"
