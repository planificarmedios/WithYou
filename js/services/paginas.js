// Servicio de páginas del sitio: cada página es una lista ordenada de secciones (bloques) con su configuración.
// El sitio muestra siempre la versión publicada. El editor visual (etapa D) trabaja sobre un borrador que se guarda solo,
// lo publica como versión nueva (la anterior pasa al historial) y puede restaurar cualquier versión como borrador.
// Todo se valida con los esquemas de los bloques antes de guardarse.

import { db } from './db.js';
import { normalizarSecciones } from '../components/bloques-esquema.js';

const MAX_VERSIONES = 15;
// Páginas cuyo contenido principal es fijo (el catálogo): en el editor solo se cambia su portada
export const PAGINAS_FIJAS = ['eventos', 'viajes'];
const ahora = () => { const d = new Date(); const dos = (x) => String(x).padStart(2, '0'); return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}T${dos(d.getHours())}:${dos(d.getMinutes())}:${dos(d.getSeconds())}`; };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function exigir(id) {
  const p = db.buscar('paginas', id);
  if (!p || !p.publicada) throw new Error('La página no existe.');
  return p;
}

export const paginasService = {
  async publicada(id) {
    const p = db.buscar('paginas', id);
    if (!p || !p.publicada) return null;
    return { id: p.id, titulo: p.titulo, ruta: p.ruta, version: p.publicada.version, secciones: p.publicada.secciones.filter((s) => s.visible !== false) };
  },
  async todas() { return db.todos('paginas'); },

  // Estado completo para el editor: publicada, borrador (si hay cambios sin publicar) e historial
  async editor(id) {
    const p = db.buscar('paginas', id);
    if (!p || !p.publicada) return null;
    return { id: p.id, titulo: p.titulo, ruta: p.ruta, fija: PAGINAS_FIJAS.includes(p.id), publicada: p.publicada, borrador: p.borrador || null, versiones: p.versiones || [], plantillas: p.plantillas || [] };
  },

  // Guarda el borrador (lo llama el editor después de cada cambio). Si queda igual a lo publicado, el borrador se borra.
  async guardarBorrador(id, secciones) {
    const p = exigir(id);
    let limpias = normalizarSecciones(secciones);
    if (PAGINAS_FIJAS.includes(id)) limpias = limpias.filter((s) => s.tipo === 'portada');
    const borrador = igual(limpias, p.publicada.secciones) ? null : { secciones: limpias, fecha: ahora(), base: p.publicada.version };
    return db.actualizar('paginas', id, { borrador });
  },
  async descartarBorrador(id) { exigir(id); return db.actualizar('paginas', id, { borrador: null }); },

  // Publica el borrador como versión nueva; la versión publicada hasta ahora pasa al historial
  async publicar(id, { autor = '', nota = '' } = {}) {
    const p = exigir(id);
    if (!p.borrador) throw new Error('No hay cambios sin publicar.');
    const anterior = { ...p.publicada };
    const versiones = [anterior, ...(p.versiones || [])].slice(0, MAX_VERSIONES);
    const publicada = { version: (p.publicada.version || 0) + 1, fecha: ahora(), autor: String(autor).slice(0, 80), nota: String(nota).slice(0, 200), secciones: normalizarSecciones(p.borrador.secciones) };
    return db.actualizar('paginas', id, { publicada, borrador: null, versiones });
  },

  // Carga una versión anterior en el borrador (no cambia lo publicado hasta publicar)
  async restaurar(id, version) {
    const p = exigir(id);
    const v = (p.versiones || []).find((x) => x.version === Number(version));
    if (!v) throw new Error('No se encontró esa versión.');
    return this.guardarBorrador(id, v.secciones);
  },

  // Carga una plantilla guardada de la página (por ejemplo, «Inicio turístico») en el borrador
  async usarPlantilla(id, plantillaId) {
    const p = exigir(id);
    const t = (p.plantillas || []).find((x) => x.id === plantillaId);
    if (!t) throw new Error('No se encontró esa plantilla.');
    return this.guardarBorrador(id, t.secciones);
  }
};
