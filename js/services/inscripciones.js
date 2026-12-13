// Salidas para menores (modalidad «menores»): requisitos por salida, datos de inscripción, habilitación y mensajes al responsable.
// Tres cosas distintas que nunca se mezclan:
// - la reserva: el lugar y los pagos (servicio de reservas);
// - la inscripción: los datos del menor que necesita la agencia (responsable, contacto de emergencia, quién lo retira, ficha de salud);
// - la habilitación: los requisitos de la salida aprobados y la revisión final de Administración («Habilitar»).
// Los requisitos y sus fundamentos los define la agencia: son orientativos y no reemplazan una validación jurídica.
// Como el resto de la demostración, solo se registran estados y fechas: nunca archivos ni datos de documentos reales.

import { db } from './db.js';
import { edadEn, hoyISO, sumarDias, fechaNumerica } from '../components/format.js';
import { RESERVA_ACTIVA } from './cuentas.js';
import { enlaceWhatsApp } from './whatsapp.js';

// A quién se le pide cada requisito
export const PIDE_A = {
  responsable: 'Al responsable del menor',
  agencia: 'Lo gestiona WithYou',
  institucion: 'A la escuela o institución'
};

// Cómo viaja el menor
export const ACOMPANAMIENTO = {
  coordinacion: { texto: 'A cargo de la coordinación de WithYou', corto: 'Coordinación' },
  familiar: { texto: 'Con un adulto de la familia inscripto en la salida', corto: 'Con un familiar' },
  mixto: { texto: 'Con la coordinación o con un adulto de la familia', corto: 'Coordinación o familiar' }
};

// Estados de la habilitación (se calculan; solo «Habilitar» se guarda)
export const ESTADOS_HABILITACION = {
  completa: { texto: 'Habilitación completa', corto: 'Habilitado', clase: 'chip-mar', icono: 'shield-check' },
  pendiente_revision: { texto: 'Pendiente de revisión', corto: 'Para revisar', clase: 'chip-arena', icono: 'search' },
  incompleta: { texto: 'Incompleta', corto: 'Incompleta', clase: 'chip-sol', icono: 'clock' },
  no_habilitado: { texto: 'No habilitado', corto: 'No habilitado', clase: 'chip-coral', icono: 'circle-x' }
};

// Estados de documento según lo que significan para la habilitación
const DOC_OK = ['verificada', 'no_corresponde'];
const DOC_REVISAR = ['recibida', 'en_revision'];
const DOC_BLOQUEA = ['rechazada', 'vencida'];
// el resto (no solicitada, solicitada, pendiente, observada) espera algo del responsable o de la agencia

// Requisitos con los que nace una salida nueva (después se editan en la ficha de la salida)
export function requisitosDefecto() {
  return [
    { id: 'rq-dni', nombre: 'DNI del menor (frente y dorso)', obligatorio: true, pideA: 'responsable', fuente: 'Identificación del pasajero para el seguro y el control de embarque (política de la agencia).', fechaLimite: '' },
    { id: 'rq-autorizacion', nombre: 'Autorización firmada por madre, padre o tutor', obligatorio: true, pideA: 'responsable', fuente: 'Política de la agencia para salidas sin la familia. Modelo de WithYou; si hace falta certificar la firma, lo confirma la asesoría legal.', fechaLimite: '' },
    { id: 'rq-apto', nombre: 'Ficha médica firmada', obligatorio: true, pideA: 'responsable', fuente: 'Política de la agencia: la coordinación necesita saber cómo actuar ante una emergencia.', fechaLimite: '' },
    { id: 'rq-obra-social', nombre: 'Credencial de obra social o prepaga (copia)', obligatorio: false, pideA: 'responsable', fuente: 'Recomendado por la agencia para agilizar una atención médica.', fechaLimite: '' },
    { id: 'rq-seguro', nombre: 'Alta en el seguro de pasajeros', obligatorio: true, pideA: 'agencia', fuente: 'Póliza de la agencia: la gestiona WithYou con los datos de la inscripción.', fechaLimite: '' }
  ];
}

// Mensajes al responsable. Variables: {nombre_menor}, {nombre_responsable}, {destino}, {fecha_salida}, {documentacion_pendiente}, {fecha_limite}.
// Nunca llevan DNI, datos médicos ni otros datos sensibles: las variables solo dan nombres, fechas y nombres de requisitos.
export const VARIABLES_MENSAJE = ['nombre_menor', 'nombre_responsable', 'destino', 'fecha_salida', 'documentacion_pendiente', 'fecha_limite'];
export const PLANTILLAS_DEFECTO = {
  pedido: { titulo: 'Pedir la documentación', texto: 'Hola {nombre_responsable}, te escribimos de WithYou por la inscripción de {nombre_menor} a «{destino}» del {fecha_salida}. Para completarla nos falta: {documentacion_pendiente}. La fecha límite es el {fecha_limite}. Podés enviarla respondiendo este mensaje. ¡Gracias!' },
  recordatorio: { titulo: 'Recordar la fecha límite', texto: 'Hola {nombre_responsable}, te recordamos que el {fecha_limite} vence el plazo para completar la inscripción de {nombre_menor} a «{destino}» ({fecha_salida}). Todavía falta: {documentacion_pendiente}.' },
  correccion: { titulo: 'Pedir una corrección', texto: 'Hola {nombre_responsable}, revisamos lo que nos enviaste para la inscripción de {nombre_menor} a «{destino}» y hay algo para corregir: {documentacion_pendiente}. Cuando lo tengas, respondé este mensaje. ¡Gracias!' },
  habilitado: { titulo: 'Avisar que está habilitado', texto: 'Hola {nombre_responsable}, ¡la inscripción de {nombre_menor} a «{destino}» del {fecha_salida} está completa y habilitada! Unos días antes te enviamos el punto de encuentro y los horarios.' }
};

export function plantillasMenores() {
  const propias = db.contenido('agencia')?.plantillasMenores || {};
  return Object.fromEntries(Object.entries(PLANTILLAS_DEFECTO).map(([k, p]) => [k, { ...p, texto: String(propias[k] || p.texto) }]));
}

const edadMayoria = () => Number(db.contenido('agencia')?.reglasMenores?.edadMayoria) || 18;
const nombreDe = (p) => (p ? `${p.nombre} ${p.apellido}` : '');
const fecha = (iso) => (iso ? fechaNumerica(iso) : '');

// Configuración de menores de una salida, con valores por defecto
export function configMenores(viaje) {
  const c = viaje?.menores || {};
  return {
    edadMin: Number.isInteger(c.edadMin) ? c.edadMin : 0,
    edadMax: Number.isInteger(c.edadMax) ? c.edadMax : 17,
    fechaLimite: c.fechaLimite || (viaje?.fechaSalida ? sumarDias(viaje.fechaSalida, -7) : ''),
    acompanamiento: ACOMPANAMIENTO[c.acompanamiento] ? c.acompanamiento : 'coordinacion',
    coordinacion: c.coordinacion || '',
    requisitos: Array.isArray(c.requisitos) ? c.requisitos : []
  };
}
export const esSalidaMenores = (v) => v?.modalidad === 'menores';
export const textoEdades = (cfg) => (cfg.edadMin ? `De ${cfg.edadMin} a ${cfg.edadMax} años` : `Hasta ${cfg.edadMax} años`);
const limiteDe = (req, cfg) => req.fechaLimite || cfg.fechaLimite || '';

// Responsable del menor: el primer representante con teléfono (a quien se le escribe)
export function responsableDe(p) {
  const r = (p?.representantes || []).find((x) => x.telefono) || null;
  return r ? { nombre: r.nombre, telefono: r.telefono, vinculo: r.vinculo || 'Representante', pasajeroId: r.pasajeroId || null } : null;
}

// Datos de inscripción (no son documentos: son datos de la ficha del menor)
function datosInscripcion(p, reserva, cfg, ctx) {
  const resp = responsableDe(p);
  const em = p.contactoEmergencia || {};
  const retiran = Array.isArray(p.autorizadosRetiro) ? p.autorizadosRetiro.filter((x) => x.nombre) : [];
  const salud = p.salud || {};
  const items = [
    { id: 'responsable', texto: 'Responsable con teléfono', ok: Boolean(resp), detalle: resp ? `${resp.nombre} (${resp.vinculo})` : (p.representantes || []).length ? 'Falta el teléfono del representante' : 'No hay representantes cargados' },
    { id: 'emergencia', texto: 'Contacto de emergencia', ok: Boolean(em.nombre && em.telefono), detalle: em.nombre && em.telefono ? `${em.nombre}${em.vinculo ? ` (${em.vinculo})` : ''}` : 'Falta el nombre o el teléfono' },
    { id: 'retiro', texto: 'Personas autorizadas a retirarlo', ok: retiran.length > 0, detalle: retiran.length ? retiran.map((x) => `${x.nombre}${x.vinculo ? ` (${x.vinculo})` : ''}`).join(' · ') : 'Nadie autorizado todavía' },
    // de la ficha de salud solo se informa si está declarada: el contenido tiene acceso restringido
    { id: 'salud', texto: 'Ficha de salud declarada', ok: Boolean(salud.declarada), detalle: salud.declarada ? `Declarada${salud.fecha ? ` el ${fecha(salud.fecha)}` : ''}` : 'Sin declarar' }
  ];
  const tipo = acompanamientoDe(reserva, cfg);
  if (tipo === 'familiar') {
    const adulto = reserva.responsableId ? ctx.pasajeros.get(reserva.responsableId) : null;
    const resAdulto = adulto ? ctx.reservas.find((r) => r.pasajeroId === adulto.id && r.viajeId === reserva.viajeId && RESERVA_ACTIVA.includes(r.estado)) : null;
    items.push({ id: 'acompanante', texto: 'Adulto de la familia en la salida', ok: Boolean(resAdulto), detalle: !adulto ? 'Falta indicar qué adulto lo acompaña' : resAdulto ? nombreDe(adulto) : `${nombreDe(adulto)} no tiene una reserva activa en la salida` });
  }
  return items;
}

export const acompanamientoDe = (reserva, cfg) => (cfg.acompanamiento === 'mixto' ? (reserva.acompanamiento === 'familiar' ? 'familiar' : 'coordinacion') : cfg.acompanamiento);

// Situación completa de la inscripción de un menor en una salida para menores
export function evaluarInscripcion(reserva, ctx = contexto()) {
  const p = ctx.pasajeros.get(reserva.pasajeroId), v = ctx.viajes.get(reserva.viajeId);
  if (!p || !esSalidaMenores(v)) return { aplica: false };
  const edad = edadEn(p.fechaNacimiento, v.fechaSalida);
  if (edad !== null && edad >= edadMayoria()) return { aplica: false, edad };
  const cfg = configMenores(v);
  const enRango = edad !== null && edad >= cfg.edadMin && edad <= cfg.edadMax;
  const docs = ctx.documentos.filter((d) => d.reservaId === reserva.id && d.requisitoId);
  const requisitos = cfg.requisitos.map((req) => {
    const doc = docs.find((d) => d.requisitoId === req.id) || null;
    const estado = doc?.estado || 'no_solicitada';
    const grupo = DOC_OK.includes(estado) ? 'ok' : DOC_REVISAR.includes(estado) ? 'revisar' : DOC_BLOQUEA.includes(estado) ? 'bloquea' : 'falta';
    return { ...req, doc, docId: doc?.id || null, estado, grupo, ok: grupo === 'ok', fechaLimite: doc?.fechaLimite || limiteDe(req, cfg), observaciones: doc?.observaciones || '' };
  });
  const datos = datosInscripcion(p, reserva, cfg, ctx);
  const obligatorios = requisitos.filter((x) => x.obligatorio);
  const inscripcionCompleta = datos.every((x) => x.ok);
  const bloquean = obligatorios.filter((x) => x.grupo === 'bloquea');
  const faltan = obligatorios.filter((x) => x.grupo === 'falta');
  const revisar = obligatorios.filter((x) => x.grupo === 'revisar');
  const guardada = reserva.habilitacion?.estado === 'habilitada' ? reserva.habilitacion : null;
  const activa = RESERVA_ACTIVA.includes(reserva.estado);
  let estado, motivo;
  if (!enRango) { estado = 'no_habilitado'; motivo = edad === null ? 'Falta la fecha de nacimiento para saber su edad al viajar.' : `Tiene ${edad} años el día de la salida y la salida es para chicos ${textoEdades(cfg).toLowerCase()}.`; }
  else if (bloquean.length) { estado = 'no_habilitado'; motivo = `${bloquean.map((x) => x.nombre).join(', ')}: ${bloquean.length === 1 ? 'está rechazado o vencido' : 'están rechazados o vencidos'}.`; }
  else if (faltan.length || !inscripcionCompleta) { estado = 'incompleta'; motivo = [faltan.length ? `Faltan ${faltan.length} ${faltan.length === 1 ? 'requisito' : 'requisitos'}` : '', !inscripcionCompleta ? 'faltan datos de inscripción' : ''].filter(Boolean).join(' y ') + '.'; }
  else if (revisar.length) { estado = 'pendiente_revision'; motivo = `Hay ${revisar.length} ${revisar.length === 1 ? 'requisito recibido' : 'requisitos recibidos'} para revisar.`; }
  else if (!guardada) { estado = 'pendiente_revision'; motivo = 'Está todo aprobado: falta que Administración la habilite.'; }
  else { estado = 'completa'; motivo = `Habilitada el ${fecha(guardada.fecha)}${guardada.por ? ` por ${guardada.por}` : ''}.`; }
  // si se había habilitado y después algo cambió, la habilitación deja de valer (se avisa)
  const revocada = Boolean(guardada) && estado !== 'completa';
  const puedeHabilitar = activa && estado === 'pendiente_revision' && !revisar.length;
  // lo que falta y depende del responsable (para los mensajes): solo nombres
  const pendientesResponsable = [
    ...requisitos.filter((x) => x.obligatorio && x.pideA === 'responsable' && ['falta', 'bloquea'].includes(x.grupo)).map((x) => x.nombre + (['observada', 'rechazada', 'vencida'].includes(x.estado) ? ' (para corregir)' : '')),
    ...datos.filter((x) => !x.ok && x.id !== 'acompanante').map((x) => x.texto.toLowerCase())
  ];
  return {
    aplica: true, edad, enRango, config: cfg, requisitos, datos, inscripcionCompleta, activa,
    habilitacion: { estado, motivo, guardada, revocada, puedeHabilitar },
    faltantes: faltan.length + bloquean.length + datos.filter((x) => !x.ok).length,
    paraRevisar: revisar.length, pendientesResponsable,
    responsable: responsableDe(p), acompanamiento: acompanamientoDe(reserva, cfg),
    fechaLimite: cfg.fechaLimite
  };
}

function contexto() {
  return { pasajeros: new Map(db.todos('pasajeros').map((p) => [p.id, p])), viajes: new Map(db.todos('viajes').map((v) => [v.id, v])), reservas: db.todos('reservas'), documentos: db.todos('documentos') };
}

// Texto del mensaje con las variables reemplazadas
export function armarMensaje(clave, { menor, viaje, evaluacion }) {
  const p = plantillasMenores()[clave];
  if (!p) throw new Error('Plantilla desconocida.');
  const pend = evaluacion.pendientesResponsable;
  const valores = {
    nombre_menor: menor.nombre,
    nombre_responsable: evaluacion.responsable?.nombre?.split(' ')[0] || 'familia',
    destino: viaje.nombre,
    fecha_salida: fecha(viaje.fechaSalida),
    documentacion_pendiente: pend.length ? pend.join(', ') : 'nada por ahora',
    fecha_limite: fecha(evaluacion.fechaLimite)
  };
  return p.texto.replace(/\{([a-z_]+)\}/g, (todo, k) => (k in valores ? valores[k] : todo));
}

function errorCampos(errores) { const e = new Error('Hay datos para revisar.'); e.errores = errores; return e; }

export const inscripcionesService = {
  plantillas: plantillasMenores,

  async guardarPlantillas(datos) {
    const propias = {};
    for (const k of Object.keys(PLANTILLAS_DEFECTO)) {
      const t = String(datos[k] || '').trim();
      if (t.length < 20) throw errorCampos({ [k]: 'Escribí el mensaje (al menos 20 caracteres).' });
      const desconocidas = [...t.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]).filter((x) => !VARIABLES_MENSAJE.includes(x));
      if (desconocidas.length) throw errorCampos({ [k]: `Variable desconocida: {${desconocidas[0]}}.` });
      propias[k] = t;
    }
    const agencia = db.contenido('agencia');
    db.guardarContenido('agencia', { ...agencia, plantillasMenores: propias });
    return plantillasMenores();
  },

  async deReserva(reservaId) { const r = db.buscar('reservas', reservaId); return r ? evaluarInscripcion(r) : { aplica: false }; },

  // Inscripciones de una salida (menores con reserva que no está cancelada), con resumen por estado
  async deViaje(viajeId) {
    const ctx = contexto();
    const v = ctx.viajes.get(viajeId);
    if (!esSalidaMenores(v)) return { aplica: false };
    const lista = ctx.reservas.filter((r) => r.viajeId === viajeId && RESERVA_ACTIVA.includes(r.estado))
      .map((r) => ({ reserva: r, pasajero: ctx.pasajeros.get(r.pasajeroId), ...evaluarInscripcion(r, ctx) }))
      .filter((x) => x.aplica)
      .sort((a, b) => ORDEN_ESTADO.indexOf(a.habilitacion.estado) - ORDEN_ESTADO.indexOf(b.habilitacion.estado) || `${a.pasajero.apellido} ${a.pasajero.nombre}`.localeCompare(`${b.pasajero.apellido} ${b.pasajero.nombre}`, 'es'));
    const resumen = Object.fromEntries(Object.keys(ESTADOS_HABILITACION).map((k) => [k, lista.filter((x) => x.habilitacion.estado === k).length]));
    const cfg = configMenores(v);
    const porRequisito = cfg.requisitos.map((req) => ({ ...req, faltan: lista.filter((x) => x.requisitos.find((q) => q.id === req.id && !q.ok)).length, revisar: lista.filter((x) => x.requisitos.find((q) => q.id === req.id && q.grupo === 'revisar')).length }));
    const comunicaciones = db.filtrar('comunicaciones', (c) => c.viajeId === viajeId).sort((a, b) => b.fecha.localeCompare(a.fecha));
    return { aplica: true, viaje: v, config: cfg, lista, resumen, porRequisito, comunicaciones, total: lista.length };
  },

  // ---------- requisitos de la salida ----------
  async guardarRequisito(viajeId, datos, requisitoId = null) {
    const v = db.buscar('viajes', viajeId);
    if (!esSalidaMenores(v)) throw new Error('La salida no es para menores.');
    const cfg = configMenores(v);
    const errores = {};
    const nombre = String(datos.nombre || '').trim();
    if (nombre.length < 3) errores.nombre = 'Escribí el nombre del requisito.';
    else if (cfg.requisitos.some((x) => x.id !== requisitoId && x.nombre.toLowerCase() === nombre.toLowerCase())) errores.nombre = 'Ya hay un requisito con ese nombre.';
    if (!PIDE_A[datos.pideA]) errores.pideA = 'Elegí a quién se le pide.';
    const fuente = String(datos.fuente || '').trim();
    if (fuente.length < 5) errores.fuente = 'Indicá de dónde sale el requisito (política de la agencia, pedido del lugar, de la institución…).';
    if (datos.fechaLimite && datos.fechaLimite > v.fechaSalida) errores.fechaLimite = 'La fecha límite no puede ser después de la salida.';
    if (Object.keys(errores).length) throw errorCampos(errores);
    const req = { nombre, obligatorio: datos.obligatorio === true || datos.obligatorio === 'on', pideA: datos.pideA, fuente, fechaLimite: datos.fechaLimite || '' };
    let requisitos;
    if (requisitoId) {
      if (!cfg.requisitos.some((x) => x.id === requisitoId)) throw new Error('El requisito no existe.');
      requisitos = cfg.requisitos.map((x) => (x.id === requisitoId ? { ...x, ...req } : x));
    } else {
      const max = cfg.requisitos.reduce((m, x) => Math.max(m, parseInt(String(x.id).replace(/\D/g, ''), 10) || 0), 0);
      requisitos = [...cfg.requisitos, { id: `rq-${max + 1}`, ...req }];
    }
    db.actualizar('viajes', viajeId, { menores: { ...(v.menores || {}), ...cfg, requisitos } });
    // las inscripciones que ya existen reciben el requisito nuevo (y la fecha límite nueva, si no se tocó el documento)
    this.sincronizar(viajeId);
    return requisitos.find((x) => (requisitoId ? x.id === requisitoId : x.nombre === nombre));
  },

  // Quitar un requisito: lo registrado para cada menor queda en su historial («No corresponde»), no se borra
  async quitarRequisito(viajeId, requisitoId) {
    const v = db.buscar('viajes', viajeId);
    const cfg = configMenores(v);
    const req = cfg.requisitos.find((x) => x.id === requisitoId);
    if (!req) throw new Error('El requisito no existe.');
    db.actualizar('viajes', viajeId, { menores: { ...(v.menores || {}), ...cfg, requisitos: cfg.requisitos.filter((x) => x.id !== requisitoId) } });
    const reservas = new Set(db.filtrar('reservas', (r) => r.viajeId === viajeId).map((r) => r.id));
    for (const d of db.filtrar('documentos', (d) => d.requisitoId === requisitoId && reservas.has(d.reservaId))) {
      db.actualizar('documentos', d.id, { requisitoId: null, requisitoQuitado: requisitoId, estado: DOC_OK.includes(d.estado) ? d.estado : 'no_corresponde', observaciones: [d.observaciones, `Requisito quitado de la salida el ${fecha(hoyISO())}.`].filter(Boolean).join(' ') });
    }
    return true;
  },

  // Crea los documentos de los requisitos que le faltan a cada inscripción activa de la salida
  sincronizar(viajeId) {
    const v = db.buscar('viajes', viajeId);
    for (const r of db.filtrar('reservas', (x) => x.viajeId === viajeId && RESERVA_ACTIVA.includes(x.estado))) this.crearRequisitos(r, v);
  },

  // Documentos de los requisitos de una reserva (si el pasajero es menor). Nacen «No solicitados»:
  // pasan a «Solicitados» cuando se confirma el envío del pedido al responsable, o al cambiarlos a mano.
  crearRequisitos(reserva, viaje) {
    const p = db.buscar('pasajeros', reserva.pasajeroId);
    const edad = edadEn(p?.fechaNacimiento, viaje.fechaSalida);
    if (!esSalidaMenores(viaje) || (edad !== null && edad >= edadMayoria())) return 0;
    const cfg = configMenores(viaje);
    const ya = db.filtrar('documentos', (d) => d.reservaId === reserva.id && d.requisitoId);
    let n = 0;
    for (const req of cfg.requisitos) {
      if (ya.some((d) => d.requisitoId === req.id)) continue;
      const limite = limiteDe(req, cfg);
      db.insertar('documentos', { pasajeroId: reserva.pasajeroId, reservaId: reserva.id, tipo: req.nombre, requisitoId: req.id, estado: req.pideA === 'agencia' ? 'pendiente' : 'no_solicitada', fechaLimite: limite && limite < hoyISO() ? sumarDias(hoyISO(), 2) : limite || null, vencimiento: null, actualizado: hoyISO(), observaciones: '' });
      n++;
    }
    // el nombre del requisito pudo cambiar en la salida: el documento lo acompaña
    for (const d of ya) { const req = cfg.requisitos.find((x) => x.id === d.requisitoId); if (req && req.nombre !== d.tipo) db.actualizar('documentos', d.id, { tipo: req.nombre }); }
    return n;
  },

  // ---------- datos de inscripción ----------
  async guardarDatos(pasajeroId, datos) {
    const p = db.buscar('pasajeros', pasajeroId);
    if (!p) throw new Error('El pasajero no existe.');
    const errores = {};
    const tel = (t) => !t || /^[\d\s()+-]{6,20}$/.test(t);
    const em = { nombre: String(datos.emergenciaNombre || '').trim(), telefono: String(datos.emergenciaTelefono || '').trim(), vinculo: String(datos.emergenciaVinculo || '').trim() };
    if (!tel(em.telefono)) errores.emergenciaTelefono = 'El teléfono solo puede tener números, espacios y guiones.';
    if (em.telefono && !em.nombre) errores.emergenciaNombre = 'Escribí el nombre del contacto.';
    const retiran = [1, 2, 3].map((i) => ({ nombre: String(datos[`retiro${i}Nombre`] || '').trim(), vinculo: String(datos[`retiro${i}Vinculo`] || '').trim(), telefono: String(datos[`retiro${i}Telefono`] || '').trim() }));
    retiran.forEach((x, i) => {
      if ((x.telefono || x.vinculo) && !x.nombre) errores[`retiro${i + 1}Nombre`] = 'Escribí el nombre de quien lo retira.';
      if (!tel(x.telefono)) errores[`retiro${i + 1}Telefono`] = 'El teléfono solo puede tener números, espacios y guiones.';
    });
    if (Object.keys(errores).length) throw errorCampos(errores);
    return db.actualizar('pasajeros', pasajeroId, { contactoEmergencia: em, autorizadosRetiro: retiran.filter((x) => x.nombre) });
  },

  // Ficha de salud: acceso restringido (solo se muestra a pedido, nunca en listados, mensajes ni en el portal)
  async guardarSalud(pasajeroId, datos) {
    const p = db.buscar('pasajeros', pasajeroId);
    if (!p) throw new Error('El pasajero no existe.');
    const declarada = datos.declarada === true || datos.declarada === 'on';
    const t = (k) => String(datos[k] || '').trim().slice(0, 400);
    const salud = { declarada, fecha: declarada ? (p.salud?.declarada ? p.salud.fecha || hoyISO() : hoyISO()) : null, alergias: t('alergias'), medicacion: t('medicacion'), cuidados: t('cuidados'), cobertura: t('cobertura') };
    return db.actualizar('pasajeros', pasajeroId, { salud });
  },

  async cambiarAcompanamiento(reservaId, tipo, responsableId = '') {
    const r = db.buscar('reservas', reservaId); if (!r) throw new Error('La reserva no existe.');
    const v = db.buscar('viajes', r.viajeId);
    const cfg = configMenores(v);
    if (!['coordinacion', 'familiar'].includes(tipo)) throw errorCampos({ acompanamiento: 'Elegí cómo viaja.' });
    if (cfg.acompanamiento !== 'mixto' && tipo !== cfg.acompanamiento) throw errorCampos({ acompanamiento: `En esta salida todos viajan ${ACOMPANAMIENTO[cfg.acompanamiento].texto.toLowerCase()}.` });
    if (tipo === 'familiar') {
      const a = responsableId && db.buscar('pasajeros', responsableId);
      if (!a) throw errorCampos({ responsableId: 'Elegí el adulto que lo acompaña.' });
      if ((edadEn(a.fechaNacimiento, v.fechaSalida) ?? 0) < edadMayoria()) throw errorCampos({ responsableId: `${nombreDe(a)} es menor de edad el día de la salida.` });
      if (a.id === r.pasajeroId) throw errorCampos({ responsableId: 'El acompañante tiene que ser otra persona.' });
    }
    return db.actualizar('reservas', reservaId, { acompanamiento: tipo, responsableId: tipo === 'familiar' ? responsableId : null });
  },

  // ---------- habilitación ----------
  async habilitar(reservaId, por = 'Administración') {
    const r = db.buscar('reservas', reservaId); if (!r) throw new Error('La reserva no existe.');
    const e = evaluarInscripcion(r);
    if (!e.aplica) throw new Error('No es una inscripción de un menor en una salida para menores.');
    if (!e.habilitacion.puedeHabilitar) throw new Error(e.habilitacion.estado === 'completa' ? 'Ya está habilitada.' : `No se puede habilitar: ${e.habilitacion.motivo}`);
    return db.actualizar('reservas', reservaId, { habilitacion: { estado: 'habilitada', fecha: hoyISO(), por } });
  },

  async quitarHabilitacion(reservaId, motivo = '') {
    const r = db.buscar('reservas', reservaId); if (!r) throw new Error('La reserva no existe.');
    return db.actualizar('reservas', reservaId, { habilitacion: null, observaciones: motivo.trim() ? [r.observaciones, `Habilitación quitada el ${fecha(hoyISO())}: ${motivo.trim()}`].filter(Boolean).join(' · ') : r.observaciones });
  },

  // ---------- mensajes al responsable (WhatsApp con confirmación manual) ----------
  // Plantilla sugerida según la situación y texto armado, para revisarlo antes de abrir WhatsApp
  async vistaPreviaMensaje(reservaId, clave = null) {
    const r = db.buscar('reservas', reservaId); if (!r) throw new Error('La reserva no existe.');
    const menor = db.buscar('pasajeros', r.pasajeroId), viaje = db.buscar('viajes', r.viajeId);
    const e = evaluarInscripcion(r);
    if (!e.aplica) throw new Error('No es una inscripción de un menor en una salida para menores.');
    const sugerida = e.habilitacion.estado === 'completa' ? 'habilitado'
      : e.requisitos.some((x) => x.obligatorio && ['observada', 'rechazada', 'vencida'].includes(x.estado)) ? 'correccion'
        : e.requisitos.some((x) => x.pideA === 'responsable' && x.estado === 'no_solicitada') ? 'pedido' : 'recordatorio';
    const usar = clave && PLANTILLAS_DEFECTO[clave] ? clave : sugerida;
    return { clave: usar, sugerida, texto: armarMensaje(usar, { menor, viaje, evaluacion: e }), responsable: e.responsable, menor: nombreDe(menor), viaje: viaje.nombre };
  },

  // Prepara el mensaje y lo registra como «Preparado». Abrir WhatsApp no es «Enviado»: eso lo confirma Administración.
  async prepararMensaje(reservaId, clave, texto = null) {
    const r = db.buscar('reservas', reservaId); if (!r) throw new Error('La reserva no existe.');
    const menor = db.buscar('pasajeros', r.pasajeroId), viaje = db.buscar('viajes', r.viajeId);
    const e = evaluarInscripcion(r);
    if (!e.aplica) throw new Error('No es una inscripción de un menor en una salida para menores.');
    if (!e.responsable) throw new Error('El menor no tiene un responsable con teléfono: cargalo en su ficha.');
    const mensaje = String(texto ?? armarMensaje(clave, { menor, viaje, evaluacion: e })).trim();
    const enlace = enlaceWhatsApp(e.responsable.telefono, mensaje);
    if (!enlace) throw new Error(`El teléfono del responsable (${e.responsable.telefono}) no es válido para WhatsApp.`);
    const registro = db.insertar('comunicaciones', {
      fecha: new Date().toISOString(), canal: 'whatsapp', tipo: 'menores', plantilla: clave, reservaId: r.id, viajeId: viaje.id, pasajeroId: menor.id,
      destinatario: { nombre: e.responsable.nombre, vinculo: e.responsable.vinculo, telefono: e.responsable.telefono },
      texto: mensaje, estado: 'preparado', confirmado: null,
      // a qué documentos se refería el pedido (para pasarlos a «Solicitados» al confirmar el envío)
      requisitos: clave === 'pedido' ? e.requisitos.filter((x) => x.pideA === 'responsable' && x.estado === 'no_solicitada' && x.docId).map((x) => x.docId) : []
    });
    return { registro, enlace };
  },

  async confirmarEnvio(comunicacionId) {
    const c = db.buscar('comunicaciones', comunicacionId); if (!c) throw new Error('El mensaje no existe.');
    if (c.estado === 'enviado') return c;
    for (const id of c.requisitos || []) { const d = db.buscar('documentos', id); if (d && d.estado === 'no_solicitada') db.actualizar('documentos', id, { estado: 'solicitada', actualizado: hoyISO() }); }
    return db.actualizar('comunicaciones', comunicacionId, { estado: 'enviado', confirmado: new Date().toISOString() });
  },

  async descartarMensaje(comunicacionId) {
    const c = db.buscar('comunicaciones', comunicacionId); if (!c) throw new Error('El mensaje no existe.');
    return db.actualizar('comunicaciones', comunicacionId, { estado: 'descartado' });
  },

  async mensajesDe(reservaId) { return db.filtrar('comunicaciones', (c) => c.reservaId === reservaId).sort((a, b) => b.fecha.localeCompare(a.fecha)); }
};

const ORDEN_ESTADO = ['no_habilitado', 'pendiente_revision', 'incompleta', 'completa'];

export const ESTADOS_MENSAJE = {
  preparado: { texto: 'Preparado, sin confirmar', clase: 'chip-sol', icono: 'clock' },
  enviado: { texto: 'Enviado', clase: 'chip-mar', icono: 'circle-check' },
  descartado: { texto: 'Descartado', clase: 'chip-gris', icono: 'x' },
  // estados del centro de comunicaciones (etapa C), por si el mensaje se gestionó desde ahí
  generada: { texto: 'Generado', clase: 'chip-lavanda', icono: 'sparkles' },
  pendiente: { texto: 'Pendiente', clase: 'chip-sol', icono: 'clock' },
  lista: { texto: 'Listo para contactar', clase: 'chip-arena', icono: 'check' },
  abierto: { texto: 'WhatsApp abierto, sin confirmar', clase: 'chip-sol', icono: 'message-circle' },
  confirmada: { texto: 'Enviado', clase: 'chip-mar', icono: 'circle-check' },
  no_enviada: { texto: 'No enviado', clase: 'chip-gris', icono: 'circle-x' },
  cancelada: { texto: 'Cancelado', clase: 'chip-gris', icono: 'x' }
};
