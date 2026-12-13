// Avisos internos del sistema (la campana del panel y, en la etapa 3, del portal del pasajero).
// No envían nada afuera: los mensajes por WhatsApp se gestionan en el centro de comunicaciones.

import { db } from './db.js';

// Pantalla del panel a la que lleva cada aviso
const DESTINOS = { consultas: '#/admin/consultas', viajes: '#/admin/viajes', pagos: '#/admin/pagos', documentacion: '#/admin/documentacion', reservas: '#/admin/reservas' };

export const notificacionesService = {
  async delAdmin() {
    return db.filtrar('notificaciones', (n) => n.para === 'admin')
      .map((n) => ({ ...n, destino: DESTINOS[n.enlace] || '#/admin' }))
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
  },
  async marcarLeida(id) { return db.actualizar('notificaciones', id, { leida: true }); },
  async marcarTodasLeidas() {
    db.filtrar('notificaciones', (n) => n.para === 'admin' && !n.leida).forEach((n) => db.actualizar('notificaciones', n.id, { leida: true }));
  },
  // Para refrescar la campana cuando cambian los datos
  alCambiar(fn) { return db.alCambiar(fn); }
};
