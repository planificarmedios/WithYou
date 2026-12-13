// Documentación de los pasajeros por reserva.
// En la demostración se guardan solo metadatos y estados: nunca archivos ni datos de documentos personales.

import { db } from './db.js';
import { hoyISO, diasHasta, sumarDias } from '../components/format.js';
import { RESERVA_ACTIVA } from './cuentas.js';
import { reglasMenores, edadAlViajar, esMenor, cubre, TIPO_AUTORIZACION } from './menores.js';
import { inscripcionesService, esSalidaMenores } from './inscripciones.js';

// Diez estados: los cinco originales, tres de la versión 10 (en revisión, rechazada y vencida) y dos de las
// salidas para menores (no solicitada y no corresponde).
// La clave «verificada» se conserva (datos y migraciones), pero en pantalla se lee «Aprobada».
export const ESTADOS_DOC = {
  no_solicitada: { texto: 'No solicitada', clase: 'chip-gris', icono: 'clock' },
  solicitada: { texto: 'Solicitada', clase: 'chip-gris', icono: 'send' },
  pendiente: { texto: 'Pendiente', clase: 'chip-sol', icono: 'clock' },
  recibida: { texto: 'Recibida', clase: 'chip-arena', icono: 'download' },
  en_revision: { texto: 'En revisión', clase: 'chip-arena', icono: 'search' },
  observada: { texto: 'Observada', clase: 'chip-coral', icono: 'triangle-alert' },
  verificada: { texto: 'Aprobada', clase: 'chip-mar', icono: 'circle-check' },
  rechazada: { texto: 'Rechazada', clase: 'chip-coral', icono: 'circle-x' },
  vencida: { texto: 'Vencida', clase: 'chip-coral', icono: 'calendar-x' },
  no_corresponde: { texto: 'No corresponde', clase: 'chip-gris', icono: 'minus' }
};
// Estados en los que hay que hacer algo con el documento (además de las fechas límite)
export const DOC_A_CORREGIR = ['observada', 'rechazada', 'vencida'];
// Días antes de la fecha límite en que la documentación empieza a avisar
export const DIAS_AVISO_DOC = 15;
const RESUELTA = ['verificada', 'no_corresponde'];

// Situación de un documento respecto de su fecha límite: null, 'proxima' o 'vencida'
export function alertaDocumento(doc, hoy = hoyISO()) {
  if (RESUELTA.includes(doc.estado)) return null;
  if (doc.estado === 'vencida') return 'vencida';
  if (!doc.fechaLimite) return null;
  if (doc.fechaLimite < hoy) return 'vencida';
  if (diasHasta(doc.fechaLimite) <= DIAS_AVISO_DOC) return 'proxima';
  return null;
}

// Documento principal requerido según el destino
export const tipoRequerido = (viaje) => (viaje.region === 'internacional' ? 'Pasaporte' : 'DNI');

export const documentosService = {
  // Documentos de reservas vigentes (activas y de viajes que no terminaron), con pasajero, viaje y alerta
  async listar({ todos = false } = {}) {
    const hoy = hoyISO();
    const reservas = new Map(db.todos('reservas').map((r) => [r.id, r]));
    const pasajeros = new Map(db.todos('pasajeros').map((p) => [p.id, p]));
    const viajes = new Map(db.todos('viajes').map((v) => [v.id, v]));
    return db.todos('documentos').map((d) => {
      const r = reservas.get(d.reservaId); const v = r && viajes.get(r.viajeId); const p = pasajeros.get(d.pasajeroId);
      return { ...d, alerta: alertaDocumento(d, hoy), dias: d.fechaLimite ? diasHasta(d.fechaLimite) : null, reservaEstado: r?.estado, vigente: Boolean(r && v && RESERVA_ACTIVA.includes(r.estado) && v.fechaRegreso >= hoy),
        pasajero: p ? { id: p.id, nombre: `${p.nombre} ${p.apellido}`, telefono: p.telefono } : null, viaje: v ? { id: v.id, nombre: v.nombre, fechaSalida: v.fechaSalida } : null };
    }).filter((d) => todos || d.vigente).sort((a, b) => (a.fechaLimite || '9999').localeCompare(b.fechaLimite || '9999'));
  },

  async deReserva(reservaId) { return db.filtrar('documentos', (d) => d.reservaId === reservaId).map((d) => ({ ...d, alerta: alertaDocumento(d) })); },
  async dePasajero(pasajeroId) { return db.filtrar('documentos', (d) => d.pasajeroId === pasajeroId).map((d) => ({ ...d, alerta: alertaDocumento(d) })); },

  async cambiarEstado(id, estado, observaciones = '') {
    if (!ESTADOS_DOC[estado]) throw new Error('Estado de documentación desconocido.');
    if (DOC_A_CORREGIR.includes(estado) && !String(observaciones).trim()) { const e = new Error('Indicá qué hay que corregir.'); e.errores = { observaciones: 'Contale al pasajero qué hay que corregir o volver a enviar.' }; throw e; }
    return db.actualizar('documentos', id, { estado, observaciones: String(observaciones).trim(), actualizado: hoyISO() });
  },

  // Alcance y firmante de una autorización de viaje de un menor
  async cambiarAlcance(id, { tipo, desde, hasta, otorgadaPor }) {
    const d = db.buscar('documentos', id);
    if (!d || d.tipo !== TIPO_AUTORIZACION) throw new Error('No es una autorización de viaje.');
    const viajeId = db.buscar('reservas', d.reservaId)?.viajeId || d.alcance?.viajeId || null;
    let alcance = { tipo: 'viaje', viajeId };
    if (tipo === 'periodo') {
      if (!desde || !hasta || hasta < desde) { const e = new Error('Revisá el período.'); e.errores = { hasta: 'La fecha final tiene que ser posterior a la inicial.' }; throw e; }
      alcance = { tipo: 'periodo', desde, hasta };
    }
    return db.actualizar('documentos', id, { alcance, otorgadaPor: String(otorgadaPor || '').trim() });
  },

  // Pide una autorización nueva para la reserva de un menor (si no hay una que cubra la salida)
  pedirAutorizacion(reserva, viaje, { tipo = 'viaje', desde = '', hasta = '' } = {}) {
    const ya = db.filtrar('documentos', (d) => d.pasajeroId === reserva.pasajeroId && d.tipo === TIPO_AUTORIZACION && d.estado !== 'rechazada' && d.estado !== 'vencida' && cubre(d, viaje));
    if (ya.length) return ya[0];
    const dias = reglasMenores().diasLimiteAutorizacion;
    const limite = sumarDias(viaje.fechaSalida, -dias);
    return db.insertar('documentos', { pasajeroId: reserva.pasajeroId, reservaId: reserva.id, tipo: TIPO_AUTORIZACION, estado: 'solicitada', fechaLimite: limite < hoyISO() ? (sumarDias(hoyISO(), 2) < viaje.fechaSalida ? sumarDias(hoyISO(), 2) : sumarDias(viaje.fechaSalida, -1)) : limite, vencimiento: null, actualizado: hoyISO(), observaciones: '', alcance: tipo === 'periodo' ? { tipo, desde, hasta } : { tipo: 'viaje', viajeId: viaje.id }, otorgadaPor: '' });
  },

  // Crea los documentos que pide una reserva nueva (si no existen)
  crearRequeridos(reserva, viaje) {
    // salidas para menores: los requisitos que define la salida (si el pasajero es menor)
    if (esSalidaMenores(viaje)) {
      inscripcionesService.crearRequisitos(reserva, viaje);
      if (db.filtrar('documentos', (d) => d.reservaId === reserva.id && d.requisitoId).length) return;
    }
    const tipo = tipoRequerido(viaje);
    const existe = db.filtrar('documentos', (d) => d.reservaId === reserva.id && d.tipo === tipo).length;
    const limite = sumarDias(viaje.fechaSalida, -30);
    if (!existe) db.insertar('documentos', { pasajeroId: reserva.pasajeroId, reservaId: reserva.id, tipo, estado: 'solicitada', fechaLimite: limite < hoyISO() ? sumarDias(hoyISO(), 7) : limite, vencimiento: null, actualizado: hoyISO(), observaciones: '' });
    // menores: la autorización de viaje (salvo que viaje con su representante o ya haya una que cubra la salida)
    const reglas = reglasMenores();
    const p = db.buscar('pasajeros', reserva.pasajeroId);
    if (reglas.exigirAutorizacion && esMenor(edadAlViajar(p, viaje), reglas)) {
      const resp = reserva.responsableId && db.buscar('pasajeros', reserva.responsableId);
      const conRep = resp && (p.representantes || []).some((x) => x.pasajeroId === resp.id || (x.dni && resp.dni && x.dni.replace(/\D/g, '') === resp.dni.replace(/\D/g, '')));
      if (!conRep || reglas.autorizacionConRepresentante) this.pedirAutorizacion(reserva, viaje);
    }
  }
};
