// Servicio de consultas e interesados (formularios del sitio público).
// Cada consulta queda registrada y genera un aviso para Administración.

import { db } from './db.js';

export const ESTADOS_CONSULTA = {
  nueva: { texto: 'Nueva', clase: 'chip-sol' },
  respondida: { texto: 'Respondida', clase: 'chip-arena' },
  convertida: { texto: 'Es pasajero', clase: 'chip-mar' },
  descartada: { texto: 'Descartada', clase: 'chip-gris' }
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validarConsulta(c) {
  const errores = {};
  if (!c.nombre || c.nombre.trim().length < 3) errores.nombre = 'Escribí tu nombre y apellido.';
  if (!c.email || !EMAIL.test(c.email.trim())) errores.email = 'Revisá el correo electrónico.';
  if (c.telefono && !/^[\d\s()+-]{6,20}$/.test(c.telefono.trim())) errores.telefono = 'El teléfono solo puede tener números, espacios y guiones.';
  if (!c.mensaje || c.mensaje.trim().length < 10) errores.mensaje = 'Contanos un poco más (mínimo 10 caracteres).';
  if (!c.acepta) errores.acepta = 'Necesitamos tu conformidad para responderte.';
  return errores;
}

export const consultasService = {
  // Administración: consultas con el viaje y el pasajero que coincide por correo (si existe)
  async listar() {
    const viajes = new Map(db.todos('viajes').map((v) => [v.id, v]));
    const pasajeros = db.todos('pasajeros');
    return db.todos('consultas').map((c) => {
      const v = c.viajeId ? viajes.get(c.viajeId) : null;
      const p = (c.pasajeroId && pasajeros.find((x) => x.id === c.pasajeroId)) || pasajeros.find((x) => x.email && x.email === c.email) || null;
      return { ...c, estado: ESTADOS_CONSULTA[c.estado] ? c.estado : 'nueva', viaje: v ? { id: v.id, nombre: v.nombre } : null, pasajero: p ? { id: p.id, nombre: `${p.nombre} ${p.apellido}` } : null };
    }).sort((a, b) => b.fecha.localeCompare(a.fecha));
  },

  async cambiarEstado(id, estado, nota = '') {
    if (!ESTADOS_CONSULTA[estado]) throw new Error('Estado desconocido.');
    const c = db.buscar('consultas', id);
    if (!c) throw new Error('La consulta no existe.');
    return db.actualizar('consultas', id, { estado, nota: String(nota || c.nota || '').trim() });
  },

  // Deja la consulta asociada a un pasajero de la base (nuevo o existente)
  async vincular(id, pasajeroId) {
    if (!db.buscar('pasajeros', pasajeroId)) throw new Error('El pasajero no existe.');
    return db.actualizar('consultas', id, { estado: 'convertida', pasajeroId });
  },

  async registrar(datos) {
    const errores = validarConsulta(datos);
    if (Object.keys(errores).length) {
      const e = new Error('Hay datos para revisar.'); e.errores = errores; throw e;
    }
    const viaje = datos.viajeId ? db.buscar('viajes', datos.viajeId) : null;
    const consulta = db.insertar('consultas', {
      fecha: new Date().toISOString().slice(0, 19),
      nombre: datos.nombre.trim(),
      email: datos.email.trim().toLowerCase(),
      telefono: (datos.telefono || '').trim(),
      viajeId: viaje ? viaje.id : null,
      pasajeros: Number(datos.pasajeros) || null,
      mensaje: datos.mensaje.trim(),
      origen: datos.origen || 'contacto',
      estado: 'nueva'
    });
    db.insertar('notificaciones', {
      para: 'admin', tipo: 'consulta', titulo: 'Nueva consulta recibida',
      mensaje: `${consulta.nombre} ${viaje ? `consultó por «${viaje.nombre}»` : 'envió una consulta desde el sitio'}.`,
      fecha: consulta.fecha, leida: false, enlace: 'consultas'
    });
    return consulta;
  }
};
