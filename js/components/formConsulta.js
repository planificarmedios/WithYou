// Formulario de consulta reutilizable (página de contacto, ficha del viaje y calendario).
// Valida los datos y los registra con el servicio de consultas.

import { esc, ico, crear, $, leerFormulario, mostrarErrores } from './dom.js';
import { consultasService } from '../services/consultas.js';
import { avisar, abrirModal } from './ui.js';
import { rangoFechas } from './format.js';

let contador = 0;

export function formularioConsulta({ viajes = [], viajeId = '', origen = 'contacto', compacto = false } = {}) {
  const id = 'fc' + (++contador);
  const opciones = viajes.map((v) => `<option value="${esc(v.id)}" ${v.id === viajeId ? 'selected' : ''}>${esc(v.nombre)} · ${esc(rangoFechas(v.fechaSalida, v.fechaRegreso))}</option>`).join('');
  const form = crear(`
    <form class="form-consulta" novalidate>
      <div class="grilla-form">
        <div class="campo" data-campo="nombre"><label for="${id}-nombre">Nombre y apellido</label><input class="control" id="${id}-nombre" name="nombre" autocomplete="name" required><span class="error"></span></div>
        <div class="campo" data-campo="email"><label for="${id}-email">Correo electrónico</label><input class="control" id="${id}-email" name="email" type="email" autocomplete="email" required><span class="error"></span></div>
        <div class="campo" data-campo="telefono"><label for="${id}-telefono">Teléfono <span class="opcional">(opcional)</span></label><input class="control" id="${id}-telefono" name="telefono" type="tel" autocomplete="tel"><span class="error"></span></div>
        <div class="campo" data-campo="pasajeros"><label for="${id}-pasajeros">¿Cuántos viajan?</label>
          <select class="control" id="${id}-pasajeros" name="pasajeros">${[1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}" ${n === 2 ? 'selected' : ''}>${n} ${n === 1 ? 'persona' : 'personas'}</option>`).join('')}<option value="7">Grupo de 7 o más</option></select></div>
        <div class="campo ancho-total" data-campo="viajeId" ${viajeId && compacto ? 'hidden' : ''}><label for="${id}-viaje">Viaje de interés <span class="opcional">(opcional)</span></label>
          <select class="control" id="${id}-viaje" name="viajeId"><option value="">Todavía no lo decidí</option>${opciones}</select></div>
        <div class="campo ancho-total" data-campo="mensaje"><label for="${id}-mensaje">Tu consulta</label><textarea class="control" id="${id}-mensaje" name="mensaje" rows="4" placeholder="Contanos qué te gustaría saber: fechas, formas de pago, habitaciones…" required></textarea><span class="error"></span></div>
        <div class="campo ancho-total" data-campo="acepta"><label class="casilla"><input type="checkbox" name="acepta"> <span>Acepto que WithYou me contacte para responder esta consulta.</span></label><span class="error"></span></div>
      </div>
      <input type="hidden" name="origen" value="${esc(origen)}">
      <div class="form-acciones"><button type="submit" class="btn btn-marca">${ico('send')}Enviar consulta</button><p class="form-nota">${ico('lock')}Demostración: la consulta se guarda en este navegador.</p></div>
    </form>`);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const datos = leerFormulario(form);
    try {
      const consulta = await consultasService.registrar(datos);
      mostrarErrores(form, {});
      form.dispatchEvent(new CustomEvent('consulta-enviada', { detail: consulta, bubbles: true }));
      const exito = crear(`<div class="form-exito vista-entra">
        <div class="form-exito-ico">${ico('circle-check')}</div>
        <h3>¡Gracias, ${esc(consulta.nombre.split(' ')[0])}!</h3>
        <p>Recibimos tu consulta (n.º ${esc(consulta.id)}). Un asesor de WithYou te va a escribir a <strong>${esc(consulta.email)}</strong> dentro de las próximas 24 horas hábiles.</p>
        <button type="button" class="btn btn-borde btn-chico" data-otra>${ico('plus')}Enviar otra consulta</button>
      </div>`);
      $('[data-otra]', exito).addEventListener('click', () => { form.reset(); exito.replaceWith(form); });
      form.replaceWith(exito);
      avisar('Consulta enviada', 'Te respondemos a la brevedad.');
    } catch (err) {
      if (err.errores) { mostrarErrores(form, err.errores); avisar('Revisá el formulario', 'Hay campos para completar.', 'error'); }
      else { console.error(err); avisar('No se pudo enviar', 'Intentá nuevamente.', 'error'); }
    }
  });
  return form;
}

// Ventana con el formulario de consulta para un viaje
export function abrirConsultaViaje(viaje, viajes = [], origen = 'ficha') {
  const form = formularioConsulta({ viajes, viajeId: viaje?.id || '', origen, compacto: Boolean(viaje) });
  abrirModal({
    titulo: viaje ? 'Consultar por este viaje' : 'Hacé tu consulta',
    subtitulo: viaje ? `${viaje.nombre} · ${rangoFechas(viaje.fechaSalida, viaje.fechaRegreso)}` : 'Te respondemos dentro de las 24 horas hábiles.',
    contenido: form,
    ancho: true
  });
}
