// Reservas e inscripciones: asocian un pasajero con un viaje, controlan los cupos y generan el plan de cuotas.
// Solo las reservas pre-reservadas o confirmadas ocupan lugar y tienen deuda.

import { db } from './db.js';
import { hoyISO, sumarDias, sumarMeses } from '../components/format.js';
import { disponibilidad, promocionesVigentes, precioConDescuento, diasLimitePago } from './viajes.js';
import { cuentasService, RESERVA_ACTIVA, resumenCuotas } from './cuentas.js';
import { documentosService } from './documentos.js';
import { reglasMenores, edadAlViajar, esMenor } from './menores.js';

export const ESTADOS_RESERVA = {
  consulta: { texto: 'Consulta', clase: 'chip-gris', ayuda: 'Interesado, todavía sin compromiso. No ocupa lugar.' },
  pendiente: { texto: 'Pendiente de seña', clase: 'chip-sol', ayuda: 'Quiere viajar, falta la seña. No ocupa lugar.' },
  pre_reservado: { texto: 'Pre-reservado', clase: 'chip-arena', ayuda: 'Lugar tomado y plan de cuotas en curso.' },
  confirmado: { texto: 'Confirmado', clase: 'chip-mar', ayuda: 'Lugar confirmado.' },
  cancelado: { texto: 'Cancelado', clase: 'chip-coral', ayuda: 'Libera el lugar; las cuotas sin pagar quedan sin efecto.' }
};

const redondear = (n, m) => Math.round(n / m) * m;

// Plan de cuotas: seña en el día de la reserva y cuotas mensuales que terminan N días antes de la salida
// (30 en los viajes turísticos; en los traslados a eventos, lo que defina cada salida).
// Es la misma regla con la que se generaron los datos de demostración.
// Si no entra ninguna cuota mensual, el saldo vence en la fecha límite; si ya pasó, a los 7 días,
// pero nunca después de la víspera de la salida (ni antes de la reserva).
export function calcularPlan({ importe, moneda, fecha, fechaSalida, senia = 30, cuotas = 3, diasLimite = 30 }) {
  const m = moneda === 'USD' ? 10 : 1000;
  const montoSenia = redondear(importe * (Number(senia) / 100), m);
  const lista = [{ numero: 0, concepto: 'Seña', vencimiento: fecha, importe: montoSenia }];
  const resto = importe - montoSenia;
  if (resto <= 0) return lista;
  const limite = sumarDias(fechaSalida, -diasLimite);
  const fechas = [];
  for (let i = 1; i <= Math.max(1, Number(cuotas) || 1); i++) { const f = sumarMeses(fecha, i); if (f <= limite) fechas.push(f); }
  if (!fechas.length) {
    const vispera = sumarDias(fechaSalida, -1);
    const f = limite > fecha ? limite : sumarDias(fecha, 7);
    fechas.push(f > vispera ? (vispera > fecha ? vispera : fecha) : f);
  }
  const cada = redondear(resto / fechas.length, m);
  fechas.forEach((f, i) => lista.push({ numero: i + 1, concepto: `Cuota ${i + 1} de ${fechas.length}`, vencimiento: f, importe: i === fechas.length - 1 ? resto - cada * (fechas.length - 1) : cada }));
  return lista;
}

const nombre = (p) => (p ? `${p.nombre} ${p.apellido}` : '—');

// Acompañante de un menor: tiene que ser otra persona y mayor de edad el día del viaje.
// Que tenga reserva activa en la salida es un requisito que se controla aparte (puede reservar después).
function validarResponsable(pasajero, viaje, responsableId) {
  if (!responsableId) return null;
  const resp = db.buscar('pasajeros', responsableId);
  if (!resp) return 'El acompañante elegido no existe.';
  if (resp.id === pasajero.id) return 'El acompañante tiene que ser otra persona.';
  if (esMenor(edadAlViajar(resp, viaje), reglasMenores())) return `${nombre(resp)} es menor de edad el día del viaje: no puede ser el adulto responsable.`;
  return null;
}
// Punto de subida (solo traslados a eventos): uno de los puntos de encuentro de la salida
const puntoValido = (viaje, punto) => (['evento', 'menores'].includes(viaje.modalidad) && (viaje.puntosEncuentro || []).some((x) => x.lugar === punto) ? punto : null);

function controlarCupo(viaje, excluirReservaId) {
  const reservas = db.todos('reservas').filter((r) => r.id !== excluirReservaId);
  const d = disponibilidad(viaje, reservas);
  if (d.libres <= 0) throw new Error(`«${viaje.nombre}» no tiene lugares libres (${viaje.cupos} de ${viaje.cupos} ocupados).`);
}

function generarCuotas(reserva, viaje, plan) {
  const lista = calcularPlan({ importe: reserva.importe, moneda: reserva.moneda, fecha: hoyISO(), fechaSalida: viaje.fechaSalida, diasLimite: diasLimitePago(viaje), ...plan });
  lista.forEach((c) => db.insertar('cuotas', { reservaId: reserva.id, ...c }));
  return lista.length - 1;
}

export const reservasService = {
  async listar() {
    const pasajeros = new Map(db.todos('pasajeros').map((p) => [p.id, p]));
    const viajes = new Map(db.todos('viajes').map((v) => [v.id, v]));
    const resumenes = await cuentasService.resumenes();
    return db.todos('reservas').map((r) => {
      const p = pasajeros.get(r.pasajeroId), v = viajes.get(r.viajeId);
      return { ...r, pasajero: p ? { id: p.id, nombre: nombre(p), dni: p.dni } : null, viaje: v ? { id: v.id, nombre: v.nombre, fechaSalida: v.fechaSalida, estado: v.estado } : null, cuenta: resumenes.get(r.id) || null };
    }).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id));
  },

  async detalle(id) {
    const r = db.buscar('reservas', id);
    if (!r) return null;
    const [cuotas, pagos, documentos] = await Promise.all([cuentasService.cuotasDeReserva(id), cuentasService.pagosDeReserva(id), documentosService.deReserva(id)]);
    const viaje = db.buscar('viajes', r.viajeId);
    return { ...r, pasajero: db.buscar('pasajeros', r.pasajeroId), viaje: viaje ? { ...viaje, disponibilidad: disponibilidad(viaje, db.todos('reservas')) } : null, cuotas, pagos, documentos, cuenta: resumenCuotas(cuotas, r.moneda) };
  },

  // Precio que se le aplica a una reserva nueva (con la promoción vigente del viaje, si hay)
  precioPara(viaje) {
    const promo = promocionesVigentes(db.todos('promociones')).find((p) => p.viajeId === viaje.id);
    return promo ? { importe: precioConDescuento(viaje, promo), promocion: promo } : { importe: viaje.precio, promocion: null };
  },

  previsualizarPlan(viaje, importe, plan) { return calcularPlan({ importe, moneda: viaje.moneda, fecha: hoyISO(), fechaSalida: viaje.fechaSalida, diasLimite: diasLimitePago(viaje), ...plan }); },

  async crear(datos) {
    const errores = {};
    const pasajero = datos.pasajeroId && db.buscar('pasajeros', datos.pasajeroId);
    const viaje = datos.viajeId && db.buscar('viajes', datos.viajeId);
    if (!pasajero) errores.pasajeroId = 'Elegí el pasajero.';
    if (!viaje) errores.viajeId = 'Elegí el viaje.';
    const estado = datos.estado || 'pendiente';
    if (!ESTADOS_RESERVA[estado] || estado === 'cancelado') errores.estado = 'Elegí un estado inicial válido.';
    if (Object.keys(errores).length) { const e = new Error('Hay datos para revisar.'); e.errores = errores; throw e; }
    if (['finalizado', 'borrador'].includes(viaje.estado) || viaje.fechaSalida < hoyISO()) throw new Error('Ese viaje no admite reservas (está en borrador, finalizado o ya salió).');
    const repetida = db.filtrar('reservas', (r) => r.pasajeroId === pasajero.id && r.viajeId === viaje.id && r.estado !== 'cancelado')[0];
    if (repetida) { const e = new Error(`${nombre(pasajero)} ya tiene una reserva en este viaje (${repetida.id}).`); e.reservaId = repetida.id; throw e; }
    const ocupa = RESERVA_ACTIVA.includes(estado);
    if (ocupa) {
      if (viaje.inscripcionesAbiertas === false || viaje.estado === 'suspendido') throw new Error('Las inscripciones de este viaje están cerradas o el viaje está suspendido.');
      controlarCupo(viaje);
    }
    const precio = this.precioPara(viaje);
    const importe = datos.importe ? Math.round(Number(datos.importe)) : precio.importe;
    if (!importe || importe <= 0) { const e = new Error('Hay datos para revisar.'); e.errores = { importe: 'El importe tiene que ser mayor que cero.' }; throw e; }
    const errResp = validarResponsable(pasajero, viaje, datos.responsableId);
    if (errResp) { const e = new Error('Hay datos para revisar.'); e.errores = { responsableId: errResp }; throw e; }
    const plan = { senia: Math.min(100, Math.max(0, Number(datos.senia ?? 30))), cuotas: Math.min(12, Math.max(1, Number(datos.cuotas) || 3)) };
    let reserva = db.insertar('reservas', {
      pasajeroId: pasajero.id, viajeId: viaje.id, fecha: hoyISO(), importe, moneda: viaje.moneda, estado,
      plan: { senia: plan.senia, cuotas: 0 }, promocionId: precio.promocion && importe === precio.importe ? precio.promocion.id : null,
      observaciones: (datos.observaciones || '').trim(),
      ...(datos.responsableId ? { responsableId: datos.responsableId } : {}),
      // salidas para menores: cómo viaja (si la salida admite las dos formas, con un familiar cuando hay un adulto indicado)
      ...(viaje.modalidad === 'menores' ? { acompanamiento: viaje.menores?.acompanamiento === 'familiar' || (viaje.menores?.acompanamiento === 'mixto' && datos.responsableId) ? 'familiar' : 'coordinacion' } : {}),
      ...(puntoValido(viaje, datos.puntoEncuentro) ? { puntoEncuentro: datos.puntoEncuentro } : {})
    });
    if (ocupa) {
      const n = generarCuotas(reserva, viaje, plan);
      reserva = db.actualizar('reservas', reserva.id, { plan: { senia: plan.senia, cuotas: n } });
      documentosService.crearRequeridos(reserva, viaje);
    }
    if (pasajero.estado === 'interesado' && ocupa) db.actualizar('pasajeros', pasajero.id, { estado: 'confirmado' });
    return reserva;
  },

  // Cambia el estado. Pasar a un estado que ocupa lugar controla el cupo y, si no había plan, lo genera.
  async cambiarEstado(id, estado, { plan = {}, motivo = '' } = {}) {
    const r = db.buscar('reservas', id);
    if (!r) throw new Error('La reserva no existe.');
    if (!ESTADOS_RESERVA[estado]) throw new Error('Estado desconocido.');
    if (r.estado === estado) return r;
    const viaje = db.buscar('viajes', r.viajeId);
    const ocupa = RESERVA_ACTIVA.includes(estado);
    if (ocupa && !RESERVA_ACTIVA.includes(r.estado)) {
      if (viaje.estado === 'finalizado' || viaje.fechaSalida < hoyISO()) throw new Error('El viaje ya salió: no se pueden tomar lugares.');
      controlarCupo(viaje, r.id);
    }
    const cambios = { estado };
    if (estado === 'cancelado' && motivo.trim()) cambios.observaciones = [r.observaciones, `Cancelada el ${hoyISO()}: ${motivo.trim()}`].filter(Boolean).join(' · ');
    let actualizada = db.actualizar('reservas', id, cambios);
    if (ocupa && !db.filtrar('cuotas', (c) => c.reservaId === id).length) {
      const n = generarCuotas(actualizada, viaje, { senia: r.plan?.senia ?? 30, cuotas: 3, ...plan });
      actualizada = db.actualizar('reservas', id, { plan: { senia: plan.senia ?? r.plan?.senia ?? 30, cuotas: n } });
    }
    if (ocupa) documentosService.crearRequeridos(actualizada, viaje);
    return actualizada;
  },

  // Quién acompaña a un menor en la salida (vacío: viaja sin adulto, a cargo del coordinador)
  async asignarResponsable(id, responsableId) {
    const r = db.buscar('reservas', id); if (!r) throw new Error('La reserva no existe.');
    const p = db.buscar('pasajeros', r.pasajeroId), v = db.buscar('viajes', r.viajeId);
    const err = validarResponsable(p, v, responsableId);
    if (err) { const e = new Error(err); e.errores = { responsableId: err }; throw e; }
    const act = db.actualizar('reservas', id, { responsableId: responsableId || null });
    if (RESERVA_ACTIVA.includes(act.estado)) documentosService.crearRequeridos(act, v);
    return act;
  },

  async cambiarPunto(id, punto) {
    const r = db.buscar('reservas', id); if (!r) throw new Error('La reserva no existe.');
    const v = db.buscar('viajes', r.viajeId);
    if (!puntoValido(v, punto)) throw new Error('Elegí uno de los puntos de encuentro de la salida.');
    return db.actualizar('reservas', id, { puntoEncuentro: punto });
  },

  // Control de embarque: presente a la ida o a la vuelta (con la hora en que se marcó)
  async marcarEmbarque(id, tramo, presente) {
    if (!['ida', 'vuelta'].includes(tramo)) throw new Error('Tramo desconocido.');
    const r = db.buscar('reservas', id); if (!r) throw new Error('La reserva no existe.');
    const embarque = { ida: null, vuelta: null, ...(r.embarque || {}) };
    embarque[tramo] = presente ? new Date().toISOString() : null;
    return db.actualizar('reservas', id, { embarque });
  },

  async actualizarObservaciones(id, observaciones) { return db.actualizar('reservas', id, { observaciones: String(observaciones || '').trim() }); }
};
