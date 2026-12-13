// Menores de edad: edad a la fecha del viaje, representantes, autorizaciones con alcance y requisitos para viajar.
// Las reglas son configurables (Configuración → Reglas para menores) y se guardan en la agencia.
// Como el resto de la demostración, solo se registran estados y fechas: nunca archivos ni datos de documentos reales.

import { db } from './db.js';
import { edadEn, hoyISO, diasHasta } from '../components/format.js';
import { RESERVA_ACTIVA } from './cuentas.js';
import { evaluarInscripcion, ESTADOS_HABILITACION } from './inscripciones.js';

export const TIPO_AUTORIZACION = 'Autorización de viaje';
export const VINCULOS = ['Madre', 'Padre', 'Tutor/a', 'Abuelo/a', 'Tío/a', 'Otro'];

export const REGLAS_DEFECTO = {
  edadMayoria: 18, // desde esta edad viaja como adulto
  edadSinAdulto: 16, // por debajo de esta edad tiene que viajar con un adulto responsable anotado en la misma salida
  exigirRepresentante: true, // al menos un representante con teléfono
  exigirAutorizacion: true, // autorización firmada por un representante
  autorizacionConRepresentante: false, // si viaja con su propio representante, ¿igual pide autorización?
  aceptarPeriodo: true, // una autorización por período cubre todas las salidas de ese período
  exigirDocumento: true, // el documento del menor (DNI o pasaporte) tiene que estar aprobado
  diasLimiteAutorizacion: 5 // días antes de la salida en que vence el plazo de la autorización
};

export function reglasMenores() {
  const propias = db.contenido('agencia')?.reglasMenores || {};
  return { ...REGLAS_DEFECTO, ...propias };
}

export function guardarReglas(datos) {
  const r = { ...REGLAS_DEFECTO };
  const num = (v, min, max, def) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def; };
  r.edadMayoria = num(datos.edadMayoria, 16, 21, 18);
  r.edadSinAdulto = num(datos.edadSinAdulto, 0, r.edadMayoria, 16);
  r.diasLimiteAutorizacion = num(datos.diasLimiteAutorizacion, 0, 60, 5);
  for (const k of ['exigirRepresentante', 'exigirAutorizacion', 'autorizacionConRepresentante', 'aceptarPeriodo', 'exigirDocumento']) r[k] = datos[k] === true || datos[k] === 'on' || datos[k] === '1';
  const agencia = db.contenido('agencia');
  db.guardarContenido('agencia', { ...agencia, reglasMenores: r });
  return r;
}

export const edadAlViajar = (pasajero, viaje) => edadEn(pasajero?.fechaNacimiento, viaje?.fechaSalida || hoyISO());
export const esMenor = (edad, reglas = reglasMenores()) => edad !== null && edad !== undefined && edad < reglas.edadMayoria;

// ¿La autorización cubre esta salida? (de un viaje puntual o de un período que incluye la fecha de salida)
export function cubre(doc, viaje, reglas = reglasMenores()) {
  const a = doc.alcance || {};
  if (a.tipo === 'periodo') return reglas.aceptarPeriodo && Boolean(a.desde && a.hasta) && a.desde <= viaje.fechaSalida && viaje.fechaSalida <= a.hasta;
  return (a.viajeId || null) === viaje.id || (!a.viajeId && db.buscar('reservas', doc.reservaId)?.viajeId === viaje.id);
}

export const textoAlcance = (doc, viajes = null) => {
  const a = doc.alcance || {};
  if (a.tipo === 'periodo') return `Período del ${a.desde?.split('-').reverse().join('/')} al ${a.hasta?.split('-').reverse().join('/')}`;
  const id = a.viajeId || db.buscar('reservas', doc.reservaId)?.viajeId;
  const v = viajes ? viajes.get(id) : db.buscar('viajes', id);
  return `Solo para «${v?.nombre || 'este viaje'}»`;
};

// ¿El acompañante es uno de sus representantes?
const esRepresentante = (menor, adulto) => Boolean(adulto) && (menor.representantes || []).some((x) => (x.pasajeroId && x.pasajeroId === adulto.id) || (x.dni && adulto.dni && x.dni.replace(/\D/g, '') === adulto.dni.replace(/\D/g, '')));

// Situación de una reserva de un menor: requisitos cumplidos y faltantes.
// ctx permite pasar mapas ya armados (para listados largos).
export function evaluarReserva(reserva, ctx = {}) {
  const reglas = ctx.reglas || reglasMenores();
  const pasajeros = ctx.pasajeros || new Map(db.todos('pasajeros').map((p) => [p.id, p]));
  const viajes = ctx.viajes || new Map(db.todos('viajes').map((v) => [v.id, v]));
  const reservas = ctx.reservas || db.todos('reservas');
  const documentos = ctx.documentos || db.todos('documentos');
  const p = pasajeros.get(reserva.pasajeroId), v = viajes.get(reserva.viajeId);
  if (!p || !v) return { menor: false };
  // salidas para menores: los requisitos son los de la salida y la habilitación de Administración
  if (v.modalidad === 'menores') return desdeInscripcion(reserva, { pasajeros, viajes, reservas, documentos }, p);
  const edad = edadEn(p.fechaNacimiento, v.fechaSalida);
  if (!esMenor(edad, reglas)) return { menor: false, edad };
  const representantes = p.representantes || [];
  const responsable = reserva.responsableId ? pasajeros.get(reserva.responsableId) || null : null;
  const resResponsable = responsable ? reservas.find((r) => r.pasajeroId === responsable.id && r.viajeId === v.id && RESERVA_ACTIVA.includes(r.estado)) : null;
  const edadResponsable = responsable ? edadEn(responsable.fechaNacimiento, v.fechaSalida) : null;
  const conRepresentante = esRepresentante(p, responsable);
  const docsMenor = documentos.filter((d) => d.pasajeroId === p.id);
  const autorizaciones = docsMenor.filter((d) => d.tipo === TIPO_AUTORIZACION && cubre(d, v, reglas));
  const aprobada = autorizaciones.find((d) => d.estado === 'verificada');
  const enCurso = autorizaciones.filter((d) => d.estado !== 'verificada').sort((a, b) => (a.fechaLimite || '').localeCompare(b.fechaLimite || ''))[0] || null;
  const docId = docsMenor.find((d) => d.reservaId === reserva.id && (d.tipo === 'DNI' || d.tipo === 'Pasaporte'));
  const requisitos = [];
  if (reglas.exigirRepresentante) {
    const conTel = representantes.filter((x) => x.telefono);
    requisitos.push({ id: 'representante', texto: 'Representante con teléfono', ok: conTel.length > 0, detalle: conTel.length ? conTel.map((x) => `${x.nombre} (${x.vinculo || 'representante'})`).join(' · ') : representantes.length ? 'Falta el teléfono del representante' : 'No hay representantes cargados en la ficha' });
  }
  if (edad < reglas.edadSinAdulto) {
    const ok = Boolean(responsable && resResponsable && edadResponsable !== null && edadResponsable >= reglas.edadMayoria);
    requisitos.push({ id: 'acompanante', texto: `Adulto responsable en la salida (menor de ${reglas.edadSinAdulto} años)`, ok, critico: true,
      detalle: !responsable ? 'No viaja con un adulto: hay que indicar quién lo acompaña' : !resResponsable ? `${responsable.nombre} ${responsable.apellido} no tiene una reserva activa en esta salida` : edadResponsable < reglas.edadMayoria ? `${responsable.nombre} ${responsable.apellido} es menor de edad` : `${responsable.nombre} ${responsable.apellido}${conRepresentante ? ' (su representante)' : ''}` });
  } else if (responsable) {
    requisitos.push({ id: 'acompanante', texto: 'Viaja con un adulto', ok: Boolean(resResponsable), detalle: resResponsable ? `${responsable.nombre} ${responsable.apellido}${conRepresentante ? ' (su representante)' : ''}` : `${responsable.nombre} ${responsable.apellido} no tiene una reserva activa en esta salida` });
  }
  const pideAutorizacion = reglas.exigirAutorizacion && !(conRepresentante && resResponsable && !reglas.autorizacionConRepresentante);
  if (pideAutorizacion) {
    requisitos.push({ id: 'autorizacion', texto: 'Autorización de viaje aprobada', ok: Boolean(aprobada), docId: (aprobada || enCurso)?.id || null,
      detalle: aprobada ? textoAlcance(aprobada, viajes) + (aprobada.otorgadaPor ? ` · firmada por ${aprobada.otorgadaPor}` : '') : enCurso ? `${enCurso.estado === 'observada' || enCurso.estado === 'rechazada' ? 'Hay que corregirla' : 'Todavía no está aprobada'}${enCurso.fechaLimite ? ` · límite ${enCurso.fechaLimite.split('-').reverse().join('/')}` : ''}` : 'No hay una autorización que cubra esta salida' });
  } else if (reglas.exigirAutorizacion) {
    requisitos.push({ id: 'autorizacion', texto: 'Autorización de viaje', ok: true, detalle: 'No hace falta: viaja con su representante' });
  }
  if (reglas.exigirDocumento && RESERVA_ACTIVA.includes(reserva.estado)) {
    requisitos.push({ id: 'documento', texto: `${docId?.tipo || 'Documento'} del menor aprobado`, ok: docId?.estado === 'verificada', docId: docId?.id || null, detalle: docId ? (docId.estado === 'verificada' ? 'Aprobado' : 'Todavía no está aprobado') : 'Se pide al pre-reservar o confirmar' });
  }
  const faltan = requisitos.filter((x) => !x.ok);
  return {
    menor: true, edad, representantes, responsable: responsable ? { id: responsable.id, nombre: `${responsable.nombre} ${responsable.apellido}`, telefono: responsable.telefono, representante: conRepresentante, enSalida: Boolean(resResponsable) } : null,
    requisitos, faltan, completo: !faltan.length, critico: faltan.some((x) => x.critico), autorizacion: aprobada || enCurso || null
  };
}

// Misma forma que evaluarReserva (para el embarque, el tablero, la documentación y la lista de menores)
function desdeInscripcion(reserva, ctx, p) {
  const e = evaluarInscripcion(reserva, ctx);
  if (!e.aplica) return { menor: false, edad: e.edad };
  const h = e.habilitacion;
  const adulto = reserva.responsableId ? ctx.pasajeros.get(reserva.responsableId) : null;
  const requisitos = [
    ...e.datos.map((x) => ({ id: x.id, texto: x.texto, ok: x.ok, detalle: x.detalle })),
    ...e.requisitos.filter((x) => x.obligatorio).map((x) => ({ id: x.id, texto: x.nombre, ok: x.ok, critico: x.grupo === 'bloquea', docId: x.docId, detalle: x.grupo === 'revisar' ? 'Recibido, falta revisarlo' : x.ok ? 'Aprobado' : x.observaciones || 'Pendiente' })),
    { id: 'habilitacion', texto: 'Habilitación de Administración', ok: h.estado === 'completa', critico: h.estado === 'no_habilitado', detalle: `${ESTADOS_HABILITACION[h.estado].texto}: ${h.motivo}` }
  ];
  const faltan = requisitos.filter((x) => !x.ok);
  return {
    menor: true, edad: e.edad, representantes: p.representantes || [], salidaMenores: true, inscripcion: e,
    responsable: adulto ? { id: adulto.id, nombre: `${adulto.nombre} ${adulto.apellido}`, telefono: adulto.telefono, representante: esRepresentante(p, adulto), enSalida: e.datos.find((x) => x.id === 'acompanante')?.ok ?? false } : null,
    requisitos, faltan, completo: h.estado === 'completa', critico: h.estado === 'no_habilitado', autorizacion: null
  };
}

export const menoresService = {
  reglas: reglasMenores,
  guardarReglas,

  // Menores con reserva activa en una salida, con sus requisitos (lista de menores y control de embarque)
  async deViaje(viajeId) {
    const ctx = contexto();
    return ctx.reservas.filter((r) => r.viajeId === viajeId && RESERVA_ACTIVA.includes(r.estado))
      .map((r) => ({ reserva: r, pasajero: ctx.pasajeros.get(r.pasajeroId), ...evaluarReserva(r, ctx) }))
      .filter((x) => x.menor).sort((a, b) => Number(a.completo) - Number(b.completo) || a.edad - b.edad);
  },

  async deReserva(reservaId) { const r = db.buscar('reservas', reservaId); return r ? evaluarReserva(r) : { menor: false }; },

  // Adultos con reserva activa en la salida que pueden figurar como acompañantes
  async acompanantesPosibles(viajeId, exceptoPasajeroId) {
    const v = db.buscar('viajes', viajeId); if (!v) return [];
    const reglas = reglasMenores();
    const pasajeros = new Map(db.todos('pasajeros').map((p) => [p.id, p]));
    return db.filtrar('reservas', (r) => r.viajeId === viajeId && RESERVA_ACTIVA.includes(r.estado) && r.pasajeroId !== exceptoPasajeroId)
      .map((r) => pasajeros.get(r.pasajeroId)).filter((p) => p && (edadEn(p.fechaNacimiento, v.fechaSalida) ?? 99) >= reglas.edadMayoria)
      .sort((a, b) => `${a.apellido} ${a.nombre}`.localeCompare(`${b.apellido} ${b.nombre}`, 'es'));
  },

  async autorizacionesDe(pasajeroId) {
    const viajes = new Map(db.todos('viajes').map((v) => [v.id, v]));
    return db.filtrar('documentos', (d) => d.pasajeroId === pasajeroId && d.tipo === TIPO_AUTORIZACION).map((d) => ({ ...d, alcanceTexto: textoAlcance(d, viajes) }))
      .sort((a, b) => (b.actualizado || '').localeCompare(a.actualizado || ''));
  },

  // Menores con requisitos pendientes en salidas próximas (para el tablero)
  async pendientes({ dias = 180 } = {}) {
    const ctx = contexto(); const hoy = hoyISO();
    return ctx.reservas.filter((r) => RESERVA_ACTIVA.includes(r.estado)).map((r) => {
      const v = ctx.viajes.get(r.viajeId);
      if (!v || v.fechaSalida < hoy || diasHasta(v.fechaSalida) > dias) return null;
      const e = evaluarReserva(r, ctx);
      return e.menor && !e.completo ? { reserva: r, viaje: v, pasajero: ctx.pasajeros.get(r.pasajeroId), dias: diasHasta(v.fechaSalida), ...e } : null;
    }).filter(Boolean).sort((a, b) => Number(b.critico) - Number(a.critico) || a.dias - b.dias);
  }
};

function contexto() {
  return { reglas: reglasMenores(), pasajeros: new Map(db.todos('pasajeros').map((p) => [p.id, p])), viajes: new Map(db.todos('viajes').map((v) => [v.id, v])), reservas: db.todos('reservas'), documentos: db.todos('documentos') };
}
