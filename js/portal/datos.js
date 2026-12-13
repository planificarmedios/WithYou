// Mis datos: datos personales (los cambia la agencia), datos de contacto (los actualiza el pasajero),
// instalación de la app y salida.

import { crear, esc, ico, $, leerFormulario, mostrarErrores } from '../components/dom.js';
import { fechaMedia } from '../components/format.js';
import { avisar } from '../components/ui.js';
import { sesionService } from '../services/sesion.js';
import { portalService } from '../services/portal.js';
import { encabezado, whatsAppAgencia } from './comun.js';
import { montarInstalar } from './instalar.js';

const campo = (nombre, etiqueta, valor, extra = '', ayuda = '') => `<div class="campo" data-campo="${nombre}">
  <label for="pt-${nombre}">${esc(etiqueta)}</label><input class="control" id="pt-${nombre}" name="${nombre}" value="${esc(valor || '')}" ${extra}>
  ${ayuda ? `<small class="ayuda">${esc(ayuda)}</small>` : ''}<span class="error"></span></div>`;

export async function render(ctx) {
  const p = await portalService.yo();
  const e = p.contactoEmergencia || {};
  const el = crear(`<div class="pt-pagina">
    ${encabezado('Mis datos', 'Así te tenemos registrado en la agencia.')}
    <section class="pt-tarjeta">
      <div class="pt-perfil"><span class="pt-yo grande">${esc(p.nombre.charAt(0))}${esc(p.apellido.charAt(0))}</span><div><h2>${esc(p.nombre)} ${esc(p.apellido)}</h2><p>${p.dni ? `DNI ${esc(p.dni)}` : 'Sin DNI cargado'}${p.fechaNacimiento ? ` · nacimiento ${esc(fechaMedia(p.fechaNacimiento))}` : ''}</p></div></div>
      <p class="texto-chico texto-suave" style="margin:.8rem 0 0">${ico('info')} Para corregir tu nombre, DNI o fecha de nacimiento, <a href="${esc(whatsAppAgencia(`Hola WithYou, soy ${portalService.firma()}. Quiero corregir mis datos personales: `))}" target="_blank" rel="noopener">escribinos por WhatsApp</a>: tienen que coincidir con tu documento.</p>
    </section>
    <form class="pt-tarjeta pt-form" novalidate>
      <h2 class="pt-titulo">${ico('phone')}Contacto</h2>
      <div class="grilla-form">
        ${campo('telefono', 'Celular', p.telefono, 'type="tel" autocomplete="tel"', 'Con este número te escribimos por WhatsApp.')}
        ${campo('email', 'Correo electrónico', p.email, 'type="email" autocomplete="email" autocapitalize="none"')}
        ${campo('domicilio', 'Domicilio', p.domicilio, 'autocomplete="street-address"')}
        ${campo('localidad', 'Localidad', p.localidad, 'autocomplete="address-level2"')}
        ${campo('provincia', 'Provincia', p.provincia, 'autocomplete="address-level1"')}
      </div>
      <h2 class="pt-titulo" style="margin-top:1.2rem">${ico('heart')}Contacto de emergencia</h2>
      <p class="texto-chico texto-suave" style="margin:-.3rem 0 .8rem">La persona a la que llamamos si te pasa algo durante el viaje.</p>
      <div class="grilla-form">
        ${campo('emergenciaNombre', 'Nombre y apellido', e.nombre)}
        ${campo('emergenciaTelefono', 'Teléfono', e.telefono, 'type="tel"')}
        ${campo('emergenciaVinculo', 'Vínculo', e.vinculo, 'placeholder="Ej.: madre, pareja, amigo"')}
      </div>
      <div class="adm-form-error" role="alert" hidden></div>
      <button type="submit" class="btn btn-marca btn-bloque-movil">${ico('check')}Guardar cambios</button>
    </form>
    <div data-instalar></div>
    <section class="pt-tarjeta pt-salir">
      <div><h2 class="pt-titulo">${ico('lock')}Tu cuenta</h2><p class="texto-chico texto-suave" style="margin:0">Acceso de demostración: no tiene seguridad real. En la versión final vas a ingresar con tu correo y una contraseña propia.</p></div>
      <button type="button" class="btn btn-borde" data-salir>${ico('log-out')}Salir</button>
    </section>
  </div>`);

  const form = $('form', el);
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const error = $('.adm-form-error', form); error.hidden = true; mostrarErrores(form, {});
    try { await portalService.actualizarContacto(leerFormulario(form)); avisar('Datos guardados', 'La agencia ya los tiene actualizados.'); }
    catch (err) { if (err.errores) mostrarErrores(form, err.errores); error.innerHTML = `${ico('triangle-alert')}<span>${esc(err.message)}</span>`; error.hidden = false; }
  });
  $('[data-salir]', el).addEventListener('click', () => { sesionService.salir(); ctx.navegar('/ingreso?perfil=pasajero', { reemplazar: true }); });
  montarInstalar($('[data-instalar]', el), { siempre: true });
  return el;
}
