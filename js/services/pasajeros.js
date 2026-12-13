// Base centralizada de pasajeros y clientes.
// Evita duplicados: no se puede dar de alta a una persona con un DNI o un correo que ya existen.

import { db } from './db.js';
import { hoyISO } from '../components/format.js';
import { cuentasService, RESERVA_ACTIVA, porMoneda } from './cuentas.js';
import { alertaDocumento } from './documentos.js';
import { reglasMenores } from './menores.js';
import { edadEn } from '../components/format.js';

export const ESTADOS_PASAJERO = {
  interesado: { texto: 'Interesado', clase: 'chip-gris' },
  confirmado: { texto: 'Cliente', clase: 'chip-mar' },
  inactivo: { texto: 'Inactivo', clase: 'chip-gris' }
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const soloDigitos = (s) => String(s || '').replace(/\D/g, '');
// DNI con puntos (30.456.789)
export const formatoDni = (s) => { const d = soloDigitos(s); return d ? d.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : ''; };
const normalizarTexto = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Representantes (para menores): vienen del formulario como rep1Nombre, rep1Telefono… o ya armados en p.representantes
export function representantesDe(p) {
  if (Array.isArray(p.representantes) && !('rep1Nombre' in p)) return p.representantes;
  return [1, 2].map((i) => ({
    nombre: String(p[`rep${i}Nombre`] || '').trim(), dni: formatoDni(p[`rep${i}Dni`]), telefono: String(p[`rep${i}Telefono`] || '').trim(),
    email: String(p[`rep${i}Email`] || '').trim().toLowerCase(), vinculo: String(p[`rep${i}Vinculo`] || '').trim(), pasajeroId: p[`rep${i}PasajeroId`] || ''
  })).filter((r) => r.nombre).map((r) => { if (!r.pasajeroId) delete r.pasajeroId; return r; });
}

export function validarPasajero(p) {
  const errores = {};
  const reps = representantesDe(p);
  if (!p.nombre || p.nombre.trim().length < 2) errores.nombre = 'Escribí el nombre.';
  if (!p.apellido || p.apellido.trim().length < 2) errores.apellido = 'Escribí el apellido.';
  const dni = soloDigitos(p.dni);
  if (dni && (dni.length < 7 || dni.length > 8)) errores.dni = 'El DNI tiene 7 u 8 números.';
  if (p.email && !EMAIL.test(p.email.trim())) errores.email = 'Revisá el correo electrónico.';
  const menor = (edadEn(p.fechaNacimiento) ?? 99) < reglasMenores().edadMayoria;
  // un menor puede no tener teléfono propio si su representante sí tiene
  if (!p.email && !p.telefono && !(menor && reps.some((r) => r.telefono))) errores.telefono = menor ? 'Cargá un teléfono o un correo, del menor o de su representante.' : 'Cargá al menos un teléfono o un correo para poder contactarlo.';
  [1, 2].forEach((i) => {
    const t = String(p[`rep${i}Telefono`] || '').trim(), n = String(p[`rep${i}Nombre`] || '').trim();
    if ((t || p[`rep${i}Dni`]) && !n) errores[`rep${i}Nombre`] = 'Escribí el nombre del representante.';
    if (t && !/^[\d\s()+-]{6,20}$/.test(t)) errores[`rep${i}Telefono`] = 'El teléfono solo puede tener números, espacios y guiones.';
    const d = soloDigitos(p[`rep${i}Dni`]); if (d && (d.length < 7 || d.length > 8)) errores[`rep${i}Dni`] = 'El DNI tiene 7 u 8 números.';
  });
  if (p.telefono && !/^[\d\s()+-]{6,20}$/.test(p.telefono.trim())) errores.telefono = 'El teléfono solo puede tener números, espacios y guiones.';
  if (p.fechaNacimiento && p.fechaNacimiento > hoyISO()) errores.fechaNacimiento = 'La fecha de nacimiento no puede ser futura.';
  return errores;
}

function limpiar(p) {
  return {
    nombre: p.nombre.trim(), apellido: p.apellido.trim(), dni: formatoDni(p.dni), fechaNacimiento: p.fechaNacimiento || '',
    telefono: (p.telefono || '').trim(), email: (p.email || '').trim().toLowerCase(),
    domicilio: (p.domicilio || '').trim(), localidad: (p.localidad || '').trim(), provincia: (p.provincia || '').trim(),
    contactoEmergencia: { nombre: (p.emergenciaNombre || '').trim(), telefono: (p.emergenciaTelefono || '').trim(), vinculo: (p.emergenciaVinculo || '').trim() },
    representantes: representantesDe(p),
    observaciones: (p.observaciones || '').trim(), estado: ESTADOS_PASAJERO[p.estado] ? p.estado : 'interesado'
  };
}

export const pasajerosService = {
  // Personas que coinciden por DNI o correo (para no duplicar)
  async duplicados({ dni, email }, exceptoId = null) {
    const d = soloDigitos(dni), e = String(email || '').trim().toLowerCase();
    if (!d && !e) return [];
    return db.filtrar('pasajeros', (p) => p.id !== exceptoId && ((d && soloDigitos(p.dni) === d) || (e && p.email === e)));
  },

  async listar() {
    const hoy = hoyISO();
    const resumenes = await cuentasService.resumenes();
    const viajes = new Map(db.todos('viajes').map((v) => [v.id, v]));
    const reservas = db.todos('reservas');
    const docs = db.todos('documentos');
    return db.todos('pasajeros').map((p) => {
      const propias = reservas.filter((r) => r.pasajeroId === p.id);
      const activas = propias.filter((r) => RESERVA_ACTIVA.includes(r.estado));
      const proxima = activas.map((r) => viajes.get(r.viajeId)).filter((v) => v && v.fechaSalida >= hoy).sort((a, b) => a.fechaSalida.localeCompare(b.fechaSalida))[0] || null;
      const cuentas = activas.map((r) => resumenes.get(r.id)).filter(Boolean);
      return {
        ...p, nombreCompleto: `${p.apellido}, ${p.nombre}`, viajes: activas.length, reservas: propias.length,
        proximoViaje: proxima ? { id: proxima.id, nombre: proxima.nombre, fechaSalida: proxima.fechaSalida } : null,
        saldo: porMoneda(cuentas, 'saldo'), vencido: porMoneda(cuentas, 'vencido'),
        docsPendientes: docs.filter((d) => d.pasajeroId === p.id && alertaDocumento(d, hoy)).length,
        busqueda: normalizarTexto([p.nombre, p.apellido, p.dni, soloDigitos(p.dni), p.email, p.telefono, p.localidad].join(' '))
      };
    }).sort((a, b) => a.nombreCompleto.localeCompare(b.nombreCompleto, 'es'));
  },

  async porId(id) { return db.buscar('pasajeros', id); },

  async crear(datos) {
    const errores = validarPasajero(datos);
    if (Object.keys(errores).length) { const e = new Error('Hay datos para revisar.'); e.errores = errores; throw e; }
    const dup = await this.duplicados(datos);
    if (dup.length) { const e = new Error(`Ya existe ${dup[0].nombre} ${dup[0].apellido} con ese ${soloDigitos(dup[0].dni) === soloDigitos(datos.dni) && soloDigitos(datos.dni) ? 'DNI' : 'correo'}.`); e.duplicado = dup[0]; throw e; }
    return db.insertar('pasajeros', { ...limpiar(datos), fechaAlta: hoyISO() });
  },

  async actualizar(id, datos) {
    const errores = validarPasajero(datos);
    if (Object.keys(errores).length) { const e = new Error('Hay datos para revisar.'); e.errores = errores; throw e; }
    const dup = await this.duplicados(datos, id);
    if (dup.length) { const e = new Error(`Ese DNI o correo ya es de ${dup[0].nombre} ${dup[0].apellido}.`); e.duplicado = dup[0]; throw e; }
    return db.actualizar('pasajeros', id, limpiar(datos));
  }
};
