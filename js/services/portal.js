// Portal del pasajero: todo lo que ve el pasajero que ingresó, y nada de otros.
// El pasajero sale siempre de la sesión, nunca de un dato de la dirección o del formulario:
// pedir una reserva, un documento o un aviso ajeno responde «no encontrado».
// Acceso de demostración (ver services/sesion.js): en producción este control se hace en el servidor.

import { db } from './db.js';
import { sesionService } from './sesion.js';
import { hoyISO, diasHasta } from '../components/format.js';
import { estadoCuota, resumenCuotas, porMoneda, RESERVA_ACTIVA } from './cuentas.js';
import { alertaDocumento } from './documentos.js';
import { validarPasajero, soloDigitos } from './pasajeros.js';

// Explicación de cada estado de la reserva, con las palabras del pasajero
export const ESTADOS_PORTAL = {
  consulta: { texto: 'Consulta', clase: 'chip-gris', explicacion: 'Nos consultaste por este viaje. Todavía no tenés un lugar reservado.' },
  pendiente: { texto: 'Falta la seña', clase: 'chip-sol', explicacion: 'Para reservar tu lugar falta la seña. Cuando la registremos, vas a ver acá tu plan de cuotas.' },
  pre_reservado: { texto: 'Pre-reservado', clase: 'chip-arena', explicacion: 'Tu lugar está reservado y tu plan de cuotas está en curso.' },
  confirmado: { texto: 'Confirmado', clase: 'chip-mar', explicacion: 'Tu lugar está confirmado.' },
  cancelado: { texto: 'Cancelada', clase: 'chip-coral', explicacion: 'Esta reserva fue cancelada.' }
};

// Datos del viaje que puede ver un pasajero (sin datos internos de la agencia)
const CAMPOS_VIAJE = ['id', 'slug', 'nombre', 'modalidad', 'evento', 'puntosEncuentro', 'regreso', 'entrada', 'cronograma', 'destino', 'pais', 'provincia', 'region', 'fechaSalida', 'fechaRegreso', 'noches', 'moneda', 'transporte', 'alojamiento', 'incluye', 'noIncluye', 'itinerario', 'resumen', 'imagen', 'condiciones', 'estado'];
const viajePublico = (v) => (v ? Object.fromEntries(CAMPOS_VIAJE.map((k) => [k, v[k]])) : null);

function sinAcceso() { const e = new Error('Ingresá con tu usuario de pasajero.'); e.sinSesion = true; return e; }

// Pasajero de la sesión (o error si no hay un pasajero válido)
function pasajeroId() {
  const s = sesionService.actual();
  if (!s || s.rol !== 'pasajero' || !s.pasajeroId || !db.buscar('pasajeros', s.pasajeroId)) throw sinAcceso();
  return s.pasajeroId;
}

// Reservas propias con su viaje, sus cuotas calculadas y su resumen
function reservasPropias() {
  const id = pasajeroId();
  const hoy = hoyISO();
  return db.filtrar('reservas', (r) => r.pasajeroId === id).map((r) => {
    const v = db.buscar('viajes', r.viajeId);
    const pagos = db.filtrar('pagos', (p) => p.reservaId === r.id);
    const cuotas = db.filtrar('cuotas', (c) => c.reservaId === r.id).sort((a, b) => a.numero - b.numero).map((c) => estadoCuota(c, pagos, r, hoy));
    const activa = RESERVA_ACTIVA.includes(r.estado);
    const terminado = !v || v.fechaRegreso < hoy || v.estado === 'finalizado';
    return {
      id: r.id, fecha: r.fecha, estado: r.estado, importe: r.importe, moneda: r.moneda, viaje: viajePublico(v),
      activa, anterior: terminado || r.estado === 'cancelado', dias: v ? diasHasta(v.fechaSalida) : null,
      cuotas, cuenta: resumenCuotas(cuotas, r.moneda), puntoEncuentro: r.puntoEncuentro || null
    };
  }).sort((a, b) => (a.viaje?.fechaSalida || '').localeCompare(b.viaje?.fechaSalida || ''));
}

function documentosPropios() {
  const id = pasajeroId();
  const reservas = new Map(db.filtrar('reservas', (r) => r.pasajeroId === id).map((r) => [r.id, r]));
  const hoy = hoyISO();
  return db.filtrar('documentos', (d) => d.pasajeroId === id && reservas.has(d.reservaId)).map((d) => {
    const r = reservas.get(d.reservaId); const v = db.buscar('viajes', r.viajeId);
    return {
      id: d.id, tipo: d.tipo, estado: d.estado, fechaLimite: d.fechaLimite, observaciones: d.observaciones, actualizado: d.actualizado,
      alerta: alertaDocumento(d, hoy), dias: d.fechaLimite ? diasHasta(d.fechaLimite) : null, reservaId: r.id,
      vigente: Boolean(v && RESERVA_ACTIVA.includes(r.estado) && v.fechaRegreso >= hoy),
      viaje: v ? { id: v.id, nombre: v.nombre, fechaSalida: v.fechaSalida } : null
    };
  }).sort((a, b) => (a.fechaLimite || '9999').localeCompare(b.fechaLimite || '9999'));
}

// «De «Italia clásica»» o «De «Italia clásica» y «Río»»: de qué viajes son las cuotas
const deViajes = (lista) => { const v = [...new Set(lista.map((c) => `«${c.viaje}»`))]; return 'De ' + (v.length > 1 ? v.slice(0, -1).join(', ') + ' y ' + v.at(-1) : v[0]) + '.'; };

const avisosPropios = () => { const id = pasajeroId(); return db.filtrar('notificaciones', (n) => n.para === id).sort((a, b) => b.fecha.localeCompare(a.fecha)); };

export const portalService = {
  // ¿Hay un pasajero válido en la sesión? (para la guarda de las rutas)
  hayPasajero() { try { pasajeroId(); return true; } catch (e) { return false; } },

  async yo() {
    const p = db.buscar('pasajeros', pasajeroId());
    return { id: p.id, nombre: p.nombre, apellido: p.apellido, dni: p.dni, fechaNacimiento: p.fechaNacimiento, telefono: p.telefono, email: p.email, domicilio: p.domicilio, localidad: p.localidad, provincia: p.provincia, contactoEmergencia: p.contactoEmergencia || {} };
  },

  // Inicio: próximo viaje, cosas para tener en cuenta, saldos y novedades
  async inicio() {
    const reservas = reservasPropias();
    const vigentes = reservas.filter((r) => !r.anterior);
    const activas = vigentes.filter((r) => r.activa);
    const proximo = activas.find((r) => r.dias >= 0) || null;
    const cuotas = activas.flatMap((r) => r.cuotas.filter((c) => c.saldo > 0 && c.estado !== 'anulada').map((c) => ({ ...c, moneda: r.moneda, reservaId: r.id, viaje: r.viaje.nombre })));
    const docs = documentosPropios().filter((d) => d.vigente && d.estado !== 'verificada');
    const avisos = avisosPropios();
    const atencion = [];
    const vencidas = cuotas.filter((c) => c.estado === 'vencida');
    if (vencidas.length) atencion.push({ nivel: 'alta', icono: 'triangle-alert', titulo: vencidas.length === 1 ? 'Tenés una cuota vencida' : `Tenés ${vencidas.length} cuotas vencidas`, texto: deViajes(vencidas) + ' Pagala cuanto antes o escribinos si necesitás ayuda.', enlace: '#/portal/pagos', importes: porMoneda(vencidas, 'saldo') });
    const porVencer = cuotas.filter((c) => c.estado === 'por_vencer');
    if (porVencer.length) atencion.push({ nivel: 'media', icono: 'clock', titulo: porVencer.length === 1 ? `Vence una cuota ${porVencer[0].dias === 0 ? 'hoy' : `en ${porVencer[0].dias} días`}` : `${porVencer.length} cuotas vencen esta semana`, texto: deViajes(porVencer), enlace: '#/portal/pagos', importes: porMoneda(porVencer, 'saldo') });
    const observadas = docs.filter((d) => d.estado === 'observada');
    if (observadas.length) atencion.push({ nivel: 'alta', icono: 'file-text', titulo: observadas.length === 1 ? `Hay que corregir tu ${observadas[0].tipo.toLowerCase()}` : `${observadas.length} documentos para corregir`, texto: observadas.map((d) => d.observaciones || d.tipo).join(' · '), enlace: '#/portal/documentacion' });
    const faltan = docs.filter((d) => d.estado !== 'observada' && d.estado !== 'recibida' && d.alerta);
    if (faltan.length) atencion.push({ nivel: faltan.some((d) => d.alerta === 'vencida') ? 'alta' : 'media', icono: 'file-text', titulo: faltan.length === 1 ? `Falta tu ${faltan[0].tipo.toLowerCase()} para «${faltan[0].viaje?.nombre}»` : `Faltan ${faltan.length} documentos`, texto: faltan.map((d) => `${d.tipo}: ${d.alerta === 'vencida' ? 'pasó la fecha límite' : `hasta el ${d.fechaLimite.split('-').reverse().join('/')}`}`).join(' · '), enlace: '#/portal/documentacion' });
    const noLeidas = avisos.filter((n) => !n.leida);
    if (noLeidas.length) atencion.push({ nivel: 'baja', icono: 'bell', titulo: noLeidas.length === 1 ? 'Tenés una novedad sin leer' : `Tenés ${noLeidas.length} novedades sin leer`, texto: noLeidas[0].titulo, enlace: '#/portal/novedades' });
    return {
      yo: await this.yo(), proximo, atencion,
      viajes: vigentes.length, saldo: porMoneda(activas.map((r) => r.cuenta), 'saldo'), vencido: porMoneda(activas.map((r) => r.cuenta), 'vencido'),
      proximaCuota: cuotas.sort((a, b) => a.vencimiento.localeCompare(b.vencimiento))[0] || null,
      docsPendientes: docs.length, novedades: avisos.slice(0, 3), noLeidas: noLeidas.length
    };
  },

  async viajes() {
    const reservas = reservasPropias();
    return { proximos: reservas.filter((r) => !r.anterior), anteriores: reservas.filter((r) => r.anterior).reverse() };
  },

  // Detalle de una reserva propia (null si no existe o es de otra persona)
  async reserva(id) {
    const r = reservasPropias().find((x) => x.id === id);
    if (!r) return null;
    const cuotas = new Map(r.cuotas.map((c) => [c.id, c]));
    const pagos = db.filtrar('pagos', (p) => p.reservaId === r.id).sort((a, b) => b.fecha.localeCompare(a.fecha)).map((p) => ({ id: p.id, fecha: p.fecha, importe: p.importe, medio: p.medio, comprobante: p.comprobante, concepto: cuotas.get(p.cuotaId)?.concepto || '' }));
    return { ...r, pagos, documentos: documentosPropios().filter((d) => d.reservaId === r.id) };
  },

  // Cuotas a pagar y pagos hechos (de todas las reservas propias)
  async pagos() {
    const reservas = reservasPropias();
    const activas = reservas.filter((r) => r.activa);
    const cuotas = activas.flatMap((r) => r.cuotas.filter((c) => c.saldo > 0).map((c) => ({ ...c, moneda: r.moneda, reservaId: r.id, viaje: r.viaje?.nombre || '' }))).sort((a, b) => a.vencimiento.localeCompare(b.vencimiento));
    const ids = new Map(reservas.map((r) => [r.id, r]));
    const conceptos = new Map(reservas.flatMap((r) => r.cuotas.map((c) => [c.id, c.concepto])));
    const pagos = db.filtrar('pagos', (p) => ids.has(p.reservaId)).sort((a, b) => b.fecha.localeCompare(a.fecha))
      .map((p) => ({ id: p.id, fecha: p.fecha, importe: p.importe, medio: p.medio, comprobante: p.comprobante, moneda: ids.get(p.reservaId).moneda, reservaId: p.reservaId, viaje: ids.get(p.reservaId).viaje?.nombre || '', concepto: conceptos.get(p.cuotaId) || '' }));
    return {
      cuotas, pagos, saldo: porMoneda(activas.map((r) => r.cuenta), 'saldo'), vencido: porMoneda(activas.map((r) => r.cuenta), 'vencido'),
      pagado: porMoneda(pagos, 'importe'), reservas: activas.map((r) => ({ id: r.id, viaje: r.viaje?.nombre, moneda: r.moneda, cuenta: r.cuenta }))
    };
  },

  async documentacion() {
    const docs = documentosPropios();
    return { vigentes: docs.filter((d) => d.vigente), anteriores: docs.filter((d) => !d.vigente) };
  },

  async novedades() { return avisosPropios(); },
  async marcarLeida(id) {
    const n = avisosPropios().find((x) => x.id === id);
    if (n && !n.leida) db.actualizar('notificaciones', id, { leida: true });
  },
  async marcarTodasLeidas() { avisosPropios().filter((n) => !n.leida).forEach((n) => db.actualizar('notificaciones', n.id, { leida: true })); },

  // El pasajero actualiza sus datos de contacto. Nombre, DNI y nacimiento solo los cambia la agencia.
  async actualizarContacto(datos) {
    const id = pasajeroId();
    const p = db.buscar('pasajeros', id);
    const nuevo = {
      telefono: (datos.telefono || '').trim(), email: (datos.email || '').trim().toLowerCase(),
      domicilio: (datos.domicilio || '').trim(), localidad: (datos.localidad || '').trim(), provincia: (datos.provincia || '').trim(),
      contactoEmergencia: { nombre: (datos.emergenciaNombre || '').trim(), telefono: (datos.emergenciaTelefono || '').trim(), vinculo: (datos.emergenciaVinculo || '').trim() }
    };
    const errores = validarPasajero({ ...p, ...nuevo });
    if (nuevo.contactoEmergencia.telefono && !/^[\d\s()+-]{6,20}$/.test(nuevo.contactoEmergencia.telefono)) errores.emergenciaTelefono = 'El teléfono solo puede tener números, espacios y guiones.';
    for (const k of ['nombre', 'apellido', 'dni', 'fechaNacimiento']) delete errores[k];
    if (Object.keys(errores).length) { const e = new Error('Hay datos para revisar.'); e.errores = errores; throw e; }
    if (nuevo.email && db.filtrar('pasajeros', (x) => x.id !== id && x.email === nuevo.email).length) {
      const e = new Error('Ese correo ya está registrado. Si es tuyo, escribinos y lo revisamos.'); e.errores = { email: 'Ese correo ya está registrado en la agencia.' }; throw e;
    }
    return db.actualizar('pasajeros', id, nuevo);
  },

  // Datos para armar mensajes a la agencia (WhatsApp con el texto precargado)
  firma() { const p = db.buscar('pasajeros', pasajeroId()); return `${p.nombre} ${p.apellido}${soloDigitos(p.dni) ? ` (DNI ${p.dni})` : ''}`; },

  alCambiar(fn) { return db.alCambiar(fn); }
};
