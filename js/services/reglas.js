// Motor de reglas de comunicación (sin pantalla y sin guardar nada).
// Recibe una foto de los datos y una fecha («hoy», real o simulada) y devuelve las situaciones que piden un
// mensaje: a quién, por qué, con qué texto y con qué prioridad. El servicio de comunicaciones decide qué hacer
// con ellas (crear tareas sin duplicar, cancelar las que ya no corresponden). En producción esto lo correría
// una tarea programada del servidor (Cron); en la demostración se ejecuta al abrir el centro o a pedido.
//
// Cada situación tiene una clave «regla|evento|destinatario»: la misma clave nunca genera dos tareas.
// Los textos solo usan nombres, fechas, importes y nombres de documentos: nunca DNI, datos médicos ni
// observaciones internas.

import { aFecha, sumarDias, fechaNumerica, dinero, edadEn } from '../components/format.js';
import { estadoCuota, RESERVA_ACTIVA } from './cuentas.js';
import { evaluarInscripcion, responsableDe, esSalidaMenores } from './inscripciones.js';

export const PRIORIDADES = {
  alta: { texto: 'Alta', clase: 'chip-coral', icono: 'triangle-alert', orden: 0 },
  media: { texto: 'Media', clase: 'chip-sol', icono: 'clock', orden: 1 },
  baja: { texto: 'Baja', clase: 'chip-gris', icono: 'minus', orden: 2 }
};

// Variables que pueden usar las plantillas (todas se pueden calcular sin datos sensibles)
export const VARIABLES = {
  nombre: 'Nombre de quien recibe el mensaje',
  apellido: 'Apellido del pasajero',
  destino: 'Nombre del viaje o la salida',
  fecha_viaje: 'Fecha de salida',
  importe: 'Importe con su moneda',
  fecha_vencimiento: 'Fecha de vencimiento',
  concepto: 'Concepto (cuota, mantenimiento…)',
  documentacion_pendiente: 'Documentos que faltan o hay que corregir (solo sus nombres)',
  punto_encuentro: 'Punto de encuentro elegido',
  hora_salida: 'Horario del punto de encuentro',
  nombre_menor: 'Nombre del chico o la chica',
  fecha_limite: 'Fecha límite',
  dias: 'Días que faltan',
  nombre_agencia: 'Nombre de la agencia'
};

// Plantillas por regla y por tipo de comunicación manual. Se pueden editar en el centro.
export const PLANTILLAS_DEFECTO = {
  cuota_por_vencer: { titulo: 'Cuota por vencer', texto: 'Hola {nombre}, te recordamos que el {fecha_vencimiento} vence la {concepto} de tu viaje «{destino}», por {importe}. Si ya la pagaste, avisanos así la registramos. ¡Gracias!' },
  cuota_vencida: { titulo: 'Cuota vencida', texto: 'Hola {nombre}, te escribimos de {nombre_agencia}: la {concepto} de «{destino}» venció el {fecha_vencimiento} y todavía figura impaga ({importe}). ¿Nos confirmás cuándo podés abonarla? Si ya la pagaste, mandanos el comprobante.' },
  saldo_pendiente: { titulo: 'Saldo antes de viajar', texto: 'Hola {nombre}, faltan {dias} días para «{destino}» ({fecha_viaje}) y queda un saldo de {importe}. Recordá completarlo antes de la salida. Cualquier duda, escribinos.' },
  documentacion_pendiente: { titulo: 'Documentación pendiente', texto: 'Hola {nombre}, para tu viaje «{destino}» del {fecha_viaje} todavía nos falta: {documentacion_pendiente}. La fecha límite es el {fecha_limite}. Podés enviarla respondiendo este mensaje.' },
  documentacion_observada: { titulo: 'Documentación para corregir', texto: 'Hola {nombre}, revisamos la documentación de «{destino}» y hay que corregir: {documentacion_pendiente}. Cuando la tengas, respondé este mensaje. ¡Gracias!' },
  viaje_proximo: { titulo: 'Recordatorio de salida', texto: 'Hola {nombre}, ¡ya falta poco para «{destino}»! Salimos el {fecha_viaje}. Tu punto de encuentro: {punto_encuentro}, a las {hora_salida}. Llegá unos minutos antes y con tu documento.' },
  inscripcion_menores: { titulo: 'Inscripción de menores sin completar', texto: 'Hola {nombre}, te recordamos que el {fecha_limite} vence el plazo para completar la inscripción de {nombre_menor} a «{destino}» ({fecha_viaje}). Todavía falta: {documentacion_pendiente}.' },
  reserva_confirmada: { titulo: 'Reserva confirmada', texto: 'Hola {nombre}, ¡tu reserva para «{destino}» del {fecha_viaje} está confirmada! Desde tu portal de {nombre_agencia} podés ver las cuotas, la documentación y los horarios.' },
  pago_recibido: { titulo: 'Pago recibido', texto: 'Hola {nombre}, recibimos tu pago de {importe} ({concepto}) para «{destino}». ¡Gracias!' },
  mantenimiento: { titulo: 'Mantenimiento de WithYou', texto: '{concepto}: {importe}, vence el {fecha_vencimiento}.' },
  // comunicaciones que arma Natalia
  nuevo_viaje: { titulo: 'Nuevo viaje o evento', manual: true, texto: 'Hola {nombre}, ¡tenemos una salida nueva! «{destino}», el {fecha_viaje}. Si te interesa, respondé este mensaje y te pasamos todos los detalles.' },
  nueva_salida_menores: { titulo: 'Nueva salida para menores', manual: true, texto: 'Hola {nombre}, abrimos la inscripción para «{destino}» ({fecha_viaje}), una salida para chicos con coordinación de {nombre_agencia}. ¿Querés que te pasemos la información?' },
  promocion: { titulo: 'Promoción o descuento', manual: true, texto: 'Hola {nombre}, tenemos una promoción para «{destino}» ({fecha_viaje}). Escribinos y te contamos las condiciones.' },
  ultimos_cupos: { titulo: 'Últimos cupos', manual: true, texto: 'Hola {nombre}, quedan los últimos lugares para «{destino}» del {fecha_viaje}. Si querés reservar, respondé este mensaje.' },
  cambio_horario: { titulo: 'Cambio de horario', manual: true, texto: 'Hola {nombre}, te avisamos un cambio para «{destino}» del {fecha_viaje}: [contá el cambio acá]. Cualquier duda, escribinos.' },
  informacion: { titulo: 'Información general', manual: true, texto: 'Hola {nombre}, te escribimos de {nombre_agencia}: [escribí el mensaje acá].' }
};

// Catálogo de reglas. «dias» es el parámetro que se configura (anticipación o antigüedad, según la regla).
export const REGLAS = [
  { id: 'cuota_por_vencer', grupo: 'agencia', titulo: 'Cuota por vencer', descripcion: 'Avisa al pasajero los días antes del vencimiento de una cuota impaga.', parametro: 'Días de anticipación', dias: 3, prioridad: 'media', icono: 'clock' },
  { id: 'cuota_vencida', grupo: 'agencia', titulo: 'Cuota vencida', descripcion: 'Pide el pago de una cuota vencida. Solo genera avisos de cuotas que vencieron hace hasta los días indicados (las más viejas se gestionan desde Pagos).', parametro: 'Antigüedad máxima (días)', dias: 15, prioridad: 'alta', icono: 'triangle-alert' },
  { id: 'saldo_pendiente', grupo: 'agencia', titulo: 'Saldo antes de viajar', descripcion: 'Recuerda el saldo de la reserva cuando la salida está cerca.', parametro: 'Días antes de la salida', dias: 10, prioridad: 'alta', icono: 'wallet' },
  { id: 'documentacion_pendiente', grupo: 'agencia', titulo: 'Documentación pendiente', descripcion: 'Pide los documentos que faltan cuando se acerca su fecha límite (eventos y viajes).', parametro: 'Días antes de la fecha límite', dias: 15, prioridad: 'media', icono: 'file-text' },
  { id: 'documentacion_observada', grupo: 'agencia', titulo: 'Documentación para corregir', descripcion: 'Avisa cuando un documento quedó observado, rechazado o vencido.', parametro: null, dias: 0, prioridad: 'alta', icono: 'circle-alert' },
  { id: 'inscripcion_menores', grupo: 'agencia', titulo: 'Inscripción de menores sin completar', descripcion: 'Escribe al responsable cuando se acerca la fecha límite de una salida para menores y la inscripción sigue incompleta.', parametro: 'Días antes de la fecha límite', dias: 10, prioridad: 'alta', icono: 'baby' },
  { id: 'viaje_proximo', grupo: 'agencia', titulo: 'Recordatorio de salida', descripcion: 'Envía el recordatorio con el punto de encuentro y el horario a las reservas confirmadas.', parametro: 'Días antes de la salida', dias: 3, prioridad: 'media', icono: 'bus' },
  { id: 'reserva_confirmada', grupo: 'agencia', titulo: 'Confirmación de reserva', descripcion: 'Confirma las reservas confirmadas en los últimos días.', parametro: 'Reservas de los últimos (días)', dias: 3, prioridad: 'baja', icono: 'ticket' },
  { id: 'pago_recibido', grupo: 'agencia', titulo: 'Confirmación de pago', descripcion: 'Agradece y confirma los pagos registrados en los últimos días.', parametro: 'Pagos de los últimos (días)', dias: 3, prioridad: 'baja', icono: 'circle-check' },
  { id: 'mantenimiento', grupo: 'administrativa', titulo: 'Mantenimiento de WithYou', descripcion: 'Avisos para Natalia sobre los vencimientos administrativos de la plataforma: los días configurados en cada obligación, el día del vencimiento, la deuda vencida y el pago recibido.', parametro: null, dias: 0, prioridad: 'media', icono: 'wrench' }
];

export const reglaDe = (id) => REGLAS.find((r) => r.id === id) || null;

// ---------- utilidades ----------
const dif = (desde, hasta) => Math.round((aFecha(hasta) - aFecha(desde)) / 86400000);
const nombreCompleto = (p) => `${p.nombre} ${p.apellido}`;
const primerNombre = (s) => String(s || '').trim().split(/\s+/)[0] || '';
const digitos = (s) => String(s || '').replace(/\D/g, '');

// A quién se le escribe por una reserva: el pasajero adulto con teléfono o, si es menor o no tiene, su responsable
export function contactoDe(p, hoy, edadMayoria = 18) {
  if (!p) return null;
  const edad = edadEn(p.fechaNacimiento, hoy);
  const menor = edad !== null && edad < edadMayoria;
  if (!menor && p.telefono) return { nombre: nombreCompleto(p), telefono: p.telefono, vinculo: 'Pasajero', pasajeroId: p.id };
  const r = responsableDe(p);
  return r ? { ...r, deMenor: true } : (p.telefono ? { nombre: nombreCompleto(p), telefono: p.telefono, vinculo: 'Pasajero', pasajeroId: p.id } : { nombre: nombreCompleto(p), telefono: '', vinculo: 'Pasajero', pasajeroId: p.id, sinTelefono: true });
}

// Texto con las variables reemplazadas (las desconocidas quedan como están, para verlas al revisar)
export function completar(texto, valores) {
  return String(texto || '').replace(/\{([a-z_]+)\}/g, (todo, k) => (valores[k] !== undefined && valores[k] !== null && valores[k] !== '' ? String(valores[k]) : todo));
}
export const variablesDesconocidas = (texto) => [...String(texto || '').matchAll(/\{([^}]+)\}/g)].map((m) => m[1]).filter((x) => !VARIABLES[x]);

// ---------- evaluación ----------
// ctx: { viajes: Map, pasajeros: Map, reservas: [], cuotas: [], pagos: [], documentos: [], obligaciones: [], agencia, edadMayoria }
// config: { [reglaId]: { activa, dias } }
// Devuelve { situaciones, vigentes }:
//   situaciones: las que hoy corresponde avisar (generan una tarea si su clave no existe);
//   vigentes: todas las claves cuya situación sigue en pie (las tareas abiertas cuyas claves no están acá ya no corresponden).
export function evaluarReglas(ctx, { hoy, config = {} }) {
  const situaciones = [];
  const vigentes = new Set();
  const activa = (id) => config[id]?.activa !== false;
  const dias = (id) => { const n = Number(config[id]?.dias); return Number.isFinite(n) && n >= 0 ? n : reglaDe(id).dias; };
  const agencia = ctx.agencia?.nombre || 'WithYou';
  const base = (r, p, v) => ({ nombre_agencia: agencia, apellido: p?.apellido || '', destino: v?.nombre || '', fecha_viaje: v ? fechaNumerica(v.fechaSalida) : '' });
  const agregar = (s, genera = true) => {
    vigentes.add(s.clave);
    if (!genera) return;
    const regla = reglaDe(s.regla);
    situaciones.push({ prioridad: regla.prioridad, categoria: regla.grupo, canal: 'whatsapp', ...s });
  };
  const contacto = (p) => contactoDe(p, hoy, ctx.edadMayoria);
  const claveDe = (regla, evento, dest) => `${regla}|${evento}|${dest?.pasajeroId || digitos(dest?.telefono) || 'sin-contacto'}`;

  const reservas = new Map(ctx.reservas.map((r) => [r.id, r]));
  const pagosPorCuota = new Map();
  for (const pg of ctx.pagos) { if (!pagosPorCuota.has(pg.cuotaId)) pagosPorCuota.set(pg.cuotaId, []); pagosPorCuota.get(pg.cuotaId).push(pg); }

  // cuotas con saldo de reservas activas cuyo viaje todavía no terminó
  const cuotas = [];
  for (const c of ctx.cuotas) {
    const r = reservas.get(c.reservaId);
    if (!r || !RESERVA_ACTIVA.includes(r.estado)) continue;
    const v = ctx.viajes.get(r.viajeId);
    if (!v || v.fechaRegreso < hoy) continue;
    const q = estadoCuota(c, pagosPorCuota.get(c.id) || [], r, hoy);
    if (q.saldo > 0) cuotas.push({ q, r, v, p: ctx.pasajeros.get(r.pasajeroId) });
  }

  for (const { q, r, v, p } of cuotas) {
    const dest = contacto(p);
    const valores = { ...base(r, p, v), nombre: primerNombre(dest?.nombre), importe: dinero(q.saldo, r.moneda), fecha_vencimiento: fechaNumerica(q.vencimiento), concepto: q.concepto.toLowerCase(), dias: dif(hoy, q.vencimiento) };
    const comun = { reservaId: r.id, viajeId: v.id, pasajeroId: p?.id || null, destinatario: dest, valores, fechaLimite: q.vencimiento, evento: q.id };
    const faltan = dif(hoy, q.vencimiento);
    if (faltan >= 0) {
      if (activa('cuota_por_vencer')) agregar({ ...comun, regla: 'cuota_por_vencer', clave: claveDe('cuota_por_vencer', q.id, dest), motivo: `${q.concepto} de «${v.nombre}»: vence el ${fechaNumerica(q.vencimiento)} (${dinero(q.saldo, r.moneda)})` }, faltan <= dias('cuota_por_vencer'));
    } else if (activa('cuota_vencida')) {
      agregar({ ...comun, regla: 'cuota_vencida', clave: claveDe('cuota_vencida', q.id, dest), motivo: `${q.concepto} de «${v.nombre}»: venció el ${fechaNumerica(q.vencimiento)} (${dinero(q.saldo, r.moneda)} impagos)` }, -faltan <= dias('cuota_vencida'));
    }
  }

  // saldo de la reserva antes de viajar
  if (activa('saldo_pendiente')) {
    const saldos = new Map();
    for (const { q, r } of cuotas) saldos.set(r.id, (saldos.get(r.id) || 0) + q.saldo);
    for (const [rid, saldo] of saldos) {
      const r = reservas.get(rid), v = ctx.viajes.get(r.viajeId), p = ctx.pasajeros.get(r.pasajeroId);
      const faltan = dif(hoy, v.fechaSalida);
      if (faltan < 0) continue;
      const dest = contacto(p);
      agregar({ regla: 'saldo_pendiente', clave: claveDe('saldo_pendiente', rid, dest), evento: rid, reservaId: rid, viajeId: v.id, pasajeroId: p?.id || null, destinatario: dest, fechaLimite: v.fechaSalida,
        motivo: `Saldo de ${dinero(saldo, r.moneda)} y sale el ${fechaNumerica(v.fechaSalida)}`,
        valores: { ...base(r, p, v), nombre: primerNombre(dest?.nombre), importe: dinero(saldo, r.moneda), dias: faltan } }, faltan <= dias('saldo_pendiente'));
    }
  }

  // documentación (eventos y viajes; las salidas para menores tienen su propia regla)
  const docsPorReserva = new Map();
  for (const d of ctx.documentos) { if (!docsPorReserva.has(d.reservaId)) docsPorReserva.set(d.reservaId, []); docsPorReserva.get(d.reservaId).push(d); }
  for (const r of ctx.reservas) {
    if (!RESERVA_ACTIVA.includes(r.estado)) continue;
    const v = ctx.viajes.get(r.viajeId), p = ctx.pasajeros.get(r.pasajeroId);
    if (!v || !p || v.fechaRegreso < hoy) continue;
    const docs = docsPorReserva.get(r.id) || [];
    const dest = contacto(p);
    if (!esSalidaMenores(v)) {
      if (activa('documentacion_pendiente')) {
        const faltan = docs.filter((d) => ['pendiente', 'solicitada', 'no_solicitada'].includes(d.estado) && d.fechaLimite);
        if (faltan.length) {
          const limite = faltan.map((d) => d.fechaLimite).sort()[0];
          agregar({ regla: 'documentacion_pendiente', clave: claveDe('documentacion_pendiente', r.id, dest), evento: r.id, reservaId: r.id, viajeId: v.id, pasajeroId: p.id, destinatario: dest, fechaLimite: limite,
            motivo: `Falta ${faltan.map((d) => d.tipo).join(', ')} (límite ${fechaNumerica(limite)})`,
            valores: { ...base(r, p, v), nombre: primerNombre(dest?.nombre), documentacion_pendiente: faltan.map((d) => d.tipo).join(', '), fecha_limite: fechaNumerica(limite), nombre_menor: dest?.deMenor ? p.nombre : '' } }, dif(hoy, limite) <= dias('documentacion_pendiente'));
        }
      }
      if (activa('documentacion_observada')) {
        for (const d of docs.filter((x) => ['observada', 'rechazada', 'vencida'].includes(x.estado))) {
          agregar({ regla: 'documentacion_observada', clave: claveDe('documentacion_observada', d.id, dest), evento: d.id, reservaId: r.id, viajeId: v.id, pasajeroId: p.id, destinatario: dest, fechaLimite: d.fechaLimite || null,
            motivo: `${d.tipo}: ${d.estado === 'observada' ? 'observado' : d.estado === 'rechazada' ? 'rechazado' : 'vencido'}`,
            valores: { ...base(r, p, v), nombre: primerNombre(dest?.nombre), documentacion_pendiente: d.tipo, fecha_limite: d.fechaLimite ? fechaNumerica(d.fechaLimite) : '' } });
        }
      }
    } else if (activa('inscripcion_menores')) {
      const e = evaluarInscripcion(r, ctx);
      if (e.aplica && e.enRango && e.pendientesResponsable.length && e.fechaLimite && e.fechaLimite >= hoy) {
        const resp = e.responsable ? { ...e.responsable, deMenor: true } : { nombre: `Responsable de ${nombreCompleto(p)}`, telefono: '', vinculo: 'Responsable', sinTelefono: true };
        agregar({ regla: 'inscripcion_menores', clave: claveDe('inscripcion_menores', r.id, resp.pasajeroId ? resp : { telefono: resp.telefono || p.id }), evento: r.id, reservaId: r.id, viajeId: v.id, pasajeroId: p.id, destinatario: resp, fechaLimite: e.fechaLimite,
          motivo: `Inscripción de ${p.nombre} incompleta: ${e.pendientesResponsable.join(', ')}`,
          valores: { ...base(r, p, v), nombre: primerNombre(resp.nombre) || 'familia', nombre_menor: p.nombre, documentacion_pendiente: e.pendientesResponsable.join(', '), fecha_limite: fechaNumerica(e.fechaLimite) } }, dif(hoy, e.fechaLimite) <= dias('inscripcion_menores'));
      }
    }

    // recordatorio de salida (reservas confirmadas)
    if (activa('viaje_proximo') && r.estado === 'confirmado') {
      const faltan = dif(hoy, v.fechaSalida);
      if (faltan >= 0) {
        const punto = (v.puntosEncuentro || []).find((x) => x.lugar === r.puntoEncuentro) || (v.puntosEncuentro || [])[0] || null;
        agregar({ regla: 'viaje_proximo', clave: claveDe('viaje_proximo', r.id, dest), evento: r.id, reservaId: r.id, viajeId: v.id, pasajeroId: p.id, destinatario: dest, fechaLimite: v.fechaSalida,
          motivo: `Sale el ${fechaNumerica(v.fechaSalida)}${punto ? ` · ${punto.lugar} ${punto.hora}` : ''}`,
          valores: { ...base(r, p, v), nombre: primerNombre(dest?.nombre), punto_encuentro: punto?.lugar || 'el que te indicamos', hora_salida: punto?.hora || 'la hora indicada', dias: faltan, nombre_menor: dest?.deMenor ? p.nombre : '' } }, faltan <= dias('viaje_proximo'));
      }
    }

    // confirmación de reserva (reciente)
    if (activa('reserva_confirmada') && r.estado === 'confirmado' && r.fecha <= hoy) {
      const hace = dif(r.fecha, hoy);
      if (hace <= Math.max(15, dias('reserva_confirmada'))) {
        agregar({ regla: 'reserva_confirmada', clave: claveDe('reserva_confirmada', r.id, dest), evento: r.id, reservaId: r.id, viajeId: v.id, pasajeroId: p.id, destinatario: dest, fechaLimite: null,
          motivo: `Reserva ${r.id} confirmada el ${fechaNumerica(r.fecha)}`,
          valores: { ...base(r, p, v), nombre: primerNombre(dest?.nombre) } }, hace <= dias('reserva_confirmada'));
      }
    }
  }

  // confirmación de pago (reciente)
  if (activa('pago_recibido')) {
    const cuotasPorId = new Map(ctx.cuotas.map((c) => [c.id, c]));
    for (const pg of ctx.pagos) {
      if (pg.fecha > hoy) continue;
      const hace = dif(pg.fecha, hoy);
      if (hace > Math.max(15, dias('pago_recibido'))) continue;
      const r = reservas.get(pg.reservaId); if (!r) continue;
      const v = ctx.viajes.get(r.viajeId), p = ctx.pasajeros.get(r.pasajeroId);
      if (!v || !p) continue;
      const dest = contacto(p);
      const concepto = cuotasPorId.get(pg.cuotaId)?.concepto || pg.observaciones || 'pago';
      agregar({ regla: 'pago_recibido', clave: claveDe('pago_recibido', pg.id, dest), evento: pg.id, reservaId: r.id, viajeId: v.id, pasajeroId: p.id, destinatario: dest, fechaLimite: null,
        motivo: `Pago de ${dinero(pg.importe, r.moneda)} del ${fechaNumerica(pg.fecha)} (${concepto})`,
        valores: { ...base(r, p, v), nombre: primerNombre(dest?.nombre), importe: dinero(pg.importe, r.moneda), concepto: concepto.toLowerCase() } }, hace <= dias('pago_recibido'));
    }
  }

  // obligaciones administrativas de la plataforma (avisos para Natalia, sin WhatsApp)
  if (activa('mantenimiento')) {
    for (const ob of ctx.obligaciones || []) {
      const etapa = etapaObligacion(ob, hoy);
      if (!etapa) continue;
      agregar({ regla: 'mantenimiento', canal: 'interno', categoria: 'administrativa', prioridad: etapa.prioridad, clave: `mantenimiento|${ob.id}:${etapa.id}|natalia`, evento: `${ob.id}:${etapa.id}`, obligacionId: ob.id,
        destinatario: { nombre: 'Natalia (agencia)', vinculo: 'Administración de WithYou', telefono: '' }, fechaLimite: ob.vencimiento,
        motivo: `${ob.concepto}: ${etapa.texto}`, etapa: etapa.id,
        valores: { nombre_agencia: agencia, concepto: ob.concepto, importe: dinero(ob.importe, ob.moneda || 'ARS'), fecha_vencimiento: fechaNumerica(ob.vencimiento), dias: dif(hoy, ob.vencimiento) },
        texto: etapa.mensaje(ob) });
    }
  }

  return { situaciones, vigentes };
}

// En qué aviso está una obligación administrativa en una fecha: el último que corresponde (los anteriores dejan de valer)
export function etapaObligacion(ob, hoy) {
  const importe = dinero(ob.importe, ob.moneda || 'ARS');
  const venc = fechaNumerica(ob.vencimiento);
  if (ob.estado === 'pagada') {
    if (ob.fechaPago && dif(ob.fechaPago, hoy) >= 0 && dif(ob.fechaPago, hoy) <= 7) return { id: 'pago_recibido', prioridad: 'baja', texto: `pago registrado el ${fechaNumerica(ob.fechaPago)}`, mensaje: () => `Se registró el pago de ${ob.concepto.toLowerCase()} (${importe}) el ${fechaNumerica(ob.fechaPago)}. Los avisos pendientes de esta obligación se cancelaron.` };
    return null;
  }
  if (ob.estado !== 'pendiente') return null;
  const faltan = dif(hoy, ob.vencimiento);
  if (faltan < 0) return { id: 'vencida', prioridad: 'alta', texto: `venció el ${venc} y no figura el pago`, mensaje: () => `${ob.concepto} venció el ${venc} y no figura el pago (${importe}). Registrá el pago o comunicate con el proveedor.` };
  if (faltan === 0) return { id: 'dia_vencimiento', prioridad: 'alta', texto: `vence hoy (${venc})`, mensaje: () => `Hoy vence ${ob.concepto.toLowerCase()} (${importe}).` };
  const avisos = (Array.isArray(ob.avisos) ? ob.avisos : [10, 5]).map(Number).filter((n) => n > 0).sort((a, b) => a - b);
  const aviso = avisos.find((n) => faltan <= n);
  if (aviso === undefined) return null;
  return { id: `aviso_${aviso}`, prioridad: aviso <= 5 ? 'media' : 'baja', texto: `aviso ${aviso} días antes del vencimiento (${venc})`, mensaje: () => `${ob.concepto} vence el ${venc} (${importe}). Es el aviso de ${aviso} días antes.` };
}
