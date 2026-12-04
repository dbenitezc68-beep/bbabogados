// Portada: fondo de seda en WebGL con los colores de la paleta, escenario en 3D que sigue al ratón, esfera de las
// 2 horas de chat y fichas que se abren al bajar. Si algo no está disponible, queda el fondo en CSS y todo quieto.
import { $, $$, onVisible, clamp } from './util.js';

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision mediump float;
uniform vec2 r;uniform float t;uniform vec2 m;uniform vec3 c0;uniform vec3 c1;uniform vec3 c2;uniform vec3 c3;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),u.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),u.x),u.y);}
float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
void main(){
  vec2 uv=gl_FragCoord.xy/r;float k=r.x/r.y;vec2 p=vec2(uv.x*k,uv.y);float s=t*.035;
  vec2 q=vec2(fb(p*1.4+s),fb(p*1.4-s+3.1));
  vec2 w=vec2(fb(p*1.2+2.*q+vec2(1.7,9.2)+s*1.4),fb(p*1.2+2.*q+vec2(8.3,2.8)-s));
  float f=fb(p*1.1+2.2*w);
  vec3 col=mix(c0,c1,smoothstep(.05,.95,uv.y*.7+q.x*.5));
  float silk=smoothstep(.42,.92,f)*smoothstep(.15,1.05,uv.x+w.y*.35);
  col=mix(col,c2,silk*.62);
  col=mix(col,c3,smoothstep(.5,1.,w.x)*(1.-uv.x)*smoothstep(.65,0.,uv.y)*.42);
  vec2 mm=vec2(m.x*k,m.y);
  col+=c2*exp(-4.*distance(p,mm))*.16;
  col+=(h(gl_FragCoord.xy+fract(t))-.5)*.022;
  col*=1.-.32*pow(length(uv-vec2(.55,.5))*1.15,2.);
  gl_FragColor=vec4(col,1.);
}`;

const hex = (v) => {
  const s = String(v).trim().replace('#', '');
  const x = s.length === 3 ? s.split('').map((c) => c + c).join('') : s;
  const n = parseInt(x, 16);
  return Number.isNaN(n) ? [0, 0, 0] : [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
};

function silk(canvas, hero, ctx) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
  const vs = sh(gl.VERTEX_SHADER, VERT);
  const fs = sh(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const pr = gl.createProgram();
  gl.attachShader(pr, vs);
  gl.attachShader(pr, fs);
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['r', 't', 'm', 'c0', 'c1', 'c2', 'c3'].map((k) => [k, gl.getUniformLocation(pr, k)]));

  // Colores de la paleta activa (cambian en vivo con el selector)
  const colors = () => {
    const cs = getComputedStyle(document.documentElement);
    ['--night', '--night2', '--accent', '--accent2'].forEach((v, i) => gl.uniform3fv(u['c' + i], hex(cs.getPropertyValue(v))));
  };
  colors();
  document.addEventListener('alb:palette', () => { colors(); draw(); });

  // Media resolución: es un degradado suave y así cuesta poco en cualquier equipo
  const scale = ctx.fine ? 0.5 : 0.35;
  let w = 0;
  let hgt = 0;
  const size = () => {
    const nw = Math.max(1, Math.round(canvas.clientWidth * scale));
    const nh = Math.max(1, Math.round(canvas.clientHeight * scale));
    if (nw === w && nh === hgt) return;
    w = nw; hgt = nh;
    canvas.width = w; canvas.height = hgt;
    gl.viewport(0, 0, w, hgt);
    gl.uniform2f(u.r, w, hgt);
  };
  const mouse = { x: 0.72, y: 0.62, tx: 0.72, ty: 0.62 };
  if (ctx.fine) hero.addEventListener('pointermove', (e) => { const r = hero.getBoundingClientRect(); mouse.tx = (e.clientX - r.left) / r.width; mouse.ty = 1 - (e.clientY - r.top) / r.height; }, { passive: true });
  const t0 = performance.now() - 20000;
  let time = 20;
  const draw = () => {
    size();
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;
    gl.uniform1f(u.t, time);
    gl.uniform2f(u.m, mouse.x, mouse.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  let running = false;
  let last = 0;
  const frame = () => {
    if (!running) return;
    const now = performance.now();
    // En táctil basta con 30 fotogramas por segundo
    if (ctx.fine || now - last > 32) { last = now; time = (now - t0) / 1000; draw(); }
    requestAnimationFrame(frame);
  };
  const play = (on) => {
    if (on === running) return;
    running = on;
    if (on) requestAnimationFrame(frame);
  };
  draw();
  canvas.classList.add('on');
  return { play, draw };
}

export function initHero(ctx) {
  const { gsap, motion, fine, ST } = ctx;
  const hero = $('.hero');
  if (!hero) return;
  const stage = $('.hero-stage', hero);
  const rig = $('.stage-rig', hero);
  const dial = $('.dial', hero);
  const cards = $$('.fc', hero);
  const off = (on) => hero.classList.toggle('off', !on);

  // ---------- Esfera de 2 horas: cuenta atrás en tiempo real y aguja de segundos ----------
  const cd = $('[data-countdown]', hero);
  const arc = $('.dial-arc', hero);
  const hand = $('.dial-hand', hero);
  const total = cd ? Number(cd.dataset.countdown) : 7200;
  const started = Date.now();
  let left = total;
  const fmt = (s) => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  const tick = () => {
    left = total - Math.floor((Date.now() - started) / 1000) % total;
    if (cd) cd.textContent = fmt(left);
    if (arc && !arc._intro) arc.style.setProperty('--p', (left / total).toFixed(4));
  };
  let clock = 0;
  const runClock = (on) => { clearInterval(clock); if (on) { tick(); clock = setInterval(tick, 1000); } };
  // Aguja: una vuelta por minuto, suave
  let handTw = null;
  if (motion && hand) handTw = gsap.fromTo(hand, { rotation: 180 }, { rotation: 540, duration: 60, ease: 'none', repeat: -1 });

  // ---------- Fondo WebGL ----------
  let gl = null;
  if (motion && (!ctx.fx || ctx.fx.on('E01'))) {
    const canvas = $('.hero-gl', hero);
    try { gl = canvas ? silk(canvas, hero, ctx) : null; } catch (e) { gl = null; }
  }

  onVisible(hero, (v) => {
    off(v);
    runClock(v);
    if (gl) gl.play(v);
    if (handTw) (v ? handTw.play() : handTw.pause());
  }, '0px');
  document.addEventListener('visibilitychange', () => {
    const v = !document.hidden && hero.getBoundingClientRect().bottom > 0;
    if (gl) gl.play(v);
    runClock(v);
  });

  if (!motion) { tick(); return; }

  // ---------- Entrada del escenario ----------
  gsap.set(rig, { autoAlpha: 1 });
  if (arc) {
    arc._intro = true;
    const o = { p: 0 };
    gsap.to(o, { p: total / total, duration: 1.8, ease: 'expo.inOut', delay: 0.25 + (ctx.introDelay || 0), onUpdate: () => arc.style.setProperty('--p', o.p.toFixed(4)), onComplete: () => { arc._intro = false; tick(); } });
  }
  if (dial) {
    // El centrado de la esfera va en porcentaje para que siga centrada si cambia el tamaño de la ventana
    gsap.set(dial, { xPercent: -50, yPercent: -50, x: 0, y: 0 });
    gsap.from(dial, { scale: 0.7, rotation: -40, autoAlpha: 0, duration: 1.6, ease: 'expo.out', delay: 0.1 + (ctx.introDelay || 0) });
  }
  if (cards.length) gsap.from(cards, { autoAlpha: 0, y: 90, z: -260, rotationX: 24, duration: 1.5, ease: 'expo.out', stagger: 0.11, delay: 0.3 + (ctx.introDelay || 0) });

  // ---------- El escenario sigue al ratón ----------
  const e02 = !ctx.fx || ctx.fx.on('E02');
  if (fine && stage && e02) {
    const rx = gsap.quickTo(rig, 'rotationX', { duration: 1.1, ease: 'power3' });
    const ry = gsap.quickTo(rig, 'rotationY', { duration: 1.1, ease: 'power3' });
    hero.addEventListener('pointermove', (e) => {
      const r = stage.getBoundingClientRect();
      const x = clamp((e.clientX - (r.left + r.width / 2)) / innerWidth, -0.5, 0.5);
      const y = clamp((e.clientY - (r.top + r.height / 2)) / innerHeight, -0.5, 0.5);
      ry(x * 18);
      rx(-y * 12);
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { rx(0); ry(0); });
  }

  // ---------- Al bajar, las fichas se abren y el escenario se aleja ----------
  if (ST && stage && e02) {
    const tl = gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.7 } });
    tl.to(rig, { yPercent: -12, scale: 0.94, ease: 'none' }, 0);
    const spread = [[-70, -40, -8], [80, -10, 10], [-50, 60, 6], [60, -70, -12]];
    cards.forEach((c, i) => {
      const [x, y, r] = spread[i % spread.length];
      tl.to(c, { xPercent: x, yPercent: y, rotationZ: r, ease: 'none' }, 0);
    });
    tl.to($('.hero-copy', hero), { yPercent: -10, autoAlpha: 0.25, ease: 'none' }, 0);
  }
}
