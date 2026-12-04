// A12 · Pasillo 3D de fases. En el área de cliente, las siete fases de la consulta son paneles colocados a lo largo
// de un pasillo en 3D (CSS) con suelo de rejilla, marcos de luz y polvo en suspensión, dibujados en un lienzo 2D con
// la misma perspectiva. La sección se fija y el scroll hace avanzar la cámara fase a fase, con una pausa en cada una.
// Sin el efecto (o sin JavaScript) las fases se ven como una rejilla de tarjetas.
import { $, $$, onVisible } from './util.js';

const smooth = (t) => t * t * (3 - 2 * t);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function initCorridor(ctx) {
  const { fx, motion, ST, fine } = ctx;
  const sec = $('.corr');
  if (!sec || !motion || !ST || !fx.on('A12')) return;
  const stage = $('[data-corr]', sec);
  const view = $('.corr-view', sec);
  const list = $('.corr-list', sec);
  const panels = $$('.corr-p', sec);
  const N = panels.length;
  if (!stage || !view || !list || N < 2) return;
  const cv = document.createElement('canvas');
  cv.className = 'corr-cv';
  cv.setAttribute('aria-hidden', 'true');
  const g = cv.getContext('2d');
  if (!g) return;
  view.insertBefore(cv, list);
  sec.classList.add('is-3d');
  const hudN = $('[data-corr-n]', sec);
  const hudBar = $('[data-corr-bar]', sec);

  // Colores de la paleta (cualquier formato CSS, también color-mix) pasados a «r,g,b» con un píxel de prueba
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
  probe.setAttribute('aria-hidden', 'true');
  stage.appendChild(probe);
  const px = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgbOf = (v, fb) => {
    probe.style.color = fb;
    probe.style.color = v;
    const c = getComputedStyle(probe).color;
    if (!px) return '200,200,200';
    px.clearRect(0, 0, 1, 1);
    px.fillStyle = '#888';
    px.fillStyle = c;
    px.fillRect(0, 0, 1, 1);
    const d = px.getImageData(0, 0, 1, 1).data;
    return `${d[0]},${d[1]},${d[2]}`;
  };
  let colA = '217,180,106';
  let colF = '242,239,231';
  const readColors = () => { colA = rgbOf('var(--accent-line)', '#d9b46a'); colF = rgbOf('var(--fg)', '#f2efe7'); };
  readColors();
  document.addEventListener('alb:palette', () => { readColors(); dirty = true; wake(); });

  // Medidas: perspectiva, separación entre fases, horizonte y suelo
  let W = 0, H = 0, dpr = 1, P = 1000, GAP = 760, ox = 0, oy = 0, yF = 0, GW = 0, GH = 0, FAR = 0, zNear = 0, wide = true;
  let dirty = true;
  const layout = () => {
    W = stage.clientWidth;
    H = stage.clientHeight;
    if (!W || !H) return;
    wide = W >= 900;
    dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    P = wide ? 1000 : 720;
    GAP = wide ? 780 : 600;
    ox = W / 2;
    oy = H * (wide ? 0.55 : 0.58);
    yF = H * (wide ? 0.33 : 0.3);
    GW = wide ? Math.min(W * 0.4, 640) : W * 0.47;
    GH = H * 0.3;
    FAR = GAP * (N + 0.4);
    zNear = P * 0.72;
    view.style.perspective = P + 'px';
    panels.forEach((p, i) => {
      const w = p.offsetWidth;
      const h = p.offsetHeight;
      const x = wide ? (i % 2 ? 1 : -1) * Math.min(W * 0.16, 250) : 0;
      const ry = wide ? (i % 2 ? -13 : 13) : 0;
      p.style.transform = `translate3d(${(ox + x - w / 2).toFixed(1)}px, ${(oy - h / 2).toFixed(1)}px, ${(-i * GAP).toFixed(1)}px) rotateY(${ry}deg)`;
    });
    dirty = true;
  };

  // Polvo en suspensión (coordenadas relativas a la cámara)
  const dust = Array.from({ length: innerWidth < 760 ? 46 : 80 }, () => ({ x: Math.random() - 0.5, y: Math.random(), z: Math.random(), s: 0.6 + Math.random() * 0.9 }));

  // Recorrido: el scroll se reparte entre las fases con una pausa en cada una
  const along = (p) => {
    const u = clamp(p, 0, 1) * (N - 1);
    const i = Math.min(N - 2, Math.floor(u));
    const k = clamp((u - i - 0.16) / 0.68, 0, 1);
    return i + smooth(k);
  };
  let pos = 0; // fase (con decimales) que pide el scroll
  let cam = 0; // posición actual de la cámara en px
  let mxT = 0, myT = 0, mx = 0, my = 0;
  let shown = -1;
  let raf = 0, last = 0, visible = false;

  const fog = (z) => clamp((z + FAR) / (FAR + P * 0.2), 0, 1) ** 1.5 * clamp((zNear - z) / (P * 0.4), 0, 1);

  const draw = (pox, poy, dt) => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const fy = oy + yF; // altura del suelo en el plano de la pantalla
    const sc = (z) => P / (P - z);
    // Rejilla del suelo: líneas transversales que avanzan con la cámara
    const S = wide ? 150 : 120;
    const k0 = Math.ceil((cam - zNear) / S);
    const k1 = Math.floor((cam + FAR) / S);
    const XR = W * 1.4;
    g.lineWidth = 1;
    for (let k = k0; k <= k1; k++) {
      const z = -k * S + cam;
      const a = fog(z) * 0.34;
      if (a < 0.01) continue;
      const s = sc(z);
      const y = poy + (fy - poy) * s;
      g.strokeStyle = `rgba(${colA},${a.toFixed(3)})`;
      g.beginPath();
      g.moveTo(pox + (ox - XR - pox) * s, y);
      g.lineTo(pox + (ox + XR - pox) * s, y);
      g.stroke();
    }
    // Líneas longitudinales hacia el horizonte
    const S2 = wide ? 120 : 84;
    const sN = sc(zNear * 0.9);
    const sF = sc(-FAR);
    for (let m = -14; m <= 14; m++) {
      const x = ox + m * S2;
      const x1 = pox + (x - pox) * sN, y1 = poy + (fy - poy) * sN;
      const x2 = pox + (x - pox) * sF, y2 = poy + (fy - poy) * sF;
      const gr = g.createLinearGradient(x1, y1, x2, y2);
      const edge = 1 - Math.abs(m) / 15;
      gr.addColorStop(0, `rgba(${colA},0)`);
      gr.addColorStop(0.12, `rgba(${colA},${(0.3 * edge).toFixed(3)})`);
      gr.addColorStop(1, `rgba(${colA},0)`);
      g.strokeStyle = gr;
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.stroke();
    }
    // Marcos de luz: un portal detrás de cada fase
    for (let i = 0; i < N; i++) {
      const z = -i * GAP - GAP * 0.42 + cam;
      const a = fog(z) * (z > 0 ? clamp(1 - z / (GAP * 0.4), 0, 1) : 1);
      if (a < 0.01) continue;
      const s = sc(z);
      const xl = pox + (ox - GW - pox) * s, xr = pox + (ox + GW - pox) * s;
      const yt = poy + (oy - GH - poy) * s, yb = poy + (fy - poy) * s;
      const near = clamp(1 - (-z) / (GAP * 2.2), 0, 1);
      g.beginPath();
      g.moveTo(xl, yb); g.lineTo(xl, yt); g.lineTo(xr, yt); g.lineTo(xr, yb);
      g.strokeStyle = `rgba(${colA},${(a * 0.16).toFixed(3)})`;
      g.lineWidth = Math.max(1, 7 * s);
      g.stroke();
      g.strokeStyle = `rgba(${colA},${(a * (0.42 + 0.4 * near)).toFixed(3)})`;
      g.lineWidth = Math.max(0.8, 1.3 * s);
      g.stroke();
      // Marcas en las esquinas del portal
      const c = 16 * s;
      g.fillStyle = `rgba(${colA},${(a * 0.9).toFixed(3)})`;
      g.fillRect(xl - c * 0.15, yt - c * 0.15, c, c * 0.3);
      g.fillRect(xr - c * 0.85, yt - c * 0.15, c, c * 0.3);
    }
    // Polvo: se acerca despacio y con la cámara
    const span = zNear + FAR;
    const bins = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    dust.forEach((d) => {
      d.z += dt * 0.012;
      if (d.z > 1) d.z -= 1;
      const z = ((d.z * span + cam) % span) - FAR;
      const s = sc(z);
      const a = fog(z);
      if (a < 0.05) return;
      const x = pox + (ox + d.x * W * 1.5 - pox) * s;
      const y = poy + (oy - GH * 1.2 + d.y * (yF + GH * 1.2) - poy) * s;
      if (x < -10 || x > W + 10 || y < -10 || y > H + 10) return;
      const r = Math.min(3.2, d.s * 1.1 * s);
      const b = bins[Math.min(3, (a * 4) | 0)];
      b.moveTo(x + r, y);
      b.arc(x, y, r, 0, 6.2832);
    });
    bins.forEach((b, i) => { g.fillStyle = `rgba(${colF},${(((i + 0.5) / 4) * 0.55).toFixed(3)})`; g.fill(b); });
  };

  const frame = (now) => {
    raf = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    const target = pos * GAP;
    const dc = target - cam;
    cam = Math.abs(dc) < 0.05 ? target : cam + dc * Math.min(1, dt * 7);
    mx += (mxT - mx) * Math.min(1, dt * 3.5);
    my += (myT - my) * Math.min(1, dt * 3.5);
    const pox = ox + mx * (wide ? 34 : 0);
    const poy = oy + my * (wide ? 20 : 0);
    if (dirty || Math.abs(dc) > 0.05 || Math.abs(mxT - mx) > 0.001 || Math.abs(myT - my) > 0.001) {
      dirty = false;
      view.style.perspectiveOrigin = `${pox.toFixed(1)}px ${poy.toFixed(1)}px`;
      list.style.transform = `translate3d(0, 0, ${cam.toFixed(1)}px)`;
      panels.forEach((p, i) => {
        const z = -i * GAP + cam;
        const o = z > 0 ? clamp(1 - z / (GAP * 0.42), 0, 1) : clamp(1 + (z + GAP * 0.9) / (GAP * 4), 0.08, 1);
        p.style.opacity = o.toFixed(3);
        p.classList.toggle('is-on', z > -GAP * 0.4 && z < GAP * 0.22);
      });
      const cur = clamp(Math.round(cam / GAP), 0, N - 1);
      if (cur !== shown && hudN) { shown = cur; hudN.textContent = String(cur + 1).padStart(2, '0'); }
      if (hudBar) hudBar.style.transform = `scaleX(${clamp(cam / ((N - 1) * GAP), 0, 1).toFixed(4)})`;
    }
    draw(pox, poy, dt);
    if (visible) raf = requestAnimationFrame(frame);
    else last = 0;
  };
  function wake() { if (!raf && visible) raf = requestAnimationFrame(frame); }

  if (fine) {
    stage.addEventListener('pointermove', (e) => { mxT = (e.clientX / innerWidth - 0.5) * 2; myT = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
    stage.addEventListener('pointerleave', () => { mxT = 0; myT = 0; });
  }

  layout();
  ST.create({
    trigger: stage,
    start: 'top top',
    end: () => '+=' + Math.round(innerHeight * (innerWidth >= 900 ? 0.8 : 0.7) * (N - 1)),
    pin: true,
    scrub: true,
    anticipatePin: 1,
    invalidateOnRefresh: true,
    onUpdate: (self) => { pos = along(self.progress); wake(); },
    onRefresh: (self) => { layout(); pos = along(self.progress); wake(); },
  });
  onVisible(stage, (v) => { visible = v; if (v) wake(); }, '60px');
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { layout(); wake(); });
}
