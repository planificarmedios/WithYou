// Centro de comunicaciones: tareas de comunicación por WhatsApp (y avisos internos para Natalia).
// - El motor de reglas (reglas.js) detecta las situaciones; este servicio crea las tareas sin duplicar
//   (una por regla, evento y destinatario) y cancela las abiertas que dejaron de corresponder.
// - Nunca se envía nada solo: Natalia revisa el texto, abre WhatsApp (wa.me) y después confirma a mano si lo envió.
//   Abrir WhatsApp deja la tarea en «WhatsApp abierto», nunca en «Envío confirmado».
// - Usa la misma colección que los mensajes al responsable de la etapa B (`comunicaciones`): sus estados
//   anteriores (preparado, enviado, descartado) se leen como «WhatsApp abierto», «Envío confirmado» y «Cancelada».

import { db } from './db.js';
import { hoyISO, sumarMeses, fechaNumerica } from '../components/format.js';
import { enlaceWhatsApp, normalizarTelefonoAR } from './whatsapp.js';
import { inscripcionesService } from './inscripciones.js';
import { RESERVA_ACTIVA } from './cuentas.js';
import { REGLAS, reglaDe, PLANTILLAS_DEFECTO, VARIABLES, PRIORIDADES, evaluarReglas, completar, variablesDesconocidas, contactoDe } from './reglas.js';

export { REGLAS, PLANTILLAS_DEFECTO, VARIABLES, PRIORIDADES };

export const ESTADOS_TAREA = {
  generada: { texto: 'Generada', clase: 'chip-lavanda', icono: 'sparkles', abierta: true, ayuda: 'La creó el motor o Natalia; todavía nadie revisó el mensaje.' },
  pendiente: { texto: 'Pendiente', clase: 'chip-sol', icono: 'clock', abierta: true, ayuda: 'Falta algo para contactar (por ejemplo, un teléfono válido) o quedó para más adelante.' },
  lista: { texto: 'Lista para contactar', clase: 'chip-arena', icono: 'check', abierta: true, ayuda: 'El texto está revisado y el teléfono es válido.' },
  abierto: { texto: 'WhatsApp abierto', clase: 'chip-sol', icono: 'message-circle', abierta: true, ayuda: 'Se abrió WhatsApp con el mensaje. Abrirlo no es enviarlo: falta confirmar.' },
  confirmada: { texto: 'Envío confirmado', clase: 'chip-mar', icono: 'circle-check', abierta: false, ayuda: 'Natalia confirmó a mano que lo envió.' },
  no_enviada: { texto: 'No enviada', clase: 'chip-gris', icono: 'circle-x', abierta: false, ayuda: 'Se decidió no enviarla (se puede volver a preparar).' },
  cancelada: { texto: 'Cancelada', clase: 'chip-gris', icono: 'x', abierta: false, ayuda: 'Ya no corresponde (por ejemplo, se pagó la cuota) o se canceló a mano.' }
};
// Estados de los mensajes de la etapa B
const LEGADO = { preparado: 'abierto', enviado: 'confirmada', descartado: 'cancelada' };
export const estadoDe = (c) => (ESTADOS_TAREA[c.estado] ? c.estado : LEGADO[c.estado] || 'generada');
const AUTOCANCELABLES = ['generada', 'pendiente', 'lista'];

export const TIPOS_MANUALES = Object.entries(PLANTILLAS_DEFECTO).filter(([, p]) => p.manual).map(([id, p]) => ({ id, titulo: p.titulo }));

const ahora = () => new Date().toISOString();
const agencia = () => db.contenido('agencia') || {};
const nombreDe = (p) => (p ? `${p.nombre} ${p.apellido}` : '');
const telefonoValido = (t) => Boolean(t && normalizarTelefonoAR(t));

function error(texto, errores) { const e = new Error(texto); if (errores) e.errores = errores; return e; }

// ---------- configuración: reglas, plantillas y obligaciones administrativas ----------
export function configReglas() {
  const propias = agencia().reglasComunicaciones || {};
  return Object.fromEntries(REGLAS.map((r) => [r.id, { activa: propias[r.id]?.activa !== false, dias: Number.isFinite(Number(propias[r.id]?.dias)) ? Number(propias[r.id].dias) : r.dias }]));
}

export function plantillas() {
  const propias = agencia().plantillasComunicaciones || {};
  return Object.fromEntries(Object.entries(PLANTILLAS_DEFECTO).map(([k, p]) => [k, { ...p, texto: String(propias[k] || p.texto), propia: Boolean(propias[k]) }]));
}

export function obligaciones() {
  return (agencia().obligaciones || []).map((o) => ({ ...o })).sort((a, b) => a.vencimiento.localeCompare(b.vencimiento));
}

function guardarAgencia(cambios) { db.guardarContenido('agencia', { ...agencia(), ...cambios }); }

// ---------- contexto para el motor ----------
function contexto() {
  return {
    viajes: new Map(db.todos('viajes').map((v) => [v.id, v])),
    pasajeros: new Map(db.todos('pasajeros').map((p) => [p.id, p])),
    reservas: db.todos('reservas'), cuotas: db.todos('cuotas'), pagos: db.todos('pagos'), documentos: db.todos('documentos'),
    obligaciones: agencia().obligaciones || [], agencia: agencia(),
    edadMayoria: Number(agencia().reglasMenores?.edadMayoria) || 18
  };
}

// Cuando ya se le escribió al responsable desde la reserva (etapa B), la regla de inscripción no repite el mensaje
function cubiertaPorMensajeManual(s, existentes, hoy, dias) {
  if (s.regla !== 'inscripcion_menores') return false;
  const desde = new Date(hoy + 'T00:00:00'); desde.setDate(desde.getDate() - Math.max(dias, 3));
  return existentes.some((c) => c.tipo === 'menores' && c.reservaId === s.reservaId && ['abierto', 'confirmada'].includes(estadoDe(c)) && new Date(c.fecha) >= desde);
}

function tareaDesde(s, textos, hoy) {
  const regla = reglaDe(s.regla);
  const texto = s.texto || completar(textos[s.regla]?.texto || '', s.valores);
  const interno = s.canal === 'interno';
  const sinTelefono = !interno && !telefonoValido(s.destinatario?.telefono);
  const estado = sinTelefono ? 'pendiente' : 'generada';
  return {
    fecha: ahora(), fechaEvaluacion: hoy, canal: s.canal, tipo: s.regla, origen: 'regla', regla: s.regla, clave: s.clave, categoria: s.categoria,
    prioridad: s.prioridad, motivo: s.motivo, reservaId: s.reservaId || null, viajeId: s.viajeId || null, pasajeroId: s.pasajeroId || null,
    obligacionId: s.obligacionId || null, destinatario: s.destinatario || null, fechaLimite: s.fechaLimite || null,
    plantilla: s.regla, texto, estado, confirmado: null,
    historial: [{ fecha: ahora(), estado: 'generada', nota: `Generada por la regla «${regla.titulo}».` }, ...(sinTelefono ? [{ fecha: ahora(), estado: 'pendiente', nota: 'Falta un teléfono válido para WhatsApp.' }] : [])]
  };
}

// Historial de una tarea (los mensajes de la etapa B no lo tenían: se arma con sus fechas)
function historialDe(c) {
  if (Array.isArray(c.historial) && c.historial.length) return c.historial;
  const h = [{ fecha: c.fecha, estado: 'abierto', nota: 'Mensaje preparado y WhatsApp abierto desde la reserva.' }];
  if (c.estado === 'enviado') h.push({ fecha: c.confirmado || c.fecha, estado: 'confirmada', nota: 'Envío confirmado a mano.' });
  if (c.estado === 'descartado') h.push({ fecha: c.fecha, estado: 'cancelada', nota: 'Descartado.' });
  return h;
}

function cambiarEstado(c, estado, nota = '', extra = {}) {
  return db.actualizar('comunicaciones', c.id, { ...extra, estado, historial: [...historialDe(c), { fecha: ahora(), estado, nota }] });
}

function buscarTarea(id) { const c = db.buscar('comunicaciones', id); if (!c) throw error('La comunicación no existe.'); return c; }

// Datos para mostrar una tarea
function enriquecer(c, ix) {
  const p = c.pasajeroId ? ix.pasajeros.get(c.pasajeroId) : null;
  const v = c.viajeId ? ix.viajes.get(c.viajeId) : null;
  const estado = estadoDe(c);
  const regla = c.regla ? reglaDe(c.regla) : null;
  const tipoTexto = c.tipo === 'menores' ? 'Mensaje al responsable (salida para menores)' : regla ? regla.titulo : PLANTILLAS_DEFECTO[c.tipo]?.titulo || 'Comunicación';
  return {
    ...c, estado, estadoGuardado: c.estado, historial: historialDe(c), abierta: ESTADOS_TAREA[estado].abierta,
    origen: c.origen || (c.tipo === 'menores' ? 'menores' : 'manual'), categoria: c.categoria || (c.tipo === 'menores' ? 'agencia' : 'manual'),
    prioridad: c.prioridad || 'media', canal: c.canal || 'whatsapp', tipoTexto, motivo: c.motivo || (c.tipo === 'menores' ? `Inscripción de ${p?.nombre || 'un menor'}` : ''),
    pasajero: p ? { id: p.id, nombre: nombreDe(p) } : null, viaje: v ? { id: v.id, nombre: v.nombre, fechaSalida: v.fechaSalida, modalidad: v.modalidad } : null,
    telefonoValido: c.canal === 'interno' ? true : telefonoValido(c.destinatario?.telefono)
  };
}
const indices = () => ({ pasajeros: new Map(db.todos('pasajeros').map((p) => [p.id, p])), viajes: new Map(db.todos('viajes').map((v) => [v.id, v])) });

// Orden de trabajo: abiertas primero, por prioridad y fecha límite
export function ordenTrabajo(a, b) {
  return (b.abierta - a.abierta) || (PRIORIDADES[a.prioridad].orden - PRIORIDADES[b.prioridad].orden) || String(a.fechaLimite || '9999').localeCompare(String(b.fechaLimite || '9999')) || b.fecha.localeCompare(a.fecha);
}

export const comunicacionesService = {
  estadoDe,
  configReglas, plantillas, obligaciones,

  // ---------- motor ----------
  // Evalúa las reglas en una fecha. Con simular: no guarda nada y devuelve lo que pasaría.
  async ejecutar({ hoy = hoyISO(), simular = false } = {}) {
    const config = configReglas();
    const { situaciones, vigentes } = evaluarReglas(contexto(), { hoy, config });
    const existentes = db.todos('comunicaciones');
    const claves = new Set(existentes.map((c) => c.clave).filter(Boolean));
    const textos = plantillas();
    const nuevas = [];
    for (const s of situaciones) {
      if (claves.has(s.clave) || cubiertaPorMensajeManual(s, existentes, hoy, config[s.regla].dias)) continue;
      claves.add(s.clave);
      nuevas.push(tareaDesde(s, textos, hoy));
    }
    // tareas abiertas (sin abrir WhatsApp) de reglas activas cuya situación ya no existe
    const aCancelar = existentes.filter((c) => c.origen === 'regla' && c.clave && config[c.regla]?.activa && AUTOCANCELABLES.includes(estadoDe(c)) && !vigentes.has(c.clave));
    const ix = indices();
    if (simular) {
      return { hoy, simulada: true, nuevas: nuevas.map((t) => enriquecer({ ...t, id: '(simulada)' }, ix)).sort(ordenTrabajo), canceladas: aCancelar.map((c) => enriquecer(c, ix)), totalSituaciones: situaciones.length };
    }
    const creadas = nuevas.map((t) => db.insertar('comunicaciones', t));
    for (const c of aCancelar) cambiarEstado(c, 'cancelada', 'Cancelada por el motor: la situación ya no corresponde.');
    guardarAgencia({ motorComunicaciones: { ultimaEjecucion: ahora(), fecha: hoy, nuevas: creadas.length, canceladas: aCancelar.length } });
    return { hoy, simulada: false, nuevas: creadas.map((c) => enriquecer(c, ix)), canceladas: aCancelar.map((c) => enriquecer({ ...c, estado: 'cancelada' }, ix)), totalSituaciones: situaciones.length };
  },

  ultimaEjecucion() { return agencia().motorComunicaciones || null; },

  // ---------- listados ----------
  async listar() { const ix = indices(); return db.todos('comunicaciones').map((c) => enriquecer(c, ix)).sort(ordenTrabajo); },
  async detalle(id) { return enriquecer(buscarTarea(id), indices()); },
  async dePasajero(pasajeroId) { const ix = indices(); return db.filtrar('comunicaciones', (c) => c.pasajeroId === pasajeroId || c.destinatario?.pasajeroId === pasajeroId).map((c) => enriquecer(c, ix)).sort((a, b) => b.fecha.localeCompare(a.fecha)); },
  async deReserva(reservaId) { const ix = indices(); return db.filtrar('comunicaciones', (c) => c.reservaId === reservaId).map((c) => enriquecer(c, ix)).sort((a, b) => b.fecha.localeCompare(a.fecha)); },
  async deViaje(viajeId) { const ix = indices(); return db.filtrar('comunicaciones', (c) => c.viajeId === viajeId).map((c) => enriquecer(c, ix)).sort((a, b) => b.fecha.localeCompare(a.fecha)); },
  // Cantidades para el menú y el tablero
  resumen() {
    const todas = db.todos('comunicaciones');
    const abiertas = todas.filter((c) => ESTADOS_TAREA[estadoDe(c)].abierta);
    return { abiertas: abiertas.length, alta: abiertas.filter((c) => c.prioridad === 'alta').length, sinConfirmar: abiertas.filter((c) => estadoDe(c) === 'abierto').length, administrativas: abiertas.filter((c) => c.canal === 'interno').length };
  },

  // ---------- acciones sobre una tarea ----------
  // Guarda el texto revisado: queda lista para contactar (o pendiente si falta un teléfono válido)
  async revisar(id, texto) {
    const c = buscarTarea(id);
    if (!ESTADOS_TAREA[estadoDe(c)].abierta) throw error('Esta comunicación ya está cerrada.');
    const t = String(texto ?? c.texto).trim();
    if (!t) throw error('Hay datos para revisar.', { texto: 'Escribí el mensaje.' });
    if (/\{[a-z_]+\}/.test(t)) throw error('Hay datos para revisar.', { texto: 'Quedan variables sin completar: reemplazalas por el dato.' });
    if (c.canal !== 'interno' && !telefonoValido(c.destinatario?.telefono)) return cambiarEstado(c, 'pendiente', 'Texto revisado. Falta un teléfono válido para WhatsApp.', { texto: t });
    return cambiarEstado(c, 'lista', 'Texto revisado.', { texto: t });
  },

  // Cambia el teléfono del destinatario de esta tarea (no toca la ficha del pasajero)
  async cambiarTelefono(id, telefono) {
    const c = buscarTarea(id);
    if (!telefonoValido(telefono)) throw error('Hay datos para revisar.', { telefono: 'Ese teléfono no es válido para WhatsApp (código de área y número).' });
    return db.actualizar('comunicaciones', id, { destinatario: { ...c.destinatario, telefono: String(telefono).trim() }, historial: [...historialDe(c), { fecha: ahora(), estado: estadoDe(c), nota: 'Teléfono corregido para este mensaje.' }] });
  },

  // Devuelve el enlace de WhatsApp y deja la tarea en «WhatsApp abierto» (nunca en «Envío confirmado»)
  async abrirWhatsApp(id, texto = null) {
    let c = buscarTarea(id);
    if (c.canal === 'interno') throw error('Es un aviso interno: no se envía por WhatsApp.');
    const estado = estadoDe(c);
    if (!ESTADOS_TAREA[estado].abierta && estado !== 'no_enviada') throw error('Esta comunicación ya está cerrada.');
    const t = String(texto ?? c.texto).trim();
    if (!t) throw error('Hay datos para revisar.', { texto: 'Escribí el mensaje.' });
    if (/\{[a-z_]+\}/.test(t)) throw error('Hay datos para revisar.', { texto: 'Quedan variables sin completar: reemplazalas por el dato.' });
    const enlace = enlaceWhatsApp(c.destinatario?.telefono, t);
    if (!enlace || !c.destinatario?.telefono) throw error(`El teléfono de ${c.destinatario?.nombre || 'el destinatario'} no es válido para WhatsApp: corregilo antes de abrirlo.`);
    // los mensajes de la etapa B conservan su estado «preparado» (= WhatsApp abierto)
    if (c.tipo === 'menores' && c.estado === 'preparado') { if (t !== c.texto) c = db.actualizar('comunicaciones', id, { texto: t }); return { registro: c, enlace }; }
    c = cambiarEstado(c, 'abierto', estado === 'abierto' ? 'WhatsApp abierto otra vez.' : 'WhatsApp abierto con el mensaje. Falta confirmar si se envió.', { texto: t });
    return { registro: c, enlace };
  },

  // Confirmación manual del envío (o «visto» en los avisos internos)
  async confirmar(id) {
    const c = buscarTarea(id);
    const estado = estadoDe(c);
    if (estado === 'confirmada') return c;
    if (c.canal === 'interno') {
      if (!ESTADOS_TAREA[estado].abierta) throw error('Este aviso ya está cerrado.');
      return cambiarEstado(c, 'confirmada', 'Natalia lo marcó como visto.', { confirmado: ahora() });
    }
    if (estado !== 'abierto') throw error('Primero abrí WhatsApp con el mensaje: solo se confirma después de enviarlo.');
    if (c.tipo === 'menores') {
      // pasa los requisitos pedidos a «Solicitados», como desde la reserva
      await inscripcionesService.confirmarEnvio(id);
      const r = db.buscar('comunicaciones', id);
      return db.actualizar('comunicaciones', id, { historial: [...historialDe(c), { fecha: ahora(), estado: 'confirmada', nota: 'Envío confirmado a mano desde el centro.' }], confirmado: r.confirmado });
    }
    return cambiarEstado(c, 'confirmada', 'Envío confirmado a mano.', { confirmado: ahora() });
  },

  async noEnviada(id, nota = '') {
    const c = buscarTarea(id);
    if (!ESTADOS_TAREA[estadoDe(c)].abierta) throw error('Esta comunicación ya está cerrada.');
    return cambiarEstado(c, 'no_enviada', String(nota).trim() || 'Se decidió no enviarla.');
  },

  async posponer(id, nota = '') {
    const c = buscarTarea(id);
    if (!['generada', 'lista', 'abierto'].includes(estadoDe(c))) throw error('Solo se posponen las comunicaciones abiertas.');
    if (c.tipo === 'menores') throw error('Los mensajes al responsable se confirman o se cancelan.');
    return cambiarEstado(c, 'pendiente', String(nota).trim() || 'Quedó para más adelante.');
  },

  async cancelar(id, motivo = '') {
    const c = buscarTarea(id);
    if (!ESTADOS_TAREA[estadoDe(c)].abierta) throw error('Esta comunicación ya está cerrada.');
    return cambiarEstado(c, 'cancelada', String(motivo).trim() || 'Cancelada a mano.');
  },

  // Una «No enviada» vuelve a quedar lista para contactar
  async reabrir(id) {
    const c = buscarTarea(id);
    if (estadoDe(c) !== 'no_enviada') throw error('Solo se vuelven a preparar las que quedaron como no enviadas.');
    return cambiarEstado(c, telefonoValido(c.destinatario?.telefono) ? 'lista' : 'pendiente', 'Se volvió a preparar.');
  },

  // ---------- comunicaciones manuales ----------
  // Destinatarios posibles: las reservas activas de una salida o todos los pasajeros activos
  async destinatariosPosibles({ viajeId = '', grupo = 'reservas' } = {}) {
    const hoy = hoyISO(); const mayoria = Number(agencia().reglasMenores?.edadMayoria) || 18;
    let pasajeros;
    if (grupo === 'reservas' && viajeId) {
      const ids = new Set(db.filtrar('reservas', (r) => r.viajeId === viajeId && RESERVA_ACTIVA.includes(r.estado)).map((r) => r.pasajeroId));
      pasajeros = db.filtrar('pasajeros', (p) => ids.has(p.id));
    } else {
      pasajeros = db.filtrar('pasajeros', (p) => p.estado !== 'inactivo');
    }
    return pasajeros.map((p) => { const d = contactoDe(p, hoy, mayoria); return { id: p.id, nombre: nombreDe(p), destinatario: d, telefonoValido: telefonoValido(d?.telefono) }; })
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  },

  // Vista previa del texto para un pasajero (para revisar antes de crear)
  vistaPrevia({ texto, viajeId, pasajeroId }) {
    const p = db.buscar('pasajeros', pasajeroId); const v = viajeId ? db.buscar('viajes', viajeId) : null;
    const d = p ? contactoDe(p, hoyISO(), Number(agencia().reglasMenores?.edadMayoria) || 18) : null;
    return completar(texto, valoresManual(p, v, d));
  },

  // Crea una tarea por destinatario (mensajes individuales: nunca envíos masivos)
  async crearManual({ tipo, viajeId = '', pasajeroIds = [], texto, prioridad = 'media', motivo = '' }) {
    const errores = {};
    if (!PLANTILLAS_DEFECTO[tipo]?.manual) errores.tipo = 'Elegí el tipo de comunicación.';
    const v = viajeId ? db.buscar('viajes', viajeId) : null;
    if (viajeId && !v) errores.viajeId = 'Esa salida no existe.';
    if (!String(texto || '').trim()) errores.texto = 'Escribí el mensaje.';
    else { const desc = variablesDesconocidas(texto); if (desc.length) errores.texto = `Variables desconocidas: ${desc.map((x) => `{${x}}`).join(', ')}.`; }
    if (/\{(destino|fecha_viaje)\}/.test(texto || '') && !v) errores.viajeId = 'El mensaje usa la salida: elegila.';
    const ids = [...new Set(pasajeroIds)].filter(Boolean);
    if (!ids.length) errores.destinatarios = 'Elegí al menos un destinatario.';
    if (!PRIORIDADES[prioridad]) errores.prioridad = 'Elegí la prioridad.';
    if (Object.keys(errores).length) throw error('Hay datos para revisar.', errores);
    const hoy = hoyISO(); const mayoria = Number(agencia().reglasMenores?.edadMayoria) || 18;
    const abiertas = db.filtrar('comunicaciones', (c) => c.origen === 'manual' && c.tipo === tipo && (c.viajeId || '') === (viajeId || '') && ESTADOS_TAREA[estadoDe(c)].abierta);
    const creadas = [], omitidas = [];
    const titulo = PLANTILLAS_DEFECTO[tipo].titulo;
    for (const id of ids) {
      const p = db.buscar('pasajeros', id); if (!p) continue;
      if (abiertas.some((c) => c.pasajeroId === id)) { omitidas.push(nombreDe(p)); continue; }
      const d = contactoDe(p, hoy, mayoria);
      const sinTelefono = !telefonoValido(d?.telefono);
      const marca = ahora();
      creadas.push(db.insertar('comunicaciones', {
        fecha: marca, fechaEvaluacion: hoy, canal: 'whatsapp', tipo, origen: 'manual', regla: null, clave: `manual|${tipo}:${viajeId || '-'}:${marca}|${id}`, categoria: 'manual',
        prioridad, motivo: String(motivo).trim() || (v ? `${titulo}: «${v.nombre}»` : titulo), reservaId: null, viajeId: v?.id || null, pasajeroId: p.id, obligacionId: null,
        destinatario: d, fechaLimite: null, plantilla: tipo, texto: completar(texto, valoresManual(p, v, d)).trim(), estado: sinTelefono ? 'pendiente' : 'generada', confirmado: null,
        historial: [{ fecha: marca, estado: 'generada', nota: 'Creada a mano por Natalia.' }, ...(sinTelefono ? [{ fecha: marca, estado: 'pendiente', nota: 'Falta un teléfono válido para WhatsApp.' }] : [])]
      }));
    }
    return { creadas, omitidas };
  },

  // ---------- plantillas ----------
  async guardarPlantilla(id, texto) {
    if (!PLANTILLAS_DEFECTO[id]) throw error('Plantilla desconocida.');
    const t = String(texto || '').trim();
    if (!t) throw error('Hay datos para revisar.', { texto: 'El texto no puede quedar vacío.' });
    const desc = variablesDesconocidas(t);
    if (desc.length) throw error('Hay datos para revisar.', { texto: `Variables desconocidas: ${desc.map((x) => `{${x}}`).join(', ')}.` });
    const propias = { ...(agencia().plantillasComunicaciones || {}) };
    if (t === PLANTILLAS_DEFECTO[id].texto) delete propias[id]; else propias[id] = t;
    guardarAgencia({ plantillasComunicaciones: propias });
    return plantillas()[id];
  },
  async restaurarPlantilla(id) {
    const propias = { ...(agencia().plantillasComunicaciones || {}) }; delete propias[id];
    guardarAgencia({ plantillasComunicaciones: propias });
    return plantillas()[id];
  },

  // ---------- reglas ----------
  async guardarRegla(id, { activa, dias }) {
    const r = reglaDe(id); if (!r) throw error('Regla desconocida.');
    const n = Number(dias);
    if (r.parametro && (!Number.isInteger(n) || n < 0 || n > 365)) throw error('Hay datos para revisar.', { dias: 'Ingresá una cantidad de días entre 0 y 365.' });
    const propias = { ...(agencia().reglasComunicaciones || {}) };
    propias[id] = { activa: Boolean(activa), dias: r.parametro ? n : r.dias };
    guardarAgencia({ reglasComunicaciones: propias });
    return configReglas()[id];
  },

  // ---------- obligaciones administrativas (mantenimiento de WithYou y otras) ----------
  async guardarObligacion(datos) {
    const errores = {};
    const concepto = String(datos.concepto || '').trim();
    const importe = Math.round(Number(String(datos.importe ?? '').replace(/\./g, '').replace(',', '.')));
    const avisos = String(datos.avisos ?? '10, 5').split(/[,\s]+/).filter(Boolean).map(Number);
    if (!concepto) errores.concepto = 'Indicá el concepto.';
    if (!importe || importe <= 0) errores.importe = 'Ingresá el importe.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(datos.vencimiento || '')) errores.vencimiento = 'Indicá la fecha de vencimiento.';
    if (avisos.some((n) => !Number.isInteger(n) || n <= 0 || n > 90)) errores.avisos = 'Días de anticipación separados por coma, entre 1 y 90 (por ejemplo: 10, 5).';
    if (Object.keys(errores).length) throw error('Hay datos para revisar.', errores);
    const lista = agencia().obligaciones || [];
    const previa = datos.id ? lista.find((o) => o.id === datos.id) : null;
    const registro = {
      id: previa?.id || `OB-${String(lista.reduce((m, o) => Math.max(m, parseInt(String(o.id).slice(3), 10) || 0), 0) + 1).padStart(3, '0')}`,
      concepto, importe, moneda: 'ARS', vencimiento: datos.vencimiento, avisos: [...new Set(avisos)].sort((a, b) => b - a),
      recurrente: datos.recurrente === 'mensual' || datos.recurrente === true ? 'mensual' : 'no',
      estado: previa?.estado || 'pendiente', fechaPago: previa?.fechaPago || null, observaciones: String(datos.observaciones || '').trim()
    };
    guardarAgencia({ obligaciones: previa ? lista.map((o) => (o.id === previa.id ? registro : o)) : [...lista, registro] });
    return registro;
  },

  // Registra el pago: cancela los avisos pendientes de esa obligación, avisa el pago y, si es mensual, crea la del mes siguiente
  async registrarPagoObligacion(id, fecha = hoyISO()) {
    const lista = agencia().obligaciones || [];
    const ob = lista.find((o) => o.id === id); if (!ob) throw error('La obligación no existe.');
    if (ob.estado === 'pagada') throw error('Ya figura pagada.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha > hoyISO()) throw error('Hay datos para revisar.', { fecha: 'Indicá la fecha del pago (no puede ser futura).' });
    let nueva = lista.map((o) => (o.id === id ? { ...o, estado: 'pagada', fechaPago: fecha } : o));
    let siguiente = null;
    if (ob.recurrente === 'mensual') {
      const venc = sumarMeses(ob.vencimiento, 1);
      if (!nueva.some((o) => o.concepto === ob.concepto && o.vencimiento === venc)) {
        siguiente = { ...ob, id: `OB-${String(nueva.reduce((m, o) => Math.max(m, parseInt(String(o.id).slice(3), 10) || 0), 0) + 1).padStart(3, '0')}`, vencimiento: venc, estado: 'pendiente', fechaPago: null, observaciones: '' };
        nueva = [...nueva, siguiente];
      }
    }
    guardarAgencia({ obligaciones: nueva });
    // los avisos abiertos de esa obligación se cancelan (incluso los internos ya vistos no cambian)
    for (const c of db.filtrar('comunicaciones', (x) => x.obligacionId === id && ESTADOS_TAREA[estadoDe(x)].abierta)) cambiarEstado(c, 'cancelada', `Cancelada: se registró el pago el ${fechaNumerica(fecha)}.`);
    const motor = await this.ejecutar();
    return { obligacion: { ...ob, estado: 'pagada', fechaPago: fecha }, siguiente, motor };
  },

  alCambiar(fn) { return db.alCambiar(fn); }
};

function valoresManual(p, v, d) {
  return {
    nombre: String(d?.nombre || p?.nombre || '').trim().split(/\s+/)[0] || '', apellido: p?.apellido || '', destino: v?.nombre || '', fecha_viaje: v ? fechaNumerica(v.fechaSalida) : '',
    nombre_menor: d?.deMenor ? p?.nombre || '' : '', nombre_agencia: agencia().nombre || 'WithYou'
  };
}
