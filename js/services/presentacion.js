// Escenario de la presentación comercial (RoadMap): un único hilo con Juan Pérez y su reserva para
// el «Festival Rock en el Río», armado con los mismos servicios que usa el panel (reservas, cuotas, pagos,
// documentos y comunicaciones). Cada registro creado queda marcado con `escenario: 'presentacion'`,
// así se puede reconocer y reiniciar sin tocar el resto de los datos de la demostración.
// Como toda la demostración, vive en el navegador (LocalStorage): cada navegador tiene su propio escenario.

import { db } from './db.js';
import { hoyISO, sumarDias } from '../components/format.js';
import { reservasService } from './reservas.js';
import { cuentasService } from './cuentas.js';
import { documentosService } from './documentos.js';
import { comunicacionesService } from './comunicaciones.js';

export const MARCA = 'presentacion';
export const HILO = { pasajeroId: 'P-0001', email: 'juan.perez@ejemplo.com', viajeId: 'V-119' };
const PUNTO = 'Plaza Mitre (frente a la iglesia)';
const marcado = (r) => r?.escenario === MARCA;

// Lo que ya existe del escenario (o null si no está armado)
function leer() {
  const reserva = db.filtrar('reservas', marcado)[0];
  if (!reserva) return null;
  const consulta = db.filtrar('consultas', marcado)[0] || null;
  const tarea = db.filtrar('comunicaciones', (c) => marcado(c) && c.tipo === 'informacion')[0] || null;
  const viaje = db.buscar('viajes', reserva.viajeId);
  const pasajero = db.buscar('pasajeros', reserva.pasajeroId);
  return { reservaId: reserva.id, consultaId: consulta?.id || null, tareaId: tarea?.id || null, viajeId: viaje?.id, slug: viaje?.slug, viaje: viaje?.nombre, pasajeroId: pasajero?.id, pasajero: pasajero ? `${pasajero.nombre} ${pasajero.apellido}` : '', usuario: db.contenido('usuarios').find((u) => u.pasajeroId === reserva.pasajeroId)?.usuario || null };
}

// Borra solo lo que pertenece al escenario (y lo que cuelga de su reserva)
function borrar() {
  const reservas = db.filtrar('reservas', marcado).map((r) => r.id);
  const deReserva = (x) => reservas.includes(x.reservaId);
  for (const col of ['pagos', 'cuotas', 'documentos']) db.filtrar(col, deReserva).forEach((x) => db.eliminar(col, x.id));
  db.filtrar('comunicaciones', (c) => marcado(c) || deReserva(c)).forEach((x) => db.eliminar('comunicaciones', x.id));
  for (const col of ['notificaciones', 'consultas']) db.filtrar(col, marcado).forEach((x) => db.eliminar(col, x.id));
  reservas.forEach((id) => db.eliminar('reservas', id));
}

const ahoraISO = (dias = 0, hora = '10:00') => `${sumarDias(hoyISO(), dias)}T${hora}:00`;

export const presentacionService = {
  estado() { return leer(); },

  // Arma el escenario si no existe. Lanza un error explicado si los datos de base no lo permiten.
  async preparar() {
    const ya = leer();
    if (ya) return ya;
    const p = db.buscar('pasajeros', HILO.pasajeroId);
    const v = db.buscar('viajes', HILO.viajeId);
    if (!p || p.email !== HILO.email) throw new Error('No se encontró a Juan Pérez (juan.perez@ejemplo.com) en los pasajeros de la demostración. Volvé a los datos iniciales desde Configuración.');
    if (!v || v.fechaSalida <= hoyISO()) throw new Error('La salida «Festival Rock en el Río» ya no está disponible para el recorrido.');
    const otra = db.filtrar('reservas', (r) => r.pasajeroId === p.id && r.viajeId === v.id && r.estado !== 'cancelado' && !marcado(r))[0];
    if (otra) throw new Error(`Juan ya tiene otra reserva en «${v.nombre}» (${otra.id}). Cancelala o volvé a los datos iniciales para armar el recorrido.`);

    try {
      // 1. La consulta que Juan dejó en la ficha del viaje (ya respondida por Natalia)
      db.insertar('consultas', { fecha: ahoraISO(-2, '21:14'), nombre: `${p.nombre} ${p.apellido}`, email: p.email, telefono: p.telefono, viajeId: v.id, pasajeros: 1,
      mensaje: '¡Hola! Quiero reservar para el Festival Rock en el Río. ¿Se puede pagar en cuotas? ¿Desde dónde sale el micro en Mar del Plata?', origen: 'ficha', estado: 'respondida',
      nota: 'Respondida por WhatsApp: le pasamos el plan de pago y los puntos de encuentro.', escenario: MARCA });


      // 2. La reserva, con el plan de cuotas que arma el sistema (seña del 30 % y dos cuotas)
      let r = await reservasService.crear({ pasajeroId: p.id, viajeId: v.id, estado: 'confirmado', senia: 30, cuotas: 2, puntoEncuentro: PUNTO, observaciones: 'Viaja solo. Prefiere subir en Plaza Mitre.' });
      r = db.actualizar('reservas', r.id, { escenario: MARCA });

      // 3. La seña pagada por Mercado Pago
      const sena = db.filtrar('cuotas', (c) => c.reservaId === r.id && c.numero === 0)[0];
      if (sena) await cuentasService.registrarPago({ reservaId: r.id, cuotaId: sena.id, importe: sena.importe, fecha: hoyISO(), medio: 'Mercado Pago', comprobante: 'MP-58213044' });

      // 4. Documentación: el DNI llegó pero falta revisarlo; el comprobante de la seña ya está verificado
      const dni = db.filtrar('documentos', (d) => d.reservaId === r.id && d.tipo === 'DNI')[0];
      if (dni) await documentosService.cambiarEstado(dni.id, 'recibida', 'Llegó por WhatsApp (frente y dorso): falta revisarlo.');
      db.insertar('documentos', { pasajeroId: p.id, reservaId: r.id, tipo: 'Comprobante de seña', estado: 'verificada', fechaLimite: null, vencimiento: null, actualizado: hoyISO(), observaciones: 'Mercado Pago MP-58213044' });

      // 5. Comunicaciones: el mensaje con el punto de encuentro, listo para preparar y enviar por WhatsApp
      const { creadas } = await comunicacionesService.crearManual({ tipo: 'informacion', viajeId: v.id, pasajeroIds: [p.id], prioridad: 'media', motivo: `Punto de encuentro y horarios: «${v.nombre}»`,
        texto: `Hola {nombre}, te escribimos de {nombre_agencia} por «{destino}» del {fecha_viaje}. Tu punto de encuentro es ${PUNTO}, a las ${(v.puntosEncuentro || []).find((x) => x.lugar === PUNTO)?.hora || '07:20'} h. La vuelta sale a las ${v.regreso?.salida || '02:00'} h. ¡Nos vemos!` });
      creadas.forEach((c) => db.actualizar('comunicaciones', c.id, { reservaId: r.id, escenario: MARCA }));

      // 6. Novedades que Juan ve en su portal
      const nov = [
        { tipo: 'viaje', titulo: '¡Reserva confirmada!', mensaje: `Tu lugar para «${v.nombre}» está confirmado. Subís en ${PUNTO}.`, fecha: ahoraISO(0, '10:05') },
        { tipo: 'pago', titulo: 'Seña acreditada', mensaje: `Recibimos la seña de «${v.nombre}» por Mercado Pago. Las cuotas que faltan están en tu portal.`, fecha: ahoraISO(0, '10:06') },
        { tipo: 'documentacion', titulo: 'Recibimos tu DNI', mensaje: 'Lo estamos revisando: te avisamos si hay que corregir algo.', fecha: ahoraISO(0, '10:08') }
      ];
      nov.forEach((n) => db.insertar('notificaciones', { para: p.id, ...n, leida: false, escenario: MARCA }));
    } catch (e) {
      borrar();
      throw e;
    }
    return leer();
  },

  // Vuelve a armar el escenario desde cero (solo borra lo marcado como de la presentación)
  async reiniciar() { borrar(); return this.preparar(); }
};
