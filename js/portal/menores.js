// Salidas de tus chicos: el adulto responsable ve las salidas para menores de los chicos que representa
// (y de nadie más): estado de la inscripción, qué falta, qué ya está y si la agencia lo habilitó.
// Puede completar el contacto de emergencia y las personas autorizadas a retirarlo. La ficha de salud y la
// documentación se tratan con la agencia: el portal solo muestra su estado.

import { crear, esc, ico, $, $$, leerFormulario, mostrarErrores } from '../components/dom.js';
import { fechaNumerica, fechasViaje } from '../components/format.js';
import { avisar } from '../components/ui.js';
import { portalService } from '../services/portal.js';
import { chip, encabezado, whatsAppAgencia, vacio, ESTADOS_DOC } from './comun.js';

const PASOS = [
  { id: 'reserva', texto: 'Reserva', ok: (m) => ['pre_reservado', 'confirmado'].includes(m.estadoReserva) },
  { id: 'inscripcion', texto: 'Inscripción', ok: (m) => m.datos.every((d) => d.ok) && m.requisitos.filter((r) => r.obligatorio).every((r) => ['verificada', 'no_corresponde', 'recibida', 'en_revision'].includes(r.estado)) },
  { id: 'habilitacion', texto: 'Habilitación', ok: (m) => m.habilitacion.estado === 'completa' }
];
// Lo que tiene que hacer el responsable con cada requisito, según su estado
const QUE_HACER = {
  no_solicitada: 'Todavía no te lo pedimos.',
  solicitada: 'Envianoslo antes de la fecha límite.',
  pendiente: 'Todavía no lo recibimos.',
  recibida: 'Lo recibimos: lo estamos revisando.',
  en_revision: 'Lo estamos revisando.',
  observada: 'Hay algo para corregir.',
  verificada: 'Aprobado.',
  rechazada: 'No lo pudimos aceptar: hay que enviar uno nuevo.',
  vencida: 'Venció: hay que enviar uno vigente.',
  no_corresponde: 'No hace falta para esta salida.'
};
const PARA_ENVIAR = ['no_solicitada', 'solicitada', 'pendiente', 'observada', 'rechazada', 'vencida'];

const campo = (nombre, etiqueta, valor, extra = '') => `<div class="campo" data-campo="${nombre}">
  <label for="pm-${nombre}">${esc(etiqueta)}</label><input class="control" id="pm-${nombre}" name="${nombre}" value="${esc(valor || '')}" ${extra}><span class="error"></span></div>`;

function formularioDatos(m, ficha) {
  const em = ficha.contactoEmergencia || {};
  const ret = ficha.autorizadosRetiro || [];
  const fila = (i) => { const x = ret[i - 1] || {}; return `${campo(`retiro${i}Nombre`, `Persona ${i}: nombre y apellido`, x.nombre, 'autocomplete="off"')}${campo(`retiro${i}Vinculo`, 'Vínculo', x.vinculo, 'placeholder="Madre, abuelo, tía…"')}${campo(`retiro${i}Telefono`, 'Teléfono', x.telefono, 'type="tel"')}`; };
  return `<details class="pt-desplegable pm-datos" ${m.datos.some((d) => !d.ok && ['emergencia', 'retiro'].includes(d.id)) ? 'open' : ''}>
    <summary>Contacto de emergencia y quiénes pueden retirarlo</summary>
    <form class="pt-form" data-form-menor="${esc(m.menor.id)}" novalidate>
      <h3 class="pm-subtitulo">Contacto de emergencia</h3>
      <div class="grilla-form">${campo('emergenciaNombre', 'Nombre y apellido', em.nombre)}${campo('emergenciaTelefono', 'Teléfono', em.telefono, 'type="tel"')}${campo('emergenciaVinculo', 'Vínculo', em.vinculo, 'placeholder="Ej.: madre, tío"')}</div>
      <h3 class="pm-subtitulo">Personas autorizadas a retirarlo</h3>
      <p class="texto-chico texto-suave">Al retirarlo, cada persona presenta su documento: acá no se cargan DNI.</p>
      <div class="grilla-form">${fila(1)}${fila(2)}${fila(3)}</div>
      <div class="adm-form-error" role="alert" hidden></div>
      <button type="submit" class="btn btn-marca btn-bloque-movil">${ico('check')}Guardar</button>
    </form>
  </details>`;
}

function tarjeta(m, ficha) {
  const enviar = (r) => whatsAppAgencia(`Hola WithYou, te envío ${r.nombre.toLowerCase()} de ${m.menor.nombre} para «${m.viaje.nombre}» (reserva ${m.reservaId}).`);
  const consultar = whatsAppAgencia(`Hola WithYou, tengo una consulta sobre la inscripción de ${m.menor.nombre} en «${m.viaje.nombre}» (reserva ${m.reservaId}).`);
  return `<section class="pt-tarjeta pm-tarjeta hab-${esc(m.habilitacion.estado)}" data-menor-reserva="${esc(m.reservaId)}">
    <header class="pm-cabecera">
      <div><h2>${esc(m.menor.nombre)} ${esc(m.menor.apellido)}</h2>
        <p>${ico('baby')}<span>${esc(m.viaje.nombre)} · ${esc(fechasViaje(m.viaje))}${m.edad !== null ? ` · ${m.edad} años al viajar` : ''}</span></p></div>
      <span class="chip ${esc(m.habilitacion.clase)}">${ico(m.habilitacion.icono)}${esc(m.habilitacion.texto)}</span>
    </header>
    <ol class="pm-pasos" aria-label="Reserva, inscripción y habilitación">${PASOS.map((p) => `<li class="${p.ok(m) ? 'ok' : 'falta'}">${ico(p.ok(m) ? 'circle-check' : 'circle')}${esc(p.texto)}</li>`).join('')}</ol>
    <p class="pm-motivo">${esc(m.habilitacion.motivo)}</p>
    ${m.habilitacion.revocada ? `<p class="pt-observacion">${ico('triangle-alert')}<span>La habilitación quedó sin efecto porque cambió algo de la inscripción. La agencia la va a revisar de nuevo.</span></p>` : ''}
    ${m.pendientes.length ? `<p class="pm-falta">${ico('list-checks')}<span><b>Falta de tu parte:</b> ${esc(m.pendientes.join(', '))}${m.fechaLimite ? `. Hasta el ${esc(fechaNumerica(m.fechaLimite))}${m.dias !== null && m.dias < 0 ? ' (ya pasó la fecha)' : ''}` : ''}.</span></p>` : ''}
    <h3 class="pm-subtitulo">Documentación</h3>
    <ul class="pt-docs">${m.requisitos.map((r) => `<li>
      <div><strong>${esc(r.nombre)}${r.obligatorio ? '' : ' <small>(opcional)</small>'}</strong><span>${esc(QUE_HACER[r.estado] || '')}${r.pideA !== 'responsable' ? ` · ${esc(r.quien)}` : ''}</span>
        ${r.observaciones ? `<p class="pt-observacion">${ico('triangle-alert')}<span><b>Para corregir:</b> ${esc(r.observaciones)}</span></p>` : ''}
        ${r.pideA === 'responsable' && PARA_ENVIAR.includes(r.estado) ? `<a class="pt-avisar" href="${esc(enviar(r))}" target="_blank" rel="noopener">${ico('message-circle')}Enviar por WhatsApp</a>` : ''}
      </div>${chip(ESTADOS_DOC, r.estado)}</li>`).join('')}</ul>
    <h3 class="pm-subtitulo">Datos de la inscripción</h3>
    <ul class="pm-datos-lista">${m.datos.map((d) => `<li class="${d.ok ? 'ok' : 'falta'}">${ico(d.ok ? 'circle-check' : 'circle-alert')}${esc(d.texto)}${d.id === 'salud' && !d.ok ? '<small>Se completa con la agencia.</small>' : ''}</li>`).join('')}</ul>
    ${formularioDatos(m, ficha)}
    <p class="texto-chico texto-suave pm-pie">${ico('users')}${esc(m.viaje.acompanamiento)}.${m.viaje.coordinacion ? ` ${esc(m.viaje.coordinacion)}` : ''} <a href="${esc(consultar)}" target="_blank" rel="noopener">Consultar a la agencia</a></p>
  </section>`;
}

export async function render(ctx) {
  const lista = await portalService.menores();
  const fichas = new Map();
  for (const id of new Set(lista.map((m) => m.menor.id))) fichas.set(id, await portalService.datosMenor(id));
  const el = crear(`<div class="pt-pagina">
    ${encabezado('Salidas de tus chicos', 'La inscripción de cada chico o chica que representás: qué falta, qué ya está y si puede viajar.', { enlace: '#/portal', texto: 'Inicio' })}
    <section class="pt-tarjeta pt-como-enviar">
      <h2 class="pt-titulo">${ico('info')}Cómo funciona</h2>
      <ol class="pt-pasos"><li><b>Reserva:</b> asegura el lugar.</li><li><b>Inscripción:</b> datos del chico, contactos y documentación.</li><li><b>Habilitación:</b> la agencia revisa todo y confirma que puede viajar.</li></ol>
      <p class="texto-chico texto-suave" style="margin:0">${ico('shield-check')}Demostración con datos ficticios: no envíes documentos reales. Los requisitos los define la agencia para cada salida; no son una validación jurídica.</p>
    </section>
    ${lista.length ? lista.map((m) => tarjeta(m, fichas.get(m.menor.id))).join('') : `<section class="pt-tarjeta">${vacio('baby', 'No hay salidas para menores', 'Cuando inscribas a un chico o chica en una salida, vas a ver acá su inscripción.')}</section>`}
  </div>`);

  $$('[data-form-menor]', el).forEach((form) => form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const error = $('.adm-form-error', form); error.hidden = true; mostrarErrores(form, {});
    try {
      await portalService.guardarDatosMenor(form.dataset.formMenor, leerFormulario(form));
      avisar('Datos guardados', 'La agencia ya los tiene actualizados.');
      ctx.navegar('/portal/menores', { reemplazar: true });
    } catch (err) { if (err.errores) mostrarErrores(form, err.errores); error.innerHTML = `${ico('triangle-alert')}<span>${esc(err.message)}</span>`; error.hidden = false; }
  }));
  return el;
}
