// Mini motor WebGL2 para escenas 3D pequeñas, sin librerías (como la pesa y la barra de la muestra de Ímpetu):
// matrices, mallas por revolución, cajas, un sombreado metálico de estudio, sombras suaves en el suelo y chispas.
import { cssSize } from './util.js';

// ---------- Matrices 4 × 4 (por columnas, como las espera WebGL) ----------
export const m4 = {
  id: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
    return o;
  },
  persp(fov, asp, n, f) {
    const t = 1 / Math.tan(fov / 2);
    const o = new Float32Array(16);
    o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = (2 * f * n) / (n - f);
    return o;
  },
  look(e, c, u = [0, 1, 0]) {
    const z = norm(sub(e, c));
    const x = norm(cross(u, z));
    const y = cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]);
  },
  t: (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]),
  s: (x, y = x, z = x) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]),
  rz(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
  ry(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); },
  rx(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); },
  // Lleva el eje Y de una malla unitaria del punto a al b, con radio r (cuerdas, agujas)
  span(a, b, r) {
    const d = sub(b, a);
    const len = Math.hypot(...d) || 1e-6;
    const y = d.map((v) => v / len);
    const x = norm(cross(Math.abs(y[1]) > 0.99 ? [1, 0, 0] : [0, 1, 0], y));
    const z = cross(x, y);
    return new Float32Array([x[0] * r, x[1] * r, x[2] * r, 0, y[0] * len, y[1] * len, y[2] * len, 0, z[0] * r, z[1] * r, z[2] * r, 0, a[0], a[1], a[2], 1]);
  },
  // Punto del espacio → píxeles de pantalla (para las etiquetas HTML que acompañan a los objetos)
  project(vp, p, w, h) {
    const x = vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12];
    const y = vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13];
    const ww = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15];
    return [((x / ww) * 0.5 + 0.5) * w, (1 - ((y / ww) * 0.5 + 0.5)) * h, ww];
  },
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
export const apply = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];

// ---------- Geometría ----------
// Superficie de revolución a partir de un perfil [[radio, altura], …] de abajo arriba. Un punto repetido marca una
// arista viva (cada lado con su normal), el resto se suaviza.
export function lathe(prof, seg = 56) {
  const n = prof.length;
  const segN = [];
  for (let i = 0; i < n - 1; i++) {
    const dr = prof[i + 1][0] - prof[i][0];
    const dy = prof[i + 1][1] - prof[i][1];
    const l = Math.hypot(dr, dy);
    segN.push(l < 1e-6 ? null : [dy / l, -dr / l]);
  }
  const same = (a, b) => a && b && Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;
  const vn = prof.map((p, i) => {
    const a = i > 0 && !same(p, prof[i - 1]) ? segN[i - 1] : null;
    const b = i < n - 1 && !same(p, prof[i + 1]) ? segN[i] : null;
    const v = a && b ? [a[0] + b[0], a[1] + b[1]] : a || b || [0, 1];
    const l = Math.hypot(v[0], v[1]) || 1;
    return [v[0] / l, v[1] / l];
  });
  const pos = [];
  const nor = [];
  const idx = [];
  for (let j = 0; j <= seg; j++) {
    const a = (j / seg) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    prof.forEach(([r, y], i) => { pos.push(r * c, y, r * s); nor.push(vn[i][0] * c, vn[i][1], vn[i][0] * s); });
  }
  for (let j = 0; j < seg; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = (j + 1) * n + i;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  return { pos, nor, idx };
}

export function box(w, h, d) {
  const x = w / 2, y = h / 2, z = d / 2;
  const F = [[[1, 0, 0], [[x, -y, -z], [x, y, -z], [x, y, z], [x, -y, z]]], [[-1, 0, 0], [[-x, -y, z], [-x, y, z], [-x, y, -z], [-x, -y, -z]]],
    [[0, 1, 0], [[-x, y, -z], [-x, y, z], [x, y, z], [x, y, -z]]], [[0, -1, 0], [[-x, -y, z], [-x, -y, -z], [x, -y, -z], [x, -y, z]]],
    [[0, 0, 1], [[x, -y, z], [x, y, z], [-x, y, z], [-x, -y, z]]], [[0, 0, -1], [[-x, -y, -z], [-x, y, -z], [x, y, -z], [x, -y, -z]]]];
  const pos = [], nor = [], idx = [];
  F.forEach(([n, q], f) => { q.forEach((p) => { pos.push(...p); nor.push(...n); }); const o = f * 4; idx.push(o, o + 1, o + 2, o, o + 2, o + 3); });
  return { pos, nor, idx };
}

// Gira una malla (para tumbar un cilindro hecho con lathe sobre el eje X)
export function turn(g, m) {
  const pos = [], nor = [];
  for (let i = 0; i < g.pos.length; i += 3) {
    pos.push(...apply(m, [g.pos[i], g.pos[i + 1], g.pos[i + 2]]));
    const n = [g.nor[i], g.nor[i + 1], g.nor[i + 2]];
    nor.push(m[0] * n[0] + m[4] * n[1] + m[8] * n[2], m[1] * n[0] + m[5] * n[1] + m[9] * n[2], m[2] * n[0] + m[6] * n[1] + m[10] * n[2]);
  }
  return { pos, nor, idx: g.idx };
}

// ---------- Sombreadores ----------
const VS = `#version 300 es
in vec3 p; in vec3 n;
uniform mat4 uM, uVP;
out vec3 vN, vW;
void main(){ vec4 w = uM * vec4(p, 1.); vW = w.xyz; vN = mat3(uM) * n; gl_Position = uVP * w; }`;

// Metal de estudio: reflejo de un entorno pintado (cielo, suelo y dos cajas de luz), brillo especular y borde
const FS = `#version 300 es
precision highp float;
in vec3 vN, vW;
uniform vec3 uCam, uCol, uSky, uFloor, uKey, uRim;
uniform float uMetal, uRough, uAlpha, uGlow;
out vec4 o;
vec3 env(vec3 r){
  vec3 c = mix(uFloor, uSky, smoothstep(-.35, .7, r.y));
  c += uKey * smoothstep(.62, .96, dot(r, normalize(vec3(-.55, .7, .45)))) * 2.4;
  c += uRim * smoothstep(.78, .99, dot(r, normalize(vec3(.9, .25, -.3)))) * 1.6;
  c += uKey * smoothstep(.9, 1., dot(r, normalize(vec3(.2, .95, .2)))) * .8;
  c += uKey * .16 * exp(-r.y * r.y * 26.);
  return c;
}
void main(){
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(uCam - vW);
  vec3 L = normalize(vec3(-.5, .85, .6));
  vec3 H = normalize(L + V);
  float sh = mix(6., 180., 1. - uRough);
  float spec = pow(max(dot(N, H), 0.), sh) * (sh + 8.) / 50.;
  vec3 R = reflect(-V, N);
  vec3 e = env(R);
  float fr = pow(1. - max(dot(N, V), 0.), 4.);
  vec3 dif = uCol * (uSky * .45 + max(dot(N, L), 0.) * uKey * .8);
  vec3 c = mix(dif, uCol * e, uMetal) + spec * mix(vec3(.5), uCol, uMetal) * uKey + fr * e * .3 + uCol * uGlow;
  c = c / (1. + c);
  o = vec4(pow(c, vec3(1. / 2.2)) * uAlpha, uAlpha);
}`;

// Suelo: sombras de contacto difusas bajo cada objeto y un halo del color de acento
const VS_FLOOR = `#version 300 es
in vec3 p; uniform mat4 uVP; out vec2 vP;
void main(){ vP = p.xz; gl_Position = uVP * vec4(p, 1.); }`;
const FS_FLOOR = `#version 300 es
precision highp float;
in vec2 vP;
uniform vec4 uSh[4];
uniform vec3 uHalo;
out vec4 o;
void main(){
  float a = 0.;
  for (int i = 0; i < 4; i++) { float d = length(vP - uSh[i].xy) / uSh[i].z; a = max(a, exp(-d * d * 2.2) * uSh[i].w); }
  float h = exp(-dot(vP, vP) * .09) * .22;
  float s = a * .85;
  o = vec4(pow(uHalo, vec3(1. / 2.2)) * h * (1. - s), s + h * (1. - s));
}`;

// Chispas: puntos aditivos que nacen, suben y se apagan
const VS_PTS = `#version 300 es
in vec3 p; in float l;
uniform mat4 uVP; uniform float uPx;
out float vL;
void main(){ vL = l; vec4 c = uVP * vec4(p, 1.); gl_Position = c; gl_PointSize = uPx * (0.4 + l) / c.w; }`;
const FS_PTS = `#version 300 es
precision highp float;
in float vL; uniform vec3 uCol; out vec4 o;
void main(){ vec2 d = gl_PointCoord - .5; float a = smoothstep(.5, 0., length(d)) * vL; o = vec4(pow(uCol, vec3(1. / 2.2)) * a, a * .2); }`;

// Compilar y enlazar no bloquea; lo que bloquea es preguntar si ha terminado. Por eso se separa en dos pasos: se
// lanza la compilación y se pregunta cuando la tarjeta ya ha acabado (sin congelar la página mientras tanto).
function startProgram(gl, vs, fs) {
  const mk = (t, src) => { const sh = gl.createShader(t); gl.shaderSource(sh, src); gl.compileShader(sh); return sh; };
  const pr = gl.createProgram();
  const v = mk(gl.VERTEX_SHADER, vs);
  const f = mk(gl.FRAGMENT_SHADER, fs);
  gl.attachShader(pr, v);
  gl.attachShader(pr, f);
  gl.linkProgram(pr);
  return { pr, v, f };
}
function finishProgram(gl, { pr, v, f }) {
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) || gl.getShaderInfoLog(v) || gl.getShaderInfoLog(f));
  const u = {};
  const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(pr, i).name.replace('[0]', ''); u[name] = gl.getUniformLocation(pr, name); }
  return { pr, u };
}
// Espera (fotograma a fotograma) a que la tarjeta termine de compilar; con KHR_parallel_shader_compile se sabe sin
// bloquear y, sin él, se dan unos fotogramas de margen antes de preguntar
export function whenCompiled(gl, progs, done) {
  const ext = gl.getExtension('KHR_parallel_shader_compile');
  let frames = 0;
  const check = () => {
    frames++;
    const ready = ext ? progs.every((p) => gl.getProgramParameter(p.pr, ext.COMPLETION_STATUS_KHR)) : frames > 3;
    if (ready || frames > 180 || gl.isContextLost()) done();
    else requestAnimationFrame(check);
  };
  requestAnimationFrame(check);
}

// sRGB «#RRGGBB» → lineal
export const lin = (hex) => { const h = String(hex).trim().replace('#', ''); return [0, 2, 4].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2)); };

// ---------- Escena ----------
const SOURCES = [[VS, FS], [VS_FLOOR, FS_FLOOR], [VS_PTS, FS_PTS]];
const context = (canvas) => canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });

// maxDpr limita la resolución (menos píxeles que sombrear = más fluidez en pantallas de alta densidad)
export function createRenderer(canvas, opts) {
  const gl = context(canvas);
  if (!gl) return null;
  return assemble(gl, canvas, SOURCES.map(([v, f]) => finishProgram(gl, startProgram(gl, v, f))), opts);
}
// Igual, pero sin congelar la página mientras se compilan los sombreadores: llama a done(renderer) o done(null)
export function createRendererLater(canvas, opts, done) {
  const gl = context(canvas);
  if (!gl) { done(null); return; }
  const progs = SOURCES.map(([v, f]) => startProgram(gl, v, f));
  whenCompiled(gl, progs, () => {
    let R = null;
    try { R = gl.isContextLost() ? null : assemble(gl, canvas, progs.map((p) => finishProgram(gl, p)), opts); } catch (e) { R = null; }
    done(R);
  });
}

function assemble(gl, canvas, [P, PF, PP], { maxDpr = 1.75 } = {}) {
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);

  const mesh = (g) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buf = (data, loc, size) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); };
    buf(g.pos, gl.getAttribLocation(P.pr, 'p'), 3);
    buf(g.nor, gl.getAttribLocation(P.pr, 'n'), 3);
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(g.idx), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, count: g.idx.length };
  };

  // Suelo: un cuadrado grande en y = 0
  const floor = (() => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    const S = 9;
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-S, 0, -S, S, 0, -S, -S, 0, S, S, 0, S]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(PF.pr, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    return vao;
  })();

  // Chispas
  const MAXP = 260;
  const pts = { data: new Float32Array(MAXP * 4), vel: new Float32Array(MAXP * 3), n: 0 };
  const pvao = gl.createVertexArray();
  gl.bindVertexArray(pvao);
  const pbuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, pbuf);
  gl.bufferData(gl.ARRAY_BUFFER, pts.data.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(PP.pr, 'p'));
  gl.vertexAttribPointer(gl.getAttribLocation(PP.pr, 'p'), 3, gl.FLOAT, false, 16, 0);
  gl.enableVertexAttribArray(gl.getAttribLocation(PP.pr, 'l'));
  gl.vertexAttribPointer(gl.getAttribLocation(PP.pr, 'l'), 1, gl.FLOAT, false, 16, 12);
  gl.bindVertexArray(null);
  const burst = (at, count = 140, power = 4) => {
    for (let k = 0; k < count; k++) {
      const i = pts.n++ % MAXP;
      const a = Math.random() * Math.PI * 2;
      const up = Math.random();
      const sp = power * (0.35 + Math.random() * 0.65);
      pts.data.set([at[0], at[1], at[2], 1], i * 4);
      pts.vel.set([Math.cos(a) * sp * (1 - up * 0.5), sp * (0.4 + up), Math.sin(a) * sp * (1 - up * 0.5)], i * 3);
    }
  };
  const stepPts = (dt) => {
    let live = false;
    for (let i = 0; i < MAXP; i++) {
      const l = pts.data[i * 4 + 3];
      if (l <= 0) continue;
      live = true;
      pts.vel[i * 3 + 1] -= 6.5 * dt;
      for (let k = 0; k < 3; k++) { pts.vel[i * 3 + k] *= 1 - 1.4 * dt; pts.data[i * 4 + k] += pts.vel[i * 3 + k] * dt; }
      pts.data[i * 4 + 3] = Math.max(0, l - dt * 0.55);
    }
    return live;
  };

  let W = 1, H = 1;
  let q = 1; // calidad (0,5…1): la baja quien dibuja si el equipo no llega a 60 fotogramas por segundo
  const quality = (k) => { q = Math.max(0.5, Math.min(1, k)); };
  const box = cssSize(canvas); // tamaño en CSS, sin medirlo en cada fotograma
  const size = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr) * q;
    const w = Math.max(1, Math.round(box.w * dpr));
    const h = Math.max(1, Math.round(box.h * dpr));
    if (w !== W || h !== H) { W = canvas.width = w; H = canvas.height = h; }
    gl.viewport(0, 0, W, H);
    return [W, H];
  };

  // Dibuja una lista de objetos { mesh, m, col, metal, rough, alpha, glow } con la cámara y los colores dados
  const draw = ({ vp, eye, items, env, shadows, halo, spark, sparkCol, dt }) => {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // Suelo
    gl.useProgram(PF.pr);
    gl.uniformMatrix4fv(PF.u.uVP, false, vp);
    gl.uniform4fv(PF.u.uSh, shadows);
    gl.uniform3fv(PF.u.uHalo, halo);
    // Todo sale premultiplicado por su opacidad (lo que espera el lienzo del navegador)
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.bindVertexArray(floor);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.depthMask(true);
    // Objetos
    gl.useProgram(P.pr);
    gl.uniformMatrix4fv(P.u.uVP, false, vp);
    gl.uniform3fv(P.u.uCam, eye);
    gl.uniform3fv(P.u.uSky, env.sky);
    gl.uniform3fv(P.u.uFloor, env.floor);
    gl.uniform3fv(P.u.uKey, env.key);
    gl.uniform3fv(P.u.uRim, env.rim);
    items.forEach((it) => {
      if (it.alpha === 0) return;
      const see = it.alpha != null && it.alpha < 1;
      if (see) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } else gl.disable(gl.BLEND);
      if (it.both) gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE);
      gl.uniformMatrix4fv(P.u.uM, false, it.m);
      gl.uniform3fv(P.u.uCol, it.col);
      gl.uniform1f(P.u.uMetal, it.metal ?? 1);
      gl.uniform1f(P.u.uRough, it.rough ?? 0.25);
      gl.uniform1f(P.u.uAlpha, it.alpha ?? 1);
      gl.uniform1f(P.u.uGlow, it.glow ?? 0);
      gl.bindVertexArray(it.mesh.vao);
      gl.drawElements(gl.TRIANGLES, it.mesh.count, gl.UNSIGNED_SHORT, 0);
    });
    // Chispas
    if (spark && stepPts(dt)) {
      gl.useProgram(PP.pr);
      gl.uniformMatrix4fv(PP.u.uVP, false, vp);
      gl.uniform1f(PP.u.uPx, H * 0.06);
      gl.uniform3fv(PP.u.uCol, sparkCol);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.depthMask(false);
      gl.bindVertexArray(pvao);
      gl.bindBuffer(gl.ARRAY_BUFFER, pbuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, pts.data);
      gl.drawArrays(gl.POINTS, 0, MAXP);
      gl.depthMask(true);
    }
    gl.bindVertexArray(null);
  };

  return { gl, mesh, size, css: () => [box.w, box.h], draw, burst, quality, lost: () => gl.isContextLost() };
}
