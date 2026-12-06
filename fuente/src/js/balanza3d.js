// A01 · Balanza 3D de plata de la portada (paquete aparte, con Three.js; lo carga balanza.js después del primer pintado).
// Al verse, la balanza gira hasta su sitio y los pesos caen uno a uno en los platos; la cruz se mueve con un muelle
// hasta quedar en equilibrio. Al bajar, los pesos salen de los platos y se colocan alrededor de la balanza, cada uno
// con su dato (años de experiencia, honorario, plazos…). La cámara sigue un poco al ratón. Solo dibuja mientras algo
// se mueve y a resolución limitada; fuera de pantalla no gasta nada.
import {
  WebGLRenderer, Scene, PerspectiveCamera, PMREMGenerator, Group, Mesh, InstancedMesh, MeshPhysicalMaterial,
  MeshBasicMaterial, LatheGeometry, TorusGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, TubeGeometry,
  PlaneGeometry, CatmullRomCurve3, Vector2, Vector3, Matrix4, Quaternion, Color, CanvasTexture, DirectionalLight,
  HemisphereLight, SRGBColorSpace, ACESFilmicToneMapping, MathUtils, DoubleSide,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const ARM = 2.05; // media cruz
const PIVOT_Y = 4.05;
const DROP = 2.25; // de la punta de la cruz al fondo del plato
const PAN_R = 0.86;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - (1 - t) ** 3;
const bounce = (x) => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375; return n * (x -= 2.625 / d) * x + 0.984375; };
const lathe = (pts, n = 96) => new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), n);

// Pesos: plato (-1 izquierda, 1 derecha), tamaño, sitio en el plato (x, z) y adónde van al despiezar (x, y, z)
const WEIGHTS = [
  { side: -1, s: 1.0, at: [-0.2, 0.12], out: [-3.9, 5.0, 0.5], mob: [-2.2, 5.7, 0.3] },
  { side: 1, s: 1.0, at: [0.22, 0.1], out: [3.9, 5.0, 0.5], mob: [2.2, 5.7, 0.3] },
  { side: -1, s: 0.78, at: [0.33, -0.22], out: [-4.2, 2.1, 0.9], mob: [-2.45, 0.55, 0.6] },
  { side: 1, s: 0.78, at: [-0.3, -0.2], out: [4.2, 2.1, 0.9], mob: [2.45, 0.55, 0.6] },
  { side: -1, s: 0.62, at: [0.12, 0.42], out: [0, 6.25, 0.4], mob: [0, 7.0, 0.2] },
];

export function mountBalanza3D({ stage, canvas, cards, hero, copy, fine, ST, introDelay = 0, onReady, onFail }) {
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { onFail && onFail(); return; }
  const dprMax = fine ? 1.75 : 1.5;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprMax));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  const camera = new PerspectiveCamera(28, 1, 0.1, 100);
  const key = new DirectionalLight(0xffffff, 1.6); key.position.set(4, 8, 6); scene.add(key);
  const rim = new DirectionalLight(0xdfe8ff, 1.3); rim.position.set(-5, 4, -4); scene.add(rim);
  scene.add(new HemisphereLight(0xffffff, 0x20242c, 0.35));

  // ---------- Materiales: plata pulida, plata satinada y pesos del color de acento ----------
  const silver = new MeshPhysicalMaterial({ color: 0xe6e9ee, metalness: 1, roughness: 0.13, clearcoat: 0.4, clearcoatRoughness: 0.08 });
  const satin = new MeshPhysicalMaterial({ color: 0xc9ced6, metalness: 1, roughness: 0.32 });
  const accent = new MeshPhysicalMaterial({ color: 0xc9a961, metalness: 1, roughness: 0.22, clearcoat: 0.3 });
  const readAccent = () => {
    const v = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    try { accent.color = new Color(v || '#c9a961'); } catch (e) { /* color no válido: se queda el dorado */ }
  };
  readAccent();
  document.addEventListener('alb:palette', () => { readAccent(); wake(); });

  const model = new Group();
  scene.add(model);
  const add = (geo, mat, parent = model) => { const m = new Mesh(geo, mat); parent.add(m); return m; };

  // ---------- Base escalonada, columna estriada y remate ----------
  add(lathe([[0, 0], [1.25, 0], [1.28, 0.03], [1.28, 0.13], [1.22, 0.17], [1.08, 0.19], [1.04, 0.23], [1.04, 0.31], [0.98, 0.35], [0.74, 0.39], [0.7, 0.44], [0.7, 0.5], [0.6, 0.55], [0.4, 0.6], [0.3, 0.68], [0.26, 0.78], [0, 0.78]]), silver);
  const bead = new TorusGeometry(1.15, 0.035, 16, 140); bead.rotateX(Math.PI / 2); bead.translate(0, 0.08, 0); add(bead, satin);
  const bead2 = new TorusGeometry(0.72, 0.028, 16, 120); bead2.rotateX(Math.PI / 2); bead2.translate(0, 0.47, 0); add(bead2, satin);
  add(lathe([[0, 0.78], [0.24, 0.78], [0.2, 0.86], [0.15, 0.92], [0.13, 1.0], [0.16, 1.06], [0.16, 1.12], [0.11, 1.17], [0.1, 1.3], [0.09, 3.3], [0.11, 3.34], [0.15, 3.38], [0.15, 3.44], [0.11, 3.48], [0.1, 3.7], [0, 3.7]]), silver);
  // Estrías de la columna
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    const f = add(new CylinderGeometry(0.018, 0.018, 2.0, 8), satin);
    f.position.set(Math.cos(a) * 0.093, 2.25, Math.sin(a) * 0.093);
  }
  const yoke = new TorusGeometry(0.2, 0.035, 16, 60, Math.PI); yoke.translate(0, 0, 0); const yk = add(yoke, silver); yk.position.y = 3.72; yk.scale.set(1, 1.6, 1);
  add(lathe([[0, 4.25], [0.06, 4.27], [0.1, 4.34], [0.11, 4.42], [0.08, 4.5], [0.04, 4.56], [0.05, 4.62], [0.02, 4.7], [0, 4.74]], 48), silver);
  const stem = add(new CylinderGeometry(0.035, 0.045, 0.24, 24), silver); stem.position.y = 4.16;

  // ---------- Cruz: arco con volutas en las puntas ----------
  const beam = new Group(); beam.position.y = PIVOT_Y; model.add(beam);
  const arc = new CatmullRomCurve3([[-ARM, -0.06], [-1.2, 0.06], [-0.5, 0.13], [0, 0.15], [0.5, 0.13], [1.2, 0.06], [ARM, -0.06]].map(([x, y]) => new Vector3(x, y, 0)));
  add(new TubeGeometry(arc, 200, 0.05, 20, false), silver, beam);
  const arc2 = new CatmullRomCurve3([[-1.4, -0.02], [-0.7, -0.08], [0, -0.1], [0.7, -0.08], [1.4, -0.02]].map(([x, y]) => new Vector3(x, y, 0)));
  add(new TubeGeometry(arc2, 160, 0.022, 14, false), satin, beam);
  [-1, 1].forEach((s) => {
    const knob = add(new SphereGeometry(0.09, 32, 16), silver, beam); knob.position.set(s * (ARM + 0.06), -0.06, 0);
    const tip = add(new ConeGeometry(0.05, 0.22, 20), silver, beam); tip.rotation.z = -s * Math.PI / 2; tip.position.set(s * (ARM + 0.22), -0.06, 0);
  });
  const hub = add(new CylinderGeometry(0.17, 0.17, 0.13, 48), silver, beam); hub.rotation.x = Math.PI / 2;
  [-1, 1].forEach((s) => { const c = add(new SphereGeometry(0.08, 32, 16), accent, beam); c.position.z = 0.07 * s; c.scale.z = 0.6; });
  const needle = add(new ConeGeometry(0.03, 0.55, 20), accent, beam); needle.position.y = 0.42;

  // ---------- Platos colgados con cadenas ----------
  const panMat = silver.clone(); panMat.side = DoubleSide;
  const linkGeo = new TorusGeometry(0.03, 0.0085, 8, 20); linkGeo.scale(1, 1.6, 1);
  const pans = [-1, 1].map((side) => {
    const hang = new Group(); hang.position.set(side * ARM, -0.06, 0); beam.add(hang);
    const hook = add(new TorusGeometry(0.06, 0.014, 12, 40), silver, hang); hook.position.y = -0.08;
    const ring = add(new TorusGeometry(0.05, 0.014, 12, 40), silver, hang); ring.rotation.x = Math.PI / 2; ring.position.y = -0.15;
    const top = new Vector3(0, -0.15, 0);
    const pitch = 0.064;
    const ends = [0, 1, 2].map((k) => { const a = (k / 3) * Math.PI * 2 + Math.PI / 2; return new Vector3(Math.cos(a) * (PAN_R - 0.05), -DROP + 0.12, Math.sin(a) * (PAN_R - 0.05)); });
    const n = Math.ceil(top.distanceTo(ends[0]) / pitch);
    const links = new InstancedMesh(linkGeo, satin, n * 3);
    const m = new Matrix4(), q = new Quaternion(), q2 = new Quaternion(), p = new Vector3(), up = new Vector3(0, 1, 0), one = new Vector3(1, 1, 1);
    let i = 0;
    ends.forEach((b) => {
      const dir = b.clone().sub(top).normalize();
      q.setFromUnitVectors(up, dir);
      for (let j = 0; j < n; j++) { p.copy(top).lerp(b, (j + 0.5) / n); q2.setFromAxisAngle(dir, j % 2 ? Math.PI / 2 : 0).multiply(q); m.compose(p, q2, one); links.setMatrixAt(i++, m); }
    });
    hang.add(links);
    const pan = add(lathe([[0, -0.18], [0.3, -0.175], [0.55, -0.15], [0.72, -0.1], [0.82, -0.04], [PAN_R, 0.01], [PAN_R + 0.02, 0.03], [PAN_R - 0.01, 0.04], [0.8, -0.01], [0.7, -0.065], [0.53, -0.11], [0.3, -0.135], [0, -0.14]], 128), silver, hang);
    pan.material = panMat; pan.position.y = -DROP + 0.12;
    return { side, hang, floor: -DROP + 0.12 - 0.14, swing: 0, swingV: 0 };
  });

  // ---------- Pesos ----------
  const wGeo = lathe([[0, 0], [0.3, 0], [0.32, 0.02], [0.32, 0.27], [0.29, 0.31], [0.13, 0.33], [0.1, 0.37], [0.13, 0.41], [0.13, 0.47], [0.08, 0.5], [0.05, 0.54], [0, 0.55]], 64);
  const W = WEIGHTS.map((w, i) => {
    const g = new Group(); scene.add(g);
    const mesh = add(wGeo, accent, g); mesh.scale.setScalar(w.s * 1.05);
    return { ...w, i, g, drop: 0, landed: false, wide: new Vector3(...w.out), narrow: new Vector3(...w.mob), out: new Vector3(...w.out), el: cards[i] || null };
  });

  // ---------- Sombra de contacto bajo la base ----------
  const sc = document.createElement('canvas'); sc.width = sc.height = 128;
  const sg = sc.getContext('2d'); const gr = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  sg.fillStyle = gr; sg.fillRect(0, 0, 128, 128);
  const shadow = new Mesh(new PlaneGeometry(4.6, 2.4), new MeshBasicMaterial({ map: new CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.005; scene.add(shadow);

  // ---------- Estado ----------
  let t = 0; let introAt = -1; let scrollP = 0; let scrollS = 0;
  let tilt = 0.3; let vel = 0;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  let raf = 0; let last = 0; let visible = true; let idle = 0;
  const tmp = new Vector3(); const mw = new Matrix4();
  let size = { w: 0, h: 0 };
  let stageW = 1;
  let wideLayout = true;

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    stageW = stage.clientWidth || w;
    wideLayout = window.matchMedia('(min-width: 981px)').matches;
    W.forEach((p) => p.out.copy(wideLayout ? p.wide : p.narrow));
    if (!w || !h || (w === size.w && h === size.h)) return;
    size = { w, h };
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    wake();
  };
  new ResizeObserver(resize).observe(canvas);

  const frame = (dt) => {
    t += dt;
    const since = introAt < 0 ? -1 : t - introAt;
    const intro = since < 0 ? 0 : easeOut(clamp(since / 1.6, 0, 1));
    scrollS += (scrollP - scrollS) * Math.min(1, dt * 7);
    const e = smooth(0, 1, scrollS); // despiece 0…1
    mouse.x += (mouse.tx - mouse.x) * 0.06; mouse.y += (mouse.ty - mouse.y) * 0.06;

    // Pesos que caen (uno cada 0,32 s después de que la balanza gire a su sitio) y masa en cada plato
    let massL = 0; let massR = 0;
    W.forEach((w) => {
      const st = since - 0.9 - w.i * 0.32;
      const before = w.drop;
      w.drop = st <= 0 ? 0 : clamp(st / 0.75, 0, 1);
      if (before < 1 && w.drop >= 1 && !w.landed) { w.landed = true; vel += w.side * -0.9 * w.s; pans[w.side < 0 ? 0 : 1].swingV += 1.2; }
      w.k = smooth(0.04 + w.i * 0.09, 0.42 + w.i * 0.09, e); // 0 en el plato, 1 en su sitio de despiece
      const m = w.landed ? w.s ** 3 * (1 - w.k) : 0;
      if (w.side < 0) massL += m; else massR += m;
    });
    // Equilibrio: la cruz se inclina hacia el plato con más masa, con muelle
    const goal = clamp((massL - massR) * 0.12, -0.22, 0.22) + (introAt < 0 ? 0.3 : 0);
    vel += (30 * (goal - tilt) - 4.6 * vel) * dt;
    tilt += vel * dt;
    beam.rotation.z = tilt;
    pans.forEach((p) => {
      p.swingV += (-p.swing * 26 - p.swingV * 3.2 - vel * 0.6) * dt;
      p.swing += p.swingV * dt;
      p.hang.rotation.z = -tilt + p.swing * 0.08;
    });

    // Giro de entrada y giro suave con el scroll
    model.rotation.y = (1 - intro) * -1.4 + e * 0.3 + Math.sin(t * 0.35) * 0.05 * (1 - e);
    model.position.y = (1 - intro) * -0.6;
    model.updateMatrixWorld(true);

    // Posición de cada peso: en el plato (con caída y rebote) o en su sitio de despiece
    W.forEach((w) => {
      const pan = pans[w.side < 0 ? 0 : 1];
      tmp.set(w.at[0], pan.floor + 0.005, w.at[1]);
      pan.hang.localToWorld(tmp);
      const fall = (1 - bounce(w.drop)) * 3.2;
      const inside = tmp.clone(); inside.y += fall;
      const k = w.k;
      const lift = Math.sin(k * Math.PI) * 0.9; // sale hacia arriba antes de irse a su sitio
      w.g.position.copy(inside).lerp(w.out, easeOut(k)); w.g.position.y += lift;
      w.g.rotation.set(k * 0.35 * w.side, t * 0.3 * k + w.i, k * -0.2);
      w.g.visible = w.drop > 0 || k > 0.01;
      w.g.scale.setScalar(w.drop > 0 || k > 0.01 ? 1 + k * 0.35 : 0.001);
    });

    // Cámara: al empezar, la balanza ocupa el escenario de la derecha; al despiezar se va al centro de la portada (el
    // lienzo es más ancho que el escenario, por detrás del texto) y la cámara se aleja para que quepan los pesos
    const tan = 2 * Math.tan(MathUtils.degToRad(camera.fov) / 2);
    const sw = Math.min(size.w, stageW * 1.2);
    const region = sw + (size.w * 0.96 - sw) * e;
    const needW = (6.7 + (wideLayout ? 5.4 : 1.2) * e) * (size.w / region);
    const needH = 5.3 + (wideLayout ? 2.5 : 3.6) * e;
    const dist = Math.max(needH / tan, needW / (tan * camera.aspect)) * (1 + (1 - intro) * 0.15);
    const cx = (size.w - sw / 2) + (size.w * 0.47 - (size.w - sw / 2)) * e;
    camera.setViewOffset(size.w, size.h, size.w / 2 - cx, 0, size.w, size.h);
    const yaw = 0.18 + mouse.x * 0.3;
    const pitch = 0.16 + mouse.y * -0.1 + e * 0.04;
    const look = new Vector3(0, 2.45 + e * (wideLayout ? 0.95 : 1.1), 0);
    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, look.y + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
    camera.lookAt(look);
    camera.updateMatrixWorld();

    renderer.render(scene, camera);
    if (copy && wideLayout) copy.style.filter = e > 0.001 ? `opacity(${(1 - 0.9 * smooth(0.05, 0.6, e)).toFixed(3)})` : '';

    // Fichas de los pesos: siguen a su peso en pantalla y aparecen al final del despiece
    const cw = size.w, ch = size.h;
    W.forEach((w) => {
      if (!w.el) return;
      const o = smooth(0.55 + w.i * 0.06, 0.85 + w.i * 0.03, e);
      const side = !wideLayout ? 'b' : w.out.x < -0.5 ? 'l' : 'r';
      tmp.copy(w.g.position); tmp.y += side === 'b' ? -0.1 : 0.25; tmp.project(camera);
      const x = (tmp.x * 0.5 + 0.5) * cw; const y = (-tmp.y * 0.5 + 0.5) * ch;
      const gap = 44 * (1 + 0.2 * w.s);
      w.el.style.opacity = o.toFixed(3);
      w.el.style.transform = side === 'b'
        ? `translate3d(${x.toFixed(1)}px,${(y + 8 + (1 - o) * 12).toFixed(1)}px,0) translate(-50%,0)`
        : side === 'l'
          ? `translate3d(${(x - gap + (1 - o) * 16).toFixed(1)}px,${y.toFixed(1)}px,0) translate(-100%,-50%)`
          : `translate3d(${(x + gap - (1 - o) * 16).toFixed(1)}px,${y.toFixed(1)}px,0) translate(0,-50%)`;
      w.el.dataset.side = side;
    });

    const busy = (introAt >= 0 && since < 3.2) || Math.abs(vel) > 0.002 || Math.abs(scrollP - scrollS) > 0.0005 || Math.abs(mouse.tx - mouse.x) > 0.002 || Math.abs(mouse.ty - mouse.y) > 0.002 || pans.some((p) => Math.abs(p.swingV) > 0.002);
    return busy;
  };

  const loop = (now) => {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    const busy = frame(dt);
    idle = busy ? 0 : idle + dt;
    if (visible && idle < 0.4) raf = requestAnimationFrame(loop); else last = 0;
  };
  function wake() { idle = 0; if (!raf && visible) raf = requestAnimationFrame(loop); }

  resize();
  frame(0);
  onReady && onReady();

  // Entrada cuando se ve buena parte del escenario
  const io = new IntersectionObserver((es) => {
    es.forEach((en) => {
      visible = en.isIntersecting;
      if (visible && introAt < 0 && en.intersectionRatio > 0.2) introAt = t + Math.max(0.1, introDelay);
      if (visible) wake();
    });
  }, { threshold: [0, 0.2, 0.5] });
  io.observe(stage);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) wake(); });

  // Despiece con el scroll: en pantalla ancha la portada se queda fija mientras se despieza; en estrecha, al pasar
  if (ST) {
    const onUpdate = (self) => { scrollP = self.progress; wake(); };
    if (window.matchMedia('(min-width: 981px)').matches) ST.create({ trigger: hero, start: 'top top', end: '+=110%', pin: true, scrub: 0.5, onUpdate, refreshPriority: 1 });
    else ST.create({ trigger: stage, start: 'top 65%', end: 'bottom 20%', scrub: 0.5, onUpdate });
  }

  if (fine) {
    hero.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      mouse.tx = (e.clientX / innerWidth) * 2 - 1; mouse.ty = (e.clientY / innerHeight) * 2 - 1; wake();
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { mouse.tx = 0; mouse.ty = 0; wake(); }, { passive: true });
  }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; onFail && onFail(); });
}

if (typeof window !== 'undefined') window.albMountBalanza3D = mountBalanza3D;
