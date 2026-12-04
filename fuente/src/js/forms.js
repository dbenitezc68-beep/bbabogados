// Formularios: validación en el navegador y envío.
// Con la clave de Web3Forms del despacho (site.mjs → web3formsKey) se envían por la API de Web3Forms. Sin clave,
// no sale nada del navegador: se avisa de que el envío en línea está pendiente de activar y se ofrece mandarlo por
// correo con todo rellenado. Las piezas del área privada son una demostración y nunca envían nada.
import { $, $$, escHtml, link } from './util.js';

const LABELS = {
  materia: 'Consulta', relato: 'Relato del caso', plazo_corto: 'Plazo corto', nombre: 'Nombre y apellidos', telefono: 'Teléfono',
  email: 'Email', consentimiento: 'Consentimiento', referencia: 'Referencia', importe: 'Importe abonado', motivo: 'Motivo', detalle: 'Detalle',
  consulta: 'Consulta', honorario: 'Honorario',
};
const SKIP = new Set(['access_key', 'botcheck', 'subject', 'from_name']);

const mailto = (to, subject, data) => {
  const body = Object.entries(data).filter(([k, v]) => !SKIP.has(k) && v).map(([k, v]) => `${LABELS[k] || k}: ${v}`).join('\n\n');
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
};

// Envía un formulario. Devuelve { ok, mode: 'sent' | 'pending' | 'error', mailto }
export async function deliver(form, ctx, extra = {}) {
  const site = ctx.DATA.site;
  const fd = new FormData(form);
  const data = {};
  fd.forEach((v, k) => { if (typeof v === 'string') data[k] = v.trim(); });
  Object.assign(data, extra);
  const subject = data.subject || '[albogred] Mensaje desde la web';
  const fallback = mailto(site.email, subject, data);
  if (data.botcheck) return { ok: true, mode: 'sent' }; // relleno por un robot: se descarta sin decir nada
  if (!site.web3formsKey) return { ok: true, mode: 'pending', mailto: fallback };
  try {
    const payload = { ...data, access_key: site.web3formsKey, subject, from_name: 'Web albogred', replyto: data.email || '' };
    delete payload.botcheck;
    const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) });
    const j = await r.json().catch(() => ({}));
    return r.ok && j.success ? { ok: true, mode: 'sent' } : { ok: false, mode: 'error', mailto: fallback };
  } catch (e) {
    return { ok: false, mode: 'error', mailto: fallback };
  }
}

// Comprueba un campo; el teléfono admite espacios, guiones y prefijo, pero necesita de 9 a 15 cifras
export const fieldOk = (el) => {
  if (el.type === 'checkbox') return !el.required || el.checked;
  const v = el.value.trim();
  if (el.required && !v) return false;
  if (!v) return true;
  if (el.type === 'tel') { const d = v.replace(/\D/g, '').length; return d >= 9 && d <= 15; }
  if (el.name === 'nombre') return v.length >= 3;
  return el.checkValidity();
};
const labelOf = (form, el) => {
  const l = el.id && $(`label[for="${el.id}"]`, form);
  return (l ? l.textContent : el.name).trim();
};

export function initForms(ctx) {
  const { note, DATA } = ctx;

  $$('form[data-form]').forEach((form) => {
    const err = $('.form-err', form);
    const btn = $('button[type="submit"]', form);
    const fields = $$('input, select, textarea', form).filter((el) => el.name && el.type !== 'hidden' && !el.closest('.hp'));
    fields.forEach((el) => el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input', () => {
      if (el.getAttribute('aria-invalid') === 'true' && fieldOk(el)) el.removeAttribute('aria-invalid');
    }));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const bad = fields.filter((el) => !fieldOk(el));
      fields.forEach((el) => (bad.includes(el) ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid')));
      if (bad.length) {
        if (err) { err.textContent = 'Revise ' + (bad.length === 1 ? 'este campo: ' : 'estos campos: ') + bad.map((el) => (el.type === 'checkbox' ? 'la autorización de datos' : labelOf(form, el).toLowerCase())).join(', ') + '.'; err.hidden = false; }
        bad[0].focus();
        return;
      }
      if (err) err.hidden = true;
      btn.disabled = true;
      btn.classList.add('is-busy');
      const res = await deliver(form, ctx);
      btn.disabled = false;
      btn.classList.remove('is-busy');
      if (!res.ok) {
        if (err) { err.innerHTML = `No hemos podido enviarlo. Vuelva a intentarlo o <a href="${res.mailto}">envíelo por correo</a> a ${escHtml(DATA.site.email)}.`; err.hidden = false; }
        return;
      }
      const kind = form.dataset.form === 'devolucion' ? 'Solicitud' : 'Mensaje';
      const sent = res.mode === 'sent';
      const done = document.createElement('div');
      done.className = 'form-done';
      done.tabIndex = -1;
      done.innerHTML = `<div class="stamp" aria-hidden="true"><span>${kind}</span><b>${sent ? (kind === 'Mensaje' ? 'enviado' : 'enviada') : (kind === 'Mensaje' ? 'listo' : 'lista')}</b></div>
        <p class="co-done-t">${sent ? (kind === 'Mensaje' ? 'Mensaje enviado.' : 'Solicitud enviada.') : (kind === 'Mensaje' ? 'Su mensaje está listo.' : 'Su solicitud está lista.')}</p>
        <p class="co-done-d">${sent ? 'Le contestamos por email en horario de atención.' : 'El envío automático de esta web se activa al publicarla. Mientras tanto, envíelo por correo: se abre su programa de correo con todo rellenado.'}</p>
        <div class="co-done-a">${sent ? '' : `<a class="btn btn-cta" href="${res.mailto}">Enviar por correo</a>`}<button type="button" class="btn btn-ghost" data-form-again>${kind === 'Mensaje' ? 'Escribir otro mensaje' : 'Hacer otra solicitud'}</button></div>`;
      Array.from(form.children).forEach((c) => { if (!c.classList.contains('form-done')) { c.dataset.wasHidden = c.hidden ? '1' : ''; c.hidden = true; } });
      form.appendChild(done);
      done.focus({ preventScroll: false });
      document.dispatchEvent(new CustomEvent('alb:sent', { detail: { kind, sent } }));
      $('[data-form-again]', done).addEventListener('click', () => {
        if (sent) form.reset();
        done.remove();
        Array.from(form.children).forEach((c) => { c.hidden = c.dataset.wasHidden === '1'; });
        if (err) err.hidden = true;
        (fields[0] || form).focus();
      });
    });
  });

  // Piezas de demostración del área privada: no envían nada
  $$('[data-demo-form]').forEach((f) => f.addEventListener('submit', (e) => {
    e.preventDefault();
    note('Demostración: la contratación se activará con la aplicación del despacho. No se ha enviado nada.');
  }));
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-demo-note]');
    if (b) note(b.dataset.demoNote);
  });
  // Enlaces a la política desde los formularios que se abren en la cesta: que no se pierda lo escrito
  $$('form a[href$="privacidad.html"]').forEach((a) => { a.target = '_blank'; a.rel = 'noopener'; a.href = link('privacidad.html'); });
}
