// Área privada: el teléfono de la portada (entra con el código y recorre las fases) y la demostración del acceso
// de area-cliente.html y despacho-documentos.html. Nada sale del navegador: la lógica real es la aplicación a
// medida de la fase siguiente.
import { $, $$, onVisible, escHtml } from './util.js';

// ---------- Teléfono de la portada ----------
export function initPhone(ctx) {
  const { gsap, motion } = ctx;
  const ph = $('.phone');
  if (!ph) return;
  const login = $('[data-ph="login"]', ph);
  const dash = $('[data-ph="dash"]', ph);
  const typed = $('[data-ph-type]', ph);
  const btn = $('.ph-btn', ph);
  const code = $$('.ph-code i', ph);
  const phases = $$('.ph-phases li', ph);
  const file = $('.ph-file', ph);
  const text = typed ? typed.dataset.text : '';
  const digits = '418207';
  const screen = (s) => { login.classList.toggle('on', s === 'login'); dash.classList.toggle('on', s === 'dash'); };
  const phase = (n) => phases.forEach((li, i) => { li.classList.toggle('done', i < n); li.classList.toggle('now', i === n); });

  if (!motion) {
    // Quieto: el panel con la consulta casi resuelta
    screen('dash');
    phase(5);
    file.classList.add('on');
    return;
  }
  const reset = () => {
    screen('login');
    typed.textContent = '';
    code.forEach((c) => { c.textContent = ''; c.classList.remove('f'); });
    phase(-1);
    file.classList.remove('on');
  };
  const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.6, paused: true, onRepeat: reset });
  tl.call(reset);
  tl.to({}, { duration: 0.6 });
  const o = { n: 0 };
  tl.to(o, { n: text.length, duration: text.length * 0.06, ease: 'none', onUpdate: () => { typed.textContent = text.slice(0, Math.round(o.n)); } });
  tl.call(() => btn.classList.add('press'), null, '+=0.35');
  tl.call(() => btn.classList.remove('press'), null, '+=0.18');
  code.forEach((c, i) => tl.call(() => { c.textContent = digits[i]; c.classList.add('f'); }, null, i ? '+=0.13' : '+=0.5'));
  tl.call(() => screen('dash'), null, '+=0.6');
  for (let i = 0; i <= phases.length; i++) tl.call(() => phase(i), null, i ? '+=0.75' : '+=0.5');
  tl.call(() => file.classList.add('on'), null, '-=0.4');
  tl.to({}, { duration: 2.6 });
  onVisible(ph, (v) => (v ? tl.play() : tl.pause()), '0px');
}

// ---------- Acceso de demostración (cliente y despacho) ----------
export function initPortal(ctx) {
  const { note } = ctx;
  $$('[data-portal]').forEach((card) => {
    const stepEl = (n) => $(`[data-portal-step="${n}"]`, card);
    const fEmail = stepEl('email');
    const fCode = stepEl('code');
    const dash = stepEl('dash');
    const email = $('input[type="email"]', fEmail);
    const emailErr = $('.co-err', fEmail);
    const boxes = $$('.otp input', fCode);
    const ttl = $('[data-portal-ttl]', fCode);
    const hint = $('[data-portal-hint]', fCode);
    const hintText = hint ? hint.textContent : '';
    let timer = 0;
    const go = (name) => {
      [fEmail, fCode, dash].forEach((el) => { el.hidden = el !== stepEl(name); });
      if (name === 'email') email.focus();
      if (name === 'code') boxes[0].focus();
      if (name === 'dash') dash.focus();
    };
    const countdown = () => {
      clearInterval(timer);
      let s = 120;
      const paint = () => { ttl.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
      paint();
      if (hint) hint.textContent = hintText;
      timer = setInterval(() => {
        s -= 1;
        paint();
        if (s <= 0) { clearInterval(timer); if (hint) hint.textContent = 'El código ha caducado. Vuelva atrás y pida otro.'; }
      }, 1000);
    };

    fEmail.addEventListener('submit', (e) => {
      e.preventDefault();
      const ok = email.value.trim() && email.checkValidity();
      emailErr.hidden = !!ok;
      if (!ok) { email.setAttribute('aria-invalid', 'true'); email.focus(); return; }
      email.removeAttribute('aria-invalid');
      $('[data-portal-email]', fCode).textContent = email.value.trim();
      boxes.forEach((b) => { b.value = ''; });
      go('code');
      countdown();
      note('Demostración: en la versión real le llegaría un código a su correo.');
    });

    // Código de 6 cifras: avanza solo, admite pegar el código entero y se envía al completarse
    const full = () => boxes.every((b) => /^\d$/.test(b.value));
    const fill = (from, str) => {
      const d = str.replace(/\D/g, '').split('');
      let i = from;
      d.forEach((c) => { if (i < boxes.length) boxes[i++].value = c; });
      boxes[Math.min(i, boxes.length - 1)].focus();
      if (full()) setTimeout(() => fCode.requestSubmit ? fCode.requestSubmit() : fCode.dispatchEvent(new Event('submit', { cancelable: true })), 180);
    };
    boxes.forEach((b, i) => {
      b.addEventListener('input', () => {
        const v = b.value.replace(/\D/g, '');
        if (v.length > 1) { fill(i, v); return; }
        b.value = v;
        if (v && i < boxes.length - 1) boxes[i + 1].focus();
        if (full()) setTimeout(() => fCode.requestSubmit ? fCode.requestSubmit() : fCode.dispatchEvent(new Event('submit', { cancelable: true })), 180);
      });
      b.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !b.value && i > 0) { boxes[i - 1].focus(); boxes[i - 1].value = ''; e.preventDefault(); }
        if (e.key === 'ArrowLeft' && i > 0) boxes[i - 1].focus();
        if (e.key === 'ArrowRight' && i < boxes.length - 1) boxes[i + 1].focus();
      });
      b.addEventListener('paste', (e) => { e.preventDefault(); fill(i, (e.clipboardData || window.clipboardData).getData('text')); });
    });
    fCode.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!full()) { if (hint) hint.textContent = 'Escriba las 6 cifras del código.'; (boxes.find((b) => !b.value) || boxes[0]).focus(); return; }
      clearInterval(timer);
      const who = $('[data-portal-who]', dash);
      if (who) who.textContent = 'Sesión de demostración · ' + email.value.trim();
      go('dash');
    });
    $('[data-portal-back]', fCode).addEventListener('click', () => { clearInterval(timer); go('email'); });
    $('[data-portal-out]', dash).addEventListener('click', () => { email.value = ''; go('email'); });

    // Chat de demostración
    const log = $('[data-chat-log]', dash);
    const chat = $('[data-chat-form]', dash);
    if (chat && log) chat.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('input', chat);
      const v = input.value.trim();
      if (!v) return;
      const add = (cls, html) => { const p = document.createElement('p'); p.className = 'bub ' + cls; p.innerHTML = html; log.appendChild(p); log.scrollTop = log.scrollHeight; return p; };
      add('bub-l', escHtml(v));
      input.value = '';
      const typing = add('bub-r bub-typing', '<i></i><i></i><i></i>');
      setTimeout(() => { typing.remove(); add('bub-r', 'Demostración: en la versión real, aquí le contesta el letrado de su consulta.'); }, 1300);
    });
    const cclock = $('[data-chat-clock]', dash);
    if (cclock) {
      let s = 1 * 3600 + 42 * 60 + 10;
      let iv = 0;
      onVisible(cclock, (v) => {
        clearInterval(iv);
        if (v) iv = setInterval(() => { s = Math.max(0, s - 1); cclock.textContent = `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }, 1000);
      });
    }

    // Documentación: se listan los archivos elegidos, pero no se suben
    const drop = $('[data-drop]', dash);
    const files = $('[data-files]', dash);
    if (drop && files) {
      const zone = drop.closest('.drop');
      const list = (fl) => {
        const arr = Array.from(fl || []);
        if (!arr.length) return;
        files.innerHTML = arr.map((f) => `<li>${escHtml(f.name)}<span class="small">· ${(f.size / 1024 / 1024).toFixed(1).replace('.', ',')} MB</span></li>`).join('') + '<li class="empty">Demostración: los archivos no salen de su navegador.</li>';
      };
      drop.addEventListener('change', () => list(drop.files));
      ['dragenter', 'dragover'].forEach((t) => zone.addEventListener(t, (e) => { e.preventDefault(); zone.classList.add('over'); }));
      ['dragleave', 'drop'].forEach((t) => zone.addEventListener(t, (e) => { e.preventDefault(); zone.classList.remove('over'); }));
      zone.addEventListener('drop', (e) => list(e.dataTransfer && e.dataTransfer.files));
    }
  });

  // Viene de «Contratar la tramitación»: se resalta la hoja de encargo
  if (new URLSearchParams(location.search).get('app_encargo') === '1') {
    const enc = $('#encargo .card-form');
    if (enc) enc.classList.add('is-flash');
  }
}
