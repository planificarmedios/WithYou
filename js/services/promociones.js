// Servicio de promociones: las que se ven en el sitio y su viaje asociado.
// Una promoción se muestra solo si está «activa» y la fecha de hoy cae entre su inicio y su fin.
// El precio con descuento se calcula siempre sobre el precio actual del viaje: nunca se guarda.

import { db } from './db.js';
import { viajesService, promocionesVigentes, precioConDescuento } from './viajes.js';
import { hoyISO } from '../components/format.js';

// Situación de una promoción por sus fechas (además de su estado)
export function vigencia(p, hoy = hoyISO()) {
  if (p.estado !== 'activa') return { clave: 'inactiva', texto: 'No se publica', clase: 'chip-gris' };
  if (p.inicio > hoy) return { clave: 'programada', texto: 'Programada', clase: 'chip-arena' };
  if (p.fin < hoy) return { clave: 'vencida', texto: 'Vencida', clase: 'chip-coral' };
  return { clave: 'vigente', texto: 'En el sitio', clase: 'chip-mar' };
}

export function validarPromocion(d) {
  const errores = {};
  if (!d.titulo || d.titulo.trim().length < 5) errores.titulo = 'Escribí un título.';
  if (!d.viajeId) errores.viajeId = 'Elegí el viaje de la promoción.';
  const desc = Number(d.descuento);
  if (!(desc > 0 && desc < 100)) errores.descuento = 'El descuento va de 1 a 99 %.';
  if (!d.inicio) errores.inicio = 'Indicá desde cuándo rige.';
  if (!d.fin) errores.fin = 'Indicá hasta cuándo rige.';
  else if (d.inicio && d.fin < d.inicio) errores.fin = 'La fecha de fin no puede ser anterior al inicio.';
  if (!ESTADOS_PROMOCION[d.estado]) errores.estado = 'Elegí el estado.';
  return errores;
}

export const ESTADOS_PROMOCION = {
  borrador: { texto: 'Borrador', clase: 'chip-gris' },
  activa: { texto: 'Activa', clase: 'chip-mar' },
  pausada: { texto: 'Pausada', clase: 'chip-sol' },
  finalizada: { texto: 'Finalizada', clase: 'chip-gris' }
};

export const promocionesService = {
  // Vigentes, con su viaje (solo si el viaje está publicado y por salir), destacadas primero
  async vigentes() {
    const publicos = await viajesService.publicos();
    return promocionesVigentes(db.todos('promociones'))
      .map((p) => {
        const viaje = publicos.find((v) => v.id === p.viajeId) || null;
        return viaje ? { ...p, viaje, precioFinal: precioConDescuento(viaje, p) } : null;
      })
      .filter(Boolean)
      .sort((a, b) => Number(b.destacada) - Number(a.destacada) || a.fin.localeCompare(b.fin));
  },
  async todas() { return db.todos('promociones'); },
  async listarAdmin() {
    const viajes = new Map(db.todos('viajes').map((v) => [v.id, v]));
    return db.todos('promociones').map((p) => {
      const v = viajes.get(p.viajeId);
      return { ...p, vigencia: vigencia(p), viaje: v ? { id: v.id, nombre: v.nombre, precio: v.precio, moneda: v.moneda, estado: v.estado, fechaSalida: v.fechaSalida } : null, precioFinal: v ? precioConDescuento(v, p) : null };
    }).sort((a, b) => b.inicio.localeCompare(a.inicio));
  },
  async guardar(datos, id = null) {
    const errores = validarPromocion(datos);
    if (Object.keys(errores).length) { const e = new Error('Hay datos para revisar.'); e.errores = errores; throw e; }
    const viaje = db.buscar('viajes', datos.viajeId);
    if (!viaje) throw new Error('El viaje elegido no existe.');
    const registro = {
      titulo: datos.titulo.trim(), descripcion: (datos.descripcion || '').trim(), imagen: datos.imagen || viaje.imagen, viajeId: viaje.id,
      descuento: Math.round(Number(datos.descuento)), inicio: datos.inicio, fin: datos.fin, condiciones: (datos.condiciones || '').trim(),
      estado: datos.estado, textoComercial: (datos.textoComercial || '').trim(), destacada: Boolean(datos.destacada)
    };
    return id ? db.actualizar('promociones', id, registro) : db.insertar('promociones', registro);
  },
  async eliminar(id) { return db.eliminar('promociones', id); },
  async porId(id) { return db.buscar('promociones', id); }
};
