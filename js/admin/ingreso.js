// Ingreso de la demostración (usuario o correo + clave) al panel o al portal del pasajero.
// Acceso solo demostrativo: no es un mecanismo de autenticación seguro (ver services/sesion.js).

import { CONFIG, imagen } from '../config.js';
import { crear, esc, ico, $ } from '../components/dom.js';
import { db } from '../services/db.js';
import { sesionService } from '../services/sesion.js';

// Después de ingresar, cada perfil va a su área (y solo a una dirección interna de esa área)
const AREA = { admin: /^\/admin(\/|$)/, pasajero: /^\/portal(\/|$)/ };
const INICIO = { admin: '/admin', pasajero: '/portal' };
const destinoSeguro = (v, rol) => (v && AREA[rol]?.test(v) ? v : INICIO[rol] || '/');

export async function render(ctx) {
  const usuarios = db.contenido('usuarios');
  const perfil = ctx.query.get('perfil') === 'pasajero' ? 'pasajero' : 'admin';
  const volver = ctx.query.get('volver');
  const actual = sesionService.actual();
  const otroPerfil = actual && ((perfil === 'admin' && actual.rol !== 'admin') || (perfil === 'pasajero' && actual.rol !== 'pasajero'));
  const el = crear(`
  <div class="ingreso">
    <aside class="ingreso-foto" style="background-image:url('${imagen(perfil === 'pasajero' ? 'viajera-callejon' : 'planificacion')}')">
      <a href="#/"><img src="${CONFIG.logoClaro}" alt="WithYou"></a>
      ${perfil === 'pasajero' ? '<div><h2>Tu viaje, siempre a mano.</h2><p>Tus reservas, las cuotas, la documentación y las novedades de la agencia, en el celular.</p></div>' : '<div><h2>Todo el viaje, en un solo lugar.</h2><p>Viajes, pasajeros, reservas, cuotas y documentación de la agencia, ordenados para trabajar todos los días.</p></div>'}
    </aside>
    <main class="ingreso-form">
      <h1>Ingresar a WithYou</h1>
      <p>Administración de la agencia y portal del pasajero.</p>
      ${otroPerfil ? `<div class="ingreso-aviso">${ico('info')}<span>Ingresaste como <strong>${esc(actual.nombre)}</strong>. ${perfil === 'admin' ? 'Para ver el panel, ingresá con el perfil de Administración.' : 'Para ver el portal, ingresá con el perfil de un pasajero.'}</span></div>` : ''}
      <form novalidate>
        <div class="campo" data-campo="usuario"><label for="ing-usuario">Usuario o correo</label><input class="control" id="ing-usuario" name="usuario" autocomplete="username" autocapitalize="none" spellcheck="false"><span class="error"></span></div>
        <div class="campo" data-campo="clave"><label for="ing-clave">Clave</label><div class="ingreso-clave"><input class="control" id="ing-clave" name="clave" type="password" autocomplete="current-password"><button type="button" data-ver aria-label="Mostrar la clave">${ico('eye')}</button></div><span class="error"></span></div>
        <button type="submit" class="btn btn-marca btn-bloque">${ico('log-in')}Ingresar</button>
      </form>
      <section class="ingreso-demo" aria-labelledby="ingDemo">
        <h2 id="ingDemo">${ico('sparkles')}Perfiles de demostración</h2>
        <p>Accesos ficticios, sin seguridad real. Tocá uno para completar los datos.</p>
        <div class="ingreso-perfiles">
          ${usuarios.map((u) => `<button type="button" data-perfil="${esc(u.usuario)}"><span class="adm-avatar">${esc(u.nombre.charAt(0))}</span><span><strong>${esc(u.nombre)}</strong><span>${u.rol === 'admin' ? 'Administración' : 'Pasajero · portal'} · ${esc(u.usuario)}</span></span></button>`).join('')}
        </div>
      </section>
      <a class="ingreso-volver" href="#/">${ico('arrow-left')}Volver al selector de la demostración</a>
    </main>
  </div>`);

  const form = $('form', el);
  const marcar = (nombre, msj) => {
    ['usuario', 'clave'].forEach((n) => { const c = $(`[data-campo="${n}"]`, form); c.classList.toggle('invalido', n === nombre); $('.error', c).textContent = n === nombre ? msj : ''; });
    if (nombre) form.elements[nombre].focus();
  };
  $('[data-ver]', el).addEventListener('click', (e) => {
    const c = form.elements.clave; const ver = c.type === 'password';
    c.type = ver ? 'text' : 'password';
    e.currentTarget.setAttribute('aria-label', ver ? 'Ocultar la clave' : 'Mostrar la clave');
  });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-perfil]');
    if (!b) return;
    const u = usuarios.find((x) => x.usuario === b.dataset.perfil);
    form.elements.usuario.value = u.email || u.usuario;
    form.elements.clave.value = u.clave;
    marcar(null);
    form.querySelector('[type=submit]').focus();
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const s = await sesionService.ingresar(form.elements.usuario.value, form.elements.clave.value);
      ctx.navegar(destinoSeguro(volver, s.rol), { reemplazar: true });
    } catch (err) { marcar(err.campo || 'clave', err.message); }
  });
  // ?usuario=…: deja elegido ese perfil de demostración (solo si corresponde al perfil pedido), como si se lo hubiera tocado
  const sugerido = usuarios.find((u) => u.usuario === ctx.query.get('usuario') && (u.rol === 'admin') === (perfil === 'admin'));
  if (sugerido) { $(`[data-perfil="${CSS.escape(sugerido.usuario)}"]`, el)?.classList.add('sugerido'); form.elements.usuario.value = sugerido.email || sugerido.usuario; form.elements.clave.value = sugerido.clave; }
  setTimeout(() => (sugerido ? form.querySelector('[type=submit]') : form.elements.usuario).focus(), 50);
  return el;
}
