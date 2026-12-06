// Portada: fondo de seda en WebGL con los colores de la paleta (E01) y, al bajar, el texto y la balanza se alejan un
// poco. La balanza (foto con efecto) del escenario está en balanza.js. Si algo no está disponible, queda el fondo en CSS.
import { $, onVisible, cssSize, pointerIn } from './util.js';
import { whenCompiled } from './gl3d.js';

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
  // Se compila sin esperar: hasta que la tarjeta termina se ve el fondo en CSS y la página no se congela
  const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(pr);

  let u = null;
  let ready = false;
  let want = false;
  let running = false;
  // Media resolución: es un degradado suave y así cuesta poco en cualquier equipo
  const scale = ctx.fine ? 0.5 : 0.35;
  let w = 0;
  let hgt = 0;
  const box = cssSize(canvas);
  const size = () => {
    const nw = Math.max(1, Math.round(box.w * scale));
    const nh = Math.max(1, Math.round(box.h * scale));
    if (nw === w && nh === hgt) return;
    w = nw; hgt = nh;
    canvas.width = w; canvas.height = hgt;
    gl.viewport(0, 0, w, hgt);
    gl.uniform2f(u.r, w, hgt);
  };
  // Colores de la paleta activa (cambian en vivo con el selector)
  const colors = () => {
    const cs = getComputedStyle(document.documentElement);
    ['--night', '--night2', '--accent', '--accent2'].forEach((v, i) => gl.uniform3fv(u['c' + i], hex(cs.getPropertyValue(v))));
  };
  const mouse = { x: 0.72, y: 0.62, tx: 0.72, ty: 0.62 };
  if (ctx.fine) { const at = pointerIn(hero); hero.addEventListener('pointermove', (e) => { const [x, y] = at(e); mouse.tx = x; mouse.ty = 1 - y; }, { passive: true }); }
  const t0 = performance.now() - 20000;
  let time = 20;
  const draw = () => {
    if (!ready) return;
    size();
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;
    gl.uniform1f(u.t, time);
    gl.uniform2f(u.m, mouse.x, mouse.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  let last = 0;
  const frame = () => {
    if (!running) return;
    const now = performance.now();
    // 30 fotogramas por segundo bastan (la seda se mueve despacio) y dejan sitio a la balanza de delante
    if (now - last > 31) { last = now; time = (now - t0) / 1000; draw(); }
    requestAnimationFrame(frame);
  };
  const play = (on) => {
    want = on;
    if (!ready || on === running) return;
    running = on;
    if (on) requestAnimationFrame(frame);
  };
  whenCompiled(gl, [{ pr }], () => {
    if (gl.isContextLost() || !gl.getProgramParameter(pr, gl.LINK_STATUS)) return; // se queda el fondo en CSS
    gl.useProgram(pr);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    u = Object.fromEntries(['r', 't', 'm', 'c0', 'c1', 'c2', 'c3'].map((k) => [k, gl.getUniformLocation(pr, k)]));
    colors();
    document.addEventListener('alb:palette', () => { colors(); draw(); });
    ready = true;
    draw();
    canvas.classList.add('on');
    if (want) play(true);
  });
  return { play };
}

export function initHero(ctx) {
  const { gsap, motion, ST, fx } = ctx;
  const hero = $('.hero');
  if (!hero) return;

  // ---------- Fondo WebGL ----------
  let gl = null;
  if (motion && (!fx || fx.on('E01'))) {
    const canvas = $('.hero-gl', hero);
    try { gl = canvas ? silk(canvas, hero, ctx) : null; } catch (e) { gl = null; }
  }
  // Fuera de la vista (o con la pestaña oculta) no se dibuja nada y se paran las animaciones en CSS de la portada
  let seen = true;
  const run = () => { if (gl) gl.play(seen && !document.hidden); };
  onVisible(hero, (v) => { seen = v; hero.classList.toggle('off', !v); run(); }, '0px');
  document.addEventListener('visibilitychange', run);

  // ---------- Al bajar, el texto y la balanza se alejan (solo transformaciones y opacidad) ----------
  if (!motion || !ST) return;
  const stage = $('.hero-stage', hero);
  const copy = $('.hero-copy', hero);
  const tl = gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6 } });
  if (stage) tl.to(stage, { yPercent: -8, scale: 0.94, ease: 'none' }, 0);
  if (copy) tl.to(copy, { yPercent: -10, autoAlpha: 0.25, ease: 'none' }, 0);
}
