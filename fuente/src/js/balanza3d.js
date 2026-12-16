// A01 · Balanza 3D de plata de la portada (paquete aparte, con Three.js; lo carga balanza.js después del primer pintado).
// El modelo (assets/models/balanza.glb) se genera en Blender con fuente/modelos/balanza/gen.py a partir de una balanza
// de plata real, con la oclusión y la curvatura horneadas en el color de vértice (R = oclusión, G = curvatura): aquí
// se usan para ennegrecer la plata en los huecos y pulirla en los relieves, como la plata de verdad.
// Al verse, caen en el plato izquierdo las pesas de hierro «SUS PROBLEMAS» y la balanza se vence; luego cae la pesa
// de latón «NUESTRAS SOLUCIONES» en el derecho y la cruz vuelve al equilibrio. Al bajar, las pesas salen de los platos
// con su rótulo. Solo dibuja mientras algo se mueve; fuera de pantalla no gasta nada.
import {
  WebGLRenderer, Scene, PerspectiveCamera, PMREMGenerator, Group, Mesh, MeshPhysicalMaterial, MeshBasicMaterial,
  ShadowMaterial, PlaneGeometry, BoxGeometry, Vector2, Vector3, Vector4, Quaternion, Euler, Color, CanvasTexture,
  DirectionalLight, SRGBColorSpace, NeutralToneMapping, MathUtils, BackSide, DoubleSide, PCFShadowMap,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const ARM = 2.05; // media cruz
const PIVOT_Y = 4.05; // eje de la cruz
const HANG_Y = 0.07; // punto de cuelgue de los platos respecto al eje
const FLOOR = -2.25 + 0.032; // fondo del plato respecto al punto de cuelgue
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - (1 - t) ** 3;
const bounce = (x) => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375; return n * (x -= 2.625 / d) * x + 0.984375; };

// Pesas: plato (-1 izquierda, 1 derecha), masa, altura en la pila, cuándo caen (s) y radio de la base
const WEIGHTS = [
  { id: 'w_prob1', side: -1, m: 0.5, y: 0, at: 1.0, r: 0.4 },
  { id: 'w_prob2', side: -1, m: 0.3, y: 0.34, at: 1.38, r: 0.32 },
  { id: 'w_prob3', side: -1, m: 0.2, y: 0.6, at: 1.72, r: 0.25 },
  { id: 'w_sol', side: 1, m: 1.0, y: 0, at: 2.75, r: 0.4 },
];
// Al bajar, cada grupo de pesas sale de su plato sin deshacer la pila y se pone delante, más grande, a su lado
// de la balanza: [x, y, z] del pie del grupo en pantalla ancha y en estrecha, y escala
const OUT = { [-1]: { wide: [-3.6, 0.7, 1.9], narrow: [-2.2, 0.05, 1.2] }, [1]: { wide: [3.6, 0.7, 1.9], narrow: [2.2, 0.05, 1.2] } };
const OUT_S = 1.7;
// Rótulos bajo cada plato; al bajar, bajo su grupo de pesas
const LABELS = [{ w: 0, side: -1, show: 2.35 }, { w: 3, side: 1, show: 3.55 }];

// ---------- Materiales con la oclusión y la curvatura horneadas ----------
const NOISE = `
float albH(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float albN(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(albH(i), albH(i + vec3(1,0,0)), f.x), mix(albH(i + vec3(0,1,0)), albH(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(albH(i + vec3(0,0,1)), albH(i + vec3(1,0,1)), f.x), mix(albH(i + vec3(0,1,1)), albH(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

function bakedMaterial(key, params, look) {
  const m = new MeshPhysicalMaterial(params);
  const u = {
    uTarnish: { value: new Color(...look.tarnish) }, // color en los huecos (plata ennegrecida, latón oscuro, óxido)
    uEdge: { value: new Color(...look.edge) }, // color de los cantos gastados
    uAO: { value: look.ao }, uEdgeK: { value: look.edgeK }, uCavRough: { value: look.cavRough },
    uPolish: { value: look.polish }, uNoise: { value: look.noise }, uOcc: { value: look.occ },
    // letras grabadas (B del color de vértice): esmalte negro en el latón, hierro pulido en las pesas de hierro
    uFill: { value: new Color(...(look.fill || [0, 0, 0])) }, uFillK: { value: look.fill ? 1 : 0 },
    uFillRough: { value: look.fillRough ?? 0.3 }, uFillMetal: { value: look.fillMetal ?? 0 },
    uBump: { value: look.bump || 0 }, // grano de fundición (solo el hierro)
    // las mallas llegan comprimidas (posiciones de -1 a 1): uQ = desplazamiento y escala de cada una, para que el
    // ruido vaya en unidades del modelo y salga igual en todas las piezas; uSmudge/uGrain = frecuencias del ruido
    uQ: { value: new Vector4(0, 0, 0, 1) },
    uSmudge: { value: new Vector2(...(look.smudge || [1.1, 4.3])) }, uGrain: { value: new Vector2(...(look.grain || [0, 0])) },
  };
  m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aData;\nuniform vec4 uQ;\nvarying vec3 vData;\nvarying vec3 vObj;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvData = aData;\nvObj = position * uQ.w + uQ.xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vData;\nvarying vec3 vObj;\nuniform vec3 uTarnish, uEdge;\nuniform float uAO, uEdgeK, uCavRough, uPolish, uNoise, uOcc;\nuniform vec3 uFill;\nuniform float uFillK, uFillRough, uFillMetal, uBump;\nuniform vec2 uSmudge, uGrain;\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  float albAo = vData.r;
  float albCv = vData.g * 2.0 - 1.0;
  float albCav = 1.0 - smoothstep(0.18, 0.92, albAo);
  float albSm = albN(vObj * uSmudge.x) * 0.65 + albN(vObj * uSmudge.y) * 0.35;
  diffuseColor.rgb = mix(diffuseColor.rgb, uTarnish, clamp(albCav * uAO + (albSm - 0.5) * uAO * 0.25, 0.0, 1.0));
  diffuseColor.rgb = mix(diffuseColor.rgb, uEdge, smoothstep(0.08, 0.55, albCv) * uEdgeK);
  float albMask = smoothstep(0.3, 0.7, vData.b) * uFillK;
  diffuseColor.rgb = mix(diffuseColor.rgb, uFill, albMask);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = clamp(roughnessFactor + albCav * uCavRough - smoothstep(0.0, 0.5, albCv) * uPolish + (albSm - 0.5) * uNoise, 0.035, 1.0);
  roughnessFactor = mix(roughnessFactor, uFillRough, albMask);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  if (uBump > 0.0) {
    float albG = (albN(vObj * uGrain.x) * 0.7 + albN(vObj * uGrain.y) * 0.3) * uBump * (1.0 - smoothstep(0.3, 0.7, vData.b));
    vec3 albSx = normalize(dFdx(-vViewPosition)); vec3 albSy = normalize(dFdy(-vViewPosition));
    vec3 albR1 = cross(albSy, normal); vec3 albR2 = cross(normal, albSx);
    float albDet = dot(albSx, albR1) * faceDirection;
    vec3 albGr = sign(albDet) * (dFdx(albG) * albR1 + dFdy(albG) * albR2);
    normal = normalize(abs(albDet) * normal - albGr);
  }`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
  metalnessFactor = mix(metalnessFactor, uFillMetal, smoothstep(0.3, 0.7, vData.b) * uFillK);`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
  { float albOcc = mix(1.0, smoothstep(0.02, 0.95, albAo), uOcc);
    reflectedLight.indirectDiffuse *= albOcc;
    reflectedLight.indirectSpecular *= albOcc; }`);
  };
  m.customProgramCacheKey = () => `alb-${key}`;
  return m;
}

// ---------- Estudio fotográfico para los reflejos (luces de caja, sin descargar ningún HDR) ----------
function studio() {
  const s = new Scene();
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 6, 64, 64, 64);
  gr.addColorStop(0, '#fff'); gr.addColorStop(0.6, '#d8d8d8'); gr.addColorStop(1, '#6a6a6a');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const soft = new CanvasTexture(c); soft.colorSpace = SRGBColorSpace;
  const room = new Mesh(new BoxGeometry(34, 20, 34), new MeshBasicMaterial({ color: new Color(0.012, 0.013, 0.016), side: BackSide }));
  room.position.y = 5; s.add(room);
  const floor = new Mesh(new PlaneGeometry(34, 34), new MeshBasicMaterial({ color: new Color(0.16, 0.155, 0.15), map: soft }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1.2; s.add(floor);
  const panel = (w, h, rgb, k, pos, look) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(...rgb).multiplyScalar(k), map: soft, side: DoubleSide }));
    m.position.set(...pos); m.lookAt(...look); s.add(m);
  };
  panel(10, 10, [1, 0.985, 0.96], 2.6, [0, 14, 2], [0, 0, 0]); // caja cenital
  panel(2.6, 11, [1, 0.97, 0.93], 6.0, [-10, 5, 6], [0, 3, 0]); // tira principal, izquierda delante
  panel(2.2, 10, [0.9, 0.95, 1], 4.2, [10, 5, -3], [0, 3, 0]); // contraluz frío a la derecha
  panel(9, 3.2, [1, 1, 1], 1.6, [0, 2.5, 13], [0, 3, 0]); // relleno frontal
  panel(12, 4, [1, 0.97, 0.93], 0.9, [0, -0.8, 9], [0, 3, 0]); // rebote bajo, para el fondo de los platos
  panel(18, 2.2, [1, 0.93, 0.84], 0.75, [0, -0.6, -12], [0, 2, 0]); // horizonte cálido al fondo
  // Fondo de estudio: gris que se oscurece hacia arriba (es lo que se refleja dentro de los platos)
  const bc = document.createElement('canvas'); bc.width = 4; bc.height = 128;
  const bg = bc.getContext('2d'); const lg = bg.createLinearGradient(0, 0, 0, 128);
  lg.addColorStop(0, '#0a0a0a'); lg.addColorStop(0.3, '#3c3c3c'); lg.addColorStop(0.62, '#b4b4b4'); lg.addColorStop(0.8, '#e0e0e0'); lg.addColorStop(1, '#707070');
  bg.fillStyle = lg; bg.fillRect(0, 0, 4, 128);
  const back = new CanvasTexture(bc); back.colorSpace = SRGBColorSpace;
  for (const [x, z, ry] of [[0, -15, 0], [-15, 0, Math.PI / 2], [15, 0, -Math.PI / 2], [0, 15, Math.PI]]) {
    const m = new Mesh(new PlaneGeometry(34, 16), new MeshBasicMaterial({ color: new Color(0.62, 0.6, 0.58), map: back }));
    m.position.set(x, 4.5, z); m.rotation.y = ry; s.add(m);
  }
  panel(3, 3, [1, 1, 1], 3.0, [7, 9, 8], [0, 3, 0]); // brillo puntual
  return s;
}

// Cada paso pesado del arranque va en su propia tarea, para que la página siga respondiendo entre uno y otro
const nextTask = () => new Promise((r) => setTimeout(r, 0));

// context: el contexto WebGL 2 que ya ha creado balanza.js · data: promesa con el .glb, que se descarga a la vez que este
// paquete (si no llega, se pide src) · scroll: { p, on } con el avance del fijado de la portada, que crea balanza.js
export function mountBalanza3D({ context, data, src, stage, canvas, cards, hero, copy, fine, scroll, introFrom = 0, onReady, onFail, onLost }) {
  let failed = false; let raf = 0;
  let lost = false; // contexto WebGL perdido de momento
  let resetUI = null; // deja rótulos y texto como los pone la hoja de estilos (para la imagen fija)
  const fail = () => {
    if (failed) return;
    failed = true; cancelAnimationFrame(raf); raf = 0;
    if (scroll) scroll.on = null;
    if (resetUI) resetUI();
    if (onFail) onFail();
  };
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, context: context || undefined, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { fail(); return; }
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  const shadows = !!fine;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = PCFShadowMap;
  // La sombra solo se vuelve a calcular cuando la balanza se mueve (no con la cámara ni con los rótulos), y mientras
  // se mueve, un fotograma sí y otro no: es una sombra suave en el suelo y el retraso no se ve
  renderer.shadowMap.autoUpdate = false;

  // Resolución adaptable: si el equipo no llega a unos 38 fotogramas por segundo mientras la balanza se mueve, baja la
  // resolución por pasos; al pararse vuelve a la máxima con un último fotograma nítido. Cada vez que arranca prueba un
  // paso más arriba, por si la lentitud fue pasajera (la carga de la página, otra pestaña…)
  const dprMax = Math.min(window.devicePixelRatio || 1, fine ? 1.75 : 1.5);
  const LEVELS = [1, 0.8, 0.64, 0.5].map((k) => Math.max(0.6, dprMax * k)).filter((v, i, a) => i === 0 || v < a[i - 1]);
  let lvl = 0; let dpr = 0;
  const setDpr = (v) => { if (v !== dpr) { dpr = v; renderer.setPixelRatio(v); } };
  setDpr(dprMax);

  const scene = new Scene();
  scene.environmentIntensity = 1.0;
  const camera = new PerspectiveCamera(26, 1, 0.1, 100);
  const key = new DirectionalLight(0xfff4e8, 2.4); key.position.set(-3, 12, 5);
  key.castShadow = shadows;
  if (shadows) {
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -4.5, right: 4.5, top: 5.5, bottom: -2.5, near: 1, far: 30 });
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 6;
  }
  scene.add(key);
  const rim = new DirectionalLight(0xdde8ff, 1.6); rim.position.set(6, 5, -6); scene.add(rim);

  // Materiales por nombre en el modelo. Cada pieza lleva el suyo (comparten programa) con la escala de su malla
  const MATS = {
    silver: ['ag', { color: 0xf2efe9, metalness: 1, roughness: 0.16 },
      { tarnish: [0.2, 0.19, 0.18], edge: [1, 1, 1], ao: 0.85, edgeK: 0.25, cavRough: 0.28, polish: 0.08, noise: 0.08, occ: 0.92, smudge: [1.1, 4.3] }],
    iron: ['fe', { color: 0x34322f, metalness: 0.62, roughness: 0.6 },
      { tarnish: [0.075, 0.055, 0.045], edge: [0.6, 0.58, 0.56], ao: 0.7, edgeK: 0.7, cavRough: 0.15, polish: 0.2, noise: 0.18, occ: 0.85, fill: [0.8, 0.79, 0.77], fillRough: 0.22, fillMetal: 1, bump: 0.08, smudge: [5.7, 22], grain: [173, 395] }],
    brass: ['cu', { color: 0xe9bf74, metalness: 1, roughness: 0.17 },
      { tarnish: [0.32, 0.2, 0.08], edge: [1, 0.9, 0.7], ao: 0.8, edgeK: 0.25, cavRough: 0.25, polish: 0.08, noise: 0.1, occ: 0.92, fill: [0.018, 0.016, 0.014], fillRough: 0.28, fillMetal: 0, smudge: [5.7, 22] }],
  };

  const model = new Group(); scene.add(model);
  const beam = new Group(); beam.position.y = PIVOT_Y; model.add(beam);
  const pans = [-1, 1].map((side) => {
    const hang = new Group(); hang.position.set(side * ARM, HANG_Y, 0); beam.add(hang);
    return { side, hang, swing: 0, swingV: 0 };
  });

  // Sombras: suelo que solo recibe la sombra y manchas de contacto (pie en el suelo, pesas en el plato)
  const blobTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.42)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new CanvasTexture(c);
  })();
  const blob = (w, d, op) => {
    const m = new Mesh(new PlaneGeometry(w, d), new MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: op, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.rotation.x = -Math.PI / 2; m.renderOrder = 2; return m;
  };
  const groundBlob = blob(3.4, 3.0, 0.7); groundBlob.position.y = 0.003; model.add(groundBlob);
  if (shadows) {
    const ground = new Mesh(new PlaneGeometry(16, 10), new ShadowMaterial({ opacity: 0.16 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; model.add(ground);
  }

  const W = WEIGHTS.map((w, i) => ({ ...w, i, g: new Group(), drop: 0, landed: false, k: 0, wide: new Vector3(...OUT[w.side].wide).add(new Vector3(0, w.y * OUT_S, 0)), narrow: new Vector3(...OUT[w.side].narrow).add(new Vector3(0, w.y * OUT_S, 0)), to: new Vector3(), shadow: null }));
  W.forEach((w) => { scene.add(w.g); w.g.visible = false; });
  // Manchas de las pesas que tocan el plato
  [0, 3].forEach((i) => { const b = blob(W[i].r * 2.6, W[i].r * 2.6, 0.75); pans[W[i].side < 0 ? 0 : 1].hang.add(b); b.position.y = FLOOR + 0.004; W[i].shadow = b; });

  // ---------- Estado ----------
  let t = 0; let introAt = -1; let scrollP = 0; let scrollS = 0;
  let tilt = 0; let vel = 0;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  let last = 0; let visible = true; let idle = 0; let loaded = false;
  const tmp = new Vector3(); const tq = new Quaternion(); const tq2 = new Quaternion(); const te = new Euler();
  const look = new Vector3();
  let size = { w: 0, h: 0 };
  let stageW = 1;
  let wideLayout = true;
  let copyF = ''; let copyOff = false;
  const pose = new Float32Array(5); let shadowDirty = true; let shadowTick = 0;
  const labels = LABELS.map((l, i) => ({ ...l, el: cards[i] || null, w0: 0, h0: 0, op: '', tr: '', k: '' }));

  let viewL = -Infinity; let viewR = Infinity; // parte visible del lienzo en horizontal (para que no se corten los rótulos)
  const measure = () => {
    labels.forEach((l) => { if (l.el) { l.w0 = l.el.offsetWidth; l.h0 = l.el.offsetHeight; } });
    let x = 0;
    for (let n = canvas; n; n = n.offsetParent) x += n.offsetLeft;
    viewL = 12 - x; viewR = document.documentElement.clientWidth - 12 - x;
  };
  resetUI = () => {
    labels.forEach((l) => { if (l.el) { l.el.style.opacity = ''; l.el.style.transform = ''; delete l.el.dataset.k; } l.op = ''; l.tr = ''; l.k = ''; });
    if (copy) { copy.style.filter = ''; copy.classList.remove('is-faded'); }
    copyF = ''; copyOff = false;
  };
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    stageW = stage.clientWidth || w;
    wideLayout = window.matchMedia('(min-width: 981px)').matches;
    W.forEach((p) => p.to.copy(wideLayout ? p.wide : p.narrow));
    measure();
    if (!w || !h || (w === size.w && h === size.h)) return;
    size = { w, h };
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    wake();
  };
  new ResizeObserver(resize).observe(canvas);

  // still: último fotograma antes de pararse (sombra al día)
  const frame = (dt, still) => {
    t += dt;
    const since = introAt < 0 ? -1 : t - introAt;
    const intro = since < 0 ? 0 : easeOut(clamp(since / 1.5, 0, 1));
    scrollS += (scrollP - scrollS) * Math.min(1, dt * 7);
    const e = smooth(0, 1, scrollS); // 0 = balanza con sus pesas · 1 = pesas fuera
    mouse.x += (mouse.tx - mouse.x) * 0.06; mouse.y += (mouse.ty - mouse.y) * 0.06;

    // Pesas que caen y masa en cada plato
    let massL = 0; let massR = 0;
    W.forEach((w) => {
      const st = since - w.at;
      const before = w.drop;
      w.drop = st <= 0 ? 0 : clamp(st / 0.72, 0, 1);
      if (before < 1 && w.drop >= 1 && !w.landed) { w.landed = true; vel += w.side * -1.1 * w.m; pans[w.side < 0 ? 0 : 1].swingV += 1.5 * w.m + 0.4; }
      w.k = smooth(w.side < 0 ? 0.04 : 0.1, w.side < 0 ? 0.5 : 0.56, e); // cada grupo sale entero
      const m = w.landed ? w.m * (1 - w.k) : 0;
      if (w.side < 0) massL += m; else massR += m;
    });
    // La cruz se vence hacia el plato con más masa, con muelle y rozamiento
    const goal = clamp((massL - massR) * 0.2, -0.2, 0.2);
    vel += (22 * (goal - tilt) - 3.4 * vel) * dt;
    tilt += vel * dt;
    beam.rotation.z = tilt;
    pans.forEach((p) => {
      p.swingV += (-p.swing * 24 - p.swingV * 2.6 - vel * 0.5) * dt;
      p.swing += p.swingV * dt;
      p.hang.rotation.z = -tilt + p.swing * 0.06;
    });

    // Entrada girando y un vaivén muy lento
    model.rotation.y = (1 - intro) * -1.2 + e * 0.25 + Math.sin(t * 0.3) * 0.035 * (1 - e);
    model.position.y = (1 - intro) * -0.5;
    model.updateMatrixWorld(true);

    // Cámara: al empezar, la balanza ocupa el escenario de la derecha; al bajar se va al centro de la portada y se
    // aleja para que quepan las pesas fuera de los platos
    const tan = 2 * Math.tan(MathUtils.degToRad(camera.fov) / 2);
    const sw = Math.min(size.w, stageW * 1.2);
    const region = sw + (size.w * 0.96 - sw) * e;
    const needW = (6.6 + (wideLayout ? 5.6 : 1.0) * e) * (size.w / region);
    const needH = 5.25 + (wideLayout ? 1.6 : 1.2) * e;
    const dist = Math.max(needH / tan, needW / (tan * camera.aspect)) * (1 + (1 - intro) * 0.12);
    const cx = (size.w - sw / 2) + (size.w * 0.5 - (size.w - sw / 2)) * e;
    camera.setViewOffset(size.w, size.h, size.w / 2 - cx, 0, size.w, size.h);
    const yaw = (0.2 + mouse.x * 0.28) * (1 - 0.6 * e);
    const pitch = 0.13 + mouse.y * -0.08 + e * 0.03;
    look.set(0, 2.4 + e * (wideLayout ? 0.45 : -0.25), 0);
    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, look.y + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
    camera.lookAt(look);
    camera.updateMatrixWorld();

    // Pesas: en el plato (cayendo con rebote) o fuera, de cara a la cámara para que se lea lo que llevan grabado
    W.forEach((w) => {
      const pan = pans[w.side < 0 ? 0 : 1];
      tmp.set(0, FLOOR + w.y, 0);
      pan.hang.localToWorld(tmp);
      tmp.y += (1 - bounce(w.drop)) * 3.4;
      pan.hang.getWorldQuaternion(tq);
      const k = easeOut(w.k);
      w.g.position.copy(tmp).lerp(w.to, k);
      w.g.position.y += Math.sin(w.k * Math.PI) * (0.9 + w.y * (OUT_S - 1));
      te.set(0.06 * w.k, yaw * k + w.side * -0.12 * k, 0);
      tq2.setFromEuler(te);
      w.g.quaternion.copy(tq).slerp(tq2, k);
      w.g.visible = w.drop > 0 || w.k > 0.01;
      w.g.scale.setScalar(1 + (OUT_S - 1) * k);
      if (w.shadow) w.shadow.material.opacity = 0.75 * (w.drop >= 1 ? 1 - smooth(0, 0.25, w.k) : smooth(0.6, 1, w.drop));
    });

    if (shadows) {
      const p0 = model.rotation.y, p1 = model.position.y, p2 = beam.rotation.z, p3 = pans[0].hang.rotation.z, p4 = pans[1].hang.rotation.z;
      if (Math.abs(p0 - pose[0]) > 1e-4 || Math.abs(p1 - pose[1]) > 1e-4 || Math.abs(p2 - pose[2]) > 1e-4 || Math.abs(p3 - pose[3]) > 1e-4 || Math.abs(p4 - pose[4]) > 1e-4) shadowDirty = true;
      if (shadowDirty && (still || (shadowTick++ & 1) === 0)) {
        renderer.shadowMap.needsUpdate = true;
        pose[0] = p0; pose[1] = p1; pose[2] = p2; pose[3] = p3; pose[4] = p4;
        shadowDirty = false;
      }
    }
    renderer.render(scene, camera);
    if (copy) {
      // en ancho el texto se apaga mientras salen las pesas y, ya apagado, no se puede pulsar por debajo de ellas
      const f = wideLayout && e > 0.001 ? `opacity(${(1 - 0.9 * smooth(0.05, 0.6, e)).toFixed(3)})` : '';
      if (f !== copyF) { copyF = f; copy.style.filter = f; }
      const off = wideLayout && e > 0.3;
      if (off !== copyOff) { copyOff = off; copy.classList.toggle('is-faded', off); }
    }

    // Rótulos: bajo cada plato al terminar la entrada; al bajar, junto a sus pesas
    const cw = size.w, ch = size.h;
    labels.forEach((l) => {
      if (!l.el) return;
      const w = W[l.w];
      const pan = pans[l.side < 0 ? 0 : 1];
      tmp.set(0, FLOOR - 0.12, 0); pan.hang.localToWorld(tmp); tmp.project(camera);
      const ax = (tmp.x * 0.5 + 0.5) * cw; const ay = (-tmp.y * 0.5 + 0.5) * ch;
      // bajo su grupo de pesas al bajar
      tmp.copy(w.g.position); tmp.y -= 0.12; tmp.project(camera);
      const bx = (tmp.x * 0.5 + 0.5) * cw; const by = (-tmp.y * 0.5 + 0.5) * ch;
      const kk = smooth(0.25, 0.7, e);
      const x0 = ax - l.w0 / 2; const y0 = ay + 10;
      const x1 = bx - l.w0 / 2; const y1 = by + 14;
      const x = clamp(x0 + (x1 - x0) * kk, viewL, viewR - l.w0); const y = y0 + (y1 - y0) * kk;
      const o = smooth(l.show, l.show + 0.6, since) * (since >= 0 ? 1 : 0);
      const op = Math.max(o, e > 0.02 ? smooth(0.2, 0.5, e) : 0).toFixed(3);
      const tr = `translate3d(${x.toFixed(1)}px,${(y + (1 - o) * 10).toFixed(1)}px,0)`;
      const k = kk > 0.5 ? 'out' : 'in';
      if (op !== l.op) { l.op = op; l.el.style.opacity = op; }
      if (tr !== l.tr) { l.tr = tr; l.el.style.transform = tr; }
      if (k !== l.k) { l.k = k; l.el.dataset.k = k; }
    });

    const busy = (introAt >= 0 && since < 6.5) || Math.abs(vel) > 0.002 || Math.abs(scrollP - scrollS) > 0.0005 || Math.abs(mouse.tx - mouse.x) > 0.002 || Math.abs(mouse.ty - mouse.y) > 0.002 || pans.some((p) => Math.abs(p.swingV) > 0.002);
    return busy;
  };

  // Solo dibuja mientras algo se mueve, y un poco más (0,25 s) para que lo que queda se asiente
  const IDLE = 0.25;
  const dts = new Float32Array(10); let dtn = 0;
  const stop = () => { last = 0; dtn = 0; lvl = Math.max(0, lvl - 1); };
  const loop = (now) => {
    raf = 0;
    // Nada se ha movido desde el último fotograma: uno más, nítido y con la sombra al día, y se para
    if (idle >= IDLE) { setDpr(dprMax); frame(0, true); stop(); return; }
    const gap = last ? now - last : 0;
    const dt = gap ? Math.min(0.1, gap / 1000) : 1 / 60;
    last = now;
    // Mediana de los últimos 10 fotogramas: los tirones sueltos no cuentan, la lentitud seguida sí
    if (gap) {
      dts[dtn++ % 10] = gap;
      if (dtn % 10 === 0 && lvl < LEVELS.length - 1) {
        const s = Array.from(dts).sort((a, b) => a - b); const med = (s[4] + s[5]) / 2;
        if (med > 26) lvl = Math.min(LEVELS.length - 1, lvl + (med > 50 ? 2 : 1));
      }
    }
    setDpr(LEVELS[lvl]);
    const busy = frame(dt, false);
    idle = busy ? 0 : idle + dt;
    if (!visible) { stop(); return; } // fuera de la vista no hace falta el fotograma nítido
    if (idle < IDLE || dpr !== dprMax || shadowDirty) raf = requestAnimationFrame(loop);
    else stop();
  };
  function wake() { idle = 0; if (loaded && !raf && visible && !failed && !lost) raf = requestAnimationFrame(loop); }

  const start = () => {
    loaded = true;
    resize();
    if (scroll) { scrollP = scrollS = scroll.p; scroll.on = () => { scrollP = scroll.p; wake(); }; }
    frame(0, true);
    if (onReady && !lost) onReady();
    measure();
    // Entrada cuando se ve buena parte del escenario
    const io = new IntersectionObserver((es) => {
      es.forEach((en) => {
        visible = en.isIntersecting;
        if (visible && introAt < 0 && en.intersectionRatio > 0.2) introAt = t + Math.max(0.1, (introFrom - performance.now()) / 1000);
        if (visible) wake();
      });
    }, { threshold: [0, 0.2, 0.5] });
    io.observe(stage);
    document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) wake(); });
    if (fine) {
      hero.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        mouse.tx = (e.clientX / innerWidth) * 2 - 1; mouse.ty = (e.clientY / innerHeight) * 2 - 1; wake();
      }, { passive: true });
      hero.addEventListener('pointerleave', () => { mouse.tx = 0; mouse.ty = 0; wake(); }, { passive: true });
    }
    wake();
  };

  // ---------- Modelo ----------
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const place = (gltf) => {
    const byName = {};
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      const geo = o.geometry;
      const col = geo.getAttribute('color');
      if (col) { geo.setAttribute('aData', col); geo.deleteAttribute('color'); }
      const m = bakedMaterial(...(MATS[o.material.name] || MATS.silver));
      m.userData.u.uQ.value.set(o.position.x, o.position.y, o.position.z, o.scale.x); // compresión de esta malla
      o.material = m;
      o.castShadow = shadows && !/^w_/.test(o.name); // las pesas en el aire no manchan el suelo
      byName[o.name] = o;
    });
    if (!byName.base || !byName.beam) throw new Error('modelo incompleto');
    // Cada pieza viene con su origen en su eje; el nodo solo guarda la transformación de la compresión
    const put = (o, parent) => { if (!o) return; o.removeFromParent(); parent.add(o); };
    put(byName.base, model);
    put(byName.beam, beam);
    put(byName.panL, pans[0].hang);
    put(byName.panR, pans[1].hang);
    W.forEach((w) => put(byName[w.id], w.g));
  };
  const environment = () => {
    const pmrem = new PMREMGenerator(renderer);
    const old = scene.environment;
    const room = studio();
    scene.environment = pmrem.fromScene(room, 0.015).texture;
    pmrem.dispose();
    // el estudio solo sirve para sacar los reflejos: se suelta
    room.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
    if (old) old.dispose();
  };
  const gltf = data
    ? data.then((buf) => new Promise((res, rej) => loader.parse(buf, '', res, rej)))
    : loader.loadAsync(src);
  gltf.catch(() => {}); // se atiende abajo

  (async () => {
    // Reflejos: el estudio se hornea en su propia tarea mientras termina de llegar el modelo
    await nextTask();
    environment();
    place(await gltf);
    // Los shaders se compilan antes del primer fotograma: donde el navegador lo permite (KHR_parallel_shader_compile),
    // sin bloquear la página; si no, se piden y se deja un momento al proceso gráfico antes de dibujar
    await nextTask();
    resize();
    if (renderer.extensions.has('KHR_parallel_shader_compile')) await renderer.compileAsync(scene, camera);
    else { renderer.compile(scene, camera); await new Promise((r) => setTimeout(r, 120)); }
    if (failed) return;
    await nextTask();
    start();
  })().catch(() => fail());

  // Contexto WebGL perdido (en el móvil, con la pestaña en segundo plano): imagen fija hasta que el navegador lo
  // devuelva; entonces se rehacen los reflejos del estudio, que vivían en la tarjeta gráfica, y sigue el 3D
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    if (failed) return;
    lost = true; cancelAnimationFrame(raf); raf = 0; last = 0;
    if (resetUI) resetUI();
    if (onLost) onLost(true);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    if (failed || !lost) return;
    try { environment(); } catch (err) { fail(); return; }
    lost = false; shadowDirty = true;
    if (onLost) onLost(false, loaded);
    wake();
  });
}

if (typeof window !== 'undefined') window.albMountBalanza3D = mountBalanza3D;
