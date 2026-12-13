// Datos de la demostración: resumen, exportar, importar y volver a los datos iniciales.
// Todo queda en este navegador; nada se envía a un servidor.

import { db } from './db.js';

const COLECCIONES = ['viajes', 'pasajeros', 'reservas', 'cuotas', 'pagos', 'documentos', 'promociones', 'consultas', 'paginas'];

export const respaldoService = {
  resumen() {
    const meta = db.contenido('meta') || {};
    return { persistente: db.esPersistente(), instalado: meta.instalado || null, restaurado: Boolean(meta.restaurado), cantidades: Object.fromEntries(COLECCIONES.map((c) => [c, db.todos(c).length])) };
  },
  // Devuelve el contenido del archivo de respaldo (JSON con formato)
  exportar() { return JSON.stringify(db.exportar(), null, 2); },
  async importar(texto) {
    let objeto;
    try { objeto = JSON.parse(texto); } catch (e) { throw new Error('El archivo no es un JSON válido.'); }
    db.importar(objeto);
  },
  async restaurar() { return db.restaurar(); }
};
