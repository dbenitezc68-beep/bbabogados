// A09 · Constelación de la balanza. En la llamada final, unos cientos de partículas unidas por hilos de luz forman
// una balanza (la del derecho, la del logo). Se montan al entrar en pantalla, respiran, se apartan del ratón o del
// dedo y vuelven a su sitio. Lienzo 2D, colores de la paleta; solo se dibuja mientras se ve.
import { $, onVisible, pointerIn } from './util.js';

// Trazos de la balanza en unidades (x de -0.75 a 0.75, y de 0 a 1 hacia arriba)
function shape() {
  const segs = [];
  const line = (x1, y1, x2, y2, w = 1) => segs.push({ k: 'l', x1, y1, x2, y2, w });
  const arc = (cx, cy, rx, ry, a0, a1, w = 1) => segs.push({ k: 'a', cx, cy, rx, ry, a0, a1, w });
  line(-0.27, 0.02, 0.27, 0.02); line(-0.27, 0.02, -0.2, 0.075); line(0.27, 0.02, 0.2, 0.075); line(-0.2, 0.075, 0.2, 0.075);
  line(-0.09, 0.075, -0.05, 0.12); line(0.09, 0.075, 0.05, 0.12);
  line(-0.018, 0.12, -0.018, 0.79); line(0.018, 0.12, 0.018, 0.79);
  arc(0, 0.835, 0.04, 0.04, 0, Math.PI * 2);
  line(-0.55, 0.765, 0.55, 0.765, 1.2);
  [-1, 1].forEach((s) => {
    const x = s * 0.55;
    arc(x, 0.765, 0.02, 0.02, 0, Math.PI * 2, 0.6);
    line(x, 0.765, x - 0.17, 0.43, 0.8); line(x, 0.765, x + 0.17, 0.43, 0.8);
    arc(x, 0.43, 0.18, 0.085, Math.PI, Math.PI * 2, 1.3);
    line(x - 0.18, 0.43, x + 0.18, 0.43, 0.7);
  });
  arc(0, 0.46, 0.74, 0.74, 0, Math.PI * 2, 0.35); // aro de la marca, más disperso
  return segs;
}

function sample(n) {
  const segs = shape();
  const len = (s) => (s.k === 'l' ? Math.hypot(s.x2 - s.x1, s.y2 - s.y1) : Math.abs(s.a1 - s.a0) * (s.rx + s.ry) / 2);
  const total = segs.reduce((a, s) => a + len(s) * s.w, 0);
  const pts = [];
  segs.forEach((s) => {
    const m = Math.max(2, Math.round((n * len(s) * s.w) / total));
    for (let i = 0; i < m; i++) {
      const t = (i + Math.random() * 0.6) / m;
      const j = () => (Math.random() - 0.5) * 0.012;
      if (s.k === 'l') pts.push([s.x1 + (s.x2 - s.x1) * t + j(), s.y1 + (s.y2 - s.y1) * t + j()]);
      else { const a = s.a0 + (s.a1 - s.a0) * t; pts.push([s.cx + Math.cos(a) * s.rx + j(), s.cy + Math.sin(a) * s.ry + j()]); }
    }
  });
  return pts;
}

export function initConstellation(ctx) {
  const { fx, motion, fine } = ctx;
  const sec = $('.cta-final');
  if (!sec || !motion || !fx.on('A09')) return;
  const cv = document.createElement('canvas');
  cv.className = 'cst';
  cv.setAttribute('aria-hidden', 'true');
  sec.insertBefore(cv, sec.querySelector('.wrap'));
  sec.classList.add('has-cst');
  const g = cv.getContext('2d');
  if (!g) return;

  const N = innerWidth < 760 ? 230 : 380;
  const unit = sample(N);
  const n = unit.length;
  const P = { hx: new Float32Array(n), hy: new Float32Array(n), x: new Float32Array(n), y: new Float32Array(n), vx: new Float32Array(n), vy: new Float32Array(n), ph: new Float32Array(n), s: new Float32Array(n) };
  for (let i = 0; i < n; i++) { P.ph[i] = Math.random() * 6.28; P.s[i] = 0.7 + Math.random() * 0.9; }
  let W = 0, H = 0, dpr = 1, alpha = 1;
  let col = { dot: '#fff', line: '255,255,255' };
  const readColors = () => {
    const cs = getComputedStyle(sec);
    col = { dot: cs.getPropertyValue('--accent-line').trim() || '#d9b46a', line: cs.getPropertyValue('--chalk').trim() || '#f2efe7' };
    const h = col.line.replace('#', '');
    col.rgb = [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)).join(',');
  };
  readColors();
  document.addEventListener('alb:palette', () => { readColors(); wake(); });

  let placed = false;
  const layout = () => {
    dpr = Math.min(1.5, devicePixelRatio || 1); // puntos y líneas finas: 1,5 basta y el lienzo pesa casi la mitad
    W = sec.clientWidth;
    H = sec.clientHeight;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    const wide = W >= 900;
    const S = wide ? Math.min(H * 0.58, W * 0.3) : Math.min(W * 0.6, H * 0.26);
    const cx = wide ? W * 0.77 : W * 0.56;
    const by = wide ? H * 0.5 + S * 0.44 : H - S * 0.12;
    alpha = wide ? 1 : 0.42;
    for (let i = 0; i < n; i++) {
      P.hx[i] = cx + unit[i][0] * S;
      P.hy[i] = by - unit[i][1] * S;
      if (!placed) { P.x[i] = Math.random() * W; P.y[i] = Math.random() * H; }
    }
    placed = true;
  };
  layout();

  const mouse = { x: -1e4, y: -1e4, on: false };
  const at = pointerIn(sec);
  const toLocal = (e) => { const [x, y, w, h] = at(e); mouse.x = x * w; mouse.y = y * h; };
  sec.addEventListener('pointermove', (e) => { toLocal(e); mouse.on = true; wake(); }, { passive: true });
  sec.addEventListener('pointerleave', () => { mouse.on = false; mouse.x = mouse.y = -1e4; });
  // En táctil, un toque es una onda que dispersa las partículas
  let kick = null;
  sec.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; toLocal(e); kick = { x: mouse.x, y: mouse.y }; mouse.x = mouse.y = -1e4; wake(); }, { passive: true });

  let raf = 0, last = 0, t = 0, born = -1, visible = false, calm = 0;
  const D = innerWidth < 760 ? 30 : 36;
  // Rejilla de vecinas reutilizable (lista enlazada en arrays): no se crea nada nuevo en cada fotograma
  let gw = 1, gh = 1, head = new Int32Array(1);
  const next = new Int32Array(n);
  const cellOf = (x, y) => Math.min(gw - 1, Math.max(0, (x / D) | 0)) + Math.min(gh - 1, Math.max(0, (y / D) | 0)) * gw;
  const frame = (now) => {
    raf = 0;
    // En reposo (montada, sin ratón ni dedo y casi quieta) basta con 30 fotogramas por segundo
    if (calm > 0.5 && last && now - last < 31) { if (visible) raf = requestAnimationFrame(frame); return; }
    const dt = Math.min(0.033, last ? (now - last) / 1000 : 0.016);
    last = now;
    t += dt;
    if (born < 0) born = t;
    const k = Math.min(1, (t - born) / 1.8); // el montaje inicial
    const K = 10 + 60 * k * k;
    const R = fine ? 120 : 0;
    const damp = Math.pow(0.0025, dt);
    let fast = 0;
    for (let i = 0; i < n; i++) {
      const tx = P.hx[i] + Math.sin(t * 0.9 + P.ph[i]) * 1.6;
      const ty = P.hy[i] + Math.cos(t * 0.75 + P.ph[i] * 1.3) * 1.6;
      let ax = (tx - P.x[i]) * K;
      let ay = (ty - P.y[i]) * K;
      if (mouse.on && R) {
        const dx = P.x[i] - mouse.x, dy = P.y[i] - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < R * R && d2 > 0.01) { const d = Math.sqrt(d2); const f = (1 - d / R) ** 2 * 9000; ax += (dx / d) * f; ay += (dy / d) * f; }
      }
      if (kick) {
        const dx = P.x[i] - kick.x, dy = P.y[i] - kick.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 200) { const f = (1 - d / 200) * 900; P.vx[i] += (dx / d) * f; P.vy[i] += (dy / d) * f; }
      }
      P.vx[i] = (P.vx[i] + ax * dt) * damp;
      P.vy[i] = (P.vy[i] + ay * dt) * damp;
      P.x[i] += P.vx[i] * dt;
      P.y[i] += P.vy[i] * dt;
      const sp = Math.abs(P.vx[i]) + Math.abs(P.vy[i]);
      if (sp > fast) fast = sp;
    }
    calm = k >= 1 && !mouse.on && !kick && fast < 24 ? calm + dt : 0;
    kick = null;
    // Dibujo: hilos entre vecinas cercanas (rejilla para no comparar todas con todas) y después los puntos
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.globalAlpha = alpha;
    const cw = Math.max(1, Math.ceil(W / D) + 1);
    const chh = Math.max(1, Math.ceil(H / D) + 1);
    if (cw !== gw || chh !== gh) { gw = cw; gh = chh; head = new Int32Array(gw * gh); }
    head.fill(-1);
    for (let i = 0; i < n; i++) { const c = cellOf(P.x[i], P.y[i]); next[i] = head[c]; head[c] = i; }
    g.lineWidth = 0.7;
    // Los hilos se agrupan en 4 intensidades: 4 trazos por fotograma en vez de uno por hilo
    const paths = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    for (let i = 0; i < n; i++) {
      const c0 = cellOf(P.x[i], P.y[i]);
      const gx = c0 % gw, gy = (c0 / gw) | 0;
      for (let ox = 0; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
        if (ox === 0 && oy < 0) continue;
        const cx = gx + ox, cy = gy + oy;
        if (cx >= gw || cy < 0 || cy >= gh) continue;
        for (let j = head[cx + cy * gw]; j >= 0; j = next[j]) {
          if (ox === 0 && oy === 0 && j <= i) continue;
          const dx = P.x[i] - P.x[j], dy = P.y[i] - P.y[j];
          const d2 = dx * dx + dy * dy;
          if (d2 > D * D) continue;
          const p = paths[Math.min(3, ((1 - Math.sqrt(d2) / D) * 4) | 0)];
          p.moveTo(P.x[i], P.y[i]); p.lineTo(P.x[j], P.y[j]);
        }
      }
    }
    paths.forEach((p, b) => { g.strokeStyle = `rgba(${col.rgb},${(((b + 0.5) / 4) * 0.34 * k).toFixed(3)})`; g.stroke(p); });
    g.fillStyle = col.dot;
    const dots = new Path2D();
    for (let i = 0; i < n; i++) {
      const r = P.s[i] * (1 + 0.35 * Math.sin(t * 2.2 + P.ph[i] * 3));
      dots.moveTo(P.x[i] + r, P.y[i]); dots.arc(P.x[i], P.y[i], r, 0, 6.2832);
    }
    g.fill(dots);
    g.globalAlpha = 1;
    if (visible) raf = requestAnimationFrame(frame);
    else last = 0;
  };
  function wake() { calm = 0; if (!raf && visible) raf = requestAnimationFrame(frame); }
  onVisible(sec, (v) => { visible = v; if (v) wake(); }, '0px');
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { layout(); wake(); }, 150); }, { passive: true });
}
