// Servicio de páginas del sitio: cada página es una lista ordenada de secciones (bloques) con su configuración.
// El sitio muestra siempre la versión publicada; el borrador y el historial de versiones los usa el editor (etapas 5 y 6).

import { db } from './db.js';

export const paginasService = {
  async publicada(id) {
    const p = db.buscar('paginas', id);
    if (!p || !p.publicada) return null;
    return { id: p.id, titulo: p.titulo, ruta: p.ruta, version: p.publicada.version, secciones: p.publicada.secciones.filter((s) => s.visible !== false) };
  },
  async todas() { return db.todos('paginas'); }
};
