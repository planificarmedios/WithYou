// Ventanas de acción compartidas: registrar un pago, cambiar el estado de una reserva y actualizar un documento.

import { esc, ico, $ } from '../components/dom.js';
import { dinero, fechaNumerica, hoyISO } from '../components/format.js';
import { avisar, confirmar } from '../components/ui.js';
import { cuentasService, MEDIOS_PAGO, RESERVA_ACTIVA } from '../services/cuentas.js';
import { reservasService, ESTADOS_RESERVA } from '../services/reservas.js';
import { documentosService, ESTADOS_DOC } from '../services/documentos.js';
import { TIPO_AUTORIZACION } from '../services/menores.js';
import { db } from '../services/db.js';
import { formularioModal, campo, entrada, area, seleccion, opciones } from './comun.js';

// Registrar un pago. Con reservaId elige entre las cuotas de esa reserva; sin reservaId, entre todas las cuotas abiertas.
export async function abrirRegistrarPago({ reservaId = null, cuotaId = null } = {}) {
  let cuotas;
  if (reservaId) {
    const r = await reservasService.detalle(reservaId);
    cuotas = r.cuotas.filter((c) => c.saldo > 0 && c.estado !== 'anulada').map((c) => ({ ...c, moneda: r.moneda, etiqueta: `${c.concepto} · vence ${fechaNumerica(c.vencimiento)} · saldo ${dinero(c.saldo, r.moneda)}` }));
  } else {
    cuotas = (await cuentasService.cuotasAbiertas()).map((c) => ({ ...c, etiqueta: `${c.pasajero?.nombre} · ${c.viaje?.nombre} · ${c.concepto} · saldo ${dinero(c.saldo, c.moneda)}${c.estado === 'vencida' ? ' · VENCIDA' : ''}` }));
  }
  if (!cuotas.length) { avisar('No hay cuotas con saldo', 'Esta reserva no tiene nada pendiente de pago.', 'info'); return null; }
  const elegida = cuotas.find((c) => c.id === cuotaId) || (reservaId ? cuotas[0] : null);
  return new Promise((resolver) => {
    let pago = null;
    formularioModal({
      titulo: 'Registrar pago',
      subtitulo: 'El pago se imputa a una cuota y no puede superar su saldo. El estado de la cuota se actualiza solo.',
      aceptar: 'Registrar pago',
      cuerpo: `
        ${campo('cuotaId', 'Cuota que se paga', seleccion('cuotaId', opciones(cuotas.map((c) => [c.id, c.etiqueta]), elegida?.id, reservaId ? null : 'Elegí la cuota…')), { ancho: true })}
        <div class="aviso-form" data-saldo hidden></div>
        ${campo('importe', 'Importe recibido', entrada('importe', elegida?.saldo || '', 'type="number" min="1" step="1" inputmode="numeric"'))}
        ${campo('fecha', 'Fecha del pago', entrada('fecha', hoyISO(), `type="date" max="${hoyISO()}"`))}
        ${campo('medio', 'Medio de pago', seleccion('medio', opciones(MEDIOS_PAGO, 'Transferencia')))}
        ${campo('comprobante', 'N.º de comprobante', entrada('comprobante', ''), { opcional: true })}
        ${campo('observaciones', 'Observaciones', area('observaciones', '', 'rows="2"'), { ancho: true, opcional: true })}
        <input type="hidden" name="reservaId" value="${esc(elegida?.reservaId || '')}">`,
      alAbrir(form) {
        const info = $('[data-saldo]', form);
        const actualizar = (cambiarImporte) => {
          const c = cuotas.find((x) => x.id === form.elements.cuotaId.value);
          form.elements.reservaId.value = c?.reservaId || '';
          if (!c) { info.hidden = true; return; }
          if (cambiarImporte) form.elements.importe.value = c.saldo;
          info.hidden = false;
          info.innerHTML = `${ico('wallet')}<span>${esc(c.concepto)}: ${dinero(c.importe, c.moneda)}${c.pagado ? `, pagado ${dinero(c.pagado, c.moneda)}` : ''}. <strong>Saldo ${dinero(c.saldo, c.moneda)}</strong> (en ${c.moneda === 'USD' ? 'dólares' : 'pesos'}).</span>`;
        };
        form.elements.cuotaId.addEventListener('change', () => actualizar(true));
        actualizar(false);
      },
      async alEnviar(datos) {
        if (!datos.cuotaId) { const e = new Error('Hay datos para revisar.'); e.errores = { cuotaId: 'Elegí la cuota que se paga.' }; throw e; }
        pago = await cuentasService.registrarPago(datos);
        return pago;
      },
      alCerrar: () => resolver(pago),
      exito: (p) => `Pago registrado: ${dinero(p.importe, cuotas.find((c) => c.id === p.cuotaId)?.moneda)}`
    });
  });
}

// Transiciones posibles desde cada estado
export const TRANSICIONES = {
  consulta: ['pendiente', 'pre_reservado', 'confirmado', 'cancelado'],
  pendiente: ['pre_reservado', 'confirmado', 'cancelado'],
  pre_reservado: ['confirmado', 'cancelado'],
  confirmado: ['pre_reservado', 'cancelado'],
  cancelado: ['pendiente']
};
export const TEXTO_ACCION = { pendiente: 'Pasar a pendiente de seña', pre_reservado: 'Pre-reservar', confirmado: 'Confirmar', cancelado: 'Cancelar reserva' };

// Cambia el estado de una reserva pidiendo lo necesario (motivo al cancelar, plan al tomar lugar por primera vez)
export async function cambiarEstadoReserva(reserva, estado) {
  const tieneCuotas = (reserva.cuotas || []).length > 0;
  if (estado === 'cancelado') {
    return new Promise((resolver) => {
      let ok = null;
      formularioModal({
        titulo: 'Cancelar la reserva', ancho: false, aceptar: 'Cancelar reserva',
        subtitulo: 'Libera el lugar. Las cuotas sin pagar quedan sin efecto; los pagos registrados se conservan.',
        cuerpo: campo('motivo', 'Motivo', area('motivo', '', 'rows="3" placeholder="Ej.: el pasajero desistió por razones de salud"'), { ancho: true }),
        async alEnviar(d) { if (!d.motivo.trim()) { const e = new Error('Indicá el motivo.'); e.errores = { motivo: 'Contá brevemente por qué se cancela.' }; throw e; } ok = await reservasService.cambiarEstado(reserva.id, 'cancelado', { motivo: d.motivo }); return ok; },
        alCerrar: () => resolver(ok), exito: 'Reserva cancelada'
      });
    });
  }
  if (RESERVA_ACTIVA.includes(estado) && !tieneCuotas) {
    return new Promise((resolver) => {
      let ok = null;
      formularioModal({
        titulo: `${TEXTO_ACCION[estado]} la reserva`, ancho: false, aceptar: TEXTO_ACCION[estado],
        subtitulo: 'Toma un lugar en el viaje y genera el plan de cuotas.',
        cuerpo: `${campo('senia', 'Seña (%)', entrada('senia', reserva.plan?.senia ?? 30, 'type="number" min="0" max="100" step="5"'))}${campo('cuotas', 'Cuotas del saldo', entrada('cuotas', 3, 'type="number" min="1" max="12"'))}`,
        async alEnviar(d) { ok = await reservasService.cambiarEstado(reserva.id, estado, { plan: { senia: Number(d.senia), cuotas: Number(d.cuotas) } }); return ok; },
        alCerrar: () => resolver(ok), exito: `Reserva: ${ESTADOS_RESERVA[estado].texto}`
      });
    });
  }
  const textos = { confirmado: 'El lugar queda confirmado.', pre_reservado: 'La reserva vuelve a pre-reservada (sigue ocupando lugar).', pendiente: reserva.estado === 'cancelado' ? 'La reserva se reabre como pendiente de seña. No ocupa lugar hasta pre-reservar.' : 'La reserva queda a la espera de la seña. No ocupa lugar.' };
  if (!(await confirmar({ titulo: TEXTO_ACCION[estado], texto: textos[estado] || '', aceptar: TEXTO_ACCION[estado] }))) return null;
  try { const r = await reservasService.cambiarEstado(reserva.id, estado); avisar(`Reserva: ${ESTADOS_RESERVA[estado].texto}`); return r; }
  catch (err) { avisar('No se pudo cambiar el estado', err.message, 'error'); return null; }
}

// Actualizar el estado de un documento (solo metadatos: nunca se guardan archivos ni números de documento)
export function abrirEstadoDocumento(doc) {
  const autorizacion = doc.tipo === TIPO_AUTORIZACION;
  const representantes = autorizacion ? db.buscar('pasajeros', doc.pasajeroId)?.representantes || [] : [];
  return new Promise((resolver) => {
    let ok = null;
    formularioModal({
      titulo: `${doc.tipo} de ${doc.pasajero?.nombre || 'pasajero'}`, ancho: false, aceptar: 'Guardar',
      subtitulo: `Fecha límite: ${doc.fechaLimite ? fechaNumerica(doc.fechaLimite) : '—'}. Se registra solo el estado: no se suben archivos.`,
      cuerpo: `${campo('estado', 'Estado', seleccion('estado', opciones(Object.entries(ESTADOS_DOC).map(([k, e]) => [k, e.texto]), doc.estado)), { ancho: true })}
        ${campo('observaciones', 'Observaciones para el pasajero', area('observaciones', doc.observaciones, 'rows="3"'), { ancho: true, ayuda: 'Obligatorias si queda «Observada», «Rechazada» o «Vencida»: qué hay que corregir o volver a enviar.' })}
        ${autorizacion ? `<h3 class="form-seccion">Alcance de la autorización</h3>
        ${campo('alcance', 'Vale para', seleccion('alcance', opciones([['viaje', 'Solo esta salida'], ['periodo', 'Todas las salidas de un período']], doc.alcance?.tipo || 'viaje')), { ancho: true, ayuda: 'Una autorización por período cubre todas las salidas del menor entre esas fechas.' })}
        <div class="campo-grupo form-grilla-interna" data-periodo ${doc.alcance?.tipo === 'periodo' ? '' : 'hidden'}>${campo('desde', 'Desde', entrada('desde', doc.alcance?.desde || '', 'type="date"'))}${campo('hasta', 'Hasta', entrada('hasta', doc.alcance?.hasta || '', 'type="date"'))}</div>
        ${campo('otorgadaPor', 'Firmada por', entrada('otorgadaPor', doc.otorgadaPor || '', `list="dlRepresentantes" autocomplete="off" placeholder="Nombre y vínculo del representante"`), { ancho: true, opcional: true })}
        <datalist id="dlRepresentantes">${(representantes || []).map((x) => `<option value="${esc(`${x.nombre} (${String(x.vinculo || 'representante').toLowerCase()})`)}"></option>`).join('')}</datalist>` : ''}`,
      alAbrir(form) { if (autorizacion) form.elements.alcance.addEventListener('change', () => { form.querySelector('[data-periodo]').hidden = form.elements.alcance.value !== 'periodo'; }); },
      async alEnviar(d) {
        if (autorizacion) await documentosService.cambiarAlcance(doc.id, { tipo: d.alcance, desde: d.desde, hasta: d.hasta, otorgadaPor: d.otorgadaPor });
        ok = await documentosService.cambiarEstado(doc.id, d.estado, d.observaciones); return ok;
      },
      alCerrar: () => resolver(ok), exito: (r) => `Documentación: ${ESTADOS_DOC[r.estado].texto}`
    });
  });
}
